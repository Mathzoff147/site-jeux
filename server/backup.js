// =====================================================================
//  Sauvegarde automatique de la base (data/salle.db) dans un dépôt
//  GitHub PRIVÉ — utile sur les hébergeurs gratuits (Render…) dont le
//  disque est effacé à chaque redémarrage.
//
//  Variables d'environnement :
//    BACKUP_GITHUB_REPO   = "monpseudo/salle-de-jeux-sauvegarde"  (dépôt privé, PAS celui du site)
//    BACKUP_GITHUB_TOKEN  = jeton GitHub (accès « Contents : Read and write » à ce dépôt)
//    BACKUP_INTERVAL      = secondes entre deux sauvegardes (60 par défaut)
// =====================================================================
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPO = process.env.BACKUP_GITHUB_REPO, TOKEN = process.env.BACKUP_GITHUB_TOKEN;
const API = (process.env.BACKUP_GITHUB_API || 'https://api.github.com').replace(/\/$/, '');
const FILE = process.env.BACKUP_PATH || 'salle.db';
const enabled = !!(REPO && TOKEN);
const status = { enabled, repo: REPO || null, lastSave: null, lastError: null, restored: null, saves: 0 };
let sha = null, lastHash = null, saving = false;

const url = () => `${API}/repos/${REPO}/contents/${encodeURIComponent(FILE)}`;
const headers = extra => ({ Authorization: `Bearer ${TOKEN}`, 'User-Agent': 'salle-de-jeux-backup', 'X-GitHub-Api-Version': '2022-11-28', ...extra });

// Au démarrage : télécharge la dernière sauvegarde (avant d'ouvrir la base)
async function restore(dir) {
  if (!enabled) return false;
  // disque persistant (VPS, disque Render) : la base locale est plus récente que GitHub, on la garde
  if (fs.existsSync(path.join(dir, 'salle.db'))) { console.log('💾 Base locale trouvée : pas de restauration depuis GitHub.'); status.restored = 'locale'; return false; }
  fs.mkdirSync(dir, { recursive: true });
  const meta = await fetch(url(), { headers: headers({ Accept: 'application/vnd.github+json' }) });
  if (meta.status === 404) { console.log('💾 Sauvegarde : aucune sauvegarde trouvée, nouvelle base.'); status.restored = 'aucune'; return false; }
  if (!meta.ok) throw new Error(`GitHub a répondu ${meta.status} (vérifiez BACKUP_GITHUB_REPO et BACKUP_GITHUB_TOKEN) : ${(await meta.text()).slice(0, 200)}`);
  sha = (await meta.json()).sha;
  const raw = await fetch(url(), { headers: headers({ Accept: 'application/vnd.github.raw' }) });
  if (!raw.ok) throw new Error(`Téléchargement impossible (${raw.status})`);
  const buf = Buffer.from(await raw.arrayBuffer());
  const target = path.join(dir, 'salle.db');
  for (const f of [target, target + '-wal', target + '-shm']) try { fs.unlinkSync(f); } catch { }
  fs.writeFileSync(target, buf);
  lastHash = crypto.createHash('sha1').update(buf).digest('hex');
  status.restored = new Date().toISOString();
  console.log(`💾 Sauvegarde restaurée depuis GitHub (${Math.round(buf.length / 1024)} Ko).`);
  return true;
}

// Copie cohérente de la base puis envoi sur GitHub si elle a changé
async function save(db, dir, reason = 'automatique') {
  if (!enabled || saving) return;
  saving = true;
  const tmp = path.join(dir, `snapshot-${process.pid}.db`);
  try {
    try { fs.unlinkSync(tmp); } catch { }
    db.exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`);
    const buf = fs.readFileSync(tmp);
    const hash = crypto.createHash('sha1').update(buf).digest('hex');
    if (hash === lastHash) return;
    const body = sha2 => JSON.stringify({ message: `Sauvegarde ${reason} ${new Date().toISOString()}`, content: buf.toString('base64'), ...(sha2 ? { sha: sha2 } : {}) });
    let r = await fetch(url(), { method: 'PUT', headers: headers({ 'Content-Type': 'application/json', Accept: 'application/vnd.github+json' }), body: body(sha) });
    if (r.status === 409 || r.status === 422) { // sha périmé : on relit puis on réessaie
      const m = await fetch(url(), { headers: headers({ Accept: 'application/vnd.github+json' }) });
      sha = m.ok ? (await m.json()).sha : null;
      r = await fetch(url(), { method: 'PUT', headers: headers({ 'Content-Type': 'application/json', Accept: 'application/vnd.github+json' }), body: body(sha) });
    }
    if (!r.ok) throw new Error(`GitHub a répondu ${r.status} : ${(await r.text()).slice(0, 200)}`);
    sha = (await r.json()).content?.sha || sha;
    lastHash = hash; status.lastSave = new Date().toISOString(); status.lastError = null; status.saves++;
  } catch (e) { status.lastError = e.message; console.error('💾 Sauvegarde échouée :', e.message); }
  finally { try { fs.unlinkSync(tmp); } catch { } saving = false; }
}

function schedule(db, dir) {
  if (!enabled) { console.log('💾 Sauvegarde GitHub désactivée (BACKUP_GITHUB_REPO / BACKUP_GITHUB_TOKEN non définis).'); return; }
  const every = Math.max(20, +process.env.BACKUP_INTERVAL || 60) * 1000;
  setInterval(() => save(db, dir), every).unref();
  // Render envoie SIGTERM avant d'arrêter le site : dernière sauvegarde
  for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, async () => {
    console.log(`💾 Arrêt (${sig}) : sauvegarde finale…`);
    await Promise.race([save(db, dir, 'avant arrêt'), new Promise(r => setTimeout(r, 15000))]);
    process.exit(0);
  });
  console.log(`💾 Sauvegarde GitHub active vers ${REPO} (toutes les ${every / 1000} s).`);
}

module.exports = { enabled, restore, save, schedule, status };
