#!/usr/bin/env node
// =====================================================================
//  Pipeline d'assets 3D (GLB) du MMORPG
//    node tools/assets.js sync   → met à jour public/assets/manifest.json d'après /content
//    node tools/assets.js check  → vérifie chaque fichier GLB (format, budgets, animations, licence)
//                                   et écrit public/assets/PRODUCTION.md (liste de production)
//  Un asset n'est chargé par le jeu que si check l'a validé (status "ok").
//  Il n'est « définitif » que si un humain a mis approved: true après relecture.
// =====================================================================
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), ADIR = path.join(ROOT, 'public', 'assets'), MAN = path.join(ADIR, 'manifest.json');
const FOLDERS = ['characters', 'monsters', 'weapons', 'armor', 'environments', 'animations', 'effects', 'ui', 'audio'];

// Noms d'animations attendus (les mêmes pour tous les humanoïdes : squelette commun)
const CLIPS = {
  humanoid: ['idle', 'walk', 'run', 'sprint', 'jump', 'fall', 'land', 'attack_1', 'attack_2', 'attack_heavy', 'cast', 'dodge', 'block', 'hit', 'death', 'victory', 'defeat', 'interact'],
  monster: ['idle', 'walk', 'attack_1', 'hit', 'death'],
  boss: ['idle', 'walk', 'attack_1', 'attack_2', 'cast', 'hit', 'death', 'phase'],
};
// Budgets navigateur (triangles, Mo, taille max des textures, os max)
const BUDGET = {
  character: { tris: 25000, mb: 4, tex: 2048, bones: 128 }, animations: { tris: 0, mb: 6, tex: 0, bones: 128 },
  monster: { tris: 15000, mb: 3, tex: 2048, bones: 96 }, boss: { tris: 40000, mb: 8, tex: 2048, bones: 160 },
  weapon: { tris: 3000, mb: 0.6, tex: 1024, bones: 0 }, armor: { tris: 6000, mb: 1.2, tex: 1024, bones: 128 },
  environment: { tris: 150000, mb: 20, tex: 2048, bones: 0 }, effect: { tris: 2000, mb: 0.5, tex: 512, bones: 0 },
};
const SUPPORTED_EXT = new Set(['KHR_draco_mesh_compression', 'EXT_meshopt_compression', 'KHR_materials_emissive_strength', 'KHR_texture_transform', 'KHR_materials_unlit', 'KHR_mesh_quantization', 'KHR_materials_clearcoat', 'KHR_materials_sheen', 'KHR_materials_transmission', 'KHR_materials_ior', 'KHR_materials_specular']);

// ---------------------------------------------------------------- liste des assets nécessaires
function requiredAssets(C) {
  const out = [], add = (id, kind, budget, o = {}) => out.push({ id, kind, budget, file: id + '.glb', ...o });
  const P1Z = new Set(['plaines', 'foret', 'ville']); // première région jouable : priorité 1
  add('animations/humanoid', 'animations', 'animations', { clips: CLIPS.humanoid, priority: 1, desc: 'Bibliothèque d’animations du squelette humanoïde commun (toutes races, deux sexes)' });
  for (const r of Object.values(C.races)) for (const [sx, sl] of [['f', 'femme'], ['m', 'homme']])
    add(`characters/${r.id}_${sx}`, 'character', 'character', { clips: [], anims: 'animations/humanoid', priority: 1, desc: `${r.name} (${sl}) : corps de base, visage, cheveux, squelette commun` });
  for (const n of Object.values(C.npcs)) add(`characters/npc_${n.id}`, 'character', 'character', { clips: [], anims: 'animations/humanoid', priority: 3, desc: `PNJ ${n.name}` });
  const zoneOf = {}; for (const z of Object.values(C.zones)) for (const sp of z.spawns || []) zoneOf[sp.mob || sp.id] ||= z.id;
  for (const m of Object.values(C.mobs)) add(`monsters/${m.id}`, 'monster', 'monster', { clips: CLIPS.monster, priority: P1Z.has(zoneOf[m.id]) ? 1 : 2, desc: `${m.name} (niv. ${m.level}, forme « ${m.shape} »)` });
  for (const b of Object.values(C.bosses)) add(`monsters/boss_${b.id}`, 'monster', 'boss', { clips: CLIPS.boss, priority: 2, desc: `Boss ${b.name} : modèle unique, ${b.phases?.length || 1} phases` });
  for (const it of Object.values(C.items)) {
    const legend = it.rarity === 'legendary';
    if (it.slot === 'weapon') add(`weapons/${it.id}`, 'weapon', 'weapon', { priority: it.level <= 5 ? 1 : 2, desc: `${it.name} (${it.weaponType}, ${it.rarity})${legend ? ' — légendaire : silhouette unique + effet' : ''}` });
    else if (['head', 'chest', 'legs', 'feet', 'hands'].includes(it.slot)) add(`armor/${it.id}`, 'armor', 'armor', { priority: 2, desc: `${it.name} (${it.slot}, ${it.rarity}) — pièce modulaire skinnée sur le squelette commun` });
    if (legend) add(`effects/${it.id}`, 'effect', 'effect', { priority: 2, desc: `Effet visuel de ${it.name}` });
  }
  for (const z of Object.values(C.zones)) add(`environments/${z.id}`, 'environment', 'environment', { priority: P1Z.has(z.id) ? 1 : 2, desc: `Kit de décor « ${z.name} » : sol, végétation, rochers, bâtiments propres à la région` });
  for (const d of Object.values(C.dungeons)) add(`environments/donjon_${d.id}`, 'environment', 'environment', { priority: 2, desc: `Kit du donjon ${d.name}` });
  return out;
}

// assets d'Aethoria (games/aethoria/data.js) : mêmes conventions de noms que le jeu (render.mjs)
function aethoriaAssets(D) {
  const out = [], add = (id, kind, budget, o = {}) => out.push({ id, kind, budget, file: id + '.glb', game: 'aethoria', ...o });
  add('animations/humanoid', 'animations', 'animations', { clips: CLIPS.humanoid, priority: 1, desc: 'Animations du squelette humanoïde commun (toutes races, deux sexes)' });
  for (const [id, r] of Object.entries(D.RACES)) for (const [sx, sl] of [['f', 'femme'], ['m', 'homme']])
    add(`characters/${id}_${sx}`, 'character', 'character', { clips: [], anims: 'animations/humanoid', priority: 1, desc: `${r.name} (${sl}), style anime : corps, visage, cheveux, squelette commun` });
  for (const [id, n] of Object.entries(D.NPCS)) add(`characters/npc_${id}`, 'character', 'character', { clips: [], anims: 'animations/humanoid', priority: 3, desc: `PNJ ${n.name} (${n.title})` });
  for (const [id, m] of Object.entries(D.MOBS)) add(`monsters/${id}`, 'monster', 'monster', { clips: CLIPS.monster, priority: (m.lv || 1) <= 12 ? 1 : 2, desc: `${m.name} (forme « ${m.shape || 'bipède'} »)` });
  for (const [id, b] of Object.entries(D.BOSSES)) add(`monsters/${id}`, 'monster', 'boss', { clips: CLIPS.boss, priority: 2, desc: `Boss ${b.name}` });
  for (const m of D.MOUNTS) add(`mounts/${m.id}`, 'monster', 'monster', { clips: ['idle', 'walk', 'run'], priority: 2, desc: `Monture ${m.name}` });
  for (const w of Object.keys(D.WEAPONS)) add(`weapons/${w}`, 'weapon', 'weapon', { priority: 1, desc: `Arme de base : ${D.WEAPONS[w]} (chargement en jeu à brancher quand le fichier existe)` });
  for (const L of D.LEGENDARY) add(`weapons/leg_${L.id}`, 'weapon', 'weapon', { priority: 3, desc: `Arme légendaire ${L.name} : silhouette unique + effet lumineux (chargement à brancher)` });
  const X = require(path.join(ROOT, 'games', 'aethoria', 'ext.js')), RU = require(path.join(ROOT, 'public', 'games', 'aethoria', 'rules.mjs'));
  for (const [id, q] of Object.entries(X.PETS)) add(`monsters/pet_${id}`, 'monster', 'monster', { clips: CLIPS.monster, priority: 2, desc: `Invocation ${q.name}` });
  for (const [id, o] of Object.entries(RU.ORES)) add(`props/ore_${id}`, 'environment', 'effect', { priority: 2, desc: `Gisement de ${o.name} (rocher + cristaux, couleur ${o.color})` });
  add('props/torche', 'weapon', 'weapon', { priority: 2, desc: 'Torche tenue en main (la flamme et la lumière restent gérées par le jeu)' });
  add('props/sac_butin', 'environment', 'effect', { priority: 2, desc: 'Sac de butin posé au sol' });
  for (const k of ['zone', 'wall']) add(`fx/${k}`, 'effect', 'effect', { priority: 3, desc: k === 'wall' ? 'Mur de sort (glace, flammes, terre)' : 'Zone de sort au sol (blizzard, tempête…)' });
  for (const r of require(path.join(ROOT, 'public', 'games', 'aethoria', 'world.mjs')).REGIONS) add(`environments/${r.id}`, 'environment', 'environment', { priority: ['aube', 'valoria'].includes(r.id) ? 1 : 2, desc: `Kit de décor « ${r.name} » : arbres, buissons, rochers, bâtiments de la région` });
  return out;
}

// ---------------------------------------------------------------- lecture d'un GLB (sans dépendance)
function parseGLB(buf) {
  if (buf.length < 20 || buf.readUInt32LE(0) !== 0x46546c67) throw new Error('pas un fichier GLB (en-tête glTF absent)');
  if (buf.readUInt32LE(4) !== 2) throw new Error('glTF version ' + buf.readUInt32LE(4) + ' (2 attendue)');
  if (buf.readUInt32LE(8) !== buf.length) throw new Error('taille déclarée incohérente (fichier tronqué ?)');
  let off = 12, json = null, bin = null;
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32LE(off), type = buf.readUInt32LE(off + 4), data = buf.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8')); else if (type === 0x004e4942) bin = data;
    off += 8 + len;
  }
  if (!json) throw new Error('bloc JSON manquant');
  return { json, bin };
}
function imageSize(b) { // PNG, JPEG, WebP : [largeur, hauteur]
  if (!b || b.length < 30) return null;
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) { let i = 2; while (i + 9 < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } return null; }
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const f = b.toString('ascii', 12, 16);
    if (f === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (f === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
    if (f === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  }
  return null;
}
// Statistiques d'un GLB : triangles, os, animations, textures, extensions
function stats({ json, bin }) {
  const acc = json.accessors || [], s = { tris: 0, meshes: (json.meshes || []).length, bones: 0, skins: (json.skins || []).length, clips: (json.animations || []).map((a, i) => a.name || `anim_${i}`), textures: [], ext: json.extensionsUsed || [], externalUris: [], materials: (json.materials || []).length, lod: (json.nodes || []).some(n => /_LOD\d/i.test(n.name || '')) };
  for (const m of json.meshes || []) for (const p of m.primitives || []) {
    if ((p.mode ?? 4) !== 4) continue;
    const n = p.indices != null ? acc[p.indices]?.count : acc[p.attributes?.POSITION]?.count;
    s.tris += Math.floor((n || 0) / 3);
  }
  for (const sk of json.skins || []) s.bones = Math.max(s.bones, (sk.joints || []).length);
  for (const b of json.buffers || []) if (b.uri && !b.uri.startsWith('data:')) s.externalUris.push(b.uri);
  for (const im of json.images || []) {
    if (im.uri && !im.uri.startsWith('data:')) { s.externalUris.push(im.uri); continue; }
    const bv = json.bufferViews?.[im.bufferView], data = bv && bin ? bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength) : null;
    s.textures.push({ type: im.mimeType, size: imageSize(data) });
  }
  return s;
}
// Vérifie un asset du manifeste : renvoie { errors, warnings, stats }
function checkAsset(entry, buf) {
  const errors = [], warnings = [], B = BUDGET[entry.budget] || BUDGET.monster;
  let st = null;
  try { st = stats(parseGLB(buf)); } catch (e) { return { errors: [e.message], warnings, stats: null }; }
  const mb = buf.length / 1048576;
  if (st.externalUris.length) errors.push('fichiers externes référencés (exporter un GLB autonome) : ' + st.externalUris.join(', '));
  for (const x of st.ext) if (!SUPPORTED_EXT.has(x)) errors.push('extension non prise en charge par le jeu : ' + x);
  if (entry.budget !== 'animations' && !st.tris) errors.push('aucun triangle');
  if (B.tris && st.tris > B.tris) errors.push(`${st.tris} triangles (budget ${B.tris})`);
  if (mb > B.mb) errors.push(`${mb.toFixed(2)} Mo (budget ${B.mb} Mo)`);
  if (B.bones && st.bones > B.bones) errors.push(`${st.bones} os (max ${B.bones})`);
  for (const t of st.textures) if (t.size && Math.max(...t.size) > B.tex) errors.push(`texture ${t.size.join('×')} (max ${B.tex})`);
  if (['character', 'monster', 'boss', 'animations'].includes(entry.budget) && !st.skins) errors.push('pas de squelette (skin) : impossible à animer');
  const missingClips = (entry.clips || []).filter(c => !st.clips.includes(c));
  if (missingClips.length) (entry.budget === 'animations' ? errors : warnings).push('animations manquantes : ' + missingClips.join(', '));
  if (!entry.license) errors.push('licence non renseignée (champ license du manifeste)');
  if (!entry.author) warnings.push('auteur / source non renseigné');
  if (B.tris && st.tris > B.tris * 0.5 && !st.lod) warnings.push('pas de LOD détecté (recommandé au-delà de la moitié du budget)');
  return { errors, warnings, stats: { ...st, mb: +mb.toFixed(3) } };
}

// ---------------------------------------------------------------- manifeste
const HUMAN = ['license', 'author', 'source', 'approved', 'notes', 'scale', 'attach']; // champs remplis à la main, jamais écrasés
function readManifest() { try { return JSON.parse(fs.readFileSync(MAN, 'utf8')); } catch { return { version: 1, assets: [] }; } }
function sync(C, man = readManifest(), D = null) {
  const old = new Map(man.assets.map(a => [a.id, a])), seen = new Set(), req = [...(D ? aethoriaAssets(D) : []), ...requiredAssets(C)].filter(a => !seen.has(a.id) && seen.add(a.id)), ids = new Set(req.map(a => a.id));
  const assets = req.map(a => { const o = old.get(a.id) || {}; const keep = {}; for (const k of HUMAN) if (o[k] !== undefined) keep[k] = o[k]; return { ...a, ...keep, status: o.status || 'missing' }; });
  for (const o of man.assets) if (!ids.has(o.id)) assets.push({ ...o, orphan: true }); // plus demandé par le contenu : gardé, signalé
  return { version: 1, generated: 'node tools/assets.js sync', clips: CLIPS, budgets: BUDGET, assets };
}
function check(man, dir = ADIR) {
  const report = [];
  for (const a of man.assets) {
    const f = path.join(dir, a.file);
    if (!fs.existsSync(f)) { a.status = 'missing'; delete a.stats; delete a.problems; report.push({ a, r: null }); continue; }
    const r = checkAsset(a, fs.readFileSync(f));
    a.status = r.errors.length ? 'invalid' : 'ok'; a.stats = r.stats && { tris: r.stats.tris, mb: r.stats.mb, bones: r.stats.bones, clips: r.stats.clips };
    a.problems = [...r.errors, ...r.warnings.map(w => '(avertissement) ' + w)]; if (!a.problems.length) delete a.problems;
    report.push({ a, r });
  }
  return report;
}
function productionMD(man) {
  const by = s => man.assets.filter(a => a.status === s), fin = man.assets.filter(a => a.status === 'ok' && a.approved);
  const L = ['# Liste de production des assets 3D', '', '> Générée par `node tools/assets.js check`. Ne pas modifier à la main.', '',
    `**${man.assets.length}** assets nécessaires · **${fin.length}** définitifs (validés + approuvés) · **${by('ok').length - fin.length}** valides en attente d’approbation · **${by('invalid').length}** refusés · **${by('missing').length}** manquants.`, '',
    'Tant qu’un asset manque, le jeu affiche un **modèle provisoire signalé** (badge « Modèles provisoires » en jeu), jamais en silence.', ''];
  if (by('invalid').length) { L.push('## Refusés par la vérification', ''); for (const a of by('invalid')) L.push(`- \`${a.file}\` : ${a.problems.join(' ; ')}`); L.push(''); }
  for (const p of [1, 2, 3]) {
    const list = by('missing').filter(a => a.priority === p); if (!list.length) continue;
    L.push(`## Priorité ${p}${p === 1 ? ' — première région jouable' : ''} (${list.length})`, '', '| Fichier | Contenu | Budget | Animations |', '|---|---|---|---|');
    for (const a of list) { const B = BUDGET[a.budget]; L.push(`| \`${a.file}\` | ${a.desc} | ${B.tris ? B.tris + ' tris, ' : ''}${B.mb} Mo | ${(a.clips || []).join(', ') || (a.anims ? 'via ' + a.anims : '—')} |`); }
    L.push('');
  }
  return L.join('\n');
}

if (require.main === module) {
  const cmd = process.argv[2];
  const C = require(path.join(ROOT, 'games', 'mmo', 'content.js')).load().data;
  for (const d of FOLDERS) fs.mkdirSync(path.join(ADIR, d), { recursive: true });
  let man = sync(C, undefined, require(path.join(ROOT, 'games', 'aethoria', 'data.js')));
  if (cmd === 'check' || cmd === 'sync') {
    const rep = check(man);
    fs.writeFileSync(MAN, JSON.stringify(man, null, 1) + '\n'); fs.writeFileSync(path.join(ADIR, 'PRODUCTION.md'), productionMD(man) + '\n');
    const n = s => man.assets.filter(a => a.status === s).length;
    console.log(`${man.assets.length} assets : ${n('ok')} valides (${man.assets.filter(a => a.approved && a.status === 'ok').length} approuvés), ${n('invalid')} refusés, ${n('missing')} manquants → public/assets/PRODUCTION.md`);
    for (const { a, r } of rep) if (r?.errors.length) console.log(`  ✗ ${a.file} : ${r.errors.join(' ; ')}`);
    process.exitCode = n('invalid') ? 1 : 0;
  } else console.log('usage : node tools/assets.js sync|check');
}
module.exports = { requiredAssets, aethoriaAssets, parseGLB, stats, checkAsset, sync, check, productionMD, imageSize, CLIPS, BUDGET };
