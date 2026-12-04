// =====================================================================
//  Schémas du contenu (/content) et validateur
//  Chaque champ : 'string' | 'number' | 'integer' | 'boolean'
//  | { enum: [...] } | { array: spec, min } | { object: {…} } | { map: spec }
//  | { ref: 'items' } (doit exister dans ce dossier du contenu).
//  Un nom de champ terminé par « ? » est facultatif.
// =====================================================================
const STAT = { map: 'number' };
const RARITY = { enum: ['common', 'uncommon', 'rare', 'epic', 'legendary'] };
const MODS = { map: 'number' }; // xpPct, goldPct, critPct, speedPct, armorPct, hpPct, dmgPct, regenPct, resistPct, healPct, dodgePct, str…
const EFFECT = { object: { type: { enum: ['dot', 'hot', 'stun', 'slow', 'shield', 'buff', 'drain'] }, 'value?': 'number', 'scale?': 'number', 'dur?': 'number', 'stat?': 'string', 'chance?': 'number' } };
const LOOT = { array: { object: { item: { ref: 'items' }, chance: 'number' } } };
const XY = { object: { x: 'number', y: 'number' } };

const SCHEMAS = {
  races: { id: 'string', name: 'string', 'description?': 'string', stats: STAT, ability: { object: { name: 'string', description: 'string', mods: MODS } }, 'skin?': 'string' },
  classes: {
    id: 'string', name: 'string', role: { enum: ['tank', 'dps', 'healer'] }, resource: { enum: ['mana', 'energy', 'rage'] }, primary: { enum: ['str', 'agi', 'int'] },
    attack: { enum: ['melee', 'ranged'] }, weaponType: 'string', 'color?': 'string', 'description?': 'string', base: STAT, growth: STAT,
    skills: { array: { object: { skill: { ref: 'skills' }, level: 'integer' } }, min: 1 },
    talents: { array: { object: { name: 'string', nodes: { array: { object: { id: 'string', name: 'string', description: 'string', max: 'integer', per: MODS } } } } } },
  },
  skills: {
    id: 'string', name: 'string', 'icon?': 'string', cost: 'number', cooldown: 'number', range: 'number', target: { enum: ['enemy', 'self', 'ally', 'allies', 'area', 'point'] },
    kind: { enum: ['damage', 'heal', 'buff'] }, school: { enum: ['physical', 'magic'] }, base: 'number', ratio: 'number', description: 'string',
    'radius?': 'number', 'weapon?': 'boolean', 'projectile?': 'boolean', 'dash?': 'boolean', 'execute?': 'boolean', 'alwaysCrit?': 'boolean', 'gain?': 'number', 'effects?': { array: EFFECT },
  },
  mobs: {
    id: 'string', name: 'string', level: 'integer', hp: 'number', dmg: 'number', armor: 'number', behavior: { enum: ['aggressive', 'passive', 'cowardly'] },
    shape: 'string', color: 'string', size: 'number', speed: 'number', attackRange: 'number', attackCooldown: 'number', school: { enum: ['physical', 'magic'] },
    xp: 'number', gold: { array: 'number', min: 2 }, loot: LOOT, 'abilities?': { array: EFFECT },
  },
  bosses: {
    id: 'string', name: 'string', level: 'integer', hp: 'number', dmg: 'number', armor: 'number', shape: 'string', color: 'string', size: 'number', speed: 'number',
    attackRange: 'number', attackCooldown: 'number', 'school?': { enum: ['physical', 'magic'] }, xp: 'number', gold: { array: 'number', min: 2 }, loot: LOOT,
    phases: { array: { object: { at: 'number', attacks: { array: 'string', min: 1 }, 'speedMul?': 'number', 'say?': 'string' } }, min: 1 },
    attacks: { map: { object: { type: { enum: ['circle', 'line', 'nova', 'summon'] }, name: 'string', cooldown: 'number', 'radius?': 'number', 'safeRadius?': 'number', 'width?': 'number', 'length?': 'number', 'telegraph?': 'number', 'dmg?': 'number', 'onTarget?': 'boolean', 'mob?': { ref: 'mobs' }, 'count?': 'integer' } } },
  },
  dungeons: {
    id: 'string', name: 'string', 'description?': 'string', level: 'integer', maxPlayers: 'integer', entrance: { object: { zone: { ref: 'zones' }, x: 'number', y: 'number' } },
    size: { object: { w: 'number', h: 'number' } }, theme: { object: { ground: 'string', ground2: 'string', wall: 'string' } }, boss: { ref: 'bosses' }, bossPos: XY,
    packs: { array: { object: { mob: { ref: 'mobs' }, count: 'integer', x: 'number', y: 'number' } } },
  },
  quests: {
    id: 'string', name: 'string', type: { enum: ['main', 'side', 'daily'] }, level: 'integer', giver: { ref: 'npcs' }, turnIn: { ref: 'npcs' }, text: 'string',
    objectives: { array: { object: { type: { enum: ['kill', 'collect', 'deliver', 'explore', 'talk', 'dungeon'] }, target: 'string', count: 'integer', 'npc?': { ref: 'npcs' } } }, min: 1 },
    rewards: { object: { 'xp?': 'number', 'gold?': 'number', 'items?': { array: { ref: 'items' } } } }, 'requires?': { array: { ref: 'quests' } }, 'onAccept?': { object: { 'items?': { array: { ref: 'items' } } } },
  },
  items: {
    id: 'string', name: 'string', type: { enum: ['weapon', 'armor', 'consumable', 'material', 'quest'] }, rarity: RARITY, level: 'integer', price: 'number',
    'slot?': { enum: ['weapon', 'head', 'chest', 'legs', 'feet', 'hands', 'ring', 'neck'] }, 'weaponType?': 'string', 'classes?': { array: { ref: 'classes' } },
    'stats?': STAT, 'use?': { object: { 'heal?': 'number', 'mana?': 'number' } }, 'stack?': 'integer',
  },
  zones: {
    id: 'string', name: 'string', 'description?': 'string', level: { array: 'integer', min: 2 }, rect: { object: { x: 'number', y: 'number', w: 'number', h: 'number' } }, safe: 'boolean',
    theme: { object: { ground: 'string', ground2: 'string', deco: 'string', density: 'number' } }, spawns: { array: { object: { mob: { ref: 'mobs' }, count: 'integer' } } },
    nodes: { array: { object: { item: { ref: 'items' }, count: 'integer' } } },
  },
  npcs: {
    id: 'string', name: 'string', zone: { ref: 'zones' }, x: 'number', y: 'number', role: { enum: ['quest', 'merchant'] }, color: 'string', greeting: 'string', 'shop?': { array: { ref: 'items' } },
  },
};

const show = v => JSON.stringify(v)?.slice(0, 40);
// Vérifie la forme d'une valeur ; les références sont notées pour être vérifiées une fois tout chargé
function check(v, spec, path, errs, refs) {
  if (typeof spec === 'string') {
    const ok = spec === 'integer' ? Number.isInteger(v) : spec === 'number' ? typeof v === 'number' && isFinite(v) : typeof v === spec;
    if (!ok) errs.push(`« ${path} » doit être ${{ string: 'un texte', number: 'un nombre', integer: 'un nombre entier', boolean: 'true ou false' }[spec]} (reçu ${show(v)})`);
    return;
  }
  if (spec.enum) { if (!spec.enum.includes(v)) errs.push(`« ${path} » doit être l’une de ces valeurs : ${spec.enum.join(', ')} (reçu ${show(v)})`); return; }
  if (spec.ref) { if (typeof v !== 'string') errs.push(`« ${path} » doit être l’identifiant d’un élément de /content/${spec.ref}`); else refs.push({ dir: spec.ref, id: v, path }); return; }
  if (spec.array) {
    if (!Array.isArray(v)) { errs.push(`« ${path} » doit être une liste [ … ]`); return; }
    if (spec.min && v.length < spec.min) errs.push(`« ${path} » doit contenir au moins ${spec.min} élément(s)`);
    v.forEach((x, i) => check(x, spec.array, `${path}[${i}]`, errs, refs)); return;
  }
  if (spec.map) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) { errs.push(`« ${path} » doit être un objet { … }`); return; }
    for (const [k, x] of Object.entries(v)) check(x, spec.map, `${path}.${k}`, errs, refs); return;
  }
  if (spec.object) return checkObject(v, spec.object, path, errs, refs);
}
function checkObject(v, fields, path, errs, refs) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) { errs.push(`« ${path || 'élément'} » doit être un objet { … }`); return; }
  const known = new Set();
  for (const [raw, spec] of Object.entries(fields)) {
    const opt = raw.endsWith('?'), k = opt ? raw.slice(0, -1) : raw; known.add(k);
    const p = path ? `${path}.${k}` : k;
    if (v[k] === undefined) { if (!opt) errs.push(`champ obligatoire manquant : « ${p} »`); continue; }
    check(v[k], spec, p, errs, refs);
  }
  for (const k of Object.keys(v)) if (!known.has(k)) errs.push(`champ inconnu « ${path ? path + '.' : ''}${k} » (faute de frappe ?)`);
}
function validate(dir, entry) { const errs = [], refs = []; checkObject(entry, SCHEMAS[dir], '', errs, refs); return { errs, refs }; }
module.exports = { SCHEMAS, validate };
