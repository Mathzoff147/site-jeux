// =====================================================================
//  Chargement du contenu : lit chaque fichier JSON de /content, le valide
//  (schéma + références croisées) et garde les éléments corrects.
//  Un fichier peut contenir un seul élément { … } ou une liste [ … ].
//  Les erreurs sont listées clairement (fichier, élément, champ, problème)
//  et l'élément fautif est ignoré : le reste du jeu continue de marcher.
// =====================================================================
const fs = require('fs');
const path = require('path');
const { SCHEMAS, validate } = require('./schema');

const DIRS = Object.keys(SCHEMAS);
function load(root = path.join(__dirname, '..', '..', 'content')) {
  const data = Object.fromEntries(DIRS.map(d => [d, {}])), errors = [], pending = [];
  for (const dir of DIRS) {
    const folder = path.join(root, dir);
    if (!fs.existsSync(folder)) { errors.push(`/content/${dir} : dossier manquant`); continue; }
    for (const f of fs.readdirSync(folder).filter(f => f.endsWith('.json')).sort()) {
      const file = `/content/${dir}/${f}`; let json;
      try { json = JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8')); }
      catch (e) { const m = /position (\d+)/.exec(e.message); const txt = fs.readFileSync(path.join(folder, f), 'utf8'); const line = m ? txt.slice(0, +m[1]).split('\n').length : '?';
        errors.push(`${file} : JSON mal écrit (ligne ${line}) — ${e.message}`); continue; }
      for (const entry of Array.isArray(json) ? json : [json]) {
        const label = `${file}${entry?.id ? ` (« ${entry.id} »)` : ''}`;
        const { errs, refs } = validate(dir, entry);
        if (errs.length) { for (const e of errs) errors.push(`${label} : ${e}`); continue; }
        if (data[dir][entry.id]) { errors.push(`${label} : l’identifiant « ${entry.id} » existe déjà dans /content/${dir}`); continue; }
        data[dir][entry.id] = entry; pending.push({ dir, entry, refs, label });
      }
    }
  }
  // références croisées (un sort cité par une classe doit exister, etc.)
  let changed = true;
  while (changed) {
    changed = false;
    for (const p of pending) {
      if (!data[p.dir][p.entry.id]) continue;
      const bad = p.refs.filter(r => !data[r.dir][r.id]);
      if (bad.length) { for (const r of bad) errors.push(`${p.label} : « ${r.path} » cite « ${r.id} », qui n’existe pas dans /content/${r.dir}`); delete data[p.dir][p.entry.id]; changed = true; }
    }
  }
  // règles propres au jeu
  for (const b of Object.values(data.bosses)) for (const ph of b.phases) for (const a of ph.attacks) if (!b.attacks[a]) errors.push(`/content/bosses (« ${b.id} ») : la phase cite l’attaque « ${a} », absente de « attacks »`);
  for (const q of Object.values(data.quests)) for (const o of q.objectives) {
    const need = { kill: 'mobs', collect: 'items', deliver: 'items', explore: 'zones', talk: 'npcs', dungeon: 'dungeons' }[o.type];
    if (!data[need][o.target]) errors.push(`/content/quests (« ${q.id} ») : objectif « ${o.type} » cite « ${o.target} », absent de /content/${need}`);
  }
  return { data, errors };
}
module.exports = { load, DIRS };
