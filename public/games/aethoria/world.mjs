// =====================================================================
//  AETHORIA — géographie du monde, partagée par le serveur et le navigateur
//  Tout est déterministe : la même graine donne le même relief partout.
//  Unités : mètres. x vers l'est, z vers le sud, y = hauteur.
//  Le serveur s'en sert pour les collisions et la marche (pentes, eau),
//  le navigateur pour construire le terrain, les villes et la végétation.
// =====================================================================
export const SIZE = 1600, HALF = SIZE / 2, SEA = 0;

// ---------------------------------------------------------------- bruit
function hash2(x, z, s) { let h = (x * 374761393 + z * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const fade = t => t * t * (3 - 2 * t);
export function noise(x, z, s = 0) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = fade(x - xi), fz = fade(z - zi);
  const a = hash2(xi, zi, s), b = hash2(xi + 1, zi, s), c = hash2(xi, zi + 1, s), d = hash2(xi + 1, zi + 1, s);
  return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fz;
}
export function fbm(x, z, oct = 4, s = 0) { let v = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < oct; i++) { v += noise(x * f, z * f, s + i * 17) * a; t += a; a *= 0.5; f *= 2.03; } return v / t; }
const ridged = (x, z, s) => { let v = 0, a = 0.55, f = 1; for (let i = 0; i < 5; i++) { v += (1 - Math.abs(noise(x * f, z * f, s + i) * 2 - 1)) ** 2 * a; a *= 0.5; f *= 2.1; } return v; };
export function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }

// ---------------------------------------------------------------- régions (identité artistique propre)
export const REGIONS = [
  { id: 'aube', name: 'Plaines de l’Aube', c: [0, 300], lv: [1, 9], ground: '#6f9a3c', ground2: '#93b04a', rock: '#8c8173', fog: '#cfe3f0', mood: 'clair', music: 'calm' },
  { id: 'valoria', name: 'Valoria, la Cité Royale', c: [0, -40], lv: [1, 200], safe: true, ground: '#7d9a45', ground2: '#8ea65a', rock: '#9a958c', fog: '#d6e4ee', mood: 'clair' },
  { id: 'sylve', name: 'Forêt de Sylvaine', c: [-470, 180], lv: [10, 22], ground: '#2f5a25', ground2: '#45702c', rock: '#5e6b55', fog: '#9fc3a0', mood: 'sous-bois' },
  { id: 'brume', name: 'Marais des Brumes', c: [460, 330], lv: [20, 34], ground: '#4a5a32', ground2: '#5d6b3a', rock: '#55594a', fog: '#a3ad99', mood: 'brume' },
  { id: 'ocre', name: 'Désert d’Ocre', c: [500, -260], lv: [34, 50], ground: '#d6b276', ground2: '#e2c48c', rock: '#b98b55', fog: '#f1dfbd', mood: 'chaleur' },
  { id: 'givre', name: 'Monts Givrefer', c: [-30, -560], lv: [50, 72], ground: '#8a9aa3', ground2: '#e9f1f6', rock: '#6d757c', fog: '#dde8f0', mood: 'neige' },
  { id: 'braise', name: 'Terres de Braise', c: [-500, -400], lv: [72, 110], ground: '#3a2b26', ground2: '#59392b', rock: '#2a2220', fog: '#6e4a3a', mood: 'braise' },
];
export const REG = Object.fromEntries(REGIONS.map(r => [r.id, r]));
// poids de chaque région en un point (frontières ondulées et fondues)
export function weights(x, z) {
  const wx = x + (fbm(x * 0.004, z * 0.004, 91) - 0.5) * 220, wz = z + (fbm(x * 0.004, z * 0.004, 92) - 0.5) * 220;
  const w = REGIONS.map(r => { const d = Math.hypot(wx - r.c[0], wz - r.c[1]) * (r.id === 'valoria' ? 1.7 : 1); return Math.exp(-(d * d) / (2 * 150 * 150)); });
  const t = w.reduce((a, b) => a + b, 0) || 1; return w.map(v => v / t);
}
export function regionAt(x, z) { const w = weights(x, z); let b = 0; for (let i = 1; i < w.length; i++) if (w[i] > w[b]) b = i; return REGIONS[b]; }

// ---------------------------------------------------------------- relief
const CITY = { x: 0, z: -40, r: 120 }; // Valoria : plateau aplani et ceint de murailles
const VOLCANO = { x: -560, z: -470 };
// rivière : descend des Monts Givrefer, passe à l'est de Valoria et rejoint la mer au sud
export const RIVER = [[-60, -470], [70, -330], [170, -170], [190, 40], [150, 200], [230, 380], [330, 560], [380, 820]];
function riverDist(x, z) {
  let best = 1e9;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
// routes (aplanies, couleur pavée côté client)
export const ROADS = [
  [[0, 82], [0, 300], [10, 520]], [[-122, -40], [-300, 60], [-470, 180]], [[122, -40], [300, 130], [460, 330]],
  [[100, -110], [300, -200], [500, -260]], [[0, -162], [-20, -380], [-30, -520]], [[-90, -120], [-300, -280], [-500, -400]],
];
export const roadDist = (x, z) => road(x, z).d;
function regionHeight(id, x, z) {
  switch (id) {
    case 'aube': return 6 + fbm(x * 0.006, z * 0.006, 1) * 16;
    case 'valoria': return 9 + fbm(x * 0.005, z * 0.005, 2) * 8;
    case 'sylve': return 8 + fbm(x * 0.01, z * 0.01, 3) * 22 + fbm(x * 0.03, z * 0.03, 4) * 4;
    case 'brume': return 0.6 + fbm(x * 0.012, z * 0.012, 5) * 4.5 - 1.2;
    case 'ocre': { const d = Math.sin(x * 0.03 + fbm(x * 0.004, z * 0.004, 6) * 6) * 0.5 + 0.5; return 7 + d * 7 + fbm(x * 0.006, z * 0.006, 7) * 14; }
    case 'givre': return 20 + ridged(x * 0.006, z * 0.006, 8) * 110;
    case 'braise': { const v = Math.hypot(x - VOLCANO.x, z - VOLCANO.z), cone = Math.max(0, 1 - v / 230) ** 1.6 * 120, crater = v < 38 ? (38 - v) * 2.2 : 0; return 6 + ridged(x * 0.008, z * 0.008, 9) * 26 + cone - crater; }
    default: return 5;
  }
}
// esplanades aplanies autour des villages et entrées de donjon
export const PADS = [
  { x: 30, z: 330, r: 60 }, { x: -420, z: 230, r: 55 }, { x: 410, z: 300, r: 55 }, { x: 430, z: -200, r: 55 }, { x: -95, z: -395, r: 50 },
  { x: -330, z: -300, r: 45 }, { x: 590, z: -320, r: 85 }, { x: -520, z: 120, r: 70 }, { x: -30, z: -528, r: 30 }, { x: 560, z: 420, r: 30 }, { x: -120, z: 470, r: 34 },
];
const HCACHE = new Map(); // shortcut: cache 1 m non borné en mémoire, à remplacer par une grille précalculée si la carte grandit
function rawHeight(x, z) {
  const w = weights(x, z); let h = 0; for (let i = 0; i < REGIONS.length; i++) if (w[i] > 0.002) h += w[i] * regionHeight(REGIONS[i].id, x, z);
  const cd = Math.hypot(x - CITY.x, z - CITY.z); if (cd < CITY.r + 60) { const k2 = Math.max(0, Math.min(1, (cd - CITY.r) / 60)); h = 10 + (h - 10) * k2; }
  const rv = riverDist(x, z); if (rv < 26) { const k3 = rv / 26; h = Math.min(h, -2.2 + (h + 2.2) * k3 * k3); }
  const edge = Math.max(Math.abs(x), Math.abs(z)); if (edge > HALF - 150) h = h - (edge - HALF + 150) * 0.18; // côtes : la mer entoure le continent
  return h;
}
for (const p of PADS) p.h = Math.max(1.5, rawHeight(p.x, p.z));
// profil des routes : pente douce entre les étapes, chaussée surélevée au-dessus de la rivière (pont)
const RH = ROADS.map(R => R.map(([x, z]) => { const p = PADS.find(p => Math.hypot(p.x - x, p.z - z) < p.r * 0.6); return p ? p.h : Math.max(2.5, rawHeight(x, z)); }));
export function road(x, z) {
  let best = 1e9, bh = 0;
  ROADS.forEach((R, r) => { for (let i = 0; i < R.length - 1; i++) {
    const [ax, az] = R[i], [bx, bz] = R[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; bh = RH[r][i] + (RH[r][i + 1] - RH[r][i]) * t; }
  } });
  return { d: best, h: bh };
}
export const bridgeAt = (x, z) => riverDist(x, z) < 24 && road(x, z).d < 6;
export function height(x, z) {
  const k = Math.round(x * 2) * 100003 + Math.round(z * 2); const c = HCACHE.get(k); if (c !== undefined) return c;
  let h = rawHeight(x, z);
  const rd = road(x, z); if (rd.d < 14) { const t = Math.max(0, (rd.d - 5) / 9), e = t * t * (3 - 2 * t); h = rd.h + (h - rd.h) * e; }
  for (const p of PADS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r) { const t = Math.max(0, (d - p.r * 0.6) / (p.r * 0.4)), e = t * t * (3 - 2 * t); h = p.h + (h - p.h) * e; } }
  if (HCACHE.size > 400000) HCACHE.clear();
  HCACHE.set(k, h); return h;
}
export function slope(x, z) { const e = 1.5; return Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e); }
export const isWater = (x, z) => height(x, z) < SEA - 0.4;
export const isLava = (x, z) => Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < 34;
export { VOLCANO, CITY };

// ---------------------------------------------------------------- lieux et bâtiments
// Chaque bâtiment : { t: type, x, z, w, d, h, a: angle, solid } — les solides bloquent la marche
export const PLACES = [];
export const BUILDINGS = [];
const B = (t, x, z, w, d, h, a = 0, extra = {}) => { BUILDINGS.push({ t, x: +x.toFixed(2), z: +z.toFixed(2), w, d, h, a: +a.toFixed(4), solid: true, ...extra }); };
(function layout() {
  // Valoria : remparts circulaires avec 4 portes, château au nord, maisons, place et fontaine
  PLACES.push({ id: 'valoria', name: 'Valoria', x: CITY.x, z: CITY.z + 20, kind: 'ville' });
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2;
    if ([0, 10, 20, 30].includes(i)) continue; // portes (sud, ouest, nord, est)
    const x = CITY.x + Math.sin(a) * CITY.r, z = CITY.z + Math.cos(a) * CITY.r, L = 2 * Math.PI * CITY.r / n + 0.6;
    B('rempart', x, z, L, 4, 11, a);
    if (i % 5 === 2) B('tour', CITY.x + Math.sin(a) * CITY.r, CITY.z + Math.cos(a) * CITY.r, 9, 9, 20, a);
  }
  B('donjon', CITY.x, CITY.z - 70, 30, 22, 34, 0);
  for (const [dx, dz] of [[-19, -13], [19, -13], [-19, 13], [19, 13]]) B('tour', CITY.x + dx, CITY.z - 70 + dz, 8, 8, 42, 0);
  B('fontaine', CITY.x, CITY.z + 20, 10, 10, 4, 0, { round: true });
  const r = rng(77);
  for (let k = 0; k < 46; k++) {
    const a = r() * Math.PI * 2, d = 38 + r() * 70, x = CITY.x + Math.sin(a) * d, z = CITY.z + 20 + Math.cos(a) * d;
    if (z < CITY.z - 40 && Math.abs(x - CITY.x) < 36) continue; // cour du château
    if (Math.abs(x - CITY.x) < 7 || Math.abs(z - CITY.z - 20) < 6) continue; // grandes rues en croix
    if (BUILDINGS.some(b => Math.hypot(b.x - x, b.z - z) < 15)) continue;
    B('maison', x, z, 9 + r() * 5, 8 + r() * 4, 7 + r() * 5, Math.atan2(x - CITY.x, z - CITY.z - 20) + Math.PI, { style: k % 4 });
  }
  // villages
  const village = (id, name, x, z, kind, count, t) => {
    PLACES.push({ id, name, x, z, kind }); const rr = rng(id.length * 131 + count);
    for (let k = 0, tries = 0; k < count && tries < 200; tries++) {
      const a = rr() * Math.PI * 2, d = 16 + rr() * 34, bx = x + Math.sin(a) * d, bz = z + Math.cos(a) * d;
      if (BUILDINGS.some(b => Math.hypot(b.x - bx, b.z - bz) < 13) || roadDist(bx, bz) < 8 || height(bx, bz) < 0.5) continue;
      B(t, bx, bz, t === 'tente' ? 7 : 8 + rr() * 3, t === 'tente' ? 7 : 7 + rr() * 3, t === 'hutte' ? 6 : 6 + rr() * 3, a + Math.PI, { style: k % 4 }); k++;
    }
  };
  village('clairval', 'Clairval', 30, 330, 'village', 10, 'maison');
  village('sylvebourg', 'Sylvebourg', -420, 230, 'village', 7, 'cabane');
  village('roseaux', 'Les Roseaux', 410, 300, 'village', 7, 'hutte');
  village('oasis', 'Oasis de Kesh', 430, -200, 'village', 8, 'tente');
  village('fortgivre', 'Fort-Givre', -95, -395, 'village', 6, 'maison');
  village('cendrebourg', 'Avant-poste des Cendres', -330, -300, 'village', 5, 'maison');
  // monuments par région
  B('temple', 590, -330, 34, 34, 24, 0); PLACES.push({ id: 'temple', name: 'Temple du Soleil Noir', x: 590, z: -300, kind: 'donjon' });
  const rr = rng(4242);
  for (let k = 0; k < 22; k++) { const a = rr() * 6.28, d = 30 + rr() * 60; B('colonne', 590 + Math.sin(a) * d, -330 + Math.cos(a) * d, 2.4, 2.4, 3 + rr() * 9, rr() * 6, { round: true, broken: rr() < 0.6 }); }
  for (let k = 0; k < 14; k++) { const a = rr() * 6.28, d = 20 + rr() * 50; B('ruine', -520 + Math.sin(a) * d, 120 + Math.cos(a) * d, 4 + rr() * 6, 1.4, 2 + rr() * 5, rr() * 6); }
  PLACES.push({ id: 'ruines', name: 'Ruines Sylvestres', x: -520, z: 120, kind: 'ruines' });
  B('grotte', -30, -538, 16, 10, 12, 0); PLACES.push({ id: 'grotte', name: 'Cavernes de Givre', x: -30, z: -524, kind: 'donjon' });
  B('crypte', 560, 420, 14, 14, 9, 0.3); PLACES.push({ id: 'crypte', name: 'Crypte Engloutie', x: 556, z: 432, kind: 'donjon' });
  PLACES.push({ id: 'volcan', name: 'Cratère d’Ignir', x: VOLCANO.x, z: VOLCANO.z, kind: 'lieu' });
  PLACES.push({ id: 'sanctuaire', name: 'Sanctuaire de l’Aube', x: -120, z: 470, kind: 'lieu' });
  B('obelisque', -120, 470, 4, 4, 14, 0);
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; B('menhir', -120 + Math.sin(a) * 16, 470 + Math.cos(a) * 16, 2.2, 1.4, 5 + (k % 3), a); }
  for (const b of BUILDINGS) b.y = height(b.x, b.z);
})();
// donjons : salles reliées, loin du continent (instance partagée du salon)
export const DUNGEONS = {
  grotte: { id: 'grotte', name: 'Cavernes de Givre', theme: 'glace', origin: [3000, 0], back: [-30, -520], lv: 58 },
  crypte: { id: 'crypte', name: 'Crypte Engloutie', theme: 'crypte', origin: [3000, 600], back: [556, 446], lv: 30 },
  temple: { id: 'temple', name: 'Temple du Soleil Noir', theme: 'temple', origin: [3000, 1200], back: [590, -290], lv: 46 },
};
for (const D of Object.values(DUNGEONS)) { // 6 salles en zigzag reliées par des couloirs
  const r = rng(D.id.length * 999), [ox, oz] = D.origin; D.rooms = [];
  let x = ox, z = oz;
  for (let i = 0; i < 6; i++) { const w = i === 5 ? 46 : 22 + r() * 14, d = i === 5 ? 46 : 22 + r() * 14; D.rooms.push({ x, z, w, d }); x += 52 + r() * 10; z += (i % 2 ? -1 : 1) * (20 + r() * 20); }
  D.halls = D.rooms.slice(1).map((b, i) => { const a = D.rooms[i]; return { ax: a.x, az: a.z, bx: b.x, bz: b.z, w: 7 }; });
  D.entry = { x: ox - 6, z: oz }; D.exit = { x: ox - 9, z: oz };
}
export const inDungeon = x => x > 2000;
export function dungeonAt(x, z) { if (!inDungeon(x)) return null; return Object.values(DUNGEONS).find(D => Math.abs(z - D.origin[1]) < 300) || null; }
function inRooms(D, x, z, rad) {
  for (const R of D.rooms) if (Math.abs(x - R.x) < R.w / 2 - rad && Math.abs(z - R.z) < R.d / 2 - rad) return true;
  for (const H of D.halls) { const dx = H.bx - H.ax, dz = H.bz - H.az, L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - H.ax) * dx + (z - H.az) * dz) / L)); if (Math.hypot(x - H.ax - dx * t, z - H.az - dz * t) < H.w / 2 - rad) return true; }
  return false;
}

// ---------------------------------------------------------------- marche et collisions
const CELL = 32, GRID = new Map();
for (const b of BUILDINGS) {
  const R = Math.hypot(b.w, b.d) / 2;
  for (let i = Math.floor((b.x - R) / CELL); i <= Math.floor((b.x + R) / CELL); i++) for (let j = Math.floor((b.z - R) / CELL); j <= Math.floor((b.z + R) / CELL); j++) { const k = i + ',' + j; if (!GRID.has(k)) GRID.set(k, []); GRID.get(k).push(b); }
}
// repousse un cercle (x, z, rayon) hors des bâtiments ; renvoie la position corrigée
export function pushOut(x, z, rad, above = -1e9) {
  for (const b of GRID.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) {
    if (!b.solid || above > b.y + b.h + 0.5) continue;
    if (b.round) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), m = b.w / 2 + rad; if (d < m && d > 1e-4) { x = b.x + dx / d * m; z = b.z + dz / d * m; } continue; }
    const c = Math.cos(b.a), s = Math.sin(b.a), lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c, hw = b.w / 2 + rad, hd = b.d / 2 + rad;
    if (Math.abs(lx) < hw && Math.abs(lz) < hd) {
      const px = hw - Math.abs(lx), pz = hd - Math.abs(lz); let nx = lx, nz = lz;
      if (px < pz) nx = Math.sign(lx || 1) * hw; else nz = Math.sign(lz || 1) * hd;
      x = b.x + nx * c + nz * s; z = b.z - nx * s + nz * c;
    }
  }
  return [x, z];
}
// déplacement autorisé de (x0,z0) vers (x1,z1) ? renvoie la position finale
export function move(x0, z0, x1, z1, rad = 0.45) {
  const D = dungeonAt(x0, z0);
  if (D) { if (inRooms(D, x1, z1, rad)) return [x1, z1]; if (inRooms(D, x1, z0, rad)) return [x1, z0]; if (inRooms(D, x0, z1, rad)) return [x0, z1]; return [x0, z0]; }
  const ok = (x, z) => Math.abs(x) < HALF - 30 && Math.abs(z) < HALF - 30 && height(x, z) > SEA - 1.3 && !isLava(x, z) && (slope(x, z) < 1.15 || height(x, z) <= height(x0, z0));
  let x = x1, z = z1;
  if (!ok(x, z)) { if (ok(x1, z0)) z = z0; else if (ok(x0, z1)) x = x0; else return [x0, z0]; }
  return pushOut(x, z, rad);
}
// un point (x, y, z) est-il dans un bâtiment ? (caméra)
export function solidAt(x, y, z) {
  for (const b of GRID.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) {
    if (y > b.y + b.h + Math.min(b.w, b.d) * 0.4 + 1) continue;
    if (b.round) { if (Math.hypot(x - b.x, z - b.z) < b.w / 2) return true; continue; }
    const c = Math.cos(b.a), s = Math.sin(b.a), lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c;
    if (Math.abs(lx) < b.w / 2 + 0.3 && Math.abs(lz) < b.d / 2 + 0.3) return true;
  }
  return false;
}
export const walkable = (x, z) => { const D = dungeonAt(x, z); return D ? inRooms(D, x, z, 0.2) : true; };
export const groundY = (x, z) => dungeonAt(x, z) ? 0 : Math.max(height(x, z), SEA - 1.1);
// vol (montures volantes) : y = altitude absolue ; seuls les bâtiments plus hauts que y bloquent
export function moveAir(x0, z0, x1, z1, y, rad = 0.9) {
  if (inDungeon(x0) || Math.abs(x1) > HALF - 30 || Math.abs(z1) > HALF - 30) return [x0, z0];
  return pushOut(x1, z1, rad, y);
}
