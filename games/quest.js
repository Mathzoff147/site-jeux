// =====================================================================
//  FANTASY QUEST — règles (serveur)
//  Mini-MMORPG en coopération : 4 classes, compétences, niveaux,
//  monstres par zones, donjon, dragon, quêtes, boutique, butin.
// =====================================================================
const U = require('./lib/util');
const W = 6000, H = 5700, TICK = 20, DY = 3150; // DY : début du donjon (sous la carte)

const CLASSES = {
  guerrier: { name: 'Guerrier', icon: '🛡️', hp: 160, mp: 40, atk: 18, def: 8, speed: 200, range: 70, rate: 0.55, kind: 'melee',
    q: { name: 'Tourbillon', mp: 15, cd: 6, desc: 'Frappe tous les ennemis autour' }, e: { name: 'Charge', mp: 10, cd: 5, desc: 'Fonce et étourdit' } },
  mage: { name: 'Mage', icon: '🔮', hp: 95, mp: 140, atk: 24, def: 3, speed: 195, range: 520, rate: 0.6, kind: 'fireball',
    q: { name: 'Nova de givre', mp: 35, cd: 8, desc: 'Gèle les ennemis proches' }, e: { name: 'Téléportation', mp: 20, cd: 6, desc: 'Se téléporte vers la souris' } },
  archer: { name: 'Archère', icon: '🏹', hp: 115, mp: 70, atk: 16, def: 5, speed: 225, range: 620, rate: 0.42, kind: 'arrow',
    q: { name: 'Pluie de flèches', mp: 30, cd: 7, desc: 'Une volée de flèches en éventail' }, e: { name: 'Roulade', mp: 10, cd: 3, desc: 'Esquive rapide' } },
  clerc: { name: 'Clerc', icon: '✨', hp: 120, mp: 120, atk: 14, def: 6, speed: 205, range: 460, rate: 0.6, kind: 'holy',
    q: { name: 'Soin de groupe', mp: 40, cd: 8, desc: 'Soigne les alliés proches' }, e: { name: 'Bouclier sacré', mp: 25, cd: 12, desc: 'Réduit les dégâts reçus de 60 % (5 s)' } },
};
const MONSTERS = {
  slime:    { name: 'Gluant', hp: 40, atk: 6, def: 0, speed: 90, r: 16, xp: 8, gold: [1, 4], aggro: 220, lvl: 1 },
  loup:     { name: 'Loup', hp: 70, atk: 10, def: 2, speed: 170, r: 17, xp: 16, gold: [2, 6], aggro: 300, lvl: 2 },
  gobelin:  { name: 'Gobelin', hp: 110, atk: 14, def: 4, speed: 150, r: 16, xp: 28, gold: [5, 12], aggro: 320, lvl: 4 },
  archerG:  { name: 'Gobelin archer', hp: 80, atk: 12, def: 2, speed: 130, r: 15, xp: 30, gold: [5, 12], aggro: 420, lvl: 4, ranged: 380 },
  squelette:{ name: 'Squelette', hp: 180, atk: 20, def: 8, speed: 140, r: 17, xp: 50, gold: [8, 20], aggro: 340, lvl: 6 },
  orc:      { name: 'Orc', hp: 320, atk: 28, def: 12, speed: 125, r: 22, xp: 80, gold: [15, 30], aggro: 340, lvl: 8 },
  sorcier:  { name: 'Liche', hp: 220, atk: 26, def: 6, speed: 110, r: 18, xp: 90, gold: [20, 40], aggro: 460, lvl: 9, ranged: 400 },
  dragon:   { name: 'Dragon Ancien', hp: 6000, atk: 45, def: 18, speed: 110, r: 64, xp: 1500, gold: [400, 600], aggro: 600, lvl: 12, boss: true, pos: [3500, 500], power: 'fire', icon: '🐉' },
  loupGlace:{ name: 'Loup des glaces', hp: 260, atk: 30, def: 10, speed: 180, r: 18, xp: 110, gold: [15, 30], aggro: 340, lvl: 13 },
  yeti:     { name: 'Yéti', hp: 520, atk: 40, def: 14, speed: 120, r: 26, xp: 170, gold: [25, 45], aggro: 340, lvl: 14 },
  golem:    { name: 'Golem de glace', hp: 900, atk: 48, def: 24, speed: 80, r: 30, xp: 240, gold: [40, 70], aggro: 300, lvl: 15 },
  reine:    { name: 'Reine des Glaces', hp: 9000, atk: 55, def: 22, speed: 120, r: 46, xp: 2600, gold: [700, 900], aggro: 650, lvl: 16, boss: true, pos: [5150, 650], power: 'ice', icon: '❄️' },
  scorpion: { name: 'Scorpion géant', hp: 380, atk: 38, def: 16, speed: 160, r: 22, xp: 150, gold: [20, 40], aggro: 320, lvl: 15 },
  momie:    { name: 'Momie', hp: 640, atk: 44, def: 12, speed: 100, r: 20, xp: 200, gold: [30, 55], aggro: 330, lvl: 16 },
  djinn:    { name: 'Djinn', hp: 480, atk: 46, def: 8, speed: 140, r: 20, xp: 230, gold: [35, 60], aggro: 480, lvl: 17, ranged: 420 },
  ombre:    { name: 'Seigneur des Ombres', hp: 7000, atk: 50, def: 20, speed: 115, r: 44, xp: 3000, gold: [800, 1000], aggro: 750, lvl: 14, boss: true, pos: [5250, 3720], power: 'shadow', icon: '👁️', dungeon: true },
  titan:    { name: 'Titan du Chaos', hp: 26000, atk: 66, def: 26, speed: 105, r: 70, xp: 7000, gold: [2500, 3200], aggro: 1600, lvl: 20, boss: true, pos: [3600, 5030], power: 'chaos', icon: '🗿', raid: true },
  cristal:  { name: 'Cristal du Chaos', hp: 1400, atk: 0, def: 10, speed: 0, r: 26, xp: 120, gold: [20, 40], aggro: 0, lvl: 20, static: true },
  pharaon:  { name: 'Pharaon Maudit', hp: 12000, atk: 62, def: 26, speed: 115, r: 48, xp: 3500, gold: [1000, 1300], aggro: 650, lvl: 18, boss: true, pos: [5150, 2300], power: 'sand', icon: '👑' },
};
// Zones : rectangle, monstres, nombre
const ZONES = [
  { name: 'Village de Clairval', x: 200, y: 1100, w: 900, h: 800, safe: true, color: 'village' },
  { name: 'Bois des Lucioles', x: 1100, y: 900, w: 1000, h: 1200, mobs: [['slime', 8], ['loup', 6]], color: 'forest' },
  { name: 'Plaines Dorées', x: 1100, y: 100, w: 1700, h: 800, mobs: [['loup', 4], ['gobelin', 8], ['archerG', 5]], color: 'plains' },
  { name: 'Marais Brumeux', x: 1100, y: 2100, w: 1700, h: 800, mobs: [['slime', 6], ['gobelin', 4], ['squelette', 6]], color: 'swamp' },
  { name: 'Crypte Oubliée', x: 2900, y: 1700, w: 1200, h: 1200, mobs: [['squelette', 8], ['orc', 5], ['sorcier', 4]], color: 'dungeon' },
  { name: 'Antre du Dragon', x: 2900, y: 100, w: 1200, h: 1500, mobs: [['orc', 4], ['sorcier', 3], ['dragon', 1]], color: 'lava' },
  { name: 'Pics Gelés', x: 4300, y: 100, w: 1600, h: 1350, mobs: [['loupGlace', 7], ['yeti', 5], ['golem', 3], ['reine', 1]], color: 'snow' },
  { name: 'Désert Ardent', x: 4300, y: 1550, w: 1600, h: 1350, mobs: [['scorpion', 7], ['momie', 5], ['djinn', 4], ['pharaon', 1]], color: 'desert' },
  { name: 'Donjon des Ombres', x: 200, y: DY, w: 5600, h: 1150, color: 'dungeon', dungeon: true },
  { name: 'Arène du Chaos', x: 1800, y: 4450, w: 2400, h: 1150, color: 'lava', raid: true },
];
const QUESTS = [
  { id: 'q1', text: 'Éliminer 6 Gluants', target: 'slime', n: 6, xp: 60, gold: 30 },
  { id: 'q2', text: 'Chasser 6 Loups', target: 'loup', n: 6, xp: 120, gold: 50 },
  { id: 'q3', text: 'Repousser 8 Gobelins', target: ['gobelin', 'archerG'], n: 8, xp: 260, gold: 90 },
  { id: 'q4', text: 'Détruire 8 Squelettes', target: 'squelette', n: 8, xp: 450, gold: 150 },
  { id: 'q5', text: 'Vaincre 5 Orcs', target: 'orc', n: 5, xp: 650, gold: 220 },
  { id: 'q6', text: 'Terrasser le Dragon Ancien', target: 'dragon', n: 1, xp: 2000, gold: 1000 },
  { id: 'q7', text: 'Chasser 6 Loups des glaces (Pics Gelés)', target: 'loupGlace', n: 6, xp: 900, gold: 300 },
  { id: 'q8', text: 'Abattre 5 Yétis ou Golems', target: ['yeti', 'golem'], n: 5, xp: 1300, gold: 400 },
  { id: 'q9', text: 'Briser la Reine des Glaces', target: 'reine', n: 1, xp: 3000, gold: 1200 },
  { id: 'q10', text: 'Purifier 10 créatures du Désert Ardent', target: ['scorpion', 'momie', 'djinn'], n: 10, xp: 2200, gold: 600 },
  { id: 'q11', text: 'Renverser le Pharaon Maudit', target: 'pharaon', n: 1, xp: 5000, gold: 2000 },
];
const SHOP = {
  potion:  { name: 'Potion de vie', icon: '🧪', price: 15, desc: '+60 % PV (touche 1)' },
  ether:   { name: 'Potion de mana', icon: '💧', price: 15, desc: '+60 % PM (touche 2)' },
  arme:    { name: 'Améliorer l’arme', icon: '⚔️', base: 60, desc: '+5 attaque', max: 8 },
  armure:  { name: 'Améliorer l’armure', icon: '🛡️', base: 60, desc: '+4 défense, +15 PV', max: 8 },
};
const xpFor = lvl => Math.round(60 * Math.pow(lvl, 1.6));
SHOP.monture = { name: 'Cheval de selle', icon: '🐎', price: 400, desc: 'Touche M : +60 % de vitesse (à pied pour combattre)', once: true };
SHOP.reset = { name: 'Oubli des talents', icon: '🔄', price: 0, desc: 'Récupère tous vos points de talent (30 or par niveau)', respec: true };

// ---------------- Butin à raretés ----------------
const RARITY = [{ n: 'Commun', c: '#d6d3d1', m: 1 }, { n: 'Peu commun', c: '#4ade80', m: 1.35 }, { n: 'Rare', c: '#60a5fa', m: 1.75 }, { n: 'Épique', c: '#c084fc', m: 2.3 }, { n: 'Légendaire', c: '#fb923c', m: 3.1 }];
const BASES = { arme: { guerrier: ['Épée', 'Hache', 'Masse', 'Espadon'], mage: ['Bâton', 'Sceptre', 'Grimoire', 'Orbe'], archer: ['Arc', 'Arbalète', 'Arc long', 'Arc court'], clerc: ['Marteau', 'Crosse', 'Relique', 'Fléau'] }, armure: ['Plastron', 'Cotte de mailles', 'Tunique', 'Armure', 'Cuirasse'], bijou: ['Anneau', 'Amulette', 'Talisman', 'Broche'] };
const SUFFIX = ['du Loup', 'de l’Aube', 'des Ombres', 'du Phénix', 'des Anciens', 'de la Tempête', 'du Dragon', 'de Givre', 'des Sables', 'du Héros', 'de la Lune', 'du Roi'];
function makeItem(s, cls, lvl, minRar = 0, slotF) {
  const x = Math.random();
  const r = Math.max(minRar, x < 0.5 ? 0 : x < 0.78 ? 1 : x < 0.93 ? 2 : x < 0.985 ? 3 : 4), R = RARITY[r], L = Math.max(1, Math.round(lvl));
  const slot = slotF || U.pick(['arme', 'armure', 'bijou']), it = { id: s.nid++, slot, rar: r, lvl: L };
  if (slot === 'arme') { it.atk = Math.round((3 + L * 1.6) * R.m); if (r >= 2) it.crit = r * 2; it.name = U.pick(BASES.arme[cls]); }
  if (slot === 'armure') { it.def = Math.round((2 + L * 1.1) * R.m); it.hp = Math.round((10 + L * 6) * R.m); it.name = U.pick(BASES.armure); }
  if (slot === 'bijou') { it.mp = Math.round((8 + L * 4) * R.m); it.crit = 1 + Math.round(r * 1.5); if (r >= 1) it.atk = Math.max(1, Math.round(L * 0.6 * R.m)); it.name = U.pick(BASES.bijou); }
  it.base = it.name; if (r >= 1) it.name += ' ' + U.pick(SUFFIX);
  it.value = Math.round((10 + L * 6) * (1 + r * r));
  return it;
}
function giveItem(s, h, it, ctx) {
  if (h.inv.length >= 24) { h.gold += it.value; ctx.emit({ type: 'loot', kind: 'sold', name: it.name, n: it.value }, h.id); return; }
  h.inv.push(it); ctx.emit({ type: 'item', id: h.id, name: it.name, rar: it.rar, x: Math.round(h.x), y: Math.round(h.y) }, h.id);
  if (it.rar >= 3) ctx.emit({ type: 'info', text: `✨ ${h.name} obtient ${it.name} (${RARITY[it.rar].n}) !` });
}
// ---------------- Talents ----------------
const TALENTS = {
  common: { force: { name: 'Force', icon: '💪', desc: '+6 % d’attaque par rang', max: 5 }, vigueur: { name: 'Vigueur', icon: '❤️', desc: '+8 % de PV par rang', max: 5 },
    esprit: { name: 'Esprit', icon: '💧', desc: '+10 % de PM et de régénération par rang', max: 3 }, agilite: { name: 'Agilité', icon: '💨', desc: '+4 % de vitesse et +2 % de critique par rang', max: 3 } },
  guerrier: { berserk: { name: 'Berserker', icon: '😡', desc: '+12 % de dégâts par rang quand vous êtes sous 50 % de PV', max: 3 }, ecorce: { name: 'Peau de fer', icon: '🪨', desc: '−6 % de dégâts reçus par rang', max: 3 } },
  mage: { pyro: { name: 'Pyromancie', icon: '🔥', desc: 'Boules de feu : +25 % de rayon et +10 % de dégâts par rang', max: 3 }, glace: { name: 'Cœur de glace', icon: '❄️', desc: 'Nova de givre : +1 s de gel et +20 % de dégâts par rang', max: 3 } },
  archer: { precision: { name: 'Précision', icon: '🎯', desc: '+4 % de critique et +10 % de dégâts critiques par rang', max: 3 }, multishot: { name: 'Tir multiple', icon: '🏹', desc: '+2 flèches à la Pluie de flèches par rang', max: 3 } },
  clerc: { benediction: { name: 'Bénédiction', icon: '🙏', desc: '+20 % de soins par rang', max: 3 }, lumiere: { name: 'Lumière sacrée', icon: '☀️', desc: '+10 % de dégâts et vol de vie de 2 % par rang', max: 3 } },
};
const talentsOf = cls => ({ ...TALENTS.common, ...TALENTS[cls] });
const tr = (h, k) => h.talents?.[k] || 0;
const tpLeft = h => h.lvl - 1 - Object.values(h.talents || {}).reduce((a, b) => a + b, 0);
// ---------------- Pierres de téléportation ----------------
const STONES = [
  { id: 'village', name: 'Clairval', x: 760, y: 1330 }, { id: 'bois', name: 'Bois des Lucioles', x: 1600, y: 1480 }, { id: 'plaines', name: 'Plaines Dorées', x: 1950, y: 500 },
  { id: 'marais', name: 'Marais Brumeux', x: 1950, y: 2480 }, { id: 'crypte', name: 'Crypte Oubliée', x: 3500, y: 2300 }, { id: 'antre', name: 'Antre du Dragon', x: 3250, y: 1250 },
  { id: 'pics', name: 'Pics Gelés', x: 4650, y: 760 }, { id: 'desert', name: 'Désert Ardent', x: 4650, y: 2350 },
];

function makeWorld() {
  const obs = [], deco = [];
  // arbres de la forêt (obstacles), rochers, ruines
  const add = (o) => { if (!obs.some(p => U.dist(p.x + p.w / 2, p.y + p.h / 2, o.x + o.w / 2, o.y + o.h / 2) < 90)) obs.push(o); };
  for (let k = 0; k < 140; k++) add({ x: U.rand(1150, 2050), y: U.rand(950, 2050), w: 46, h: 46, kind: 'tree' });
  for (let k = 0; k < 30; k++) add({ x: U.rand(1150, 2750), y: U.rand(150, 850), w: 50, h: 40, kind: 'rock' });
  for (let k = 0; k < 40; k++) add({ x: U.rand(1150, 2750), y: U.rand(2150, 2850), w: 44, h: 44, kind: 'deadtree' });
  for (let k = 0; k < 26; k++) add({ x: U.rand(2950, 4050), y: U.rand(1750, 2850), w: U.rand(50, 110), h: U.rand(40, 90), kind: 'ruin' });
  for (let k = 0; k < 20; k++) add({ x: U.rand(2950, 4050), y: U.rand(150, 1500), w: 60, h: 50, kind: 'lavarock' });
  // maisons du village
  for (const [x, y] of [[300, 1200], [600, 1200], [300, 1650], [800, 1650], [850, 1250]]) obs.push({ x, y, w: 150, h: 120, kind: 'house' });
  // murs entre zones (passages laissés)
  obs.push({ x: 2850, y: 0, w: 50, h: 700 }, { x: 2850, y: 900, w: 50, h: 1050 }, { x: 2850, y: 2150, w: 50, h: 850 });
  obs.push({ x: 4180, y: 0, w: 50, h: 650 }, { x: 4180, y: 850, w: 50, h: 1400 }, { x: 4180, y: 2450, w: 50, h: 550 });
  for (let k = 0; k < 70; k++) add({ x: U.rand(4350, 5850), y: U.rand(150, 1400), w: 44, h: 44, kind: Math.random() < 0.7 ? 'pine' : 'icerock' });
  for (let k = 0; k < 45; k++) add({ x: U.rand(4350, 5850), y: U.rand(1600, 2850), w: 40, h: 40, kind: Math.random() < 0.6 ? 'cactus' : 'sandrock' });
  for (const [x, y] of [[4550, 1750], [5600, 2650]]) obs.push({ x, y, w: 160, h: 130, kind: 'pyramid' });
  // falaise qui sépare la surface du donjon souterrain
  obs.push({ x: 0, y: 2960, w: W, h: DY - 2960 - 10, kind: 'cliff' });
  // donjon : 5 salles séparées par des portes (les portes sont dans s.doors)
  obs.push({ x: 0, y: DY - 10, w: 200, h: 1160, kind: 'cliff' }, { x: 5800, y: DY - 10, w: 200, h: 1160, kind: 'cliff' }, { x: 0, y: DY + 1150, w: W, h: 100, kind: 'cliff' });
  for (let k = 1; k < 5; k++) { const X = 200 + k * 1120; obs.push({ x: X - 25, y: DY, w: 50, h: 450, kind: 'dwall' }, { x: X - 25, y: DY + 650, w: 50, h: 500, kind: 'dwall' }); }
  for (let k = 0; k < 5; k++) for (const [dx, dy] of [[300, 250], [800, 250], [300, 900], [800, 900]]) obs.push({ x: 200 + k * 1120 + dx, y: DY + dy, w: 60, h: 60, kind: 'ruin' });
  // arène du raid (sous le donjon)
  obs.push({ x: 0, y: 4400, w: 1800, h: 1300, kind: 'cliff' }, { x: 4200, y: 4400, w: 1800, h: 1300, kind: 'cliff' }, { x: 1800, y: 5600, w: 2400, h: 100, kind: 'cliff' });
  for (const [x, y] of [[2500, 4700], [3500, 4700], [2500, 5300], [3500, 5300]]) obs.push({ x, y, w: 70, h: 70, kind: 'lavarock' });
  obs.forEach(o => { if (!o.kind) o.kind = 'wall'; });
  // décor non bloquant
  for (let k = 0; k < 400; k++) { const z = U.pick(ZONES); deco.push({ x: U.rand(z.x, z.x + z.w), y: U.rand(z.y, z.y + z.h), kind: z.color, r: U.rand(4, 14) }); }
  const npcs = [
    { id: 'shop', name: 'Marchande Rose', x: 520, y: 1480, icon: '🧙‍♀️', role: 'shop' },
    { id: 'quest', name: 'Capitaine Aldric', x: 760, y: 1480, icon: '💂', role: 'quest' },
    { id: 'well', name: 'Fontaine de vie', x: 640, y: 1560, icon: '⛲', role: 'heal' },
    { id: 'portal', name: 'Portail du Donjon', x: 420, y: 1400, icon: '🌀', role: 'portal' },
    { id: 'exit', name: 'Sortie du donjon', x: 5650, y: DY + 900, icon: '🚪', role: 'exit' },
    { id: 'entry', name: 'Retour au village', x: 300, y: DY + 900, icon: '🚪', role: 'exit' },
    { id: 'craft', name: 'Atelier de Brand', x: 980, y: 1560, icon: '⚒️', role: 'craft' },
    { id: 'pets', name: 'Dresseuse Lila', x: 260, y: 1520, icon: '🧝‍♀️', role: 'pets' },
    { id: 'ah', name: 'Hôtel des ventes', x: 560, y: 1800, icon: '🏛️', role: 'ah' },
    { id: 'home', name: 'Quartier résidentiel', x: 720, y: 1800, icon: '🏡', role: 'home' },
    { id: 'raid', name: 'Autel du Chaos (raid)', x: 1020, y: 1160, icon: '🔮', role: 'raid' },
    { id: 'rexit', name: 'Retour au village', x: 1950, y: 5450, icon: '🚪', role: 'exit' },
    ...STONES.map(t => ({ id: 'tp_' + t.id, name: 'Pierre de ' + t.name, x: t.x, y: t.y, icon: '🗿', role: 'tp', stone: t.id })),
  ];
  return { obs: obs.filter(o => !npcs.some(n => U.circleRect({ x: n.x, y: n.y, r: 50 }, o))), deco, npcs };
}

function spawnMob(s, type, zone) {
  const M = MONSTERS[type];
  let x, y;
  for (let k = 0; k < 30; k++) { x = U.rand(zone.x + 60, zone.x + zone.w - 60); y = U.rand(zone.y + 60, zone.y + zone.h - 60); if (!s.world.obs.some(o => U.circleRect({ x, y, r: M.r + 6 }, o))) break; }
  if (M.boss) { [x, y] = M.pos; }
  const hp = Math.round(M.hp * s.diff * (M.boss ? (0.6 + 0.4 * Math.max(1, s.players.length)) * s.bossMul : 1));
  s.mobs.push({ id: s.nid++, type, x, y, hx: x, hy: y, r: M.r, hp, maxHp: hp, a: 0, target: null, atkT: 0, stun: 0, frozen: 0, zone: zone.name, sp1: 4, sp2: 9, phase: 0 });
}

function newHero(p, cls, s) {
  const C = CLASSES[cls];
  const h = { id: p.id, name: p.name, color: p.color, cls, x: 640 + U.rand(-60, 60), y: 1620 + U.rand(-30, 30), r: 16, a: 0, lvl: 1, xp: 0, gold: 20, potions: 3, ethers: 2,
    weapon: 0, armor: 0, hp: 0, mp: 0, input: {}, atkT: 0, cdQ: 0, cdE: 0, shield: 0, dead: 0, quest: 0, qprog: 0, kills: 0, dash: 0, deaths: 0,
    inv: [], equip: { arme: null, armure: null, bijou: null }, talents: {}, hasMount: false, mounted: false, tps: ['village'], crit: 0.1, speedMul: 1, mats: {}, prof: {}, pets: [], pet: null, house: null, buffs: {} };
  for (let l = 1; l < s.startLvl; l++) levelUp(h, null, true);
  recalc(h); h.hp = h.maxHp; h.mp = h.maxMp;
  return h;
}
function recalc(h) {
  const C = CLASSES[h.cls], L = h.lvl - 1, gear = Object.values(h.equip || {}).filter(Boolean), sum = k => gear.reduce((a, it) => a + (it[k] || 0), 0);
  h.maxHp = Math.round((C.hp * (1 + L * 0.14) + h.armor * 15 + sum('hp')) * (1 + 0.08 * tr(h, 'vigueur')));
  h.maxMp = Math.round((C.mp * (1 + L * 0.08) + sum('mp')) * (1 + 0.1 * tr(h, 'esprit')));
  h.atk = Math.round((C.atk * (1 + L * 0.12) + h.weapon * 5 + sum('atk')) * (1 + 0.06 * tr(h, 'force')));
  h.def = Math.round(C.def + L * 1.2 + h.armor * 4 + sum('def'));
  h.crit = 0.08 + sum('crit') / 100 + 0.02 * tr(h, 'agilite') + 0.04 * tr(h, 'precision');
  h.speedMul = 1 + 0.04 * tr(h, 'agilite');
  // ensembles, élixirs, mobilier
  const sc = {}; for (const it of gear) if (it.set) sc[it.set] = (sc[it.set] || 0) + 1;
  const B = { hp: 0, mp: 0, atk: 0, crit: 0, dr: 0, spd: 0, leech: 0 };
  for (const [k, n] of Object.entries(sc)) { const S = SETS[k]; if (!S) continue; if (n >= 2) for (const [a, v] of Object.entries(S.b2)) B[a] += v; if (n >= 3) for (const [a, v] of Object.entries(S.b3)) B[a] += v; }
  if (h.buffs?.force > 0) B.atk += 0.2; if (h.buffs?.pierre > 0) B.dr += 0.2; if (hasF(h, 'autel')) B.mp += 0.1;
  h.maxHp = Math.round(h.maxHp * (1 + B.hp)); h.maxMp = Math.round(h.maxMp * (1 + B.mp)); h.atk = Math.round(h.atk * (1 + B.atk));
  h.crit += B.crit; h.speedMul *= 1 + B.spd; h.dr = B.dr; h.leech = B.leech; h.sets = sc;
  if (h.hp > h.maxHp) h.hp = h.maxHp; if (h.mp > h.maxMp) h.mp = h.maxMp;
}
const SAVE_KEYS = ['cls', 'lvl', 'xp', 'gold', 'potions', 'ethers', 'weapon', 'armor', 'quest', 'qprog', 'kills', 'deaths', 'inv', 'equip', 'talents', 'hasMount', 'tps', 'mats', 'prof', 'pets', 'pet', 'house'];
function heroSave(h) { const o = { v: 2 }; for (const k of SAVE_KEYS) o[k] = h[k]; return o; }
function levelUp(h, ctx, silent) { h.lvl++; recalc(h); h.hp = h.maxHp; h.mp = h.maxMp; if (!silent && ctx) ctx.emit({ type: 'level', id: h.id, lvl: h.lvl, x: h.x, y: h.y }); }
function giveXp(s, h, xp, ctx) { h.xp += Math.round(xp * s.xpMul * (1 + (hasF(h, 'lit') ? 0.1 : 0) + (PETS[h.pet]?.xp || 0) + (h.buffs?.sagesse > 0 ? 0.3 : 0))); while (h.xp >= xpFor(h.lvl)) { h.xp -= xpFor(h.lvl); levelUp(h, ctx); } }

function damageMob(s, m, dmg, h, ctx, extra = {}) {
  if (m.hp <= 0) return;
  const M = MONSTERS[m.type];
  if (m.shielded) { if (Math.random() < 0.3) ctx.emit({ type: 'dmg', x: Math.round(m.x), y: Math.round(m.y - m.r), n: 'Bouclier', crit: false }); return; }
  if (h && M.boss && hasF(h, 'trophees')) dmg *= 1.08;
  const crit = Math.random() < (h?.crit ?? 0.1);
  if (h) { if (h.hp < h.maxHp / 2) dmg *= 1 + 0.12 * tr(h, 'berserk'); if (extra.kind === 'holy') dmg *= 1 + 0.1 * tr(h, 'lumiere'); }
  const d = Math.max(1, Math.round((dmg * (crit ? 1.8 + 0.1 * tr(h, 'precision') : 1)) * U.rand(0.9, 1.1) - M.def * 0.5 * (m.defMul || 1)));
  if (h && tr(h, 'lumiere') && extra.kind === 'holy') h.hp = Math.min(h.maxHp, h.hp + d * 0.02 * tr(h, 'lumiere'));
  m.hp -= d; m.target = m.target || h?.id;
  if (h?.leech) h.hp = Math.min(h.maxHp, h.hp + d * h.leech);
  if (extra.stun) m.stun = Math.max(m.stun, extra.stun);
  if (extra.freeze) m.frozen = Math.max(m.frozen, extra.freeze);
  ctx.emit({ type: 'dmg', x: Math.round(m.x), y: Math.round(m.y - m.r), n: d, crit });
  if (m.hp <= 0) {
    const gold = U.randInt(...M.gold);
    // xp partagée avec le groupe proche
    const near = s.players.filter(p => !p.dead && U.dist(p.x, p.y, m.x, m.y) < 700);
    for (const p of near.length ? near : (h ? [h] : [])) {
      giveXp(s, p, M.xp * (m.xpMul || 1) * nightMul(s, 'xp') / Math.sqrt(Math.max(1, near.length)), ctx);
      const q = QUESTS[p.quest];
      if (q && (Array.isArray(q.target) ? q.target.includes(m.type) : q.target === m.type)) { p.qprog++; if (p.qprog >= q.n) { giveXp(s, p, q.xp, ctx); p.gold += q.gold; ctx.emit({ type: 'questDone', id: p.id, text: q.text, xp: q.xp, gold: q.gold }, p.id); p.quest++; p.qprog = 0; } }
    }
    if (h) { h.gold += gold; h.kills++; }
    if (Math.random() < 0.12 || M.boss) s.drops.push({ id: s.nid++, x: m.x + U.rand(-20, 20), y: m.y + U.rand(-20, 20), kind: Math.random() < 0.6 ? 'potion' : 'ether', t: 40 });
    // équipement : 9 % des monstres, toujours pour les boss (rare minimum)
    const nItems = M.boss ? 3 : Math.random() < 0.09 + (m.dungeon ? 0.1 : 0) ? 1 : 0;
    for (let k = 0; k < nItems; k++) s.drops.push({ id: s.nid++, x: m.x + U.rand(-50, 50), y: m.y + U.rand(-50, 50), kind: 'item', lvl: M.lvl + (m.lvlUp || 0), minRar: M.boss ? 2 : m.dungeon ? 1 : 0, t: 90, set: k === 0 && BOSS_SET[m.type] && m.type !== 'titan' && Math.random() < 0.6 ? BOSS_SET[m.type] : undefined });
    if (m.type === 'dragon' && Math.random() < 0.3) s.drops.push({ id: s.nid++, x: m.x, y: m.y + 40, kind: 'egg', pet: 'dragonnet', t: 120 });
    ctx.emit({ type: 'mobDie', x: Math.round(m.x), y: Math.round(m.y), t: m.type, gold, by: h?.id });
    if (M.boss) { s.bossKills++; ctx.emit({ type: 'boss', name: M.name }); }
    m.respawn = M.boss ? 180 : U.rand(15, 30);
    if (m.dungeon || m.invasion) m.summoned = true; // ne réapparaissent pas
  }
}
function damageHero(s, h, dmg, ctx, from) {
  if (h.dead || h.safe) return;
  const d = Math.max(1, Math.round((dmg * s.diff * nightMul(s, 'atk') * U.rand(0.9, 1.1) - h.def * 0.6) * (h.shield > 0 ? 0.4 : 1) * (1 - 0.06 * tr(h, 'ecorce')) * (1 - Math.min(0.5, h.dr || 0))));
  h.hp -= d; h.mounted = false;
  ctx.emit({ type: 'hurt', id: h.id, n: d, x: Math.round(h.x), y: Math.round(h.y - 20) });
  if (h.hp <= 0) { h.hp = 0; h.dead = 6; h.deaths++; const lost = Math.floor(h.gold * 0.1); h.gold -= lost; ctx.emit({ type: 'heroDie', id: h.id, name: h.name, x: h.x, y: h.y, lost }); }
}

const nightMul = (s, k) => { const n = nightOf(s); return k === 'xp' ? 1 + 0.25 * n : 1 + 0.2 * n; };
const nightOf = s => Math.max(0, Math.sin(s.time / 360 * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5 - 0.15) / 0.85;
function attack(s, h, ctx) {
  const C = CLASSES[h.cls];
  if (h.atkT > 0) return;
  h.mounted = false;
  h.atkT = C.rate;
  if (C.kind === 'melee') {
    for (const m of s.mobs) { if (m.hp <= 0) continue; const d = U.dist(h.x, h.y, m.x, m.y); if (d < C.range + m.r && Math.abs(U.angDiff(h.a, Math.atan2(m.y - h.y, m.x - h.x))) < 1.1) damageMob(s, m, h.atk, h, ctx); }
    if (s.pvp) for (const o of s.players) if (o !== h && !o.dead && U.dist(h.x, h.y, o.x, o.y) < C.range + 16) damageHero(s, o, h.atk * 0.5, ctx);
    ctx.emit({ type: 'swing', id: h.id, x: h.x, y: h.y, a: h.a });
  } else {
    const sp = C.kind === 'arrow' ? 900 : C.kind === 'holy' ? 650 : 560;
    s.shots.push({ id: s.nid++, x: h.x + Math.cos(h.a) * 20, y: h.y + Math.sin(h.a) * 20, vx: Math.cos(h.a) * sp, vy: Math.sin(h.a) * sp, life: C.range / sp, dmg: h.atk * (C.kind === 'fireball' ? 1 + 0.1 * tr(h, 'pyro') : 1), owner: h.id, kind: C.kind, aoe: C.kind === 'fireball' ? 55 * (1 + 0.25 * tr(h, 'pyro')) : 0 });
    ctx.emit({ type: 'cast', id: h.id, k: C.kind });
  }
}
function ability(s, h, which, ctx, tx, ty) {
  const C = CLASSES[h.cls], ab = C[which], cdKey = which === 'q' ? 'cdQ' : 'cdE';
  if (h[cdKey] > 0 || h.mp < ab.mp || h.dead) return;
  h.mp -= ab.mp; h[cdKey] = ab.cd; h.mounted = false;
  const near = r => s.mobs.filter(m => m.hp > 0 && U.dist(h.x, h.y, m.x, m.y) < r + m.r);
  const key = `${h.cls}_${which}`;
  if (key === 'guerrier_q') near(130).forEach(m => damageMob(s, m, h.atk * 1.8, h, ctx));
  if (key === 'guerrier_e') { h.dash = 0.25; h.dashA = h.a; h.dashSp = 900; h.chargeHit = true; }
  if (key === 'mage_q') near(200).forEach(m => damageMob(s, m, h.atk * 1.2 * (1 + 0.2 * tr(h, 'glace')), h, ctx, { freeze: 3 + tr(h, 'glace') }));
  if (key === 'mage_e') { const d = Math.min(320, U.dist(h.x, h.y, tx, ty)), a = Math.atan2(ty - h.y, tx - h.x); const nx = h.x + Math.cos(a) * d, ny = h.y + Math.sin(a) * d; if (!s.world.obs.some(o => U.circleRect({ x: nx, y: ny, r: 16 }, o))) { ctx.emit({ type: 'blink', x: h.x, y: h.y }); h.x = nx; h.y = ny; } }
  if (key === 'archer_q') for (let k = -4 - tr(h, 'multishot'); k <= 4 + tr(h, 'multishot'); k++) { const a = h.a + k * 0.09; s.shots.push({ id: s.nid++, x: h.x, y: h.y, vx: Math.cos(a) * 950, vy: Math.sin(a) * 950, life: 0.7, dmg: h.atk * 1.1, owner: h.id, kind: 'arrow', pierce: 2 }); }
  if (key === 'archer_e') { h.dash = 0.2; h.dashA = Math.atan2((h.input.d ? 1 : 0) - (h.input.u ? 1 : 0), (h.input.r ? 1 : 0) - (h.input.l ? 1 : 0)) || h.a; if (!h.input.u && !h.input.d && !h.input.l && !h.input.r) h.dashA = h.a + Math.PI; h.dashSp = 800; }
  if (key === 'clerc_q') for (const p of s.players) if (!p.dead && U.dist(h.x, h.y, p.x, p.y) < 260) { const heal = Math.round((p.maxHp * 0.35 + h.atk) * (1 + 0.2 * tr(h, 'benediction'))); p.hp = Math.min(p.maxHp, p.hp + heal); ctx.emit({ type: 'heal', x: Math.round(p.x), y: Math.round(p.y - 20), n: heal }); }
  if (key === 'clerc_e') for (const p of s.players) if (!p.dead && U.dist(h.x, h.y, p.x, p.y) < 260) p.shield = 5;
  ctx.emit({ type: 'ability', id: h.id, key, x: Math.round(h.x), y: Math.round(h.y), a: h.a });
}

// ---------------- Donjon des Ombres (instance du groupe) ----------------
const avgLvl = s => s.players.length ? s.players.reduce((a, h) => a + h.lvl, 0) / s.players.length : 1;
function scaledMob(s, type, x, y, flag) {
  spawnMob(s, type, ZONES[0]); const m = s.mobs[s.mobs.length - 1], M = MONSTERS[type];
  const up = Math.max(0, avgLvl(s) + 1 - M.lvl), k = 1 + up * 0.16;
  Object.assign(m, { x, y, hx: x, hy: y, hp: Math.round(m.hp * k), maxHp: Math.round(m.maxHp * k), atkMul: 1 + up * 0.09, xpMul: 1 + up * 0.12, lvlUp: Math.round(up), [flag]: true });
  return m;
}
function startDungeon(s, ctx) {
  s.dg = { active: true, cooldown: 0, idle: 0, done: false };
  s.mobs = s.mobs.filter(m => !m.dungeon);
  for (const d of s.doors) d.open = false;
  const ROOMS = [['slime', 'gobelin', 'archerG', 'gobelin', 'loup'], ['squelette', 'squelette', 'archerG', 'gobelin', 'loup', 'squelette'], ['orc', 'squelette', 'sorcier', 'squelette', 'orc', 'archerG'], ['golem', 'sorcier', 'orc', 'momie', 'sorcier', 'yeti', 'orc'], ['squelette', 'sorcier']];
  ROOMS.forEach((list, k) => list.forEach(t => { const m = scaledMob(s, t, 200 + k * 1120 + U.rand(200, 950), DY + U.rand(150, 1000), 'dungeon'); m.room = k; }));
  const b = scaledMob(s, 'ombre', 200 + 4 * 1120 + 700, DY + 570, 'dungeon'); b.room = 4;
  ctx.emit({ type: 'info', text: '🌀 Le Donjon des Ombres s’ouvre ! Nettoyez chaque salle pour ouvrir la porte suivante.' });
}
function dungeonTick(s, dt, ctx) {
  const D = s.dg;
  if (D.cooldown > 0) D.cooldown -= dt;
  if (!D.active) return;
  s.doors.forEach((d, k) => { if (!d.open && !s.mobs.some(m => m.dungeon && m.room === k && m.hp > 0)) { d.open = true; ctx.emit({ type: 'door', x: d.x + 25, y: d.y + 100, n: k + 1 }); } });
  if (!D.done && !s.mobs.some(m => m.dungeon && m.type === 'ombre' && m.hp > 0)) { D.done = true; s.drops.push({ id: s.nid++, x: 5450, y: DY + 600, kind: 'chest', t: 600 }); ctx.emit({ type: 'info', text: '🏆 Le Seigneur des Ombres est vaincu ! Ouvrez le coffre au trésor.' }); }
  const inside = s.players.some(h => !h.dead && h.y > DY - 50);
  D.idle = inside ? 0 : D.idle + dt;
  if (D.idle > 25) { s.mobs = s.mobs.filter(m => !m.dungeon); s.drops = s.drops.filter(d => d.kind !== 'chest'); D.active = false; D.cooldown = D.done ? 60 : 20; for (const d of s.doors) d.open = false; }
}
// ---------------- Invasion du village (événement mondial) ----------------
function invasionTick(s, dt, ctx) {
  const I = s.inv; if (!s.players.length) return;
  if (!I.active) {
    if (s.time < I.next) return;
    const L = avgLvl(s), pool = L < 4 ? ['gobelin', 'archerG', 'loup'] : L < 8 ? ['squelette', 'gobelin', 'archerG'] : L < 12 ? ['orc', 'squelette', 'sorcier'] : ['yeti', 'orc', 'momie', 'scorpion'];
    const n = 8 + s.players.length * 3;
    for (let k = 0; k < n; k++) { const m = scaledMob(s, U.pick(pool), 1180 + U.rand(0, 260), 1250 + U.rand(0, 520), 'invasion'); m.target = null; }
    I.active = true; I.until = s.time + 240; I.n = n;
    ctx.emit({ type: 'event', on: true, text: '⚔️ INVASION ! Des monstres attaquent les portes de Clairval !' });
    return;
  }
  const left = s.mobs.filter(m => m.invasion && m.hp > 0).length;
  if (!left || s.time > I.until) {
    I.active = false; I.next = s.time + U.rand(600, 840);
    s.mobs = s.mobs.filter(m => !m.invasion);
    if (!left) for (const h of s.players) if (!h.dead && U.dist(h.x, h.y, 900, 1500) < 1300) { const g = 80 + h.lvl * 25; h.gold += g; giveXp(s, h, 50 + h.lvl * 40, ctx); giveItem(s, h, makeItem(s, h.cls, h.lvl, 2), ctx); }
    ctx.emit({ type: 'event', on: false, text: left ? '😞 Les envahisseurs se sont repliés…' : '🎉 Clairval est sauvé ! Récompenses distribuées aux défenseurs.' });
  }
}

// ======== Métiers, artisanat, ensembles, familiers, maison, hôtel des ventes, raid ========
const MATS = { fer: { name: 'Minerai de fer', icon: '🪨' }, mithril: { name: 'Mithril', icon: '💠' }, cristal: { name: 'Cristal de givre', icon: '🔷' }, herbe: { name: 'Herbe médicinale', icon: '🌿' }, fleur: { name: 'Fleur de lune', icon: '🌸' }, lotus: { name: 'Lotus du désert', icon: '🪷' }, chaos: { name: 'Éclat du Chaos', icon: '🟣' } };
const NODES = [['Plaines Dorées', 'fer', 10], ['Bois des Lucioles', 'herbe', 12], ['Marais Brumeux', 'herbe', 7], ['Marais Brumeux', 'fleur', 5], ['Crypte Oubliée', 'fer', 5], ['Crypte Oubliée', 'mithril', 4], ['Antre du Dragon', 'mithril', 6], ['Pics Gelés', 'cristal', 8], ['Pics Gelés', 'mithril', 3], ['Désert Ardent', 'lotus', 8], ['Désert Ardent', 'fleur', 4]];
const ORE = new Set(['fer', 'mithril', 'cristal']);
const profLvl = xp => Math.min(10, 1 + Math.floor(Math.sqrt((xp || 0) / 12)));
const PROFS = { mine: '⛏️ Minage', herb: '🌿 Herboristerie', forge: '⚒️ Forge', alch: '⚗️ Alchimie' };
const RECIPES = {
  potions: { prof: 'alch', lvl: 1, name: 'Lot de 3 potions de vie', icon: '🧪', cost: { herbe: 3 }, xp: 6 },
  ethers: { prof: 'alch', lvl: 1, name: 'Lot de 3 potions de mana', icon: '💧', cost: { herbe: 2, fleur: 1 }, xp: 6 },
  force: { prof: 'alch', lvl: 2, name: 'Élixir de force (+20 % d’attaque, 3 min)', icon: '💪', cost: { fleur: 2, lotus: 1 }, xp: 12, buff: ['force', 180] },
  pierre: { prof: 'alch', lvl: 3, name: 'Élixir de pierre (−20 % de dégâts reçus, 3 min)', icon: '🗿', cost: { herbe: 2, cristal: 1 }, xp: 14, buff: ['pierre', 180] },
  sagesse: { prof: 'alch', lvl: 4, name: 'Élixir de sagesse (+30 % d’XP, 5 min)', icon: '📘', cost: { lotus: 2, fleur: 2 }, xp: 18, buff: ['sagesse', 300] },
  fer: { prof: 'forge', lvl: 1, name: 'Équipement forgé (peu commun ou mieux)', icon: '⚒️', cost: { fer: 6 }, xp: 8, item: 1 },
  gardien: { prof: 'forge', lvl: 2, name: 'Pièce d’ensemble « Gardien de Clairval »', icon: '🛡️', cost: { fer: 8, mithril: 2 }, xp: 14, set: 'gardien' },
  mith: { prof: 'forge', lvl: 3, name: 'Équipement en mithril (rare ou mieux)', icon: '💠', cost: { mithril: 5, fer: 3 }, xp: 16, item: 2 },
  givre: { prof: 'forge', lvl: 5, name: 'Pièce d’ensemble « Givre éternel »', icon: '❄️', cost: { cristal: 6, mithril: 4 }, xp: 22, set: 'givre' },
  titan: { prof: 'forge', lvl: 6, name: 'Pièce d’ensemble « Armure du Titan »', icon: '🗿', cost: { chaos: 3, mithril: 6 }, xp: 30, set: 'titan' },
  legende: { prof: 'forge', lvl: 7, name: 'Équipement légendaire', icon: '🔥', cost: { mithril: 10, cristal: 4, lotus: 4 }, xp: 35, item: 4 },
};
const SETS = {
  gardien: { name: 'Gardien de Clairval', suf: 'du Gardien', b2: { hp: 0.10 }, b3: { dr: 0.10 }, d2: '+10 % PV', d3: '−10 % de dégâts reçus' },
  givre: { name: 'Givre éternel', suf: 'de Givre éternel', b2: { mp: 0.15 }, b3: { spd: 0.10, crit: 0.04 }, d2: '+15 % PM', d3: '+10 % vitesse, +4 % critique' },
  dragon: { name: 'Écailles du Dragon', suf: 'du Dragon Ancien', b2: { atk: 0.10 }, b3: { crit: 0.08 }, d2: '+10 % attaque', d3: '+8 % critique' },
  pharaon: { name: 'Trésor du Pharaon', suf: 'du Pharaon', b2: { atk: 0.08, hp: 0.05 }, b3: { leech: 0.03 }, d2: '+8 % attaque, +5 % PV', d3: 'Vol de vie 3 %' },
  ombre: { name: 'Voile des Ombres', suf: 'des Ombres', b2: { crit: 0.06 }, b3: { atk: 0.15 }, d2: '+6 % critique', d3: '+15 % attaque' },
  titan: { name: 'Armure du Titan', suf: 'du Titan', b2: { hp: 0.15, atk: 0.05 }, b3: { atk: 0.12, dr: 0.12 }, d2: '+15 % PV, +5 % attaque', d3: '+12 % attaque, −12 % de dégâts reçus' },
};
const BOSS_SET = { dragon: 'dragon', reine: 'givre', pharaon: 'pharaon', ombre: 'ombre', titan: 'titan' };
const PETS = {
  chat: { name: 'Chat de gouttière', icon: '🐈', price: 300, atk: 0.22, desc: 'Griffe vos ennemis (22 % de votre attaque)' },
  hibou: { name: 'Hibou savant', icon: '🦉', price: 600, atk: 0.12, xp: 0.10, desc: '+10 % d’expérience et petites attaques' },
  fee: { name: 'Fée des bois', icon: '🧚', price: 900, heal: 0.012, desc: 'Soigne 1,2 % de PV par seconde (vous, et vos alliés proches à moitié)' },
  louveteau: { name: 'Louveteau', icon: '🐺', price: 1500, atk: 0.45, desc: 'Mord fort (45 % de votre attaque)' },
  dragonnet: { name: 'Dragonnet', icon: '🐲', egg: 'Dragon Ancien', atk: 0.55, aoe: true, desc: 'Crache du feu en zone' },
  phenix: { name: 'Phénix', icon: '🐦‍🔥', egg: 'Titan du Chaos (raid)', atk: 0.4, heal: 0.01, desc: 'Brûle vos ennemis et vous soigne' },
};
const FURN = {
  lit: { name: 'Lit douillet', icon: '🛏️', price: 300, desc: '+10 % d’expérience (bien reposé)' },
  jardin: { name: 'Jardin d’herbes', icon: '🌱', price: 400, desc: 'Produit 1 herbe toutes les 5 min, même hors ligne (20 max)' },
  coffre: { name: 'Grand coffre', icon: '🧰', price: 400, desc: 'Coffre de la maison : 12 → 36 places' },
  enclume: { name: 'Enclume et alambic', icon: '🔨', price: 600, desc: '+1 niveau de Forge et d’Alchimie' },
  trophees: { name: 'Salle des trophées', icon: '🏆', price: 700, desc: '+8 % de dégâts contre les boss' },
  autel: { name: 'Autel de méditation', icon: '🕯️', price: 800, desc: '+10 % de PM' },
};
const HOUSE_PRICE = 1500, GARDEN_MS = 300000;
const hasF = (h, k) => !!h.house?.furn?.includes(k);
const craftLvl = (h, p) => profLvl(h.prof?.[p]) + (hasF(h, 'enclume') && (p === 'forge' || p === 'alch') ? 1 : 0);
function profXp(h, p, n, ctx) { const before = profLvl(h.prof[p]); h.prof[p] = (h.prof[p] || 0) + n; const after = profLvl(h.prof[p]); if (after > before) ctx.emit({ type: 'info', text: `📈 ${PROFS[p]} : niveau ${after} !` }, h.id); }
function makeSetItem(s, h, set, slot) {
  if (!['arme', 'armure', 'bijou'].includes(slot)) { const owned = new Set([...h.inv, ...Object.values(h.equip)].filter(it => it?.set === set).map(it => it.slot)); slot = ['arme', 'armure', 'bijou'].find(x => !owned.has(x)) || U.pick(['arme', 'armure', 'bijou']); }
  const it = makeItem(s, h.cls, h.lvl + 1, 3, slot); it.set = set; it.name = `${it.base} ${SETS[set].suf}`; it.value = Math.round(it.value * 1.3);
  return it;
}
function spawnNodes(s) {
  s.nodes = [];
  for (const [zn, mat, n] of NODES) { const z = ZONES.find(z => z.name === zn); for (let k = 0; k < n; k++) { let x, y; for (let t = 0; t < 30; t++) { x = U.rand(z.x + 80, z.x + z.w - 80); y = U.rand(z.y + 80, z.y + z.h - 80); if (!s.world.obs.some(o => U.circleRect({ x, y, r: 34 }, o))) break; } s.nodes.push({ id: s.nid++, x: Math.round(x), y: Math.round(y), mat, t: 0 }); } }
}
// ---- Hôtel des ventes (partagé entre toutes les parties du serveur) ----
function AH(ctx) { if (!ctx?.shared) return null; const a = ctx.shared('ah'); a.list ||= []; a.pay ||= {}; a.ret ||= {}; a.nid ||= 1; return a; }
function ahSend(s, h, ctx) {
  const A = AH(ctx); if (!A) return;
  const uid = ctx.uid(h.id);
  ctx.emit({ type: 'ah', guest: !uid, list: A.list.slice(-80).reverse().map(l => ({ lid: l.lid, item: l.item, price: l.price, seller: l.name, mine: l.uid === uid, left: Math.max(0, Math.round((l.at + 72 * 3600e3 - ctx.now()) / 3600e3)) })) }, h.id);
}
function ahDeliver(s, ctx) {
  const A = AH(ctx); if (!A) return;
  let dirty = false;
  for (const l of A.list.filter(l => ctx.now() - l.at > 72 * 3600e3)) { (A.ret[l.uid] ||= []).push(l.item); dirty = true; }
  if (dirty) A.list = A.list.filter(l => ctx.now() - l.at <= 72 * 3600e3);
  for (const h of s.players) {
    const uid = ctx.uid(h.id); if (!uid) continue;
    if (A.pay[uid]) { h.gold += A.pay[uid]; ctx.emit({ type: 'info', text: `💰 Hôtel des ventes : vous recevez ${A.pay[uid]} or de vos ventes !` }, h.id); delete A.pay[uid]; dirty = true; }
    const R = A.ret[uid]; if (R?.length) { while (R.length && h.inv.length < 24) h.inv.push(R.shift()); if (!R.length) delete A.ret[uid]; ctx.emit({ type: 'info', text: '📦 Des objets invendus vous ont été rendus.' }, h.id); dirty = true; }
  }
  if (dirty) ctx.saveShared('ah');
}
// ---- Raid : Titan du Chaos ----
const RAID_ALTAR = { x: 1020, y: 1160 }, RAID_EXIT = { x: 1950, y: 5450 };
function startRaid(s, ctx, heroes) {
  s.mobs = s.mobs.filter(m => !m.raid); s.marks = [];
  s.raid = { active: true, cd: 0, idle: 0, phase: 1, t1: 4, t2: 6, t3: 3, t4: 14, members: heroes.map(h => h.id), won: false, end: 15 };
  const T = scaledMob(s, 'titan', 3600, 5030, 'raid'); const k = 0.55 + 0.3 * heroes.length; T.hp = T.maxHp = Math.round(T.maxHp * k); T.summoned = true;
  heroes.forEach((h, i) => { ctx.emit({ type: 'blink', x: h.x, y: h.y }); h.x = 2100 + (i % 4) * 50; h.y = 4950 + Math.floor(i / 4) * 60; h.mounted = false; });
  ctx.emit({ type: 'info', text: `🗿 RAID : ${heroes.length} héros affrontent le Titan du Chaos dans l’Arène du Chaos !` });
  ctx.emit({ type: 'raidPhase', ph: 1 });
}
function endRaid(s) {
  s.raid = { active: false, cd: 90, idle: 0, phase: 0, members: [] };
  s.mobs = s.mobs.filter(m => !m.raid); s.marks = [];
  for (const h of s.players) if (h.y > 4400) { h.x = 1000 + U.rand(-40, 40); h.y = 1250; }
}
function raidTick(s, dt, ctx) {
  const R = s.raid; if (R.cd > 0) R.cd -= dt;
  for (const k of s.marks) { k.t -= dt; if (k.t <= 0) { k.done = true; for (const h of s.players) if (!h.dead && U.dist(h.x, h.y, k.x, k.y) < k.r) damageHero(s, h, k.dmg, ctx); ctx.emit({ type: 'boom', x: Math.round(k.x), y: Math.round(k.y), big: 1 }); } }
  s.marks = s.marks.filter(k => !k.done);
  if (!R.active) return;
  const T = s.mobs.find(m => m.type === 'titan' && m.hp > 0);
  const inside = s.players.filter(h => !h.dead && h.y > 4400);
  R.idle = inside.length || s.players.some(h => h.dead && R.members.includes(h.id)) ? 0 : R.idle + dt;
  if (!T) {
    if (!R.won) {
      R.won = true;
      for (const h of s.players) if (R.members.includes(h.id)) {
        giveItem(s, h, makeSetItem(s, h, 'titan'), ctx); h.mats.chaos = (h.mats.chaos || 0) + 2; h.gold += 800; giveXp(s, h, 3000, ctx);
        if (Math.random() < 0.3 && !h.pets.includes('phenix')) { h.pets.push('phenix'); ctx.emit({ type: 'info', text: `🐦‍🔥 ${h.name} obtient un œuf de Phénix !` }); }
      }
      ctx.emit({ type: 'info', text: '🏆 RAID RÉUSSI ! Le Titan du Chaos est vaincu : pièce d’ensemble du Titan, éclats du Chaos et 800 or pour chaque participant !' });
    }
    if ((R.end -= dt) <= 0) endRaid(s);
    return;
  }
  if (R.idle > 20) { endRaid(s); ctx.emit({ type: 'info', text: '💀 Le raid a échoué… le Titan du Chaos retourne dans le néant.' }); return; }
  const f = T.hp / T.maxHp, ph = f > 0.66 ? 1 : f > 0.33 ? 2 : 3, atk = MONSTERS.titan.atk * (T.atkMul || 1);
  if (ph > R.phase) {
    R.phase = ph; ctx.emit({ type: 'raidPhase', ph });
    if (ph === 2) { for (const [dx, dy] of [[-650, -380], [650, -380], [-650, 380], [650, 380]]) scaledMob(s, 'cristal', 3000 + dx, 5025 + dy, 'raid').summoned = true; ctx.emit({ type: 'info', text: '🔷 Phase 2 : le Titan s’entoure de 4 cristaux. Détruisez-les pour briser son bouclier !' }); }
    if (ph === 3) { T.atkMul = (T.atkMul || 1) * 1.35; T.enraged = true; ctx.emit({ type: 'info', text: '🔥 Phase 3 : le Titan entre en FURIE ! Esquivez les météores (cercles rouges) !' }); }
  }
  T.shielded = s.mobs.some(m => m.type === 'cristal' && m.hp > 0);
  R.t1 -= dt; R.t2 -= dt; R.t3 -= dt; R.t4 -= dt;
  if (R.t1 <= 0) { R.t1 = ph === 3 ? 3.4 : 4.6; const n = 26, off = Math.random(); for (let k = 0; k < n; k++) { const a = (k + off) / n * 6.283; s.shots.push({ id: s.nid++, x: T.x, y: T.y, vx: Math.cos(a) * 310, vy: Math.sin(a) * 310, life: 2.4, dmg: atk * 0.4, enemy: true, kind: 'shadow' }); } ctx.emit({ type: 'roar', x: T.x, y: T.y }); }
  if (R.t2 <= 0 && inside.length) { R.t2 = ph === 1 ? 6 : 8; const tg = U.pick(inside); s.marks.push({ x: tg.x, y: tg.y, r: 170, t: 1.4, max: 1.4, dmg: atk * 1.3 }); }
  if (ph === 3 && R.t3 <= 0) { R.t3 = 2.3; for (const h of inside) s.marks.push({ x: h.x + U.rand(-90, 90), y: h.y + U.rand(-90, 90), r: 115, t: 1.5, max: 1.5, dmg: atk * 0.9 }); }
  if (ph >= 2 && R.t4 <= 0) { R.t4 = 16; if (s.mobs.filter(m => m.raid && m.hp > 0).length < 10) for (let k = 0; k < 2; k++) scaledMob(s, 'golem', T.x + U.rand(-200, 200), T.y + U.rand(-200, 200), 'raid').summoned = true; }
}
function questExtraActions(s, h, a, ctx) {
  const id = h.id, near = role => s.world.npcs.some(n => n.role === role && U.dist(n.x, n.y, h.x, h.y) < 170);
  switch (a.type) {
    case 'gather': {
      if (h.dead) return true;
      const n = s.nodes.filter(n => n.t <= 0 && U.dist(n.x, n.y, h.x, h.y) < 75).sort((a, b) => U.dist(a.x, a.y, h.x, h.y) - U.dist(b.x, b.y, h.x, h.y))[0];
      if (!n) return true;
      const p = ORE.has(n.mat) ? 'mine' : 'herb', L = profLvl(h.prof[p]), q = 1 + (Math.random() < 0.08 * L ? 1 : 0) + (L >= 8 && Math.random() < 0.3 ? 1 : 0);
      h.mats[n.mat] = (h.mats[n.mat] || 0) + q; n.t = 45; profXp(h, p, 3, ctx);
      ctx.emit({ type: 'gather', id, x: n.x, y: n.y, mat: n.mat, n: q });
      return true;
    }
    case 'craft': {
      const R = RECIPES[a.r]; if (!R) return true;
      if (!near('craft')) return { error: 'Allez à l’atelier du village' };
      if (craftLvl(h, R.prof) < R.lvl) return { error: `${PROFS[R.prof]} niveau ${R.lvl} requis` };
      for (const [m, n] of Object.entries(R.cost)) if ((h.mats[m] || 0) < n) return { error: `Il manque : ${MATS[m].name}` };
      if ((R.item || R.set) && h.inv.length >= 24) return { error: 'Votre sac est plein' };
      for (const [m, n] of Object.entries(R.cost)) h.mats[m] -= n;
      if (a.r === 'potions') h.potions += 3; if (a.r === 'ethers') h.ethers += 3;
      if (R.buff) { h.buffs[R.buff[0]] = R.buff[1]; recalc(h); }
      if (R.item) giveItem(s, h, makeItem(s, h.cls, h.lvl + (R.item >= 4 ? 1 : 0), R.item), ctx);
      if (R.set) giveItem(s, h, makeSetItem(s, h, R.set, a.slot), ctx);
      profXp(h, R.prof, R.xp, ctx);
      ctx.emit({ type: 'crafted', id, name: R.name, icon: R.icon, x: Math.round(h.x), y: Math.round(h.y) });
      return true;
    }
    case 'petBuy': {
      const P = PETS[a.k]; if (!P || P.egg || h.pets.includes(a.k)) return true;
      if (!near('pets')) return { error: 'Allez voir la dresseuse' };
      if (h.gold < P.price) return { error: "Pas assez d'or" };
      h.gold -= P.price; h.pets.push(a.k); h.pet = a.k; ctx.emit({ type: 'bought' }, id); return true;
    }
    case 'petSet': if (a.k === null || h.pets.includes(a.k)) { h.pet = a.k || null; ctx.emit({ type: 'bought' }, id); } return true;
    case 'houseBuy': {
      if (h.house) return true; if (!near('home')) return { error: 'Allez au quartier résidentiel' };
      if (h.gold < HOUSE_PRICE) return { error: `Il faut ${HOUSE_PRICE} or` };
      h.gold -= HOUSE_PRICE; h.house = { furn: [], chest: [], garden: ctx.now() }; ctx.emit({ type: 'info', text: '🏡 Félicitations, vous êtes propriétaire !' }, id); return true;
    }
    case 'furnBuy': {
      const F = FURN[a.k]; if (!F || !h.house || hasF(h, a.k)) return true; if (!near('home')) return { error: 'Rentrez chez vous' };
      if (h.gold < F.price) return { error: "Pas assez d'or" };
      h.gold -= F.price; h.house.furn.push(a.k); if (a.k === 'jardin') h.house.garden = ctx.now(); recalc(h); ctx.emit({ type: 'bought' }, id); return true;
    }
    case 'chestPut': case 'chestTake': {
      if (!h.house || !near('home')) return true;
      const cap = hasF(h, 'coffre') ? 36 : 12, from = a.type === 'chestPut' ? h.inv : h.house.chest, to = a.type === 'chestPut' ? h.house.chest : h.inv;
      if (to.length >= (a.type === 'chestPut' ? cap : 24)) return { error: 'Plus de place' };
      const i = from.findIndex(it => it.id === a.id); if (i < 0) return true;
      to.push(from.splice(i, 1)[0]); return true;
    }
    case 'harvest': {
      if (!hasF(h, 'jardin') || !near('home')) return true;
      const n = Math.min(20, Math.floor((ctx.now() - h.house.garden) / GARDEN_MS)); if (n <= 0) return { error: 'Rien à récolter pour le moment' };
      h.mats.herbe = (h.mats.herbe || 0) + n; h.house.garden = n >= 20 ? ctx.now() : h.house.garden + n * GARDEN_MS;
      ctx.emit({ type: 'info', text: `🌱 Récolte du jardin : +${n} herbes médicinales` }, id); return true;
    }
    case 'home': {
      if (h.dead) return true; if ((h.homeCd || 0) > s.time) return { error: `Pierre de foyer : encore ${Math.ceil(h.homeCd - s.time)} s` };
      h.homeCd = s.time + 90; ctx.emit({ type: 'blink', x: h.x, y: h.y }); h.x = 720 + U.rand(-30, 30); h.y = 1720; h.mounted = false; ctx.emit({ type: 'blink', x: h.x, y: h.y }); return true;
    }
    case 'ahOpen': ahSend(s, h, ctx); return true;
    case 'ahList': {
      const A = AH(ctx), uid = ctx.uid?.(id); if (!A) return true;
      if (!uid) return { error: 'Créez un compte pour vendre à l’hôtel des ventes' };
      if (!near('ah')) return { error: 'Allez à l’hôtel des ventes' };
      const price = Math.round(+a.price); if (!(price >= 1 && price <= 999999)) return { error: 'Prix invalide' };
      if (A.list.filter(l => l.uid === uid).length >= 8) return { error: '8 objets en vente maximum' };
      const i = h.inv.findIndex(it => it.id === a.id); if (i < 0) return true;
      const item = h.inv.splice(i, 1)[0];
      A.list.push({ lid: A.nid++, uid, name: h.name, item, price, at: ctx.now() }); ctx.saveShared('ah');
      ctx.emit({ type: 'info', text: `🏛️ ${item.name} mis en vente pour ${price} or` }, id); ahSend(s, h, ctx); return true;
    }
    case 'ahBuy': {
      const A = AH(ctx), uid = ctx.uid?.(id); if (!A) return true;
      if (!near('ah')) return { error: 'Allez à l’hôtel des ventes' };
      const l = A.list.find(l => l.lid === a.lid); if (!l) { ahSend(s, h, ctx); return { error: 'Cet objet n’est plus en vente' }; }
      if (uid && l.uid === uid) return true;
      if (h.gold < l.price) return { error: "Pas assez d'or" };
      if (h.inv.length >= 24) return { error: 'Votre sac est plein' };
      A.list = A.list.filter(x => x !== l); h.gold -= l.price; l.item.id = s.nid++; h.inv.push(l.item);
      A.pay[l.uid] = (A.pay[l.uid] || 0) + Math.floor(l.price * 0.95); ctx.saveShared('ah');
      ctx.emit({ type: 'item', id, name: l.item.name, rar: l.item.rar, x: Math.round(h.x), y: Math.round(h.y) }, id); ahSend(s, h, ctx); return true;
    }
    case 'ahCancel': {
      const A = AH(ctx), uid = ctx.uid?.(id); if (!A || !uid) return true;
      const l = A.list.find(l => l.lid === a.lid && l.uid === uid); if (!l) return true;
      if (h.inv.length >= 24) return { error: 'Votre sac est plein' };
      A.list = A.list.filter(x => x !== l); l.item.id = s.nid++; h.inv.push(l.item); ctx.saveShared('ah'); ahSend(s, h, ctx); return true;
    }
    case 'raid': {
      if (U.dist(h.x, h.y, RAID_ALTAR.x, RAID_ALTAR.y) > 180 || h.dead) return true;
      if (s.raid.active) { if (s.raid.won) return { error: 'Le raid se termine…' }; if (!s.raid.members.includes(id)) s.raid.members.push(id); ctx.emit({ type: 'blink', x: h.x, y: h.y }); h.x = 2100; h.y = 5025; h.mounted = false; return true; }
      if (s.raid.cd > 0) return { error: `L’autel se recharge (${Math.ceil(s.raid.cd)} s)` };
      const group = s.players.filter(p => !p.dead && U.dist(p.x, p.y, RAID_ALTAR.x, RAID_ALTAR.y) < 450);
      if (group.length < s.raidMin) return { error: `Il faut ${s.raidMin} héros autour de l’autel (${group.length} présent${group.length > 1 ? 's' : ''})` };
      if (group.some(p => p.lvl < 10) && s.raidMin >= 4) ctx.emit({ type: 'info', text: '⚠️ Conseil : le Titan est très puissant, niveau 14+ recommandé.' });
      startRaid(s, ctx, group); return true;
    }
  }
  return false;
}

module.exports = {
  id: 'quest',
  name: 'Fantasy Quest',
  description: 'Mini-MMORPG fantastique : 4 classes, 8 régions, 3 boss légendaires, quêtes et donjons à explorer ensemble.',
  category: 'Aventure', icon: '🐉', color: '#b45309', order: 10, joinInProgress: true,
  tags: ['⚔️ RPG', '🤝 Coopération'],
  rules: `<ul><li><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> se déplacer · <b>clic</b> attaquer · <kbd>A</kbd> et <kbd>E</kbd> (ou clic droit) : compétences · <kbd>1</kbd> potion de vie · <kbd>2</kbd> potion de mana</li>
    <li><kbd>F</kbd> parler aux personnages du village : la <b>marchande</b> (équipement, potions) et le <b>capitaine</b> (quêtes). La fontaine soigne.</li>
    <li>Gagnez de l’expérience, montez de niveau, explorez les zones de plus en plus dangereuses…</li>
    <li><kbd>I</kbd> inventaire (équipement à raretés) · <kbd>T</kbd> talents · <kbd>M</kbd> cheval · <kbd>F</kbd> pierres de téléportation et portail du <b>Donjon des Ombres</b>. Votre héros est <b>sauvegardé</b> dans votre compte !</li>
    <li>La nuit, les monstres frappent plus fort mais donnent plus d’expérience. Défendez le village lors des <b>invasions</b>.</li>
    <li><b>Métiers</b> : récoltez minerais et plantes (<kbd>F</kbd>), fabriquez potions, élixirs et équipements à l’<b>atelier</b> (<kbd>P</kbd> : métiers). <b>Ensembles</b> d’équipement à 2 et 3 pièces.</li>
    <li><b>Familiers</b> (<kbd>O</kbd>) chez la dresseuse, <b>maison</b> avec coffre, meubles et jardin, <b>hôtel des ventes</b> partagé entre toutes les parties, pierre de foyer <kbd>H</kbd>.</li>
    <li><b>Raid</b> : réunissez 4 héros à l’Autel du Chaos pour affronter le <b>Titan du Chaos</b> (3 phases, cristaux-boucliers, météores).</li>
    <li>Trois boss légendaires : le <b>Dragon Ancien</b>, la <b>Reine des Glaces</b> (Pics Gelés) et le <b>Pharaon Maudit</b> (Désert Ardent). L’expérience est partagée entre alliés proches.</li></ul>`,
  settings: [
    { key: 'difficulty', label: 'Difficulté', type: 'select', default: 1, options: [{ v: 0.7, l: 'Facile' }, { v: 1, l: 'Normale' }, { v: 1.4, l: 'Difficile' }, { v: 2, l: 'Héroïque' }] },
    { key: 'xp', label: 'Vitesse d’expérience', type: 'select', default: 1.5, options: [{ v: 1, l: '×1' }, { v: 1.5, l: '×1,5' }, { v: 2.5, l: '×2,5' }, { v: 4, l: '×4' }] },
    { key: 'startLvl', label: 'Niveau de départ', type: 'select', default: 1, options: [{ v: 1, l: '1' }, { v: 3, l: '3' }, { v: 5, l: '5' }, { v: 8, l: '8' }] },
    { key: 'boss', label: 'Puissance des boss', type: 'select', default: 1, options: [{ v: 0.6, l: 'Faible' }, { v: 1, l: 'Normale' }, { v: 1.8, l: 'Légendaire' }] },
    { key: 'pvp', label: 'Combat entre joueurs', type: 'toggle', default: false },
    { key: 'raidMin', label: 'Héros requis pour le raid', type: 'select', default: 4, options: [{ v: 1, l: '1 (entraînement)' }, { v: 2, l: '2' }, { v: 3, l: '3' }, { v: 4, l: '4 (normal)' }], help: 'Nombre de héros à réunir autour de l’Autel du Chaos pour affronter le Titan.' },
  ],
  minPlayers: 1, maxPlayers: 12, tickRate: TICK,

  create(players, ctx, o) {
    const s = { world: makeWorld(), players: [], pending: players.map(p => ({ ...p, save: ctx.load?.(p.id) || null })), doors: [], dg: { active: false, cooldown: 0, idle: 0, done: false }, inv: { next: 480, active: false, until: 0 }, mobs: [], shots: [], drops: [], nid: 1, time: 0, diff: o.difficulty || 1, xpMul: o.xp || 1.5, startLvl: o.startLvl || 1, bossMul: o.boss || 1, pvp: !!o.pvp, bossKills: 0, chat: [], raidMin: o.raidMin || 4, raid: { active: false, cd: 0, idle: 0, phase: 0, members: [] }, marks: [], ahT: 2 };
    for (const z of ZONES) for (const [t, n] of z.mobs || []) for (let k = 0; k < n; k++) spawnMob(s, t, z);
    for (let k = 1; k < 5; k++) s.doors.push({ x: 200 + k * 1120 - 25, y: DY + 450, w: 50, h: 200, open: false });
    spawnNodes(s);
    return s;
  },
  onJoin(s, p, ctx) { s.pending.push({ ...p, save: ctx?.load?.(p.id) || null }); },
  persist(s, id) { const h = s.players.find(p => p.id === id); return h ? heroSave(h) : null; },
  onLeave(s, id) { s.players = s.players.filter(p => p.id !== id); s.pending = s.pending.filter(p => p.id !== id); },

  onAction(s, id, a, ctx) {
    if (a.type === 'pick') {
      const p = s.pending.find(x => x.id === id); if (!p) return;
      const load = a.cls === 'load' && p.save && CLASSES[p.save.cls];
      if (!load && !CLASSES[a.cls]) return;
      s.pending = s.pending.filter(x => x.id !== id);
      const h = newHero(p, load ? p.save.cls : a.cls, s);
      if (load) { for (const k of SAVE_KEYS) if (p.save[k] !== undefined) h[k] = p.save[k]; h.inv ||= []; h.equip ||= { arme: null, armure: null, bijou: null }; h.talents ||= {}; h.tps ||= ['village']; h.mats ||= {}; h.prof ||= {}; h.pets ||= []; h.pet ??= null; h.house ??= null; h.buffs = {}; recalc(h); h.hp = h.maxHp; h.mp = h.maxMp; }
      s.players.push(h);
      ctx.emit({ type: 'joined', name: p.name, cls: h.cls, lvl: h.lvl, loaded: !!load });
      return;
    }
    const h = s.players.find(p => p.id === id); if (!h) return;
    const ex = questExtraActions(s, h, a, ctx); if (ex) return ex === true ? undefined : ex;
    switch (a.type) {
      case 'in': h.input = U.readInput(a); return;
      case 'ab': ability(s, h, a.k === 'e' ? 'e' : 'q', ctx, +a.x || h.x, +a.y || h.y); return;
      case 'potion': {
        if (h.dead) return;
        if (a.k === 'mp' && h.ethers > 0 && h.mp < h.maxMp) { h.ethers--; h.mp = Math.min(h.maxMp, h.mp + h.maxMp * 0.6); ctx.emit({ type: 'drink', id: h.id, k: 'mp' }); }
        if (a.k !== 'mp' && h.potions > 0 && h.hp < h.maxHp) { h.potions--; h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.6); ctx.emit({ type: 'drink', id: h.id, k: 'hp' }); }
        return;
      }
      case 'buy': {
        const it = SHOP[a.item]; if (!it) return;
        if (!s.world.npcs.some(n => n.role === 'shop' && U.dist(n.x, n.y, h.x, h.y) < 160)) return { error: 'Allez voir la marchande au village' };
        if (it.respec) { const c = 30 * h.lvl; if (h.gold < c) return { error: `Il faut ${c} or` }; h.gold -= c; h.talents = {}; recalc(h); ctx.emit({ type: 'bought' }, id); return; }
        if (it.once) { if (h.hasMount) return { error: 'Vous avez déjà un cheval' }; if (h.gold < it.price) return { error: "Pas assez d'or" }; h.gold -= it.price; h.hasMount = true; ctx.emit({ type: 'bought' }, id); return; }
        const lvl = a.item === 'arme' ? h.weapon : a.item === 'armure' ? h.armor : 0;
        if (it.max && lvl >= it.max) return { error: 'Déjà au maximum' };
        const price = it.base ? Math.round(it.base * Math.pow(1.7, lvl)) : it.price;
        if (h.gold < price) return { error: "Pas assez d'or" };
        h.gold -= price;
        if (a.item === 'potion') h.potions++; if (a.item === 'ether') h.ethers++;
        if (a.item === 'arme') h.weapon++; if (a.item === 'armure') { h.armor++; }
        recalc(h); ctx.emit({ type: 'bought' }, id); return;
      }
      case 'equip': {
        const i = h.inv.findIndex(it => it.id === a.id); if (i < 0) return;
        const it = h.inv[i]; if (it.lvl > h.lvl + 3) return { error: `Niveau ${it.lvl - 3} requis` };
        h.inv.splice(i, 1); if (h.equip[it.slot]) h.inv.push(h.equip[it.slot]); h.equip[it.slot] = it;
        const hpK = h.hp / h.maxHp; recalc(h); h.hp = Math.round(h.maxHp * hpK); ctx.emit({ type: 'equipped' }, id); return;
      }
      case 'unequip': { const sl = a.slot; if (!h.equip[sl] || h.inv.length >= 24) return; h.inv.push(h.equip[sl]); h.equip[sl] = null; recalc(h); return; }
      case 'sellItem': { const i = h.inv.findIndex(it => it.id === a.id); if (i < 0) return; const it = h.inv.splice(i, 1)[0]; h.gold += it.value; ctx.emit({ type: 'loot', kind: 'sold', name: it.name, n: it.value }, id); return; }
      case 'sellJunk': { const junk = h.inv.filter(it => it.rar <= (a.max ?? 0)); h.inv = h.inv.filter(it => it.rar > (a.max ?? 0)); const n = junk.reduce((x, it) => x + it.value, 0); h.gold += n; if (n) ctx.emit({ type: 'loot', kind: 'sold', name: `${junk.length} objet(s)`, n }, id); return; }
      case 'talent': { const T = talentsOf(h.cls)[a.k]; if (!T || tpLeft(h) <= 0 || tr(h, a.k) >= T.max) return; h.talents[a.k] = tr(h, a.k) + 1; const k2 = h.hp / h.maxHp; recalc(h); h.hp = Math.round(h.maxHp * k2); ctx.emit({ type: 'talent' }, id); return; }
      case 'mount': if (h.hasMount && !h.dead) { h.mounted = !h.mounted; ctx.emit({ type: 'mount', id, on: h.mounted, x: Math.round(h.x), y: Math.round(h.y) }); } return;
      case 'tp': {
        const t = STONES.find(x => x.id === a.to); if (!t || !h.tps.includes(t.id) || h.dead) return;
        if (!STONES.some(x => U.dist(x.x, x.y, h.x, h.y) < 160)) return { error: 'Approchez-vous d’une pierre de téléportation' };
        ctx.emit({ type: 'blink', x: h.x, y: h.y }); h.x = t.x + U.rand(-30, 30); h.y = t.y + 70; ctx.emit({ type: 'blink', x: h.x, y: h.y }); return;
      }
      case 'dungeon': {
        if (U.dist(h.x, h.y, 420, 1400) > 170 || h.dead) return;
        if (s.dg.cooldown > 0) return { error: `Le donjon se reforme… (${Math.ceil(s.dg.cooldown)} s)` };
        if (!s.dg.active) startDungeon(s, ctx);
        h.x = 350 + U.rand(-40, 40); h.y = DY + 560 + U.rand(-40, 40); h.mounted = false;
        ctx.emit({ type: 'blink', x: h.x, y: h.y }); return;
      }
      case 'exit': if (h.y > DY - 50 && (U.dist(h.x, h.y, 5650, DY + 900) < 170 || U.dist(h.x, h.y, 300, DY + 900) < 170 || U.dist(h.x, h.y, RAID_EXIT.x, RAID_EXIT.y) < 170)) { h.x = 520 + U.rand(-30, 30); h.y = 1420; ctx.emit({ type: 'blink', x: h.x, y: h.y }); } return;
      case 'say': { const t = String(a.text || '').trim().slice(0, 140); if (t) { s.chat.push({ name: h.name, color: h.color, text: t, x: h.x, y: h.y, t: s.time, id: h.id }); if (s.chat.length > 40) s.chat.shift(); } return; }
    }
  },

  tick(s, dt, ctx) {
    s.time += dt;
    const obs = s.world.obs;
    for (const h of s.players) {
      if (h.dead > 0) { h.dead -= dt; if (h.dead <= 0) { Object.assign(h, { dead: 0, x: 640, y: 1620, hp: h.maxHp, mp: h.maxMp }); } continue; }
      const inp = h.input;
      h.a = inp.a ?? h.a;
      if (h.dash > 0) { h.dash -= dt; h.x += Math.cos(h.dashA) * h.dashSp * dt; h.y += Math.sin(h.dashA) * h.dashSp * dt;
        if (h.chargeHit) for (const m of s.mobs) if (m.hp > 0 && U.dist(h.x, h.y, m.x, m.y) < m.r + 24) { damageMob(s, m, h.atk * 1.3, h, ctx, { stun: 1.5 }); h.chargeHit = false; h.dash = 0; }
      } else { const mv = U.moveVec(inp), C = CLASSES[h.cls], sl = (h.slowT = (h.slowT || 0) - dt) > 0 ? 0.55 : 1; const spd = C.speed * sl * h.speedMul * (h.mounted ? 1.6 : 1); h.x += mv.x * spd * dt; h.y += mv.y * spd * dt; h.moving = !!(mv.x || mv.y); }
      h.x = U.clamp(h.x, 20, W - 20); h.y = U.clamp(h.y, 20, H - 20);
      for (const o of obs) U.pushOutRect(h, o);
      for (const d of s.doors) if (!d.open) U.pushOutRect(h, d);
      for (const t of STONES) if (!h.tps.includes(t.id) && U.dist(h.x, h.y, t.x, t.y) < 140) { h.tps.push(t.id); ctx.emit({ type: 'stone', name: t.name }, h.id); }
      h.atkT -= dt; h.cdQ -= dt; h.cdE -= dt; h.shield -= dt;
      if (inp.f) attack(s, h, ctx);
      if (inp.f2) ability(s, h, 'e', ctx, inp.x, inp.y);
      // régénération (plus rapide au village)
      const village = ZONES[0], inV = h.x > village.x && h.x < village.x + village.w && h.y > village.y && h.y < village.y + village.h;
      h.safe = inV;
      const nearWell = U.dist(h.x, h.y, 640, 1560) < 140;
      h.hp = Math.min(h.maxHp, h.hp + h.maxHp * (nearWell ? 0.12 : inV ? 0.03 : 0.006) * dt);
      h.mp = Math.min(h.maxMp, h.mp + h.maxMp * (nearWell ? 0.12 : 0.02) * dt);
      for (const k in h.buffs) { h.buffs[k] -= dt; if (h.buffs[k] <= 0) { delete h.buffs[k]; recalc(h); } }
      const PT = PETS[h.pet];
      if (PT) {
        if (PT.heal) for (const o of s.players) if (!o.dead && U.dist(o.x, o.y, h.x, h.y) < 240) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * PT.heal * dt * (o === h ? 1 : 0.5));
        h.petT = (h.petT || 0) - dt;
        if (PT.atk && h.petT <= 0 && !inV) {
          let best = null, bd = 320;
          for (const m of s.mobs) { if (m.hp <= 0 || m.shielded) continue; const d = U.dist(h.x, h.y, m.x, m.y); if (d < bd && (m.target || d < 200)) { bd = d; best = m; } }
          if (best) { h.petT = 1.1; ctx.emit({ type: 'pet', id: h.id, x: Math.round(best.x), y: Math.round(best.y), k: h.pet }); if (PT.aoe) { for (const m2 of s.mobs) if (m2.hp > 0 && U.dist(best.x, best.y, m2.x, m2.y) < 90) damageMob(s, m2, h.atk * PT.atk, h, ctx); } else damageMob(s, best, h.atk * PT.atk, h, ctx); }
        }
      }
      for (const d of s.drops) {
        if (d.taken || U.dist(h.x, h.y, d.x, d.y) > (d.kind === 'chest' ? 60 : 32)) continue;
        if (d.kind === 'chest') { if ((d.claimed ||= []).includes(h.id)) continue; d.claimed.push(h.id); const L = h.lvl; for (let k = 0; k < 2; k++) giveItem(s, h, makeItem(s, h.cls, L + 1, 2 + (Math.random() < 0.3 ? 1 : 0)), ctx); h.gold += 250 + L * 20; ctx.emit({ type: 'chest', id: h.id, gold: 250 + L * 20 }, h.id); continue; }
        if (d.kind === 'item') { if (h.inv.length >= 24) continue; d.taken = true; giveItem(s, h, d.set ? makeSetItem(s, h, d.set) : makeItem(s, h.cls, d.lvl, d.minRar), ctx); continue; }
        if (d.kind === 'egg') { if (h.pets.includes(d.pet)) continue; d.taken = true; h.pets.push(d.pet); ctx.emit({ type: 'info', text: `🥚 ${h.name} a trouvé un œuf : ${PETS[d.pet].name} ${PETS[d.pet].icon} !` }); continue; }
        d.taken = true; if (d.kind === 'potion') h.potions++; else h.ethers++; ctx.emit({ type: 'loot', kind: d.kind }, h.id);
      }
    }
    s.drops = s.drops.filter(d => !d.taken && (d.t -= dt) > 0);
    dungeonTick(s, dt, ctx); invasionTick(s, dt, ctx); raidTick(s, dt, ctx);
    for (const n of s.nodes) if (n.t > 0) n.t -= dt;
    if ((s.ahT -= dt) <= 0) { s.ahT = 4; try { ahDeliver(s, ctx); } catch (e) { } }
    // monstres
    for (const m of s.mobs) {
      const M = MONSTERS[m.type];
      if (m.hp <= 0) { m.respawn -= dt; if (m.respawn <= 0) { const z = ZONES.find(z => z.name === m.zone); m.hp = m.maxHp; m.x = m.hx; m.y = m.hy; m.target = null; m.phase = 0; } continue; }
      m.stun -= dt; m.frozen -= dt; m.atkT -= dt;
      let tgt = s.players.find(p => p.id === m.target && !p.dead && !p.safe);
      if (tgt && !m.dungeon && !m.invasion && !m.raid && U.dist(m.x, m.y, m.hx, m.hy) > (M.boss ? 900 : 700)) { tgt = null; m.target = null; }
      if (tgt && (tgt.y > DY - 100) !== (m.y > DY - 100)) { tgt = null; m.target = null; } // laisse tomber trop loin
      if (!tgt) { let best = M.aggro; for (const p of s.players) { if (p.dead || p.safe) continue; const d = U.dist(m.x, m.y, p.x, p.y); if (d < best) { best = d; tgt = p; } } m.target = tgt?.id || null; }
      if (m.stun > 0 || m.frozen > 0 || M.static) continue;
      let mx = 0, my = 0;
      if (tgt) {
        const d = U.dist(m.x, m.y, tgt.x, tgt.y), a = Math.atan2(tgt.y - m.y, tgt.x - m.x); m.a = a;
        const reach = M.ranged || (M.r + tgt.r + 10);
        if (d > reach * 0.85) { mx = Math.cos(a); my = Math.sin(a); }
        else if (M.ranged && d < 160) { mx = -Math.cos(a); my = -Math.sin(a); }
        if (d < reach && m.atkT <= 0) {
          m.atkT = M.boss ? 1.6 : 1.1;
          if (M.ranged) { s.shots.push({ id: s.nid++, x: m.x, y: m.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, life: 1.2, dmg: M.atk * (m.atkMul || 1), enemy: true, kind: m.type === 'sorcier' ? 'shadow' : 'arrowE' }); }
          else { damageHero(s, tgt, M.atk * (m.atkMul || 1), ctx, m); ctx.emit({ type: 'bite', x: Math.round(tgt.x), y: Math.round(tgt.y), t: m.type }); }
        }
        if (M.boss && M.power !== 'fire' && M.power !== 'chaos') { // Reine des Glaces / Pharaon Maudit
          m.sp1 -= dt; m.sp2 -= dt; m.sp3 = (m.sp3 ?? 7) - dt;
          const ice = M.power === 'ice', shadow = M.power === 'shadow';
          if (m.sp1 <= 0) { m.sp1 = U.rand(4.5, 6.5); const n = ice ? 18 : 12; for (let k = 0; k < n; k++) { const aa = k / n * 6.283 + (ice ? 0 : s.time * 2); s.shots.push({ id: s.nid++, x: m.x, y: m.y, vx: Math.cos(aa) * (ice ? 360 : 300), vy: Math.sin(aa) * (ice ? 360 : 300), life: 1.6, dmg: M.atk * 0.45 * (m.atkMul || 1), enemy: true, kind: ice ? 'ice' : shadow ? 'shadow' : 'sand' }); } ctx.emit({ type: 'roar', x: m.x, y: m.y }); }
          if (m.sp2 <= 0) { m.sp2 = 15; if (s.mobs.filter(x => x.summoned && x.hp > 0).length < 8) for (let k = 0; k < 2; k++) { spawnMob(s, ice ? 'yeti' : shadow ? 'squelette' : 'momie', ZONES[ice ? 6 : 7]); const nm = s.mobs[s.mobs.length - 1]; if (shadow) Object.assign(nm, { dungeon: true, hp: nm.hp * (m.atkMul || 1), maxHp: nm.maxHp * (m.atkMul || 1), atkMul: m.atkMul }); nm.x = m.x + U.rand(-140, 140); nm.y = m.y + U.rand(-140, 140); nm.hx = nm.x; nm.hy = nm.y; nm.summoned = true; } }
          if (m.sp3 <= 0) { m.sp3 = ice ? 9 : 7; if (ice) { for (const h of s.players) if (!h.dead && U.dist(h.x, h.y, m.x, m.y) < 260) { damageHero(s, h, M.atk * 0.6, ctx); h.slowT = 2.5; } ctx.emit({ type: 'nova', x: m.x, y: m.y, ice: true }); } else { const a2 = Math.random() * 6.28; const nx = tgt.x + Math.cos(a2) * 180, ny = tgt.y + Math.sin(a2) * 180; if (!obs.some(o => U.circleRect({ x: nx, y: ny, r: M.r }, o))) { ctx.emit({ type: 'blink', x: m.x, y: m.y, x2: nx, y2: ny }); m.x = nx; m.y = ny; } } }
        }
        if (M.boss && M.power === 'fire') { // dragon : souffle de feu et invocations
          m.sp1 -= dt; m.sp2 -= dt;
          if (m.sp1 <= 0) { m.sp1 = U.rand(5, 7); for (let k = -6; k <= 6; k++) { const aa = a + k * 0.07; s.shots.push({ id: s.nid++, x: m.x + Math.cos(a) * 60, y: m.y + Math.sin(a) * 60, vx: Math.cos(aa) * 420, vy: Math.sin(aa) * 420, life: 1.1, dmg: M.atk * 0.5, enemy: true, kind: 'fire' }); } ctx.emit({ type: 'roar', x: m.x, y: m.y }); }
          if (m.sp2 <= 0) { m.sp2 = 14; for (let k = 0; k < 2; k++) { spawnMob(s, 'orc', ZONES[5]); const nm = s.mobs[s.mobs.length - 1]; nm.x = m.x + U.rand(-120, 120); nm.y = m.y + U.rand(80, 160); nm.hx = nm.x; nm.hy = nm.y; nm.summoned = true; } }
        }
      } else if (U.dist(m.x, m.y, m.hx, m.hy) > 30) { const a = Math.atan2(m.hy - m.y, m.hx - m.x); mx = Math.cos(a) * 0.6; my = Math.sin(a) * 0.6; m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.1 * dt); }
      else if (Math.random() < dt * 0.3) { m.wx = U.rand(-1, 1); m.wy = U.rand(-1, 1); }
      else if (m.wx) { mx = m.wx * 0.3; my = m.wy * 0.3; }
      m.x += mx * M.speed * dt; m.y += my * M.speed * dt;
      for (const o of obs) U.pushOutRect(m, o);
      for (const d of s.doors) if (!d.open) U.pushOutRect(m, d);
      // les monstres ne vont pas au village
      const v = ZONES[0]; if (m.x < v.x + v.w + 20 && m.y > v.y && m.y < v.y + v.h) m.x = v.x + v.w + 20;
    }
    s.mobs = s.mobs.filter(m => !(m.summoned && m.hp <= 0));
    for (let i = 0; i < s.mobs.length; i++) for (let j = i + 1; j < s.mobs.length; j++) { const a = s.mobs[i], b = s.mobs[j]; if (a.hp > 0 && b.hp > 0 && Math.abs(a.x - b.x) < 120 && Math.abs(a.y - b.y) < 120) U.separate(a, b); }
    // projectiles
    for (const p of s.shots) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (obs.some(o => p.x > o.x && p.x < o.x + o.w && p.y > o.y && p.y < o.y + o.h)) p.life = 0;
      if (p.enemy) { for (const h of s.players) if (!h.dead && U.dist(p.x, p.y, h.x, h.y) < h.r + 6) { damageHero(s, h, p.dmg, ctx); p.life = 0; break; } }
      else {
        const owner = s.players.find(h => h.id === p.owner);
        for (const m of s.mobs) if (m.hp > 0 && U.dist(p.x, p.y, m.x, m.y) < m.r + 6 && !(p.hit ||= []).includes(m.id)) {
          p.hit.push(m.id);
          if (p.aoe) { for (const m2 of s.mobs) if (m2.hp > 0 && U.dist(p.x, p.y, m2.x, m2.y) < p.aoe + m2.r) damageMob(s, m2, p.dmg, owner, ctx); ctx.emit({ type: 'boom', x: Math.round(p.x), y: Math.round(p.y) }); p.life = 0; break; }
          damageMob(s, m, p.dmg, owner, ctx, { kind: p.kind }); if (!(p.pierce > 0 && p.pierce--)) { p.life = 0; break; }
        }
        if (s.pvp && p.life > 0) for (const h of s.players) if (h.id !== p.owner && !h.dead && U.dist(p.x, p.y, h.x, h.y) < h.r + 6) { damageHero(s, h, p.dmg * 0.5, ctx); p.life = 0; break; }
      }
    }
    s.shots = s.shots.filter(p => p.life > 0);
  },

  records(s) { return s.players.map(h => ({ id: h.id, key: 'quest:level', value: h.lvl })); },
  view(s, id) {
    const me = s.players.find(p => p.id === id);
    const cx = me?.x ?? 640, cy = me?.y ?? 1500;
    const near = (x, y, m = 1100) => Math.abs(x - cx) < m && Math.abs(y - cy) < m * 0.8;
    return {
      t: s.time, picking: s.pending.some(p => p.id === id), saved: (() => { const p = s.pending.find(p => p.id === id); return p?.save ? { cls: p.save.cls, lvl: p.save.lvl } : null; })(), bossKills: s.bossKills, pvp: s.pvp,
      night: U.r2(nightOf(s)), doors: s.doors.map(d => d.open ? 1 : 0), event: s.inv.active ? { left: s.mobs.filter(m => m.invasion && m.hp > 0).length, n: s.inv.n, t: Math.ceil(s.inv.until - s.time) } : null,
      dungeon: { active: s.dg.active, cooldown: Math.ceil(Math.max(0, s.dg.cooldown)), done: s.dg.done },
      raid: { active: s.raid.active, phase: s.raid.phase, cd: Math.ceil(Math.max(0, s.raid.cd)), n: s.raid.members?.length || 0, need: s.raidMin, won: !!s.raid.won },
      nodes: s.nodes.filter(n => near(n.x, n.y)).map(n => [n.id, n.x, n.y, n.mat, n.t > 0 ? 1 : 0]),
      marks: s.marks.filter(k => near(k.x, k.y)).map(k => [Math.round(k.x), Math.round(k.y), k.r, U.r2(1 - k.t / k.max)]),
      heroes: s.players.map(h => ({ id: h.id, name: h.name, color: h.color, cls: h.cls, x: U.r1(h.x), y: U.r1(h.y), a: U.r2(h.a), lvl: h.lvl, hp: Math.ceil(h.hp), maxHp: h.maxHp, dead: h.dead > 0, moving: !!h.moving, shield: h.shield > 0, atk: h.atkT > CLASSES[h.cls].rate - 0.2, weapon: h.weapon, armor: h.armor, mounted: h.mounted, rar: h.equip.arme?.rar ?? -1, pet: h.pet || null })),
      mobs: s.mobs.filter(m => m.hp > 0 && near(m.x, m.y)).map(m => ({ id: m.id, t: m.type, x: U.r1(m.x), y: U.r1(m.y), a: U.r2(m.a), hp: Math.round(m.hp / m.maxHp * 100), frozen: m.frozen > 0, stun: m.stun > 0, aggro: !!m.target, lv: MONSTERS[m.type].lvl + (m.lvlUp || 0), elite: !!(m.dungeon || m.invasion || m.raid), sh: !!m.shielded, en: !!m.enraged })),
      shots: s.shots.filter(p => near(p.x, p.y)).map(p => [p.id, Math.round(p.x), Math.round(p.y), p.kind, U.r2(Math.atan2(p.vy, p.vx))]),
      drops: s.drops.filter(d => near(d.x, d.y)).map(d => [d.id, Math.round(d.x), Math.round(d.y), d.kind, d.minRar || 0, d.claimed?.includes(id) ? 1 : 0]),
      boss: (() => { const bs = s.mobs.filter(m => MONSTERS[m.type].boss).sort((a, b) => U.dist(a.x, a.y, cx, cy) - U.dist(b.x, b.y, cx, cy)), b = bs[0]; return b ? { name: MONSTERS[b.type].name, type: b.type, hp: Math.max(0, b.hp), max: b.maxHp, alive: b.hp > 0, near: U.dist(b.x, b.y, cx, cy) < 900, respawn: Math.ceil(Math.max(0, b.respawn || 0)), shield: !!b.shielded, phase: b.type === 'titan' ? s.raid.phase : 0 } : null; })(),
      bosses: s.mobs.filter(m => MONSTERS[m.type].boss).map(m => [m.type, m.hp > 0 ? 1 : 0]),
      chat: s.chat.filter(c => s.time - c.t < 30).map(c => ({ name: c.name, color: c.color, text: c.text, id: c.id, age: s.time - c.t })),
      me: me && { hp: Math.ceil(me.hp), maxHp: me.maxHp, mp: Math.floor(me.mp), maxMp: me.maxMp, lvl: me.lvl, xp: me.xp, next: xpFor(me.lvl), gold: me.gold, potions: me.potions, ethers: me.ethers, atk: me.atk, def: me.def, weapon: me.weapon, armor: me.armor,
        mats: me.mats, prof: Object.fromEntries(Object.keys(PROFS).map(p => [p, { lvl: craftLvl(me, p), xp: me.prof[p] || 0 }])), pets: me.pets, pet: me.pet, sets: me.sets || {},
        buffs: Object.fromEntries(Object.entries(me.buffs).map(([k, v]) => [k, Math.ceil(v)])), homeCd: Math.max(0, Math.ceil((me.homeCd || 0) - s.time)),
        house: me.house && { furn: me.house.furn, chest: me.house.chest, garden: hasF(me, 'jardin') ? Math.min(20, Math.floor((Date.now() - me.house.garden) / GARDEN_MS)) : null },
        inv: me.inv, equip: me.equip, talents: me.talents, tp: tpLeft(me), crit: Math.round(me.crit * 100), hasMount: me.hasMount, mounted: me.mounted, tps: me.tps,
        cdQ: U.r1(Math.max(0, me.cdQ)), cdE: U.r1(Math.max(0, me.cdE)), dead: Math.ceil(Math.max(0, me.dead)), cls: me.cls, kills: me.kills, quest: QUESTS[me.quest] ? { text: QUESTS[me.quest].text, n: QUESTS[me.quest].n, p: me.qprog } : null, safe: me.safe,
        zone: (ZONES.find(z => me.x > z.x && me.x < z.x + z.w && me.y > z.y && me.y < z.y + z.h) || { name: 'Terres sauvages' }).name },
    };
  },
  staticData(s) {
    return { W, H, world: s.world, zones: ZONES.map(z => ({ name: z.name, x: z.x, y: z.y, w: z.w, h: z.h, color: z.color, lvl: z.mobs ? Math.min(...z.mobs.map(([t]) => MONSTERS[t].lvl)) + '-' + Math.max(...z.mobs.map(([t]) => MONSTERS[t].lvl)) : null })),
      classes: CLASSES, monsters: MONSTERS, shop: SHOP, quests: QUESTS, rarity: RARITY, talents: TALENTS, stones: STONES, DY,
      mats: MATS, recipes: RECIPES, sets: SETS, pets: PETS, furn: FURN, profs: PROFS, housePrice: HOUSE_PRICE };
  },
};

// ---------------- Bonus d'administration (panneau admin → Comptes) ----------------
module.exports.admin = {
  saved: true,
  fields: [
    { k: 'gold', label: '🪙 Or', type: 'num' }, { k: 'potions', label: '❤️ Potions de vie', type: 'num' }, { k: 'ethers', label: '💧 Éthers', type: 'num' },
    { k: 'levels', label: '⬆️ Niveaux en plus', type: 'num' }, { k: 'mats', label: '🪨 Matériaux (de chaque sorte)', type: 'num' },
    { k: 'items', label: '⚔️ Objets d’équipement', type: 'num' }, { k: 'rar', label: 'Rareté des objets', type: 'select', options: RARITY.map((r, i) => [i, r.n]) },
    { k: 'mount', label: '🐴 Cheval', type: 'bool' }, { k: 'pets', label: '🐾 Tous les familiers', type: 'bool' }, { k: 'tps', label: '🌀 Tous les téléporteurs', type: 'bool' },
  ],
  noSave: 'Ce joueur n’a pas encore de héros : il doit d’abord en créer un dans Fantasy Quest.',
  live(s, id) { return s.players?.find(h => h.id === id) || s.pending?.find(p => p.id === id)?.save || null; },
  apply(h, v, s) {
    const out = [], n = k => Math.max(0, Math.floor(+v[k] || 0)), isLive = h.maxHp != null;
    for (const [k, l] of [['gold', '🪙 or'], ['potions', '❤️ potions'], ['ethers', '💧 éthers']]) if (n(k)) { h[k] = (h[k] || 0) + n(k); out.push(`+${n(k)} ${l}`); }
    if (n('levels')) { const L = Math.min(200, n('levels')); for (let i = 0; i < L; i++) { if (isLive) levelUp(h, null, true); else h.lvl = (h.lvl || 1) + 1; } out.push(`+${L} niveaux`); }
    if (n('mats')) { h.mats ||= {}; for (const k of Object.keys(MATS)) h.mats[k] = (h.mats[k] || 0) + n('mats'); out.push(`+${n('mats')} de chaque matériau`); }
    if (n('items')) { h.inv ||= []; const sl = s?.nid != null ? s : { nid: Date.now() }; for (let i = 0; i < Math.min(30, n('items')); i++) h.inv.push(makeItem(sl, h.cls, h.lvl || 1, Math.min(4, +v.rar || 0))); out.push(`+${Math.min(30, n('items'))} objets ${RARITY[Math.min(4, +v.rar || 0)].n}`); }
    if (v.mount) { h.hasMount = true; out.push('cheval'); }
    if (v.pets) { h.pets = [...new Set([...(h.pets || []), ...Object.keys(PETS)])]; out.push('tous les familiers'); }
    if (v.tps) { h.tps = STONES.map(t => t.id); out.push('tous les téléporteurs'); }
    if (isLive) { recalc(h); h.hp = h.maxHp; h.mp = h.maxMp; }
    return out;
  },
};

module.exports.admin.takeFields = [
  { k: 'gold', label: '🪙 Or', type: 'num' }, { k: 'potions', label: '❤️ Potions', type: 'num' }, { k: 'ethers', label: '💧 Éthers', type: 'num' },
  { k: 'levels', label: '⬇️ Niveaux', type: 'num' }, { k: 'inv', label: 'Vider l’inventaire', type: 'bool' }, { k: 'equip', label: 'Retirer l’équipement porté', type: 'bool' },
  { k: 'mats', label: 'Retirer les matériaux', type: 'bool' }, { k: 'pets', label: 'Retirer les familiers et le cheval', type: 'bool' },
];
module.exports.admin.take = function (h, v) {
  const out = [], isLive = h.maxHp != null; const n = k => Math.max(0, +v[k] || 0), sub = (o, k, l, out) => { const x = n(k); if (!x) return; const before = o[k] || 0; o[k] = Math.max(0, before - x); out.push(`−${Math.round(before - o[k])} ${l}`); };
  sub(h, 'gold', 'or', out); sub(h, 'potions', 'potions', out); sub(h, 'ethers', 'éthers', out);
  if (n('levels')) { const before = h.lvl || 1; h.lvl = Math.max(1, before - Math.floor(n('levels'))); h.xp = 0; out.push(`niveau ${before} → ${h.lvl}`); }
  if (v.inv) { h.inv = []; out.push('inventaire vidé'); }
  if (v.equip) { h.equip = { arme: null, armure: null, bijou: null }; out.push('équipement retiré'); }
  if (v.mats) { h.mats = {}; out.push('matériaux retirés'); }
  if (v.pets) { h.pets = []; h.pet = null; h.hasMount = false; h.mounted = false; out.push('familiers et cheval retirés'); }
  if (isLive) { recalc(h); h.hp = Math.min(h.hp, h.maxHp); h.mp = Math.min(h.mp, h.maxMp); }
  return out;
};
