// =====================================================================
//  AETHORIA — modèles 3D des personnages, monstres, montures et armes
//  Si un asset GLB validé existe (public/assets/manifest.json), il est
//  utilisé. Sinon on construit un MODÈLE PROVISOIRE procédural, et il est
//  SIGNALÉ (badge « modèles provisoires » + console) : jamais en silence.
//  Animations procédurales : marche, course, saut, chute, esquive, parade,
//  attaques, sorts, coup reçu, mort, victoire, monture.
// =====================================================================
import * as THREE from 'three';
import * as A from '../../lib/assets.js';
import { face, glowDot } from './textures.mjs';

const MAT = new Map();
export function mat(c, o = {}) { const k = c + JSON.stringify(o); if (!MAT.has(k)) MAT.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0, ...o })); return MAT.get(k); }
const metal = (c, o = {}) => mat(c, { roughness: 0.35, metalness: 0.75, ...o });
const glow = (c, i = 1.5) => mat(c, { emissive: c, emissiveIntensity: i, roughness: 0.4 });
const GEO = {
  sph: new THREE.SphereGeometry(1, 20, 14), lsph: new THREE.SphereGeometry(1, 10, 8), box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cone: new THREE.ConeGeometry(1, 1, 14),
  cap: new THREE.CapsuleGeometry(1, 1, 6, 12), hemi: new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), ico: new THREE.IcosahedronGeometry(1, 0), oct: new THREE.OctahedronGeometry(1, 0), tor: new THREE.TorusGeometry(1, 0.08, 8, 24),
  dode: new THREE.DodecahedronGeometry(1, 0),
};
function P(geo, m, sx, sy, sz, x = 0, y = 0, z = 0, parent) { const o = new THREE.Mesh(GEO[geo] || geo, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; parent?.add(o); return o; }
const G = (x = 0, y = 0, z = 0, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };
const RCOL = { commun: '#9ca3af', inhabituel: '#4ade80', rare: '#60a5fa', epique: '#c084fc', legendaire: '#f59e0b', mythique: '#f43f5e', divin: '#fef08a', unique: '#22d3ee' };
const RLEV = { commun: 0, inhabituel: 1, rare: 2, epique: 3, legendaire: 4, mythique: 5, divin: 6, unique: 6 };

// ---------------------------------------------------------------- armes
function blade(len, w, col) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, len * 0.85); s.lineTo(0, len); s.lineTo(w / 2, len * 0.85); s.lineTo(w / 2, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 }); g.translate(0, 0, -0.01); return new THREE.Mesh(g, metal(col)); }
function crescent(r, col) { const s = new THREE.Shape(); s.absarc(0, 0, r, -1.2, 1.2, false); s.absarc(-r * 0.35, 0, r * 0.75, 1.0, -1.0, true); const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); g.translate(0, 0, -0.015); return new THREE.Mesh(g, metal(col)); }
// arme tenue en main : origine = la poignée, la lame part vers +Y
export function weapon(type, it) {
  const g = new THREE.Group(), lv = RLEV[it?.r] || 0, fx = it?.fx, steel = lv >= 4 ? '#fde68a' : lv >= 3 ? '#e9d5ff' : lv >= 2 ? '#dbeafe' : '#cbd5e1', wood = mat('#5b3a1f'), trim = lv >= 2 ? metal(RCOL[it.r]) : metal('#a16207');
  const add = o => { o.castShadow = true; g.add(o); return o; };
  switch (type) {
    case 'epee': P('cyl', wood, 0.025, 0.2, 0.025, 0, 0, 0, g); P('box', trim, 0.26, 0.04, 0.06, 0, 0.11, 0, g); add(blade(0.95, 0.09, steel)).position.y = 0.13; P('sph', trim, 0.04, 0.04, 0.04, 0, -0.11, 0, g); break;
    case 'marteau': P('cyl', wood, 0.03, 0.9, 0.03, 0, 0.3, 0, g); P('box', metal(steel), 0.36, 0.2, 0.2, 0, 0.78, 0, g); P('box', trim, 0.38, 0.05, 0.22, 0, 0.78, 0, g); break;
    case 'hache': { P('cyl', wood, 0.032, 1.25, 0.032, 0, 0.45, 0, g); for (const s of [-1, 1]) { const c = add(crescent(0.3, steel)); c.position.set(s * 0.05, 0.95, 0); c.rotation.z = s > 0 ? 0 : Math.PI; } P('cone', trim, 0.04, 0.16, 0.04, 0, 1.15, 0, g); break; }
    case 'dagues': P('cyl', wood, 0.022, 0.14, 0.022, 0, 0, 0, g); P('box', trim, 0.14, 0.03, 0.04, 0, 0.08, 0, g); add(blade(0.42, 0.06, steel)).position.y = 0.09; break;
    case 'arc': { const a = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 6, 24, 2.3), lv >= 2 ? mat(RCOL[it.r], { roughness: 0.5 }) : wood); a.rotation.z = Math.PI / 2 - 1.15 + Math.PI; a.position.x = 0.5; add(a);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.13, 4), mat('#f5f5f4')); str.position.x = 0.5 - 0.62 * Math.cos(1.15); str.position.x = -0.02; add(str); g.rotation.z = 0; break; }
    case 'baton': P('cyl', wood, 0.03, 1.6, 0.03, 0, 0.5, 0, g); P('tor', trim, 0.1, 0.1, 0.1, 0, 1.32, 0, g); P('oct', glow(fx || '#a78bfa', 2), 0.08, 0.13, 0.08, 0, 1.36, 0, g); break;
    case 'faux': { P('cyl', mat('#27272a'), 0.03, 1.7, 0.03, 0, 0.55, 0, g); const c = add(crescent(0.5, steel)); c.position.set(0.32, 1.35, 0); c.rotation.z = -Math.PI / 2 - 0.4; break; }
    case 'sceptre': P('cyl', trim, 0.028, 0.6, 0.028, 0, 0.2, 0, g); P('sph', glow(fx || '#fef9c3', 1.8), 0.08, 0.08, 0.08, 0, 0.58, 0, g); for (const s of [-1, 1]) { const w = P('box', metal(steel), 0.16, 0.05, 0.015, s * 0.1, 0.56, 0, g); w.rotation.z = s * 0.6; } break;
    case 'baton_nature': { for (let i = 0; i < 6; i++) { const b = P('cyl', wood, 0.035, 0.3, 0.035, Math.sin(i * 1.3) * 0.02, 0.15 + i * 0.26, 0, g); b.rotation.z = Math.sin(i * 1.3) * 0.15; } for (let i = 0; i < 5; i++) P('sph', mat('#4d7c0f'), 0.06, 0.03, 0.09, Math.cos(i) * 0.09, 1.55 + i * 0.03, Math.sin(i) * 0.09, g); P('sph', glow(fx || '#86efac', 1.6), 0.06, 0.06, 0.06, 0, 1.62, 0, g); break; }
    case 'lance': P('cyl', wood, 0.028, 2.1, 0.028, 0, 0.6, 0, g); P('cone', metal(steel), 0.06, 0.38, 0.03, 0, 1.84, 0, g); P('tor', glow(fx || '#38bdf8', 1.4), 0.05, 0.05, 0.05, 0, 1.6, 0, g); break;
    case 'baguette': P('cyl', lv >= 2 ? trim : wood, 0.014, 0.42, 0.014, 0, 0.16, 0, g); P('cyl', mat('#3b2618'), 0.02, 0.1, 0.02, 0, -0.02, 0, g); P('sph', glow(fx || '#e9d5ff', 2.2), 0.025, 0.025, 0.025, 0, 0.38, 0, g); break;
    case 'grimoire': { const b = G(0, 0.05, 0.06, g); P('box', mat(lv >= 3 ? RCOL[it.r] : '#6b2a1a', { roughness: 0.8 }), 0.2, 0.26, 0.06, 0, 0, 0, b); P('box', mat('#f5f0e1'), 0.18, 0.24, 0.045, 0.012, 0, 0, b); P('box', trim, 0.04, 0.04, 0.065, 0, 0, 0, b); P('sph', glow(fx || '#a78bfa', 1.5), 0.02, 0.02, 0.02, 0, 0, 0.035, b); b.rotation.x = -Math.PI / 2; break; }
    case 'orbe': { P('cyl', trim, 0.04, 0.05, 0.04, 0, 0.02, 0, g); const o = P('sph', mat(fx || '#bae6fd', { transparent: true, opacity: 0.75, emissive: fx || '#7dd3fc', emissiveIntensity: 1.4, roughness: 0.1 }), 0.09, 0.09, 0.09, 0, 0.16, 0, g); g.userData.orb = o; break; }
    case 'poings': for (const y of [0, 0.04]) P('tor', trim, 0.05, 0.05, 0.05, 0, y, 0.02, g); break;
    default: P('cyl', wood, 0.03, 0.8, 0.03, 0, 0.3, 0, g);
  }
  if (fx) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: fx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(0.8); sp.position.y = type === 'dagues' ? 0.3 : 0.8; g.add(sp); g.userData.fx = sp; }
  return g;
}
function shield(lv, col) { const g = new THREE.Group(); P('cyl', metal(lv >= 2 ? RCOL[['commun', 'inhabituel', 'rare', 'epique', 'legendaire', 'mythique', 'divin'][lv]] : '#8a8f98'), 0.28, 0.04, 0.34, 0, 0, 0, g).rotation.x = Math.PI / 2; P('cyl', mat(col), 0.22, 0.05, 0.27, 0, 0, 0.005, g).rotation.x = Math.PI / 2; P('sph', metal('#d4af37'), 0.06, 0.06, 0.03, 0, 0, 0.03, g); return g; }

// ---------------------------------------------------------------- humanoïdes
const HAIR = [ // 0 court en pointes · 1 long lisse · 2 queue de cheval · 3 carré · 4 tresses · 5 crête
  (h, m) => { P('sph', m, 0.165, 0.13, 0.165, 0, 0.05, -0.01, h); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, c = P('cone', m, 0.05, 0.16, 0.05, Math.sin(a) * 0.12, 0.1 + Math.abs(Math.cos(a)) * 0.02, Math.cos(a) * 0.12 - 0.03, h); c.rotation.set(Math.cos(a) * 1.1 - 0.3, 0, -Math.sin(a) * 1.1); } P('box', m, 0.26, 0.06, 0.05, 0, 0.09, 0.13, h).rotation.x = 0.4; },
  (h, m) => { P('sph', m, 0.17, 0.14, 0.17, 0, 0.04, -0.01, h); P('cap', m, 0.15, 0.22, 0.06, 0, -0.18, -0.09, h); for (const s of [-1, 1]) P('cap', m, 0.04, 0.2, 0.05, s * 0.14, -0.1, 0.03, h); P('box', m, 0.27, 0.05, 0.06, 0, 0.1, 0.13, h).rotation.x = 0.5; },
  (h, m) => { P('sph', m, 0.168, 0.135, 0.168, 0, 0.04, -0.01, h); const t = P('cap', m, 0.05, 0.24, 0.05, 0, -0.06, -0.21, h); t.rotation.x = 0.35; P('sph', m, 0.05, 0.05, 0.05, 0, 0.08, -0.17, h); P('box', m, 0.26, 0.05, 0.05, 0, 0.1, 0.13, h).rotation.x = 0.4; },
  (h, m) => { P('sph', m, 0.185, 0.16, 0.185, 0, 0.01, -0.015, h); P('box', m, 0.3, 0.06, 0.06, 0, 0.09, 0.13, h).rotation.x = 0.35; },
  (h, m) => { P('sph', m, 0.168, 0.135, 0.168, 0, 0.04, -0.01, h); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P('sph', m, 0.035, 0.04, 0.035, s * 0.12, -0.08 - i * 0.07, -0.05, h); P('box', m, 0.26, 0.05, 0.05, 0, 0.1, 0.13, h).rotation.x = 0.4; },
  (h, m) => { P('sph', m, 0.16, 0.08, 0.16, 0, 0.03, -0.01, h); for (let i = 0; i < 5; i++) P('cone', m, 0.035, 0.14, 0.05, 0, 0.13, 0.08 - i * 0.06, h).rotation.x = -0.4 - i * 0.15; },
];
// options : race, sex, look {hair, hairColor, skin, eyes}, cls, colors, gear {slot:{r,w,fx}}, mob {undead, robe, crown, horns, beast, weapon}
export function humanoid(o) {
  const root = new THREE.Group(), body = G(0, 0, 0, root), f = o.sex === 'f', R = o.raceDef || {};
  const short = R.short ? 0.82 : 1, sh = f ? 0.86 : 1;
  const skin = o.skinColor || '#f3d2b5', S = mat(skin, { roughness: 0.6 }), cloth = mat(o.color || '#555', { roughness: 0.85 }), dark = mat(new THREE.Color(o.color || '#555').multiplyScalar(0.45), { roughness: 0.9 });
  const gear = o.gear || {}, lvOf = s => gear[s] ? RLEV[gear[s].r] || 0 : -1;
  const armorMat = s => { const lv = lvOf(s); if (lv < 0) return null; return metal(lv >= 3 ? RCOL[gear[s].r] : lv >= 1 ? '#a8b3bf' : '#8a8f98', lv >= 4 ? { emissive: RCOL[gear[s].r], emissiveIntensity: 0.35 } : {}); };
  body.scale.setScalar(short);
  const hips = G(0, 0.95, 0, body);
  // jambes (cuisse → genou → tibia → botte)
  const legs = [-1, 1].map(s => {
    const L = G(s * 0.1 * (f ? 1.05 : 1), 0, 0, hips); P('cap', o.robe ? dark : cloth, 0.075, 0.28, 0.075, 0, -0.2, 0, L);
    const knee = G(0, -0.43, 0, L); P('cap', o.robe ? dark : cloth, 0.06, 0.28, 0.06, 0, -0.2, 0, knee);
    const bm = armorMat('pieds') || mat('#3b2618'); P('box', bm, 0.11, 0.1, 0.2, 0, -0.43, 0.035, knee); P('cyl', bm, 0.068, 0.14, 0.068, 0, -0.33, 0, knee);
    const lm = armorMat('jambes'); if (lm) { P('box', lm, 0.12, 0.22, 0.12, 0, -0.18, 0.01, L); P('sph', lm, 0.065, 0.05, 0.06, 0, -0.02, 0.045, knee); }
    L.userData.knee = knee; return L;
  });
  // tronc
  const torso = G(0, 0.05, 0, hips);
  P('cap', cloth, 0.16 * sh, 0.25, 0.11, 0, 0.27, 0, torso); P('cap', cloth, 0.14 * (f ? 1.1 : 1), 0.08, 0.1, 0, 0.03, 0, torso);
  if (f) for (const s of [-1, 1]) P('sph', cloth, 0.065, 0.06, 0.06, s * 0.065, 0.36, 0.075, torso);
  P('cyl', mat('#4a3020'), 0.155 * (f ? 1.05 : 1), 0.05, 0.115, 0, 0.06, 0, torso); P('box', metal('#d4af37'), 0.05, 0.045, 0.02, 0, 0.06, 0.115, torso);
  const cm = armorMat('torse'); if (cm && !o.robe) { P('cap', cm, 0.172 * sh, 0.2, 0.125, 0, 0.3, 0.005, torso); if (lvOf('torse') >= 2) P('box', glow(RCOL[gear.torse.r], 0.8), 0.04, 0.2, 0.01, 0, 0.32, 0.13, torso); }
  if (o.robe) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.32, 0.75, 16, 1, true), mat(o.color, { side: THREE.DoubleSide, roughness: 0.85 })); r.position.y = -0.3; r.castShadow = true; torso.add(r); P('box', mat(o.trim || '#d4af37'), 0.06, 0.7, 0.01, 0, -0.3, 0.22, torso).rotation.x = -0.18; }
  if (o.cape) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.95, 1, 6), mat(o.cape, { side: THREE.DoubleSide, roughness: 0.9 })); const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow((0.47 - p.getY(i)) / 0.95, 2) * 0.18); c.geometry.computeVertexNormals(); c.position.set(0, 0.0, -0.14); c.castShadow = true; torso.add(c); root.userData.cape = c; }
  // bras (épaule → coude → main)
  const arms = [-1, 1].map(s => {
    const Ar = G(s * 0.21 * sh, 0.46, 0, torso); P('cap', o.robe ? cloth : S, 0.055, 0.22, 0.055, 0, -0.14, 0, Ar);
    const el = G(0, -0.3, 0, Ar); P('cap', o.robe ? cloth : S, 0.048, 0.2, 0.048, 0, -0.13, 0, el);
    const gm = armorMat('mains'); if (gm) P('cyl', gm, 0.058, 0.14, 0.058, 0, -0.18, 0, el);
    const hand = G(0, -0.3, 0, el); P('sph', gm || S, 0.055, 0.06, 0.05, 0, 0, 0, hand);
    const pm = armorMat('torse'); if (pm && !o.robe) { const pd = P('hemi', pm, 0.11, 0.09, 0.11, 0, 0.02, 0, Ar); pd.rotation.z = -s * 0.25; }
    Ar.userData.elbow = el; Ar.userData.hand = hand; return Ar;
  });
  // tête
  const neck = G(0, 0.58, 0, torso), head = G(0, 0.2, 0, neck); head.scale.setScalar(1.12);
  P('cyl', S, 0.05, 0.1, 0.05, 0, -0.08, 0, head);
  P('sph', S, 0.15, 0.165, 0.15, 0, 0, 0, head); P('sph', S, 0.1, 0.06, 0.09, 0, -0.1, 0.03, head);
  const fg = new THREE.SphereGeometry(0.152, 24, 16, Math.PI / 2 - 1.05, 2.1, 0.75, 1.25), fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: face(o.look?.eyes || o.eyes || '#2563eb', skin, o.sex), roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, transparent: false }));
  fm.scale.set(1, 1.09, 1); head.add(fm);
  if (o.eyesGlow) for (const s of [-1, 1]) P('sph', glow(o.eyesGlow, 3), 0.025, 0.02, 0.01, s * 0.05, 0.01, 0.15, head);
  const hm = mat(o.look?.hairColor || '#3b2a20', { roughness: 0.45 });
  const helm = armorMat('tete');
  if (helm && !o.robe) { P('hemi', helm, 0.175, 0.17, 0.18, 0, 0.0, -0.005, head); P('box', helm, 0.03, 0.12, 0.03, 0, 0.0, 0.17, head); if (lvOf('tete') >= 3) for (const s of [-1, 1]) { const w = P('cone', glow(RCOL[gear.tete.r], 0.6), 0.025, 0.14, 0.025, s * 0.15, 0.1, -0.02, head); w.rotation.z = -s * 0.9; } }
  else if (o.hood) { P('sph', mat(o.hood, { roughness: 0.9 }), 0.19, 0.2, 0.19, 0, 0.02, -0.03, head); }
  else if (!o.bald) (HAIR[o.look?.hair ?? (f ? 1 : 0)] || HAIR[0])(head, hm);
  if (R.ears === 'long') for (const s of [-1, 1]) { const e = P('cone', S, 0.025, 0.16, 0.035, s * 0.16, 0.02, -0.01, head); e.rotation.z = -s * 1.25; }
  if (R.cat) for (const s of [-1, 1]) { P('cone', hm, 0.05, 0.1, 0.03, s * 0.09, 0.17, -0.02, head).rotation.z = -s * 0.3; }
  if (R.tusks) for (const s of [-1, 1]) P('cone', mat('#f5f5f4'), 0.012, 0.045, 0.012, s * 0.035, -0.1, 0.11, head);
  if (R.horns || o.horns) for (const s of [-1, 1]) { const h = P('cone', mat(o.horns || '#3f3a36'), 0.03, 0.16, 0.03, s * 0.09, 0.15, -0.03, head); h.rotation.set(-0.5, 0, -s * 0.4); }
  if (R.short && !f) { const b = P('cone', hm, 0.1, 0.2, 0.07, 0, -0.18, 0.1, head); b.rotation.x = Math.PI; }
  if (o.crown) for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; P('cone', glow(o.crown, 0.8), 0.02, 0.07, 0.02, Math.sin(a) * 0.12, 0.17, Math.cos(a) * 0.12, head); }
  if (o.beast) { P('box', mat(o.color), 0.12, 0.08, 0.16, 0, -0.03, 0.15, head); for (const s of [-1, 1]) P('cone', mat(o.color), 0.04, 0.1, 0.03, s * 0.09, 0.18, -0.02, head); }
  // queue (Sylvain, Draconien)
  if (R.cat || R.horns) { const t = G(0, 0.0, -0.12, hips); for (let i = 0; i < 6; i++) P('sph', R.cat ? hm : S, 0.04 - i * 0.004, 0.04 - i * 0.004, 0.07, 0, -0.02 - i * 0.03, -i * 0.07, t); root.userData.tail = t; }
  // armes
  const wt = o.weapon, wr = arms[1].userData.hand;
  if (wt) { const w = weapon(wt, gear.arme); w.rotation.x = wt === 'arc' ? 0 : Math.PI / 2; if (wt === 'arc') { w.rotation.set(0, Math.PI / 2, 0); arms[0].userData.hand.add(w); } else wr.add(w); root.userData.weapon = w;
    if (wt === 'dagues') { const w2 = weapon(wt, gear.arme); w2.rotation.x = Math.PI / 2; arms[0].userData.hand.add(w2); } }
  if (o.shield || gear.bouclier) { const s = shield(gear.bouclier ? lvOf('bouclier') : lvOf('arme'), o.color); s.position.set(-0.05, 0.05, 0.08); s.rotation.y = -0.2; arms[0].userData.elbow.add(s); }
  Object.assign(root.userData, { rig: 'h', body, hips, torso, legs, arms, head, neck, h: 1.95 * short, wt });
  root.traverse(c => { if (c.isMesh) { c.castShadow = true; } });
  return root;
}

// ---------------------------------------------------------------- créatures
export function creature(def) {
  const root = new THREE.Group(), body = G(0, 0, 0, root), c = def.color, C = mat(c, { roughness: 0.75 }), Dk = mat(new THREE.Color(c).multiplyScalar(0.55), { roughness: 0.85 }), sz = def.size || 1, legs = [], u = root.userData;
  const eye = def.undead || def.boss ? glow(def.el === 'feu' ? '#fb923c' : '#67e8f9', 3) : glow('#fde047', 1.2);
  switch (def.shape) {
    case 'quadru': {
      const g = G(0, 0.62 * sz, 0, body); P('cap', C, 0.28 * sz, 0.55 * sz, 0.28 * sz, 0, 0, 0, g).rotation.x = Math.PI / 2;
      const hd = G(0, 0.18 * sz, 0.55 * sz, g); P('sph', C, 0.22 * sz, 0.2 * sz, 0.24 * sz, 0, 0, 0, hd); P('box', Dk, 0.16 * sz, 0.12 * sz, 0.22 * sz, 0, -0.05 * sz, 0.2 * sz, hd);
      for (const s of [-1, 1]) { P('sph', eye, 0.03 * sz, 0.03 * sz, 0.02 * sz, s * 0.1 * sz, 0.06 * sz, 0.2 * sz, hd); P('cone', C, 0.06 * sz, 0.14 * sz, 0.04 * sz, s * 0.12 * sz, 0.2 * sz, -0.05 * sz, hd).rotation.z = -s * 0.3; if (def.tusk) P('cone', mat('#f5f5f4'), 0.02 * sz, 0.12 * sz, 0.02 * sz, s * 0.08 * sz, -0.06 * sz, 0.33 * sz, hd).rotation.x = -1; }
      if (def.id === 'lapin') { for (const s of [-1, 1]) P('cap', C, 0.04, 0.2, 0.03, s * 0.06, 0.25, -0.05, hd); P('cone', mat('#fef3c7'), 0.03, 0.12, 0.03, 0, 0.18, 0.08, hd); }
      for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const l = G(x * 0.17 * sz, -0.05 * sz, z * 0.33 * sz, g); P('cap', Dk, 0.07 * sz, 0.35 * sz, 0.07 * sz, 0, -0.28 * sz, 0, l); legs.push(l); }
      const tl = G(0, 0.05 * sz, -0.6 * sz, g); P('cap', def.tail ? C : Dk, 0.05 * sz, (def.tail ? 0.6 : 0.25) * sz, 0.05 * sz, 0, 0, -0.15 * sz, tl).rotation.x = -1.1; u.tail = tl; u.head = hd; u.h = 1.2 * sz; break;
    }
    case 'araignee': {
      const g = G(0, 0.5 * sz, 0, body); P('sph', C, 0.38 * sz, 0.3 * sz, 0.45 * sz, 0, 0.05 * sz, -0.4 * sz, g); P('sph', Dk, 0.24 * sz, 0.2 * sz, 0.26 * sz, 0, 0, 0.1 * sz, g);
      for (let i = 0; i < 4; i++) P('sph', eye, 0.035 * sz, 0.035 * sz, 0.02 * sz, (i - 1.5) * 0.06 * sz, 0.07 * sz, 0.33 * sz, g);
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const l = G(s * 0.18 * sz, 0, 0.15 * sz - k * 0.13 * sz, g); l.rotation.y = s * (0.4 - k * 0.3); const a = P('cap', Dk, 0.035 * sz, 0.42 * sz, 0.035 * sz, s * 0.22 * sz, 0.12 * sz, 0, l); a.rotation.z = -s * 1.1; const b = P('cap', Dk, 0.03 * sz, 0.5 * sz, 0.03 * sz, s * 0.48 * sz, -0.2 * sz, 0, l); b.rotation.z = s * 0.4; legs.push(l); }
      if (def.scorpion) { for (const s of [-1, 1]) { P('cap', C, 0.06 * sz, 0.3 * sz, 0.06 * sz, s * 0.22 * sz, 0, 0.42 * sz, g).rotation.x = Math.PI / 2; P('sph', C, 0.1 * sz, 0.07 * sz, 0.13 * sz, s * 0.24 * sz, 0, 0.66 * sz, g); }
        const t = G(0, 0.1 * sz, -0.8 * sz, g); for (let i = 0; i < 6; i++) P('sph', C, 0.09 * sz, 0.09 * sz, 0.09 * sz, 0, i * 0.13 * sz, -Math.sin(i * 0.5) * 0.15 * sz, t); P('cone', glow('#f59e0b', 0.6), 0.04 * sz, 0.18 * sz, 0.04 * sz, 0, 0.8 * sz, 0.12 * sz, t).rotation.x = 1.8; u.tail = t; }
      u.h = 0.9 * sz; break;
    }
    case 'flotteur': {
      const g = G(0, 1.4, 0, body); P('sph', glow(c, 2.2), 0.25 * sz, 0.25 * sz, 0.25 * sz, 0, 0, 0, g); P('sph', mat(c, { transparent: true, opacity: 0.25, emissive: c, emissiveIntensity: 1 }), 0.45 * sz, 0.55 * sz, 0.45 * sz, 0, 0.05, 0, g);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(1.8 * sz); g.add(sp);
      u.float = g; u.h = 1.9; break;
    }
    case 'blob': { const m = P('sph', mat(c, { transparent: true, opacity: 0.85, roughness: 0.15 }), 0.55 * sz, 0.42 * sz, 0.55 * sz, 0, 0.42 * sz, 0, body); u.squash = m; for (const s of [-1, 1]) { P('sph', mat('#fef9c3'), 0.11 * sz, 0.11 * sz, 0.08 * sz, s * 0.22 * sz, 0.75 * sz, 0.3 * sz, body); P('sph', mat('#111'), 0.05 * sz, 0.05 * sz, 0.03 * sz, s * 0.22 * sz, 0.75 * sz, 0.37 * sz, body); } u.h = 1 * sz; break; }
    case 'golem': {
      const rk = mat(c, { flatShading: true, roughness: 0.95 }), cr = glow(def.glow || (def.el === 'glace' ? '#7dd3fc' : def.el === 'nature' ? '#a3e635' : def.el === 'lumiere' ? '#fde047' : '#f97316'), 1.4);
      const g = G(0, 1.05 * sz, 0, body); P('dode', rk, 0.55 * sz, 0.5 * sz, 0.42 * sz, 0, 0.25 * sz, 0, g); P('dode', rk, 0.3 * sz, 0.26 * sz, 0.28 * sz, 0, 0.82 * sz, 0.08 * sz, g);
      for (const s of [-1, 1]) P('box', cr, 0.07 * sz, 0.04 * sz, 0.02 * sz, s * 0.1 * sz, 0.84 * sz, 0.34 * sz, g);
      P('box', cr, 0.3 * sz, 0.04 * sz, 0.02 * sz, 0, 0.3 * sz, 0.42 * sz, g);
      if (def.el === 'nature') for (let i = 0; i < 5; i++) P('cone', mat('#3f6212'), 0.12 * sz, 0.3 * sz, 0.12 * sz, Math.sin(i) * 0.3 * sz, 1.05 * sz, Math.cos(i) * 0.2 * sz, g);
      const ar = [-1, 1].map(s => { const a = G(s * 0.62 * sz, 0.5 * sz, 0, g); P('dode', rk, 0.2 * sz, 0.45 * sz, 0.2 * sz, 0, -0.35 * sz, 0, a); P('dode', rk, 0.24 * sz, 0.24 * sz, 0.24 * sz, 0, -0.85 * sz, 0, a); return a; });
      for (const s of [-1, 1]) { const l = G(s * 0.28 * sz, -0.1 * sz, 0, g); P('dode', rk, 0.2 * sz, 0.45 * sz, 0.2 * sz, 0, -0.45 * sz, 0, l); legs.push(l); }
      u.arms = ar; u.h = 2.3 * sz; break;
    }
    case 'dragon': {
      const g = G(0, 1.3 * sz, 0, body), sc = mat(c, { roughness: 0.55, metalness: 0.15 }), wing = mat(new THREE.Color(c).multiplyScalar(0.7), { side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
      P('cap', sc, 0.45 * sz, 0.9 * sz, 0.45 * sz, 0, 0, 0, g).rotation.x = Math.PI / 2;
      const nk = G(0, 0.3 * sz, 0.75 * sz, g); for (let i = 0; i < 4; i++) P('sph', sc, 0.2 * sz, 0.2 * sz, 0.2 * sz, 0, i * 0.18 * sz, i * 0.16 * sz, nk);
      const hd = G(0, 0.8 * sz, 0.7 * sz, nk); P('box', sc, 0.32 * sz, 0.26 * sz, 0.5 * sz, 0, 0, 0.1 * sz, hd); P('box', Dk, 0.26 * sz, 0.1 * sz, 0.36 * sz, 0, -0.13 * sz, 0.18 * sz, hd);
      for (const s of [-1, 1]) { P('sph', eye, 0.04 * sz, 0.04 * sz, 0.03 * sz, s * 0.14 * sz, 0.06 * sz, 0.28 * sz, hd); const h = P('cone', mat('#e7e5e4'), 0.05 * sz, 0.4 * sz, 0.05 * sz, s * 0.12 * sz, 0.22 * sz, -0.2 * sz, hd); h.rotation.x = -1.1; }
      u.wings = [-1, 1].map(s => { const w = G(s * 0.3 * sz, 0.35 * sz, 0.1 * sz, g); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(s * 2.2 * sz, 0.6 * sz); sh.lineTo(s * 2.0 * sz, -0.3 * sz); sh.lineTo(s * 1.3 * sz, -0.6 * sz); sh.lineTo(s * 0.6 * sz, -0.7 * sz); sh.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), wing); m.rotation.x = -Math.PI / 2; m.castShadow = true; w.add(m); return w; });
      for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const l = G(x * 0.3 * sz, -0.2 * sz, z * 0.5 * sz, g); P('cap', Dk, 0.12 * sz, 0.55 * sz, 0.12 * sz, 0, -0.45 * sz, 0, l); legs.push(l); }
      const tl = G(0, 0, -0.9 * sz, g); for (let i = 0; i < 7; i++) P('sph', sc, (0.2 - i * 0.024) * sz, (0.2 - i * 0.024) * sz, 0.22 * sz, 0, -i * 0.03 * sz, -i * 0.26 * sz, tl); u.tail = tl; u.head = hd;
      u.h = 3 * sz; break;
    }
    default: { // biped : humanoïde avec les traits du monstre
      const h = humanoid({ sex: 'm', color: c, skinColor: def.undead ? '#cbd5e1' : def.beast ? c : def.el === 'feu' ? '#b91c1c' : '#c9a27e', robe: def.robe, crown: def.crown ? '#facc15' : null, horns: def.horns ? '#1c1917' : null, beast: def.beast, eyesGlow: def.undead || def.boss || def.horns ? (def.el === 'glace' ? '#67e8f9' : '#f97316') : null, bald: def.undead || def.beast, look: { hair: 3, hairColor: '#1c1917', eyes: '#991b1b' }, weapon: def.weapon || (def.ranged ? 'baton' : null), hood: def.robe ? new THREE.Color(c).multiplyScalar(0.5).getStyle() : null });
      h.scale.setScalar(sz); Object.assign(root.userData, h.userData, { h: 1.95 * sz }); root.add(h); root.remove(body); u.body = h.userData.body; u.inner = h; return finishMob(root, def);
    }
  }
  Object.assign(u, { rig: 'c', shape: def.shape, body, legs });
  return finishMob(root, def);
}
function finishMob(root, def) {
  root.traverse(c => { if (c.isMesh) c.castShadow = true; });
  if (def.boss) { const ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.12, 48), new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.7, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; ring.scale.setScalar(def.size * 1.2); root.add(ring); root.userData.ring = ring; }
  if (def.el === 'feu' || def.glow) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: def.glow || '#f97316', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(def.size * 3); sp.position.y = def.size; root.add(sp); }
  return root;
}

// ---------------------------------------------------------------- montures
export function mount(id, def, coat) {
  // montures ailées : silhouette de dragon, la selle sur le dos
  if (id === 'wyverne' || id === 'dragon') { const sz = id === 'dragon' ? 1.25 : 0.95, r = creature({ shape: 'dragon', color: coat || def?.color, size: sz, el: 'feu' }); P('box', mat('#7f1d1d'), 0.6, 0.08, 0.7, 0, 1.75 * sz, 0, r); Object.assign(r.userData, { seat: 1.3 * sz + 0.62 * sz, fly: true }); return r; }
  if (id === 'balai') { const root = new THREE.Group(), g = G(0, 0.95, 0, root); P('cyl', mat('#7c4a2d'), 0.04, 1.8, 0.04, 0, 0, 0, g).rotation.x = Math.PI / 2; const br = G(0, 0, -1, g); for (let i = 0; i < 14; i++) { const b = P('cyl', mat('#d6b25e'), 0.012, 0.55, 0.012, Math.sin(i) * 0.07, Math.cos(i * 1.7) * 0.07, 0, br); b.rotation.x = Math.PI / 2 + Math.sin(i) * 0.15; }
    P('tor', mat('#a16207'), 0.07, 0.07, 0.07, 0, 0, -0.72, g); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: '#c4b5fd', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(0.9); sp.position.z = -1.3; g.add(sp);
    Object.assign(root.userData, { rig: 'c', shape: 'balai', body: g, legs: [], seat: 1.05, h: 1.2, fly: true, float: g }); return root; }
  const root = new THREE.Group(), body = G(0, 0, 0, root), c = coat || def?.color || '#7c4a2d', C = mat(c), Dk = mat(new THREE.Color(c).multiplyScalar(0.5)), legs = [], big = id === 'rhino' ? 1.25 : 1;
  const g = G(0, 1.15 * (id === 'cerf' ? 1.05 : 1), 0, body); P('cap', C, 0.33 * big, 0.85 * big, 0.33 * big, 0, 0, 0, g).rotation.x = Math.PI / 2;
  const nk = G(0, 0.15, 0.6 * big, g); const n = P('cap', C, 0.16 * big, (id === 'rhino' ? 0.2 : 0.45), 0.18 * big, 0, 0.3, 0.1, nk); n.rotation.x = id === 'rhino' ? 1.2 : 0.6;
  const hd = G(0, id === 'rhino' ? 0.2 : 0.62, 0.35, nk); P('box', C, 0.2 * big, 0.22 * big, 0.48 * big, 0, 0, 0.12, hd);
  if (id === 'griffon') { P('cone', mat('#facc15'), 0.08, 0.25, 0.08, 0, -0.02, 0.45, hd).rotation.x = Math.PI / 2; root.userData.wings = [-1, 1].map(s => { const w = G(s * 0.3, 0.25, 0.1, g); for (let i = 0; i < 5; i++) P('box', mat('#fef3c7'), 0.5, 0.04, 0.25, s * (0.3 + i * 0.32), 0, -i * 0.05, w); return w; }); root.userData.fly = true; }
  else if (id === 'loup') { for (const s of [-1, 1]) P('cone', C, 0.06, 0.18, 0.05, s * 0.08, 0.17, -0.05, hd); }
  else if (id === 'cerf') { for (const s of [-1, 1]) { const a = G(s * 0.07, 0.12, -0.05, hd); for (let i = 0; i < 4; i++) { const b = P('cyl', mat('#e7dcc8'), 0.015, 0.22, 0.015, s * 0.05 * i, 0.12 + i * 0.12, -0.03 * i, a); b.rotation.z = -s * (0.4 + i * 0.15); } } P('sph', mat('#f5f5f4'), 0.12, 0.1, 0.06, 0, 0.1, -0.85, g); }
  else if (id === 'rhino') { P('cone', mat('#e7e5e4'), 0.07, 0.35, 0.07, 0, 0.12, 0.38, hd).rotation.x = 0.5; P('cone', mat('#e7e5e4'), 0.05, 0.18, 0.05, 0, 0.12, 0.18, hd).rotation.x = 0.4; for (let i = 0; i < 4; i++) P('box', mat('#57534e', { roughness: 0.4, metalness: 0.4 }), 0.75, 0.05, 0.3, 0, 0.3, 0.45 - i * 0.3, g); }
  else { P('box', mat('#1c1917'), 0.05, 0.3, 0.5, 0, 0.18, -0.05, nk); for (const s of [-1, 1]) P('cone', C, 0.04, 0.12, 0.04, s * 0.06, 0.16, -0.08, hd); }
  for (const s of [-1, 1]) P('sph', mat('#111'), 0.025, 0.025, 0.02, s * 0.1 * big, 0.05, 0.28 * big, hd);
  P('box', mat('#7f1d1d'), 0.5 * big, 0.06, 0.6, 0, 0.32 * big, 0, g); P('box', mat('#4a3020'), 0.38, 0.12, 0.4, 0, 0.38 * big, 0, g);
  const lw = id === 'rhino' ? 0.13 : id === 'cerf' ? 0.06 : 0.08;
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const l = G(x * 0.2 * big, -0.1, z * 0.5 * big, g); P('cap', Dk, lw, 0.7, lw, 0, -0.5, 0, l); P('cyl', mat('#1c1917'), lw + 0.01, 0.08, lw + 0.01, 0, -0.95, 0, l); legs.push(l); }
  const tl = G(0, 0.1, -0.85 * big, g); P('cap', id === 'cheval' ? mat('#1c1917') : C, 0.06, id === 'cerf' ? 0.15 : 0.5, 0.06, 0, -0.2, -0.1, tl).rotation.x = -0.5;
  Object.assign(root.userData, { rig: 'c', shape: 'quadru', body, legs, seat: 1.62 + (big - 1) * 0.5, tail: tl, h: 2 });
  root.traverse(c => { if (c.isMesh) c.castShadow = true; });
  return root;
}
// torche tenue en main : flamme animée (la lumière est gérée par le moteur, en nombre limité)
export function torch() {
  const g = new THREE.Group(); P('cyl', mat('#5b3a1f'), 0.025, 0.5, 0.025, 0, 0.15, 0, g); P('cyl', mat('#27272a'), 0.045, 0.1, 0.045, 0, 0.42, 0, g);
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: '#ffb347', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fl.scale.set(0.35, 0.55, 1); fl.position.y = 0.6; g.add(fl);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: '#fff3c4', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); core.scale.set(0.16, 0.26, 1); core.position.y = 0.55; g.add(core);
  g.userData.flame = [fl, core]; return g;
}
// gisement de minerai : rocher + cristaux de la couleur du minerai
export function oreNode(ore, size = 1) {
  const g = new THREE.Group(), rock = mat(ore.id === 'pierre' ? '#8b8680' : '#6b6560', { flatShading: true, roughness: 0.95 }), cr = ore.id === 'pierre' ? null : mat(ore.color, { emissive: ore.color, emissiveIntensity: ore.tier >= 4 ? 0.9 : 0.35, roughness: 0.25, metalness: ore.id === 'or' || ore.id === 'argent' || ore.id === 'cuivre' || ore.id === 'fer' ? 0.7 : 0.1, flatShading: true });
  P('dode', rock, 0.9 * size, 0.7 * size, 0.8 * size, 0, 0.45 * size, 0, g); P('dode', rock, 0.5 * size, 0.45 * size, 0.55 * size, 0.6 * size, 0.25 * size, 0.3 * size, g);
  if (cr) for (let i = 0; i < 6; i++) { const a = i * 1.1, c = P('oct', cr, 0.12 * size, 0.32 * size, 0.12 * size, Math.sin(a) * 0.55 * size, 0.55 * size + (i % 3) * 0.15 * size, Math.cos(a) * 0.5 * size, g); c.rotation.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); }
  if (ore.tier >= 4) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: ore.color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(2.4 * size); sp.position.y = 0.7 * size; g.add(sp); }
  g.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return g;
}
// sac de butin au sol (personnel)
export function lootBag() { const g = new THREE.Group(); P('sph', mat('#8b5a2b', { roughness: 0.9 }), 0.32, 0.3, 0.32, 0, 0.3, 0, g); P('cyl', mat('#d4af37'), 0.1, 0.12, 0.1, 0, 0.6, 0, g); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: '#fde68a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(1.6); sp.position.y = 0.5; g.add(sp); g.userData.glow = sp; return g; }

// ---------------------------------------------------------------- animation procédurale
const lerpA = (o, k, v, t) => { o.rotation[k] += (v - o.rotation[k]) * t; };
// st : { move 0..1 (vitesse), run, air (saut), dodge 0..1, block, atk 0..1, cast 0..1, dead, hit, mounted, emote, wt }
export function animate(o, st, time, dt) {
  const u = o.userData; if (u.mixer) return animateGLB(u, st, dt);
  const k = Math.min(1, dt * 12), ph = time * (st.run ? 11 : 7.5) + (u.seed || 0), sw = Math.sin(ph) * st.move;
  if (u.rig === 'h') {
    const [lL, lR] = u.legs, [aL, aR] = u.arms, amp = st.run ? 0.95 : 0.6;
    if (st.dead) { lerpA(u.body, 'x', -1.45, k * 0.5); u.body.position.y += (0.12 - u.body.position.y) * k; return; }
    lerpA(u.body, 'x', st.dodge ? -st.dodge * 6.28 : 0, st.dodge ? 1 : k);
    const air = st.air || 0, mounted = st.mounted;
    u.body.position.y = mounted ? 0 : (st.move ? Math.abs(Math.sin(ph)) * 0.05 * st.move : Math.sin(time * 2) * 0.008) + air;
    lerpA(lL, 'x', mounted ? -1.3 : air ? -0.6 : sw * amp, k); lerpA(lR, 'x', mounted ? -1.3 : air ? 0.2 : -sw * amp, k);
    lerpA(lL, 'z', mounted ? 0.35 : 0, k); lerpA(lR, 'z', mounted ? -0.35 : 0, k);
    lerpA(lL.userData.knee, 'x', mounted ? 1.4 : air ? 1.2 : Math.max(0, -Math.sin(ph)) * 1.1 * st.move + 0.05, k); lerpA(lR.userData.knee, 'x', mounted ? 1.4 : air ? 0.4 : Math.max(0, Math.sin(ph)) * 1.1 * st.move + 0.05, k);
    lerpA(u.torso, 'x', st.run ? 0.25 : st.cast ? -0.1 : 0.04 * st.move, k); lerpA(u.torso, 'y', st.atk ? Math.sin(st.atk * Math.PI) * -0.6 : 0, k * 1.5);
    // bras : balancier + gestes d'action
    let rx = sw * amp * 0.8, rz = -0.12, lx = -sw * amp * 0.8, lz = 0.12, re = -0.25, le = -0.25;
    if (st.block) { lx = -1.35; lz = 0.4; le = -1.3; rx = -0.9; re = -0.6; }
    if (st.cast) { const c = Math.sin(st.cast * Math.PI); rx = -2.4 * c; lx = -2.4 * c; rz = -0.3; lz = 0.3; re = -0.2; le = -0.2; }
    if (st.atk) { const a = st.atk; if (u.wt === 'arc') { lx = -1.55; re = -2; rx = -1.5; rz = 0.4 * Math.sin(a * Math.PI); } else if (['baton', 'sceptre', 'baton_nature', 'faux'].includes(u.wt) && !st.melee) { rx = -2.2 * Math.sin(a * Math.PI); re = -0.3; } else { rx = a < 0.35 ? -2.7 * (a / 0.35) : -2.7 + (a - 0.35) / 0.65 * 3.4; rz = -0.5; re = -0.4; if (u.wt === 'dagues') { lx = -rx * 0.6 - 1; } } }
    if (st.emote) { const e = Math.sin(time * 8); rx = -2.9 + e * 0.15; lx = st.emote === 'victoire' ? -2.9 - e * 0.15 : lx; rz = -0.3; }
    if (st.hit) { u.torso.rotation.x -= st.hit * 0.3; }
    if (air && !st.atk && !st.cast) { rx = -0.6; lx = -0.6; rz = -0.6; lz = 0.6; }
    lerpA(aR, 'x', rx, k); lerpA(aR, 'z', rz, k); lerpA(aL, 'x', lx, k); lerpA(aL, 'z', lz, k);
    lerpA(aR.userData.elbow, 'x', re, k); lerpA(aL.userData.elbow, 'x', le, k);
    lerpA(u.head, 'y', Math.sin(time * 0.6 + (u.seed || 0)) * 0.15 * (1 - st.move), k * 0.3);
    if (u.cape) u.cape.rotation.x = 0.1 + st.move * (st.run ? 0.6 : 0.3) + Math.sin(time * 3) * 0.04 + air * 0.8;
    if (u.tail) u.tail.rotation.y = Math.sin(time * 3) * 0.4;
    if (u.weapon?.userData.fx) u.weapon.userData.fx.material.opacity = 0.55 + Math.sin(time * 4) * 0.25;
    if (u.weapon?.userData.orb) u.weapon.userData.orb.position.y = 0.16 + Math.sin(time * 3) * 0.03;
    if (u.torch?.userData.flame) { const f = 0.85 + Math.sin(time * 23) * 0.08 + Math.sin(time * 37 + 1) * 0.07; u.torch.userData.flame[0].scale.set(0.35 * f, 0.55 * (2 - f), 1); u.torch.userData.flame[1].scale.set(0.16 * f, 0.26 * f, 1); }
    return;
  }
  // créatures
  if (st.dead) { lerpA(u.body, 'z', 1.5, k * 0.5); return; }
  if (u.legs?.length) u.legs.forEach((l, i) => { const p = i % 2 ? sw : -sw; lerpA(l, 'x', (i < 2 || u.shape !== 'quadru' ? p : -p) * 0.7 + (u.shape === 'araignee' ? 0 : 0), k); });
  if (u.shape === 'araignee') u.legs.forEach((l, i) => { l.rotation.z = Math.sin(ph + i) * 0.15 * st.move; });
  if (u.arms) u.arms.forEach((a, i) => lerpA(a, 'x', st.atk ? -2.2 * Math.sin(st.atk * Math.PI) * (i ? 1 : 0.4) : (i ? sw : -sw) * 0.5, k));
  u.body.position.y = st.move ? Math.abs(Math.sin(ph)) * 0.06 : 0;
  if (u.head) lerpA(u.head, 'x', st.atk ? 0.5 * Math.sin(st.atk * Math.PI) : 0, k);
  if (u.shape === 'quadru' || u.shape === 'dragon') lerpA(u.body, 'x', st.atk ? -0.25 * Math.sin(st.atk * Math.PI) : 0, k);
  if (u.wings) u.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (Math.sin(time * (st.fly ? 9 : st.move ? 6 : 2)) * (st.fly ? 0.7 : 0.5) + 0.1); });
  if (st.fly && u.legs?.length) u.legs.forEach(l => { l.rotation.x = 0.9; });
  if (u.tail) u.tail.rotation.y = Math.sin(time * 2.5) * 0.35;
  if (u.float) u.float.position.y = 1.4 + Math.sin(time * 2 + (u.seed || 0)) * 0.25;
  if (u.squash) { const q = 1 + Math.sin(time * (st.move ? 9 : 4)) * 0.12; u.squash.scale.y = u.squash.userData.y0 ??= u.squash.scale.y; u.squash.scale.y = u.squash.userData.y0 * q; }
  if (u.ring) { u.ring.rotation.z = time; }
}
function animateGLB(u, st, dt) {
  const r = u.glb, want = st.dead ? 'death' : st.dodge ? 'dodge' : st.block ? 'block' : st.atk ? 'attack_1' : st.cast ? 'cast' : st.air ? 'jump' : st.emote ? 'victory' : st.move > 0.1 ? (st.run ? 'run' : 'walk') : 'idle';
  if (r.current !== r.clip(want)) r.play(want, { once: ['death', 'attack_1', 'cast', 'dodge'].includes(want) });
  u.mixer.update(dt);
}

// ---------------------------------------------------------------- fabrique : GLB si disponible, sinon provisoire signalé
export function build(aid, make, height) {
  const glb = A.loaded(aid) && A.instance(aid, { height });
  if (glb) { glb.o.userData = { mixer: glb.mixer, glb, h: height }; return { o: glb.o, real: true }; }
  if (!A.usable(aid)) A.note(aid);
  const o = make(); o.userData.seed = Math.random() * 10; return { o, real: false };
}
export { RCOL };
