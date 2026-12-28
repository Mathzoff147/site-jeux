// =====================================================================
//  ROYAUMES D'ÉTHER — rendu 3D (Three.js)
//  Le monde reste en 2D côté serveur (x, y au sol) : ici, x → X, y → Z,
//  la hauteur est Y. Ce module ne fait que dessiner ; mmo.js garde l'interface.
// =====================================================================
import * as THREE from 'three';
import * as A from '../lib/assets.js';

const IMG = '/img/mmo/';
// sol de chaque zone : texture + teinte
const GROUND = {
  plaines: ['herbe', '#ffffff'], foret: ['herbe', '#8fae7c'], ville: ['paves', '#ffffff'], desert: ['sable', '#ffffff'], cote: ['sable', '#fff6e0'],
  marais: ['marais', '#ffffff'], montagnes: ['neige', '#ffffff'], volcan: ['lave', '#ffffff'], cimetiere: ['cimetiere', '#c9c9c0'],
  pics: ['neige', '#cfe0ff'], enfers: ['lave', '#ff9d8a'], jungle: ['herbe', '#7aa569'],
};
// ciel / brouillard / ambiance par zone : [ciel, brouillard, lumière, particules]
const MOOD = {
  plaines: ['#9fd3ff', '#cfe6f5', 1.0, null], foret: ['#87b9a3', '#8fb3a0', 0.85, 'luciole'], ville: ['#a8d4ff', '#d4e4f0', 1.0, null], desert: ['#f2d49b', '#f0dcb0', 1.1, null],
  cote: ['#8fd3ff', '#cdeaf7', 1.05, null], marais: ['#6f8a76', '#6d8371', 0.7, 'luciole'], montagnes: ['#c8d8ea', '#e2ebf5', 0.95, 'neige'], volcan: ['#5a2418', '#6b2c1c', 0.75, 'braise'],
  cimetiere: ['#3b4a48', '#46524f', 0.55, 'luciole'], pics: ['#b9d2f0', '#dbe8f7', 0.95, 'neige'], enfers: ['#3a0d0a', '#4a1410', 0.65, 'braise'], jungle: ['#6e9f7c', '#7fa88a', 0.8, 'luciole'],
};
const loader = new THREE.TextureLoader(), texCache = new Map();
function tex(name, rep = 1) {
  const k = name + rep; if (texCache.has(k)) return texCache.get(k);
  const t = loader.load(IMG + name + '.webp'); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(k, t); return t;
}
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...o });
const glow = (c, i = 1.4) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 });
const G = { box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 16, 12), cyl: new THREE.CylinderGeometry(1, 1, 1, 12), cone: new THREE.ConeGeometry(1, 1, 12), ico: new THREE.IcosahedronGeometry(1, 0), oct: new THREE.OctahedronGeometry(1, 0), dode: new THREE.DodecahedronGeometry(1, 0) };
function part(geo, m, sx, sy, sz, x = 0, y = 0, z = 0, parent) { const o = new THREE.Mesh(geo, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; parent?.add(o); return o; }

// ---------------------------------------------------------------- personnages
const WEAPON = {
  epee: (g, M) => { part(G.box, mat('#d6d3d1', { metalness: 0.7, roughness: 0.3 }), 2, 22, 4, 0, 11, 0, g); part(G.box, mat('#78350f'), 2.4, 2, 9, 0, 0, 0, g); },
  baton: (g, M) => { part(G.cyl, mat('#8b5a2b'), 1.4, 34, 1.4, 0, 8, 0, g); part(G.sph, glow('#60a5fa', 2), 3.6, 3.6, 3.6, 0, 26, 0, g); },
  arc: (g, M) => { const t = new THREE.Mesh(new THREE.TorusGeometry(13, 1.1, 6, 16, Math.PI), mat('#8b5a2b')); t.rotation.z = -Math.PI / 2; t.position.y = 6; t.castShadow = true; g.add(t); },
  dagues: (g, M) => { part(G.box, mat('#e5e7eb', { metalness: 0.7, roughness: 0.3 }), 1.6, 12, 3, 0, 6, 0, g); },
};
// silhouette humaine : corps, tête, bras, jambes (les membres sont gardés pour l'animation)
function humanoid({ body, skin, scale = 1, weapon, race, eyes = '#1c1917', hood, crown, horns, wings, robe }) {
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g); g.scale.setScalar(scale);
  const B = mat(body), S = mat(skin);
  const legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * 4.5, 16, 0); part(G.box, mat(robe ? body : '#3f3a33'), 5, 16, 5, 0, -8, 0, l); g.add(l); return l; });
  if (robe) part(G.cone, B, 13, 22, 13, 0, 10, 0, g);
  part(G.box, B, 16, 18, 10, 0, 25, 0, g); part(G.box, mat('#4a3420'), 16.4, 2.5, 10.4, 0, 17, 0, g);
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 10, 32, 0); part(G.box, B, 4.5, 15, 4.5, 0, -7, 0, a); part(G.sph, S, 2.8, 2.8, 2.8, 0, -15, 0, a); g.add(a); return a; });
  const head = part(G.box, S, 11, 11, 10, 0, 40, 0, g);
  for (const s of [-1, 1]) part(G.box, mat(eyes, eyes !== '#1c1917' ? { emissive: eyes, emissiveIntensity: 1.5 } : {}), 1.8, 1.8, 0.6, s * 2.6, 40.5, 5.1, g);
  if (race === 'elfe') for (const s of [-1, 1]) { const e = part(G.cone, S, 1.6, 7, 1.6, s * 7, 43, 0, g); e.rotation.z = -s * 1.1; }
  if (race === 'orc') for (const s of [-1, 1]) part(G.cone, mat('#f5f5f4'), 0.9, 3, 0.9, s * 2.5, 36.5, 5.2, g);
  if (race === 'nain') { const b = part(G.cone, mat('#a16207'), 5.5, 10, 3, 0, 32, 5, g); b.rotation.x = Math.PI; }
  if (hood) { part(G.box, mat(hood), 12.5, 7, 11.5, 0, 45, -0.5, g); }
  else part(G.box, mat(race === 'mortvivant' ? '#57534e' : '#3f2a1d'), 11.6, 3.5, 10.6, 0, 46.5, 0, g);
  if (crown) for (let k = 0; k < 5; k++) part(G.cone, glow(crown, 0.6), 1.3, 4, 1.3, -4 + k * 2, 49.5, 4, g);
  if (horns) for (const s of [-1, 1]) { const h = part(G.cone, mat(horns), 1.8, 10, 1.8, s * 5, 49, 0, g); h.rotation.z = -s * 0.5; }
  if (wings) for (const s of [-1, 1]) { const w = part(G.box, mat(wings, { side: THREE.DoubleSide }), 26, 18, 0.8, s * 15, 34, -7, g); w.rotation.y = s * 0.5; w.rotation.z = s * 0.25; root.userData.wings = (root.userData.wings || []).concat(w); }
  if (weapon) { const wg = new THREE.Group(); wg.position.set(0, -15, 2); wg.rotation.x = Math.PI / 2.4; WEAPON[weapon]?.(wg); arms[1].add(wg); }
  if (weapon === 'dagues') { const wg = new THREE.Group(); wg.position.set(0, -15, 2); wg.rotation.x = Math.PI / 2.4; WEAPON.dagues(wg); arms[0].add(wg); }
  Object.assign(root.userData, { legs, arms, body: g, h: 52 * scale });
  return root;
}
// créatures : une forme simple par « shape » du contenu
function creature(shape, color, size, boss) {
  const s = size / 16, C = mat(color), D2 = mat(new THREE.Color(color).multiplyScalar(0.6)), root = new THREE.Group(), g = new THREE.Group(); root.add(g); g.scale.setScalar(s);
  const E = c => glow(c, 2), legs = [];
  const leg = (x, z, h = 10, w = 3.5) => { const l = new THREE.Group(); l.position.set(x, h, z); part(G.box, D2, w, h, w, 0, -h / 2, 0, l); g.add(l); legs.push(l); };
  let H = 30;
  switch (shape) {
    case 'beast': part(G.box, C, 12, 11, 22, 0, 15, 0, g); part(G.box, C, 9, 9, 10, 0, 20, 13, g); part(G.box, D2, 5, 4, 5, 0, 18, 19, g); for (const sd of [-1, 1]) { part(G.box, E('#fde047'), 1.2, 1.2, 0.5, sd * 2.5, 22, 18.2, g); part(G.cone, D2, 1.6, 4, 1.6, sd * 3, 26, 12, g); } leg(-4, 7); leg(4, 7); leg(-4, -7); leg(4, -7); part(G.box, D2, 2, 2, 10, 0, 18, -14, g); H = 28; break;
    case 'spider': part(G.sph, C, 10, 7, 12, 0, 10, -6, g); part(G.sph, D2, 6, 5, 6, 0, 9, 7, g); for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const l = new THREE.Group(); l.position.set(sd * 5, 10, 4 - k * 4); const p = part(G.box, D2, 16, 1.6, 1.6, sd * 8, 0, 0, l); p.rotation.z = sd * -0.5; g.add(l); legs.push(l); } for (const sd of [-1, 1]) part(G.sph, E('#ef4444'), 1, 1, 1, sd * 2, 11, 12.5, g); H = 20; break;
    case 'slime': { const m = part(G.sph, mat(color, { transparent: true, opacity: 0.8, roughness: 0.2 }), 13, 10, 13, 0, 10, 0, g); root.userData.squash = m; for (const sd of [-1, 1]) part(G.sph, mat('#fff'), 1.8, 1.8, 1.8, sd * 4, 13, 11, g); H = 22; break; }
    case 'crab': part(G.sph, C, 13, 6, 10, 0, 9, 0, g); for (const sd of [-1, 1]) { part(G.sph, C, 4, 3, 4, sd * 14, 12, 8, g); for (let k = 0; k < 3; k++) leg(sd * 10, -4 + k * 4, 7, 2); part(G.sph, mat('#111'), 1.2, 1.2, 1.2, sd * 3, 15, 8, g); } H = 18; break;
    case 'elemental': { const core = part(G.ico, glow(color, 1.2), 10, 12, 10, 0, 26, 0, g); root.userData.spin = core; for (let k = 0; k < 4; k++) { const o = part(G.oct, glow(color, 0.8), 3, 3, 3, Math.cos(k * 1.57) * 15, 26, Math.sin(k * 1.57) * 15, g); (root.userData.orbit ||= []).push(o); } H = 42; break; }
    case 'ghost': { const m = mat(color, { transparent: true, opacity: 0.65, emissive: color, emissiveIntensity: 0.4 }); part(G.cone, m, 11, 28, 11, 0, 22, 0, g).rotation.x = Math.PI; part(G.sph, m, 9, 9, 9, 0, 34, 0, g); for (const sd of [-1, 1]) part(G.sph, E('#a5f3fc'), 1.6, 1.6, 1.6, sd * 3, 35, 8, g); root.userData.float = true; H = 46; break; }
    case 'dragon': { part(G.sph, C, 12, 10, 20, 0, 22, 0, g); const nk = part(G.box, C, 6, 6, 14, 0, 30, 16, g); nk.rotation.x = -0.6; part(G.box, C, 9, 7, 12, 0, 36, 24, g); for (const sd of [-1, 1]) { part(G.box, E('#fde047'), 1.4, 1.4, 0.5, sd * 3, 38, 30.2, g); part(G.cone, D2, 1.5, 6, 1.5, sd * 3, 42, 20, g); const w = new THREE.Group(); w.position.set(sd * 8, 28, 0); const p = part(G.box, mat(new THREE.Color(color).multiplyScalar(0.75), { side: THREE.DoubleSide }), 30, 1, 18, sd * 15, 0, 0, w); g.add(w); (root.userData.wings ||= []).push(w); } part(G.cone, C, 4, 22, 4, 0, 20, -20, g).rotation.x = -1.7; leg(-6, 8, 14); leg(6, 8, 14); leg(-6, -8, 14); leg(6, -8, 14); H = 46; break; }
    case 'golem': { part(G.box, C, 24, 22, 15, 0, 34, 0, g); part(G.box, D2, 12, 10, 11, 0, 50, 2, g); for (const sd of [-1, 1]) { part(G.box, E('#e0f2fe'), 2.2, 1.6, 0.5, sd * 3, 51, 7.8, g); const a = new THREE.Group(); a.position.set(sd * 16, 42, 0); part(G.box, C, 8, 26, 8, 0, -12, 0, a); part(G.dode, glow(color, 0.5), 6, 6, 6, 0, -26, 0, a); g.add(a); (root.userData.arms ||= []).push(a); } for (let k = 0; k < 5; k++) { const c = part(G.oct, glow('#bae6fd', 0.9), 3, 9, 3, -8 + k * 4, 48 + (k % 2) * 4, -6, g); c.rotation.z = (k - 2) * 0.3; } leg(-6, 0, 22, 8); leg(6, 0, 22, 8); H = 62; break; }
    case 'demon': { const d = humanoid({ body: color, skin: color, scale: 1.25, horns: '#1c1917', wings: '#450a0a', eyes: '#fde047' }); root.remove(g); root.add(d); g.scale.setScalar(1); d.scale.setScalar(s); Object.assign(root.userData, d.userData, { h: 52 * 1.25 * s }); return finishCreature(root, size, boss, color); }
    case 'serpent': for (let k = 0; k < 8; k++) { const p = part(G.sph, k % 2 ? C : D2, 5 - k * 0.35, 5 - k * 0.35, 5 - k * 0.35, 0, 5 + (k === 0 ? 8 : 0), 10 - k * 7, g); (root.userData.segs ||= []).push(p); } for (const sd of [-1, 1]) part(G.sph, E('#fde047'), 0.9, 0.9, 0.9, sd * 2, 15, 13, g); H = 20; break;
    case 'plant': part(G.cyl, mat('#15803d'), 2.5, 22, 2.5, 0, 11, 0, g); { const hd = part(G.sph, mat('#be123c'), 9, 7, 9, 0, 26, 2, g); root.userData.spin = hd; } for (let k = 0; k < 4; k++) { const l = part(G.box, C, 14, 1, 5, 0, 3, 0, g); l.rotation.y = k * 0.8; l.position.set(Math.cos(k * 0.8) * 7, 3, -Math.sin(k * 0.8) * 7); } H = 36; break;
    default: { // humanoid, undead, troll, pharaoh, lich
      const k = shape === 'troll' ? 1.3 : 1;
      const h = humanoid({ body: color, scale: k, skin: shape === 'undead' || shape === 'lich' ? '#d6d3d1' : shape === 'troll' ? '#6b8f71' : shape === 'pharaoh' ? '#e7d8b8' : '#e2b08a', eyes: shape === 'undead' || shape === 'lich' ? '#67e8f9' : '#1c1917', crown: shape === 'lich' ? '#a5b4fc' : shape === 'pharaoh' ? '#facc15' : null, hood: shape === 'pharaoh' ? '#1d4ed8' : null, robe: shape === 'lich' || shape === 'pharaoh', weapon: shape === 'lich' ? 'baton' : 'epee' });
      root.remove(g); root.add(h); h.scale.setScalar(s); Object.assign(root.userData, h.userData, { h: 52 * k * s }); return finishCreature(root, size, boss, color);
    }
  }
  Object.assign(root.userData, { legs, h: H * s, body: g });
  return finishCreature(root, size, boss, color);
}
function finishCreature(root, size, boss, color) {
  if (boss) { root.scale.multiplyScalar(1.15); const l = new THREE.PointLight(color, 2.5, size * 9, 1.5); l.position.y = size * 1.5; root.add(l); const ring = new THREE.Mesh(new THREE.RingGeometry(size * 1.3, size * 1.6, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.5; root.add(ring); root.userData.aura = ring; root.userData.h *= 1.15; }
  return root;
}
function animate(o, t, moving, id) {
  if (o.userData.rig) return animateRig(o.userData, t, moving);
  const u = o.userData, sw = moving ? Math.sin(t * 11 + id) * 0.7 : 0;
  if (u.legs) u.legs.forEach((l, i) => { l.rotation.x = (i % 2 ? sw : -sw); });
  if (u.arms) u.arms.forEach((a, i) => { a.rotation.x = (i % 2 ? -sw : sw) * 0.6 + (u.atk > 0 && i === 1 ? -1.6 * u.atk : 0); });
  if (u.body) u.body.position.y = moving ? Math.abs(Math.sin(t * 11 + id)) * 1.5 : Math.sin(t * 2 + id) * 0.4;
  if (u.wings) u.wings.forEach((w, i) => { w.rotation.z = (i % 2 ? 1 : -1) * (0.25 + Math.sin(t * 6 + id) * 0.35); });
  if (u.spin) u.spin.rotation.y = t * 1.5;
  if (u.orbit) u.orbit.forEach((m, k) => { const a = t * 1.8 + k * 1.57; m.position.set(Math.cos(a) * 15, 26 + Math.sin(t * 3 + k) * 3, Math.sin(a) * 15); m.rotation.y = t * 3; });
  if (u.squash) { const q = 1 + Math.sin(t * 6 + id) * 0.1; u.squash.scale.set(13 / q, 10 * q, 13 / q); }
  if (u.float) o.children[0].position.y = 6 + Math.sin(t * 2 + id) * 3;
  if (u.segs) u.segs.forEach((p, k) => { p.position.x = Math.sin(t * 5 - k * 0.8 + id) * (moving ? 4 : 1.5); });
  if (u.aura) { u.aura.rotation.z = t * 0.5; u.aura.material.opacity = 0.3 + Math.sin(t * 3) * 0.15; }
}

// modèle GLB animé : clips nommés (voir tools/assets.js CLIPS), fondus enchaînés
function animateRig(u, t, moving) {
  const r = u.rig, dt = Math.min(0.1, t - (u.lt ?? t)); u.lt = t;
  if (u.dead) { if (r.current !== r.clip('death')) r.play('death', { once: true }); }
  else if (u.atk > 0.95 && !u.atkOn) { u.atkOn = 1; r.play('attack_1', { once: true, fade: 0.08 }); }
  else if (!(u.atk > 0)) { u.atkOn = 0; r.play(moving ? 'run' : 'idle'); }
  r.mixer.update(dt);
}

// ---------------------------------------------------------------- décor
function decoPart(kind) { // [géométrie, matériau, sx, sy, sz, y] par élément de décor
  switch (kind) {
    case 'tree': return [[G.cyl, mat('#5b3a1a'), 3, 18, 3, 9], [G.dode, mat('#2f6b2a'), 15, 14, 15, 26], [G.dode, mat('#3a7d32'), 10, 10, 10, 36]];
    case 'jungle': return [[G.cyl, mat('#4a3420'), 3, 30, 3, 15], [G.dode, mat('#166534'), 18, 10, 18, 32], [G.dode, mat('#15803d'), 13, 9, 13, 40]];
    case 'pine': return [[G.cyl, mat('#4a3420'), 2.5, 12, 2.5, 6], [G.cone, mat('#1f4d2c'), 15, 22, 15, 20], [G.cone, mat('#2b5e3a'), 11, 16, 11, 30], [G.cone, mat('#e8f1f8'), 6, 9, 6, 38]];
    case 'palm': return [[G.cyl, mat('#8b5a2b'), 2.5, 34, 2.5, 17], [G.cone, mat('#3f8f3a'), 20, 6, 20, 36]];
    case 'cactus': return [[G.cyl, mat('#4d7c0f'), 4, 26, 4, 13], [G.cyl, mat('#4d7c0f'), 2.6, 10, 2.6, 18]];
    case 'grave': return [[G.box, mat('#6b7280'), 12, 18, 4, 9], [G.box, mat('#4b5563'), 14, 2, 6, 1]];
    case 'house': return [[G.box, mat('#c8a27a'), 70, 40, 56, 20], [G.cone, mat('#7f1d1d'), 56, 30, 56, 55, 4], [G.box, mat('#3f1d0c'), 14, 22, 2, 11, 0, 28]];
    case 'crystal': return [[G.oct, glow('#7dd3fc', 0.6), 7, 24, 7, 12], [G.oct, glow('#bae6fd', 0.5), 4, 14, 4, 7]];
    case 'spike': return [[G.cone, mat('#1c1917'), 8, 30, 8, 15], [G.cone, glow('#ef4444', 0.4), 3, 10, 3, 4]];
    case 'swamp': return [[G.cyl, mat('#1f3d34', { transparent: true, opacity: 0.85, roughness: 0.1 }), 22, 0.6, 22, 0.4], [G.cyl, mat('#3f3426'), 1.6, 20, 1.6, 10]];
    case 'lava': return [[G.cyl, mat('#2a1410'), 26, 1.2, 26, 0.6], [G.cyl, glow('#f97316', 1.6), 19, 1.4, 19, 0.8]];
    default: return [[G.dode, mat('#78716c'), 13, 9, 11, 4]];
  }
}
function instanced(list, kind, scene, seed) {
  const parts = decoPart(kind), r = rnd(seed), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), out = [];
  const tf = list.map(o => ({ x: o.x, y: o.y, s: (o.r ? o.r / (kind === 'house' ? 40 : 18) : 1) * (kind === 'house' ? 1 : 0.8 + r() * 0.45), a: r() * 6.28 }));
  for (const [geo, m, sx, sy, sz, py, px = 0, pz = 0] of parts) {
    const im = new THREE.InstancedMesh(geo, m, tf.length); im.castShadow = kind !== 'swamp' && kind !== 'lava'; im.receiveShadow = true;
    tf.forEach((t, i) => { const c = Math.cos(t.a), s = Math.sin(t.a); q.setFromEuler(e.set(0, t.a, 0)); M.compose(new THREE.Vector3(t.x + (px * c + pz * s) * t.s, py * t.s, t.y + (-px * s + pz * c) * t.s), q, new THREE.Vector3(sx * t.s, sy * t.s, sz * t.s)); im.setMatrixAt(i, M); });
    scene.add(im); out.push(im);
  }
  return out;
}
const DETAIL = { // petits détails décoratifs (sans collision) pour remplir le monde
  herbe: [[G.cone, mat('#4d7c0f'), 1.5, 6, 1.5, 3], [G.sph, mat('#fde68a'), 1.2, 1.2, 1.2, 1]], sable: [[G.dode, mat('#c2a26a'), 3, 2, 3, 1]], neige: [[G.dode, mat('#f1f5f9'), 5, 2.4, 5, 1]],
  lave: [[G.dode, mat('#292524'), 4, 3, 4, 1.5]], marais: [[G.cone, mat('#3f6212'), 1.4, 9, 1.4, 4.5]], cimetiere: [[G.dode, mat('#78716c'), 2.5, 2, 2.5, 1]], paves: [],
};

// ---------------------------------------------------------------- moteur
export function create(parent, ST) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const cv = renderer.domElement; cv.className = 'mo-3d'; parent.prepend(cv);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 5, 6000);
  scene.fog = new THREE.Fog('#cfe6f5', 900, 2600); scene.background = new THREE.Color('#9fd3ff');
  const hemi = new THREE.HemisphereLight('#ffffff', '#5b4a3a', 1.1), sun = new THREE.DirectionalLight('#fff4dd', 2.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -700, right: 700, top: 700, bottom: -700, near: 10, far: 2400 }); sun.shadow.bias = -0.0008;
  scene.add(hemi, sun, sun.target);
  const heroLight = new THREE.PointLight('#ffd9a0', 0, 700, 1.4); heroLight.position.y = 80; scene.add(heroLight);
  let world = new THREE.Group(), key = null; scene.add(world);
  const ents = new Map(), dyn = new THREE.Group(), fxg = new THREE.Group(), teleG = new THREE.Group(); scene.add(dyn, fxg, teleG);
  const R = { yaw: 0, dist: 620, pitch: 0.95, cam: new THREE.Vector3(), fx: [], canvas: cv };
  const resize = () => { const r = parent.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); R.w = r.width; R.h = r.height; };
  const ro = new ResizeObserver(resize); ro.observe(parent); resize();
  // assets GLB : chargés quand ils existent ; sinon modèle provisoire SIGNALÉ (badge + console)
  let assetsReady = false; A.init().then(() => { assetsReady = true; });
  const badge = document.createElement('div'); badge.className = 'mo-ph';
  badge.style.cssText = 'position:absolute;left:8px;bottom:8px;z-index:5;padding:3px 8px;border-radius:6px;background:rgba(120,53,15,.85);color:#fde68a;font:600 11px system-ui;pointer-events:auto;display:none';
  parent.append(badge);

  // ambiance : particules autour de la caméra (neige, braises, lucioles)
  const PN = 500, pg = new THREE.BufferGeometry(), pp = new Float32Array(PN * 3); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pm = new THREE.PointsMaterial({ size: 4, transparent: true, depthWrite: false, opacity: 0.9 }), pts = new THREE.Points(pg, pm); pts.frustumCulled = false; scene.add(pts);
  for (let i = 0; i < PN; i++) { pp[i * 3] = (Math.random() - 0.5) * 1600; pp[i * 3 + 1] = Math.random() * 400; pp[i * 3 + 2] = (Math.random() - 0.5) * 1600; }

  function buildWorld() {
    const g = new THREE.Group();
    for (const z of Object.values(ST.zones)) {
      A.note('environments/' + z.id); // shortcut: les kits de décor GLB ne sont pas encore branchés sur instanced() ; décor provisoire signalé jusqu'au premier kit validé
      const [tx, tint] = GROUND[z.id] || ['herbe', z.theme.ground], r = z.rect;
      const t = tex('sol-' + tx).clone(); t.needsUpdate = true; t.repeat.set(r.w / 220, r.h / 220);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.h), mat(tint, { map: t, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set(r.x + r.w / 2, 0, r.y + r.h / 2); m.receiveShadow = true; g.add(m);
      // petits détails
      const d = DETAIL[tx] || [], rr = rnd(r.x * 7 + r.y + 11), n = Math.round(r.w * r.h / 9000);
      for (const [geo, mm, sx, sy, sz, py] of d) { const im = new THREE.InstancedMesh(geo, mm, n), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const s = 0.6 + rr() * 0.9; M.compose(new THREE.Vector3(r.x + rr() * r.w, py * s, r.y + rr() * r.h), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rr() * 6.28, 0)), new THREE.Vector3(sx * s, sy * s, sz * s)); im.setMatrixAt(i, M); } im.receiveShadow = true; g.add(im); }
    }
    // obstacles du serveur
    const byKind = {}; for (const o of ST.obs) (byKind[o.k] ||= []).push(o);
    for (const [k, l] of Object.entries(byKind)) instanced(l, k, g, k.length * 97);
    // montagnes lointaines autour du monde (impression de monde ouvert)
    const W = ST.world, rr = rnd(42), mm = mat('#6b7a8a', { flatShading: true });
    for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283, rx = W.w * 0.5 + 900, rz = W.h * 0.5 + 900, h = 300 + rr() * 500; const c = part(G.cone, mm, 260 + rr() * 260, h, 260 + rr() * 260, W.w / 2 + Math.cos(a) * rx, h / 2 - 10, W.h / 2 + Math.sin(a) * rz, g); c.castShadow = false; }
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(W.w + 6000, W.h + 6000), mat('#2f6f8f', { roughness: 0.3 })); sea.rotation.x = -Math.PI / 2; sea.position.set(W.w / 2, -2, W.h / 2); g.add(sea);
    // place de la capitale et fontaine
    const T = ST.town, plaza = new THREE.Mesh(new THREE.CircleGeometry(300, 48), mat('#ffffff', { map: (() => { const t = tex('sol-paves').clone(); t.needsUpdate = true; t.repeat.set(3, 3); return t; })() })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(T.x, 0.5, T.y - 80); plaza.receiveShadow = true; g.add(plaza);
    part(G.cyl, mat('#7c8a96'), 40, 10, 40, T.x, 5, T.y - 80, g); part(G.cyl, glow('#38bdf8', 0.5), 34, 11, 34, T.x, 5.5, T.y - 80, g); part(G.cyl, mat('#94a3b8'), 5, 34, 5, T.x, 17, T.y - 80, g); part(G.sph, glow('#7dd3fc', 1), 8, 8, 8, T.x, 36, T.y - 80, g);
    // portails des donjons
    for (const d of Object.values(ST.dungeons)) addPortal(g, d.entrance.x, d.entrance.y, '#a855f7');
    return g;
  }
  function buildDungeon(Dg) {
    const g = new THREE.Group(), { w, h } = Dg.size, t = tex('sol-donjon').clone(); t.needsUpdate = true; t.repeat.set(w / 180, h / 180);
    const tint = new THREE.Color(Dg.theme.ground).lerp(new THREE.Color('#ffffff'), 0.55);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(tint, { map: t })); f.rotation.x = -Math.PI / 2; f.position.set(w / 2, 0, h / 2); f.receiveShadow = true; g.add(f);
    const wm = mat(new THREE.Color(Dg.theme.wall).lerp(new THREE.Color('#57534e'), 0.4), { map: (() => { const x = tex('sol-donjon').clone(); x.needsUpdate = true; x.repeat.set(8, 1); return x; })() });
    for (const [x, z, sx, sz] of [[w / 2, -20, w + 80, 40], [w / 2, h + 20, w + 80, 40], [-20, h / 2, 40, h], [w + 20, h / 2, 40, h]]) { const b = part(G.box, wm, sx, 140, sz, x, 70, z, g); b.receiveShadow = true; }
    for (let x = 150; x < w; x += 300) for (const z of [12, h - 12]) { part(G.box, wm, 30, 150, 30, x, 75, z, g); part(G.sph, glow('#fb923c', 3), 5, 7, 5, x, 105, z + (z < h / 2 ? 18 : -18), g); const l = new THREE.PointLight('#fb923c', 1.6, 420, 1.6); l.position.set(x, 105, z + (z < h / 2 ? 40 : -40)); g.add(l); }
    addPortal(g, 60, h / 2, '#60a5fa');
    return g;
  }
  function addPortal(g, x, y, col) {
    const p = new THREE.Group(); p.position.set(x, 0, y);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(30, 4, 10, 32), glow(col, 1.6)); ring.position.y = 38; p.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(27, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, side: THREE.DoubleSide })); disc.position.y = 38; p.add(disc);
    for (const s of [-1, 1]) part(G.box, mat('#57534e'), 10, 76, 10, s * 36, 38, 0, p);
    const l = new THREE.PointLight(col, 2, 300, 1.5); l.position.y = 40; p.add(l); p.userData.portal = disc; g.add(p); (R.portals ||= []).push(p);
  }

  function setScene(k, Dg) {
    if (k === key) return; key = k; scene.remove(world); world.traverse(o => { if (o.isMesh && o.geometry && !Object.values(G).includes(o.geometry)) o.geometry.dispose(); }); R.portals = [];
    world = Dg ? buildDungeon(Dg) : buildWorld(); scene.add(world);
    for (const e of ents.values()) dyn.remove(e.o); ents.clear();
  }
  // entités dynamiques : créées à la volée, retirées quand elles disparaissent
  // aid : identifiant d'asset (manifeste). Le modèle provisoire est remplacé dès que le GLB est chargé.
  function ent(id, make, aid) {
    let e = ents.get(id);
    if (!e) { e = { o: make(), px: null, py: null, mv: 0, seen: 0, aid, real: false }; e.o.traverse(c => { if (c.isMesh) c.castShadow = true; }); dyn.add(e.o); ents.set(id, e); }
    if (!e.real && aid && assetsReady) {
      if (!A.usable(aid)) { A.note(aid); e.real = true; } // définitivement provisoire pour cette session
      else if (A.loaded(aid)) {
        const r = A.instance(aid, { height: e.o.userData.h }); e.real = true;
        if (r) { dyn.remove(e.o); r.o.position.copy(e.o.position); r.o.rotation.copy(e.o.rotation); r.o.userData = { rig: r, h: e.o.userData.h }; e.o = r.o; dyn.add(e.o); }
      }
    }
    return e;
  }
  function place(e, x, y, t, id, face) {
    const dx = e.px == null ? 0 : x - e.px, dy = e.py == null ? 0 : y - e.py, sp = Math.hypot(dx, dy);
    e.mv = e.mv * 0.8 + (sp > 0.4 ? 1 : 0) * 0.2;
    if (sp > 0.4) e.face = Math.atan2(dx, dy); if (face != null) e.face = face;
    e.o.position.set(x, 0, y); if (e.face != null) { let d = e.face - e.o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); e.o.rotation.y += d * 0.25; }
    e.px = x; e.py = y; animate(e.o, t, e.mv > 0.4, id); e.seen = R.tick;
  }
  const heroOf = (c, r) => humanoid({ body: ST.classes[c]?.color || '#888', skin: ST.races[r]?.skin || '#e2b08a', weapon: ST.classes[c]?.weaponType, race: r, eyes: r === 'mortvivant' ? '#facc15' : '#1c1917', hood: c === 'voleur' ? '#292524' : c === 'mage' ? '#6d28d9' : null, robe: c === 'mage' || c === 'pretre' });
  const heroAsset = (r, s) => `characters/${r}_${s === 'f' ? 'f' : 'm'}`;
  // arme équipée tenue en main (modèles GLB uniquement ; le provisoire garde son arme simplifiée)
  function wield(e, w) {
    if (!w || e.wpn === w || !e.o.userData.rig || !assetsReady) return;
    const aid = 'weapons/' + w; if (!A.usable(aid)) { A.note(aid); e.wpn = w; return; }
    if (!A.loaded(aid)) return;
    const hand = e.o.userData.rig.bone(A.HAND_R); e.wpn = w; if (!hand) { console.warn('[assets] pas d’os de main droite dans', e.aid); return; }
    if (e.wpnO) e.wpnO.removeFromParent(); e.wpnO = A.instance(aid)?.o; if (e.wpnO) hand.add(e.wpnO);
  }
  // anneau de sélection
  const selRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: '#e0a84a', transparent: true, opacity: 0.9, depthWrite: false })); selRing.rotation.x = -Math.PI / 2; scene.add(selRing);
  const nodeG = new THREE.Group(); scene.add(nodeG); const nodeMeshes = new Map();

  R.setScene = setScene;
  R.frame = function (dt, t, st) {
    R.tick = (R.tick || 0) + 1;
    const { me, players, mobs, npcs, nodes, tele, targetId, inst, zone, shake } = st;
    // personnages
    const dead = (e, d) => { e.o.userData.dead = d; e.o.rotation.z = d && !e.o.userData.rig ? 1.4 : 0; };
    const hero = ent('me', () => heroOf(me.c, me.r), heroAsset(me.r, me.s)); place(hero, me.x, me.y, t, 0, me.face); hero.o.visible = true; dead(hero, me.d); wield(hero, me.w);
    for (const p of players) { const e = ent('p' + p.id, () => heroOf(p.c, p.r), heroAsset(p.r, p.s)); place(e, p.x, p.y, t, p.id); dead(e, p.d); }
    for (const m of mobs) { const def = m.b ? ST.bosses[m.d] : ST.mobs[m.d]; if (!def) continue; const e = ent('m' + m.id, () => creature(def.shape, def.color, def.size, m.b), 'monsters/' + (m.b ? 'boss_' : '') + m.d); place(e, m.x, m.y, t, m.id); e.def = def; }
    if (!inst) for (const n of npcs) { const e = ent('n' + n.id, () => humanoid({ body: n.color, skin: '#e2b08a', weapon: n.role === 'merchant' ? null : 'epee', hood: n.role === 'merchant' ? '#92400e' : null }), 'characters/npc_' + n.id); place(e, n.x, n.y, t, 7, 0); }
    if (assetsReady && R.tick % 30 === 0) { const n = A.placeholders.size; badge.style.display = n ? '' : 'none'; badge.textContent = `🧩 Modèles provisoires : ${n}`; badge.title = 'Assets 3D pas encore produits (voir public/assets/PRODUCTION.md) :\n' + [...A.placeholders].sort().join('\n'); }
    for (const [k, e] of ents) if (e.seen !== R.tick) { dyn.remove(e.o); ents.delete(k); }
    // ressources à récolter
    const live = new Set();
    for (const n of nodes) { live.add(n.id); let o = nodeMeshes.get(n.id); if (!o) { o = new THREE.Group(); part(G.oct, glow('#fde047', 0.9), 6, 10, 6, 0, 10, 0, o); part(G.dode, mat('#78716c'), 10, 6, 10, 0, 3, 0, o); nodeG.add(o); nodeMeshes.set(n.id, o); } o.position.set(n.x, 0, n.y); o.children[0].rotation.y = t * 2; o.children[0].position.y = 12 + Math.sin(t * 3 + n.id) * 2; }
    for (const [id, o] of nodeMeshes) if (!live.has(id)) { nodeG.remove(o); nodeMeshes.delete(id); }
    // cible
    const tg = targetId != null && ents.get('m' + targetId); selRing.visible = !!tg;
    if (tg) { const s = (tg.def?.size || 16) * 1.6; selRing.scale.set(s, s, 1); selRing.position.set(tg.o.position.x, 1.2, tg.o.position.z); selRing.rotation.z = t; }
    // zones d'attaque des boss
    while (teleG.children.length) { const c = teleG.children.pop(); c.geometry.dispose(); c.material.dispose(); }
    for (const tl of tele || []) {
      const p = Math.max(0, Math.min(1, tl.p)), red = () => new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
      const add = (geo, op, y = 1.6) => { const m = new THREE.Mesh(geo, red()); m.material.opacity = op; m.rotation.x = -Math.PI / 2; m.position.set(tl.x, y, tl.y); teleG.add(m); return m; };
      if (tl.k === 'circle') { add(new THREE.CircleGeometry(tl.r, 40), 0.18); add(new THREE.CircleGeometry(tl.r * p + 0.1, 40), 0.35, 1.8); add(new THREE.RingGeometry(tl.r - 3, tl.r, 48), 0.9, 2); }
      if (tl.k === 'nova') { add(new THREE.RingGeometry(tl.safe, tl.r, 64), 0.2); add(new THREE.RingGeometry(tl.safe, tl.safe + (tl.r - tl.safe) * p + 0.1, 64), 0.35, 1.8); const s = add(new THREE.RingGeometry(tl.safe - 4, tl.safe, 48), 0.9, 2); s.material.color.set('#4cc38a'); }
      if (tl.k === 'line') { const m = add(new THREE.PlaneGeometry(tl.len, tl.w), 0.2); m.rotation.z = -tl.a; m.position.x += Math.cos(tl.a) * tl.len / 2; m.position.z += Math.sin(tl.a) * tl.len / 2;
        const f = add(new THREE.PlaneGeometry(tl.len * p + 0.1, tl.w), 0.38, 1.8); f.rotation.z = -tl.a; f.position.x += Math.cos(tl.a) * tl.len * p / 2; f.position.z += Math.sin(tl.a) * tl.len * p / 2; }
    }
    // effets de sorts
    for (let i = R.fx.length - 1; i >= 0; i--) { const f = R.fx[i]; f.t += dt; const k = f.t / f.d; if (k >= 1) { fxg.remove(f.o); R.fx.splice(i, 1); continue; } f.up(k); }
    for (const p of R.portals || []) { p.userData.portal.material.opacity = 0.35 + Math.sin(t * 3) * 0.15; p.children[0].rotation.z = t * 0.8; }
    // ambiance de la zone
    const mood = inst ? ['#140f0c', '#140f0c', 0.35, null] : MOOD[zone] || MOOD.plaines;
    scene.background.lerp(new THREE.Color(mood[0]), 0.03); scene.fog.color.lerp(new THREE.Color(mood[1]), 0.03);
    scene.fog.near = inst ? 500 : 900; scene.fog.far = inst ? 1500 : 2600;
    hemi.intensity += (mood[2] * 1.1 - hemi.intensity) * 0.03; sun.intensity += ((inst ? 0.25 : mood[2] * 2.2) - sun.intensity) * 0.03; heroLight.intensity = inst ? 3 : mood[2] < 0.7 ? 1.2 : 0;
    heroLight.position.set(me.x, 90, me.y);
    sun.position.set(me.x + 500, 900, me.y + 300); sun.target.position.set(me.x, 0, me.y);
    // particules d'ambiance
    const kind = mood[3]; pts.visible = !!kind;
    if (kind) {
      pm.color.set(kind === 'neige' ? '#ffffff' : kind === 'braise' ? '#fb923c' : '#fde68a'); pm.size = kind === 'neige' ? 5 : 4; pm.blending = kind === 'neige' ? THREE.NormalBlending : THREE.AdditiveBlending;
      for (let i = 0; i < PN; i++) { const j = i * 3; if (kind === 'neige') { pp[j + 1] -= dt * 60; pp[j] += Math.sin(t + i) * dt * 10; } else if (kind === 'braise') pp[j + 1] += dt * 45; else { pp[j] += Math.sin(t * 0.7 + i) * dt * 20; pp[j + 1] = 20 + Math.sin(t + i) * 15; }
        if (pp[j + 1] < 0) pp[j + 1] = 400; if (pp[j + 1] > 400) pp[j + 1] = 0; }
      pg.attributes.position.needsUpdate = true; pts.position.set(me.x, 0, me.y);
    }
    // caméra (orbite derrière le joueur)
    const sx = Math.sin(R.yaw), cz = Math.cos(R.yaw), dist = R.dist * (camera.aspect < 1 ? 1.6 : 1), hz = Math.sin(R.pitch) * dist, hd = Math.cos(R.pitch) * dist; // écran vertical (téléphone) : caméra plus loin
    const want = new THREE.Vector3(me.x + sx * hd, hz, me.y + cz * hd); R.cam.lerp(want, R.cam.lengthSq() ? Math.min(1, dt * 8) : 1);
    camera.position.copy(R.cam); const sh = shake || 0; camera.position.x += Math.sin(t * 41) * sh * 12; camera.position.y += Math.cos(t * 37) * sh * 12;
    camera.lookAt(me.x - sx * 40, 30, me.y - cz * 40);
    renderer.render(scene, camera);
  };
  // projection monde → écran (pour les noms, barres de vie, textes)
  const v3 = new THREE.Vector3();
  R.project = (x, y, h = 0) => { v3.set(x, h, y).project(camera); return { x: (v3.x + 1) / 2 * R.w, y: (1 - v3.y) / 2 * R.h, vis: v3.z < 1 && v3.z > -1, s: Math.max(0.35, Math.min(1.6, 650 / camera.position.distanceTo(new THREE.Vector3(x, h, y)))) }; };
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  R.pick = (sx, sy) => { ray.setFromCamera(new THREE.Vector2(sx / R.w * 2 - 1, -(sy / R.h) * 2 + 1), camera); const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) ? { x: p.x, y: p.z } : { x: 0, y: 0 }; };
  R.heightOf = id => ents.get(id)?.o.userData.h || 40;
  R.attack = id => { const e = ents.get(id); if (e) { e.o.userData.atk = 1; const f = { t: 0, d: 0.3, o: new THREE.Object3D(), up: k => { e.o.userData.atk = 1 - k; } }; R.fx.push(f); } };
  // sorts : projectile lumineux et anneau au sol
  R.projectile = (x0, y0, x1, y1, color, d = 0.28, h = 30) => { const o = new THREE.Group(); part(G.sph, glow(color, 3), 5, 5, 5, 0, 0, 0, o); const l = new THREE.PointLight(color, 2, 160, 1.5); o.add(l); fxg.add(o);
    R.fx.push({ t: 0, d, o, up: k => o.position.set(x0 + (x1 - x0) * k, h + Math.sin(k * Math.PI) * 18, y0 + (y1 - y0) * k) }); };
  R.ring = (x, y, r, color, d = 0.5) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 2, y); fxg.add(m);
    R.fx.push({ t: 0, d, o: m, up: k => { const s = r * (0.4 + k * 0.6); m.scale.set(s, s, 1); m.material.opacity = 1 - k; } }); };
  R.pillar = (x, y, color, d = 0.8) => { const m = part(G.cyl, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 18, 160, 18, x, 80, y); fxg.add(m);
    R.fx.push({ t: 0, d, o: m, up: k => { m.material.opacity = (1 - k) * 0.6; m.scale.x = m.scale.z = 18 * (1 - k * 0.5); } }); };
  R.dispose = () => { ro.disconnect(); renderer.dispose(); cv.remove(); };
  return R;
}
