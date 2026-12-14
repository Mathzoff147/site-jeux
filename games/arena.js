// =====================================================================
//  ARÈNE NÉON — règles (serveur)
//  FPS 3D en match à mort (chacun pour soi). Le moteur commun
//  (games/lib/fps.js) gère tirs, dégâts, bots et réapparitions ;
//  ce fichier décrit la carte et les réglages.
// =====================================================================
const makeFps = require('./lib/fps');

// --- Carte ------------------------------------------------------------
// Boîte : x,z = centre ; y = bas ; w,h,d = tailles ; c = couleur des arêtes
const B = (x, y, z, w, h, d, c = 'cyan') => ({ x, y, z, w, h, d, c });
const SIZE = 80, H = SIZE / 2;
function buildNeon() {
  const MAP = { size: SIZE, boxes: [], pads: [], spawns: [], pickups: [] };
  const b = MAP.boxes;
  // murs
  b.push(B(0, 0, -H - 1, SIZE + 4, 8, 2, 'magenta'), B(0, 0, H + 1, SIZE + 4, 8, 2, 'magenta'),
    B(-H - 1, 0, 0, 2, 8, SIZE, 'magenta'), B(H + 1, 0, 0, 2, 8, SIZE, 'magenta'));
  // tour centrale + escaliers nord/sud
  b.push(B(0, 0, 0, 12, 3.5, 12, 'yellow'));
  for (let k = 0; k < 7; k++) {
    const h = 0.5 * (k + 1);
    b.push(B(0, 0, 6 + 6.5 - k, 3, h, 1, 'yellow'), B(0, 0, -6 - 6.5 + k, 3, h, 1, 'yellow'));
  }
  b.push(B(-3, 3.5, 0, 0.6, 1.2, 8, 'yellow'), B(3, 3.5, 0, 0.6, 1.2, 8, 'yellow')); // parapets
  // plateformes d'angle (accès par tremplin)
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    b.push(B(sx * 30, 0, sz * 30, 12, 5, 12, 'magenta'));
    b.push(B(sx * 35.7, 5, sz * 30, 0.6, 1, 12, 'magenta'), B(sx * 30, 5, sz * 35.7, 12, 1, 0.6, 'magenta')); // garde-corps extérieurs
    MAP.pads.push({ x: sx * 20.5, z: sz * 30, r: 1.4, power: 17, push: [sx * 9, 0] });
    MAP.pickups.push({ id: MAP.pickups.length, type: 'armor', x: sx * 30, y: 5, z: sz * 30 });
  }
  // couloirs / murets
  b.push(B(-16, 0, 0, 2, 3, 18), B(16, 0, 0, 2, 3, 18), B(0, 0, -22, 18, 3, 2), B(0, 0, 22, 18, 3, 2));
  // caisses
  const crates = [[-10, -12, 2], [10, 12, 2], [-12, 12, 2.5], [12, -12, 2.5], [-24, 8, 2], [24, -8, 2], [8, -30, 2], [-8, 30, 2],
    [-30, -8, 3], [30, 8, 3], [-22, -20, 1.5], [22, 20, 1.5], [20, -26, 2], [-20, 26, 2]];
  for (const [x, z, s] of crates) if (s) b.push(B(x, 0, z, s, s, s, 'lime'));
  b.push(B(-10, 2, -12, 1.2, 1.2, 1.2, 'lime'), B(10, 2, 12, 1.2, 1.2, 1.2, 'lime'));
  // piliers
  for (const [x, z] of [[-8, 16], [8, -16], [-26, -32], [26, 32], [34, -18], [-34, 18]]) b.push(B(x, 0, z, 1.6, 7, 1.6, 'cyan'));
  MAP.pads.push({ x: 7, z: -17, r: 1.4, power: 14, push: [0, 10] }, { x: -7, z: 17, r: 1.4, power: 14, push: [0, -10] });
  // spawns
  for (const [x, z] of [[-36, 0], [36, 0], [0, -37], [0, 37], [-20, -36], [20, 36], [-36, -20], [36, 20], [-14, 8], [14, -8], [-30, 20], [30, -20], [0, 13.6]])
    MAP.spawns.push({ x, z });
  // soins
  for (const [x, z] of [[0, 0], [-16, -14], [16, 14], [-34, 34], [34, -34]]) MAP.pickups.push({ id: MAP.pickups.length, type: 'health', x, y: Math.max(0, ...b.filter(o => Math.abs(x - o.x) < o.w / 2 && Math.abs(z - o.z) < o.d / 2).map(o => o.y + o.h)), z }); // posé sur le bloc le plus haut
  MAP.pickups.push({ id: MAP.pickups.length, type: 'quad', x: -30, y: 5, z: -30 + 3 }, { id: MAP.pickups.length + 1, type: 'mega', x: 30, y: 5, z: 30 - 3 });
  return MAP;
}

// Carte 2 : Ruines du désert (style industriel, lumière chaude)
function buildRuins() {
  const S2 = 90, h = S2 / 2, MAP = { size: S2, boxes: [], pads: [], spawns: [], pickups: [], theme: 'industrial' };
  const b = MAP.boxes, X = (x, y, z, w, hh, d, c = 'steel') => b.push({ x, y, z, w, h: hh, d, c });
  X(0, 0, -h - 1, S2 + 4, 10, 2); X(0, 0, h + 1, S2 + 4, 10, 2); X(-h - 1, 0, 0, 2, 10, S2); X(h + 1, 0, 0, 2, 10, S2);
  // pyramide centrale à gradins
  for (let k = 0; k < 4; k++) X(0, k * 1.2, 0, 18 - k * 4, 1.2, 18 - k * 4, 'orange');
  // colonnes et arches
  for (const [x, z] of [[-20, -20], [20, -20], [-20, 20], [20, 20], [-20, 0], [20, 0], [0, -20], [0, 20]]) { X(x, 0, z, 2, 7, 2, 'steel'); }
  X(-20, 7, -10, 2, 1, 22, 'orange'); X(20, 7, 10, 2, 1, 22, 'orange'); X(-10, 7, 20, 22, 1, 2, 'orange'); X(10, 7, -20, 22, 1, 2, 'orange');
  // maisons en ruines
  for (const [x, z, w, d] of [[-34, -32, 12, 9], [34, 32, 12, 9], [-34, 30, 9, 12], [34, -30, 9, 12]]) { X(x - w / 2 + 0.5, 0, z, 1, 4, d); X(x + w / 2 - 0.5, 0, z, 1, 4, d); X(x, 0, z - d / 2 + 0.5, w * 0.4, 4, 1); X(x, 4, z, w, 0.6, d, 'orange'); }
  // caisses
  for (const [x, z, sz] of [[-8, -30, 2], [8, 30, 2], [-30, -8, 2.5], [30, 8, 2.5], [-12, 12, 1.6], [12, -12, 1.6], [-26, 18, 2], [26, -18, 2], [0, -36, 3], [0, 36, 3], [-40, 0, 2], [40, 0, 2]]) X(x, 0, z, sz, sz, sz, 'crate');
  // tremplins vers les toits
  MAP.pads.push({ x: -26, z: -32, r: 1.4, power: 15, push: [-6, 0] }, { x: 26, z: 32, r: 1.4, power: 15, push: [6, 0] }, { x: -10, z: 0, r: 1.4, power: 13, push: [6, 0] }, { x: 10, z: 0, r: 1.4, power: 13, push: [-6, 0] });
  for (const [x, z] of [[-40, -40], [40, 40], [-40, 40], [40, -40], [0, -42], [0, 42], [-42, 0], [42, 0], [-14, -26], [14, 26], [-28, 10], [28, -10]]) MAP.spawns.push({ x, z });
  let id = 0; const P = (type, x, y, z) => MAP.pickups.push({ id: id++, type, x, y, z });
  P('quad', 0, 4.8, 0); P('mega', -34, 4.6, -32); P('armor', 34, 4.6, 32); P('armor', -34, 4.6, 30); P('health', 34, 4.6, -30);
  P('health', -20, 0, -26); P('health', 20, 0, 26); P('health', -38, 0, 10); P('health', 38, 0, -10);
  return MAP;
}

// Carte 3 : Station orbitale (néon, étages et passerelles)
function buildStation() {
  const S3 = 76, h = S3 / 2, MAP = { size: S3, boxes: [], pads: [], spawns: [], pickups: [] };
  const b = MAP.boxes, X = (x, y, z, w, hh, d, c = 'cyan') => b.push({ x, y, z, w, h: hh, d, c });
  X(0, 0, -h - 1, S3 + 4, 12, 2, 'magenta'); X(0, 0, h + 1, S3 + 4, 12, 2, 'magenta'); X(-h - 1, 0, 0, 2, 12, S3, 'magenta'); X(h + 1, 0, 0, 2, 12, S3, 'magenta');
  // anneau surélevé
  for (const [x, z, w, d] of [[0, -24, 40, 6], [0, 24, 40, 6], [-24, 0, 6, 36], [24, 0, 6, 36]]) X(x, 0, z, w, 4, d, 'yellow');
  for (const [x, z] of [[0, -16], [0, 16], [-16, 0], [16, 0]]) MAP.pads.push({ x, z, r: 1.4, power: 13, push: [x ? -Math.sign(x) * 7 : 0, z ? -Math.sign(z) * 7 : 0].map(v => -v) });
  // noyau central
  X(0, 0, 0, 6, 9, 6, 'magenta'); X(0, 9, 0, 14, 0.6, 14, 'magenta');
  MAP.pads.push({ x: 0, z: -6, r: 1.2, power: 20, push: [0, 3] });
  // modules et couvertures
  for (const [x, z] of [[-30, -30], [30, 30], [-30, 30], [30, -30]]) { X(x, 0, z, 8, 3, 8, 'lime'); X(x, 3, z, 3, 3, 3, 'lime'); }
  for (const [x, z] of [[-12, -8], [12, 8], [-8, 12], [8, -12], [-34, 0], [34, 0], [0, -34], [0, 34]]) X(x, 0, z, 2, 2, 2, 'cyan');
  for (const [x, z] of [[-34, -16], [34, 16], [-16, 34], [16, -34], [-34, 16], [34, -16], [16, 34], [-16, -34], [-6, -6], [6, 6]]) MAP.spawns.push({ x, z });
  let id = 0; const P = (type, x, y, z) => MAP.pickups.push({ id: id++, type, x, y, z });
  P('quad', 0, 9.6, 0); P('mega', -30, 6, -30); P('armor', 30, 6, 30); P('armor', 0, 4, -24); P('armor', 0, 4, 24);
  P('health', -24, 4, 0); P('health', 24, 4, 0); P('health', -30, 6, 30); P('health', 30, 6, -30);
  return MAP;
}
// Carte 4 : Temple de la jungle (pyramide à gradins, colonnes moussues, arbres)
function buildTemple() {
  const S4 = 84, h = S4 / 2, MAP = { size: S4, boxes: [], pads: [], spawns: [], pickups: [], theme: 'jungle' };
  const b = MAP.boxes, X = (x, y, z, w, hh, d, c = 'stone') => b.push({ x, y, z, w, h: hh, d, c });
  X(0, 0, -h - 1, S4 + 4, 10, 2); X(0, 0, h + 1, S4 + 4, 10, 2); X(-h - 1, 0, 0, 2, 10, S4); X(h + 1, 0, 0, 2, 10, S4);
  // pyramide : 4 gradins de 1,2 m (montables en sautant), autel au sommet
  for (let k = 0; k < 4; k++) X(0, k * 1.2, 0, 22 - k * 5, 1.2, 22 - k * 5, k % 2 ? 'moss' : 'stone');
  X(-2.4, 4.8, 0, 0.8, 1.6, 0.8, 'moss'); X(2.4, 4.8, 0, 0.8, 1.6, 0.8, 'moss');
  // anneau de colonnes moussues
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; X(Math.cos(a) * 19, 0, Math.sin(a) * 19, 1.8, 6, 1.8, 'moss'); }
  // murs effondrés (couverts) et tours d'angle avec tremplins
  for (const [x, z, w, d] of [[-28, -10, 10, 1.4], [28, 10, 10, 1.4], [-10, 28, 1.4, 10], [10, -28, 1.4, 10], [-30, 14, 1.4, 8], [30, -14, 1.4, 8]]) X(x, 0, z, w, 2.6, d);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    X(sx * 34, 0, sz * 34, 8, 6, 8, 'stone'); X(sx * 37.6, 6, sz * 34, 0.6, 1, 8, 'stone'); X(sx * 34, 6, sz * 37.6, 8, 1, 0.6, 'stone');
    MAP.pads.push({ x: sx * 26.5, z: sz * 34, r: 1.4, power: 18, push: [sx * 7, 0] });
  }
  // arbres : tronc + feuillage (décor et couvert)
  for (const [x, z] of [[-14, -32], [14, 32], [-34, 0], [34, 0], [-22, 22], [22, -22], [0, -36], [0, 36]]) { X(x, 0, z, 1.2, 6, 1.2, 'crate'); X(x, 6, z, 5, 2.4, 5, 'moss'); }
  // caisses de ravitaillement
  for (const [x, z, sz] of [[-12, -14, 2], [12, 14, 2], [-16, 10, 1.6], [16, -10, 1.6], [-6, -24, 2], [6, 24, 2]]) X(x, 0, z, sz, sz, sz, 'crate');
  for (const [x, z] of [[-38, -20], [38, 20], [-20, 38], [20, -38], [-38, 20], [38, -20], [-24, -4], [24, 4], [4, -16], [-4, 16], [-27, -27], [27, 27]]) MAP.spawns.push({ x, z });
  let id = 0; const P = (type, x, y, z) => MAP.pickups.push({ id: id++, type, x, y, z });
  P('quad', 0, 4.8, 0); P('mega', 34, 6, 34); P('armor', -34, 6, -34); P('armor', -34, 6, 34); P('armor', 34, 6, -34);
  P('health', -19, 0, 0); P('health', 19, 0, 0); P('health', 0, 0, -19); P('health', 0, 0, 19);
  return MAP;
}

// Carte 5 : Glacier (lac gelé, pont de glace, igloos, tours de neige)
function buildGlacier() {
  const S5 = 80, h = S5 / 2, MAP = { size: S5, boxes: [], pads: [], spawns: [], pickups: [], theme: 'ice' };
  const b = MAP.boxes, X = (x, y, z, w, hh, d, c = 'snow') => b.push({ x, y, z, w, h: hh, d, c });
  X(0, 0, -h - 1, S5 + 4, 10, 2); X(0, 0, h + 1, S5 + 4, 10, 2); X(-h - 1, 0, 0, 2, 10, S5); X(h + 1, 0, 0, 2, 10, S5);
  // pont de glace est-ouest au-dessus du lac, avec escaliers aux deux bouts
  X(0, 4, 0, 26, 0.8, 4, 'ice'); X(-6, 4.8, 1.8, 14, 1, 0.4, 'ice'); X(6, 4.8, -1.8, 14, 1, 0.4, 'ice');
  for (let k = 0; k < 8; k++) { const hh = 0.5 * (k + 1); X(-13 - 8 + k, 0, 0, 1, hh, 4, 'ice'); X(13 + 8 - k, 0, 0, 1, hh, 4, 'ice'); }
  // blocs de glace (couverts) autour du lac
  for (const [x, z, w, hh, d] of [[-8, -10, 3, 2.2, 2], [8, 10, 3, 2.2, 2], [-14, 12, 2, 1.6, 4], [14, -12, 2, 1.6, 4], [0, -18, 6, 2, 1.6], [0, 18, 6, 2, 1.6]]) X(x, 0, z, w, hh, d, 'ice');
  // igloos (dômes en gradins) aux quatre coins
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    X(sx * 28, 0, sz * 28, 9, 2.4, 9, 'snow'); X(sx * 28, 2.4, sz * 28, 6, 1.6, 6, 'snow'); X(sx * 28, 4, sz * 28, 3, 1, 3, 'snow');
  }
  // tours de neige avec tremplins (vue plongeante)
  for (const [x, z, px, pz] of [[-34, 0, -26, 0], [34, 0, 26, 0]]) { X(x, 0, z, 6, 7, 6, 'snow'); MAP.pads.push({ x: px, z: pz, r: 1.4, power: 19, push: [Math.sign(x) * 7, 0] }); }
  // crêtes de neige (murets)
  for (const [x, z, w, d] of [[-20, -30, 12, 1.4], [20, 30, 12, 1.4], [-30, -16, 1.4, 8], [30, 16, 1.4, 8], [20, -32, 8, 1.4], [-20, 32, 8, 1.4]]) X(x, 0, z, w, 2.4, d);
  for (const [x, z] of [[-36, -34], [36, 34], [-36, 34], [36, -34], [-18, -20], [18, 20], [-22, 8], [22, -8], [0, -30], [0, 30], [-6, 26], [6, -26]]) MAP.spawns.push({ x, z });
  let id = 0; const P = (type, x, y, z) => MAP.pickups.push({ id: id++, type, x, y, z });
  P('quad', 0, 4.8, 0); P('mega', -34, 7, 0); P('armor', 34, 7, 0); P('armor', 28, 5, 28); P('armor', -28, 5, -28);
  P('health', -28, 5, 28); P('health', 28, 5, -28); P('health', 0, 0, -24); P('health', 0, 0, 24);
  return MAP;
}

// Cartes créées avec l'éditeur du site (#/editeur), retrouvées par leur code
const COLORS = ['cyan', 'magenta', 'yellow', 'lime'];
function buildCustom(data) {
  const S0 = Math.max(40, Math.min(120, +data.size || 80)), h = S0 / 2, MAP = { size: S0, boxes: [], pads: [], spawns: [], pickups: [], custom: true };
  const b = MAP.boxes;
  b.push(B(0, 0, -h - 1, S0 + 4, 9, 2, 'magenta'), B(0, 0, h + 1, S0 + 4, 9, 2, 'magenta'), B(-h - 1, 0, 0, 2, 9, S0, 'magenta'), B(h + 1, 0, 0, 2, 9, S0, 'magenta'));
  const cl = (v, m) => Math.max(-m, Math.min(m, +v || 0));
  for (const x of (data.boxes || []).slice(0, 300)) {
    const w = Math.max(0.5, Math.min(S0, +x.w || 1)), d = Math.max(0.5, Math.min(S0, +x.d || 1)), hh = Math.max(0.3, Math.min(14, +x.h || 2)), y = Math.max(0, Math.min(14, +x.y || 0));
    b.push(B(cl(x.x, h), y, cl(x.z, h), w, hh, d, COLORS.includes(x.c) ? x.c : 'cyan'));
  }
  const top = (x, z) => { let t = 0; for (const o of b) if (Math.abs(x - o.x) < o.w / 2 && Math.abs(z - o.z) < o.d / 2) t = Math.max(t, o.y + o.h); return t; };
  for (const p of (data.spawns || []).slice(0, 24)) MAP.spawns.push({ x: cl(p.x, h - 1), z: cl(p.z, h - 1) });
  if (MAP.spawns.length < 2) for (const [x, z] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) MAP.spawns.push({ x: x * (h - 4), z: z * (h - 4) });
  for (const p of (data.pads || []).slice(0, 12)) MAP.pads.push({ x: cl(p.x, h), z: cl(p.z, h), r: 1.4, power: 15, push: [0, 0] });
  let id = 0;
  for (const p of (data.pickups || []).slice(0, 20)) if (['health', 'armor', 'quad', 'mega'].includes(p.type)) { const x = cl(p.x, h - 1), z = cl(p.z, h - 1); MAP.pickups.push({ id: id++, type: p.type, x, y: top(x, z), z }); }
  return MAP;
}
const MAPS = { neon: buildNeon, ruines: buildRuins, station: buildStation, temple: buildTemple, glacier: buildGlacier };
function buildMap(o, ctx) {
  if (o.map === 'custom') { const code = String(o.customMap || '').trim().toUpperCase(); const e = code && ctx?.shared?.('maps')?.[code]; if (e?.map) return buildCustom(e.map); }
  return (MAPS[o.map] || buildNeon)();
}

module.exports = makeFps({
  id: 'arena', name: 'Arène Néon', mode: 'ffa', theme: 'neon',
  description: 'FPS 3D en match à mort dans une arène néon. Rejoignable à tout moment.',
  category: 'Action', icon: '⚡', color: '#06b6d4', order: 16,
  tags: ['🎯 FPS 3D', '🤖 Bots'],
  rules: `<ul><li><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> bouger · <kbd>Espace</kbd> sauter · <kbd>Maj</kbd> sprint · <kbd>C</kbd> s’accroupir (maintenir) · <b>clic</b> tirer · <b>clic droit</b> viser</li>
    <li><kbd>R</kbd> recharger · <kbd>1</kbd>–<kbd>5</kbd> ou molette : 5 armes (fusil, fragmenteur, rail, mitraillette, lance-plasma) · <kbd>Tab</kbd> scores</li>
    <li>Tirs à la tête ×2 · Tremplins · Soins 💚, armures 💙, <b>méga-vie</b> 💗 et <b>dégâts ×3</b> 💥 à ramasser.</li>
    <li>3 cartes et 6 modes : chacun pour soi, équipes, <b>capture du drapeau</b>, <b>roi de la colline</b>, <b>course aux armes</b>, instagib.</li>
    <li><kbd>G</kbd> grenade · <kbd>Espace</kbd> ×2 double saut · <kbd>C</kbd> en sprintant : glissade · Séries : 3 = radar, 5 = drone, 7 = frappe orbitale !</li>
    <li><b>🏆 Classé solo</b> : vous contre 7 bots, 20 éliminations. Votre place vous fait gagner ou perdre des points : Bronze, Argent, Or, Platine, Diamant, Maître. Plus vous montez, plus les bots sont forts.</li>
    <li><b>Infection</b> : un joueur commence infecté (griffes, 160 PV). Chaque survivant tué rejoint les infectés. Les survivants gagnent s’il en reste un à la fin du chrono !</li>
    <li>Créez vos propres arènes avec l’<a href="#/editeur">éditeur de cartes</a> et équipez des <b>skins d’armes</b> dans la boutique.</li>
    <li>Ordinateur avec souris conseillé.</li></ul>`,
  settings: [
    { key: 'amode', label: 'Mode de jeu', type: 'select', default: 'ffa', options: [{ v: 'ranked', l: '🏆 Classé solo (rang)' }, { v: 'infect', l: '🧟 Infection' }, { v: 'ffa', l: '⚔️ Chacun pour soi' }, { v: 'tdm', l: '👥 Match à mort en équipe' }, { v: 'ctf', l: '🚩 Capture du drapeau' }, { v: 'koth', l: '⛰️ Roi de la colline' }, { v: 'gungame', l: '🔫 Course aux armes' }, { v: 'instagib', l: '⚡ Instagib' }] },
    { key: 'map', label: 'Carte', type: 'select', default: 'neon', options: [{ v: 'neon', l: '⚡ Arène Néon' }, { v: 'ruines', l: '🏜️ Ruines du désert' }, { v: 'station', l: '🛰️ Station orbitale' }, { v: 'temple', l: '🌿 Temple de la jungle' }, { v: 'glacier', l: '🧊 Glacier' }, { v: 'custom', l: '🛠️ Carte perso (code)' }] },
    { key: 'customMap', label: 'Code de la carte perso', type: 'text', default: '', maxLength: 8, placeholder: 'ex. K7Q2X', help: 'Créez votre carte dans l’éditeur du site (menu Jeux → Éditeur de cartes), puis choisissez « Carte perso ».' },
    { key: 'fragLimit', label: 'Éliminations pour gagner', type: 'number', default: 25, min: 5, max: 60, step: 5 },
    { key: 'time', label: 'Durée du match', type: 'number', default: 6, min: 2, max: 20, step: 1, unit: ' min' },
    { key: 'bots', label: 'Bots', type: 'select', default: 3, options: [{ v: 0, l: 'Aucun' }, { v: 3, l: '3' }, { v: 6, l: '6' }, { v: 10, l: '10' }] },
    { key: 'botLevel', label: 'Niveau des bots', type: 'select', default: 'normal', options: [{ v: 'facile', l: 'Facile' }, { v: 'normal', l: 'Normal' }, { v: 'fort', l: 'Fort' }] },
    { key: 'dmg', label: 'Dégâts des armes', type: 'select', default: 1, options: [{ v: 0.6, l: 'Réduits' }, { v: 1, l: 'Normaux' }, { v: 1.6, l: 'Instagib' }] },
  ],
  minPlayers: 1, maxPlayers: 16,
  buildMap,
});

module.exports._maps = MAPS;
