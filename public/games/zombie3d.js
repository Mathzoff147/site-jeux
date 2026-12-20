// =====================================================================
//  ZOMBIE 3D — affichage en 3D du même jeu que Zombie Survival
//  Le client 2D (zombie.js) garde le HUD, la boutique, les classes, le
//  labo, la mini-carte et les sons ; cette vue remplace seulement le
//  rendu : la carte 2D est extrudée en 3D (le sol pré-rendu sert de
//  texture), zombies et objets deviennent des modèles, caméra 1re / 3e
//  personne, lumières dynamiques, pluie / neige / braises.
//  Repère : (x, y) du jeu 2D → (x, hauteur, y) en 3D, 1 unité = 1 px.
// =====================================================================
import * as THREE from 'three';
import { make3d, VSIZE, zskin } from './zombie.js';
import * as ZL from '../lib/zlevel.js';
import { css, clamp } from '../lib/kit.js';
import * as KB from '../lib/keybind.js';

const EYE = 58, GUN_H = 44, TAU = Math.PI * 2;
css('z3-css', `
.z3-cv { position:absolute; inset:0; width:100%; height:100%; display:block; }
.z3-ov { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
.z3-cross { position:absolute; left:50%; top:50%; width:22px; height:22px; margin:-11px 0 0 -11px; pointer-events:none; z-index:2; }
.z3-cross:before, .z3-cross:after { content:''; position:absolute; background:#fff; box-shadow:0 0 3px #000; }
.z3-cross:before { left:10px; top:0; width:2px; height:22px; } .z3-cross:after { top:10px; left:0; height:2px; width:22px; }
.z3-cross i { position:absolute; left:8px; top:8px; width:6px; height:6px; border-radius:50%; background:#000; }
.z3-lock { position:absolute; left:50%; top:58%; transform:translateX(-50%); background:rgba(0,0,0,.6); padding:8px 16px; border-radius:999px; font-weight:700; pointer-events:none; z-index:2; }
`);

// ---------------- état ----------------
let E, root, renderer, scene, camera, ov, og, sun, hemi, flash, torch, world, dyn, P, F, stageObj, ro, lockHint, cross;
let yaw = 0, pitch = -0.12, third = false, locked = false, shakeK = 0, lastS = null, bob = 0, recoil = 0, swingT = 0, vmKey = '', vm = null, dpr = 1, slowT = 0;
const tex = {}, matC = new Map(), geoC = new Map(), ents = {}, dying = [], fx = [], temps = [], lightPool = [];
let rain = null, decT = 0, groundTex, decalTex, built = false;

const isTouch = () => matchMedia('(pointer: coarse)').matches;
const G = (k, f) => { let g = geoC.get(k); if (!g) { g = f(); geoC.set(k, g); } return g; };
const M = (col, o = {}) => { const k = col + JSON.stringify(o); let m = matC.get(k); if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, metalness: 0.05, ...o }); matC.set(k, m); } return m; };
const GLOW = col => M(col, { emissive: col, emissiveIntensity: 1.6, roughness: 0.4 });
const box = (w, h, d) => G(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const mesh = (geo, mat, x = 0, y = 0, z = 0, par) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (par) par.add(m); return m; };

// ---------------- textures procédurales (gris, teintées par la couleur du matériau) ----------------
function canvasTex(w, h, draw, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const grain = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = Math.random() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
function makeTextures() {
  tex.concrete = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h); grain(g, w, h, 2500, 0.18); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 62, w, 3); g.fillRect(62, 0, 3, 64); });
  tex.brick = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#bdbdbd'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const v = 170 + Math.random() * 60 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 32 + (y % 2) * 16 + 2, y * 16 + 2, 28, 12); } grain(g, w, h, 900, 0.12); });
  tex.wood = canvasTex(128, 128, (g, w, h) => { for (let y = 0; y < 8; y++) { const v = 150 + Math.random() * 70 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y * 16, w, 15); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y * 16 + 15, w, 1); } grain(g, w, h, 600, 0.1); });
  tex.metal = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = x % 16 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.2)'; g.fillRect(x, 0, 3, h); } grain(g, w, h, 500, 0.1); });
  // façades : fenêtres + carte d'émission (fenêtres allumées la nuit)
  const lit = [];
  tex.facade = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, w, h); grain(g, w, h, 1200, 0.12); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = '#2a3038'; g.fillRect(x * 64 + 16, y * 64 + 14, 32, 36); g.fillStyle = '#5a646e'; g.fillRect(x * 64 + 16, y * 64 + 30, 32, 2); lit.push(Math.random() < 0.35); } });
  tex.facadeE = canvasTex(128, 128, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); let i = 0; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) if (lit[i++]) { g.fillStyle = '#ffd98a'; g.fillRect(x * 64 + 16, y * 64 + 14, 32, 36); } });
  tex.glow = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false);
  tex.leaf = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 140; i++) { const v = 120 + Math.random() * 120 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 0, TAU); g.fill(); } });
}
// boîte dont les UV suivent le monde : textures répétées sans étirement, dessus = sol pré-rendu de la carte 2D
function worldBox(x, y, w, d, h, side, top, y0 = 0, sc = 128) {
  const geo = new THREE.BoxGeometry(w, h, d), pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, { W, H } = E.ST;
  for (let i = 0; i < pos.count; i++) {
    const X = pos.getX(i) + x + w / 2, Y = pos.getY(i) + y0 + h / 2, Z = pos.getZ(i) + y + d / 2;
    if (nor.getY(i) > 0.5) uv.setXY(i, X / W, 1 - Z / H); else if (Math.abs(nor.getX(i)) > 0.5) uv.setXY(i, Z / sc, Y / sc); else uv.setXY(i, X / sc, Y / sc);
  }
  const m = new THREE.Mesh(geo, [side, side, top || side, side, side, side]); m.position.set(x + w / 2, y0 + h / 2, y + d / 2); m.castShadow = m.receiveShadow = true; return m;
}

// ---------------- couleurs CSS → rgba (particules) ----------------
const colC = new Map(), cctx = document.createElement('canvas').getContext('2d');
function rgba(s) {
  let c = colC.get(s); if (c) return c;
  cctx.fillStyle = '#000'; cctx.fillStyle = s; const v = cctx.fillStyle;
  if (v[0] === '#') c = [parseInt(v.slice(1, 3), 16) / 255, parseInt(v.slice(3, 5), 16) / 255, parseInt(v.slice(5, 7), 16) / 255, 1];
  else { const n = v.match(/[\d.]+/g).map(Number); c = [n[0] / 255, n[1] / 255, n[2] / 255, n[3] ?? 1]; }
  colC.set(s, c); return c;
}

// ---------------- particules 3D (même interface que kit.Particles : burst(x, y, opts)) ----------------
class Parts3 {
  constructor(max = 5000) {
    this.list = []; this.q = 1; this.max = max; this.sys = [false, true].map(add => {
      const geo = new THREE.BufferGeometry(), N = max;
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('col', new THREE.BufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage));
      const mat = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 400 } }, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: 'attribute float size; attribute vec4 col; varying vec4 vC; uniform float uScale; void main(){ vC=col; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*uScale/max(1.,-mv.z); gl_Position=projectionMatrix*mv; }',
        fragmentShader: 'varying vec4 vC; void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(vC.rgb, vC.a*smoothstep(.5,.05,r)); }' });
      const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; return pts;
    });
  }
  burst(x, y, { n = 10, color = '#fff', speed = 150, life = 0.5, size = 3, grav = 0, drag = 2, spread = TAU, dir = 0, glow = false, shrink = true, h = 34, up = 0.5 } = {}) {
    if (this.q < 1) n = Math.floor(n * this.q + Math.random());
    for (let i = 0; i < n; i++) {
      const a = dir + (Math.random() - 0.5) * spread, v = speed * (0.3 + Math.random() * 0.9);
      // gravité 2D (vers le bas de l'écran) → verticale : positive = retombe, négative = monte ; sans gravité, ce qui n'est pas lumineux retombe
      const ay = grav ? -grav * 1.6 : glow ? 20 : -520;
      this.list.push({ x, y: h + (Math.random() - 0.5) * 8, z: y, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (Math.random() * 1.1 - 0.2) * v * up, ay, life: life * (0.6 + Math.random() * 0.6), max: life, size: size * 2 * (0.6 + Math.random() * 0.8), c: rgba(Array.isArray(color) ? color[i % color.length] : color), drag, add: glow, shrink });
    }
    if (this.list.length > this.max) this.list.splice(0, this.list.length - this.max);
  }
  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i]; p.life -= dt; if (p.life <= 0) { L[i] = L[L.length - 1]; L.pop(); continue; }
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k + p.ay * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 1) { p.y = 1; p.vy = 0; p.vx *= 0.6; p.vz *= 0.6; }
    }
    const n = [0, 0];
    for (const p of L) {
      const s = this.sys[p.add ? 1 : 0], j = n[p.add ? 1 : 0]++, g = s.geometry.attributes, k = p.life / p.max;
      g.position.array[j * 3] = p.x; g.position.array[j * 3 + 1] = p.y; g.position.array[j * 3 + 2] = p.z;
      g.col.array.set([p.c[0], p.c[1], p.c[2], p.c[3] * Math.min(1, k * 1.5)], j * 4); g.size.array[j] = p.shrink ? p.size * (0.3 + k * 0.7) : p.size;
    }
    this.sys.forEach((s, i) => { const g = s.geometry; g.setDrawRange(0, n[i]); for (const a of ['position', 'col', 'size']) g.attributes[a].needsUpdate = true; s.material.uniforms.uScale.value = root.clientHeight / (2 * Math.tan(camera.fov * Math.PI / 360)); });
  }
}
// textes flottants (+10 $, CRITIQUE…) projetés à l'écran
class Floats3 {
  constructor() { this.list = []; }
  add(x, y, text, color = '#fff', size = 16) { this.list.push({ x, y, h: 70, text, color, size, life: 1.1 }); }
  update(dt) { for (let i = this.list.length - 1; i >= 0; i--) { const f = this.list[i]; f.life -= dt; f.h += 45 * dt; if (f.life <= 0) this.list.splice(i, 1); } }
}

// ---------------- modèles ----------------
// zombies : options par type (tous faits de boîtes pour rester légers)
const ZSHAPE = {
  chien: { quad: 1 }, rats: { quad: 1, sc: 0.5 }, rampant: { crawl: 1 }, spectre: { ghost: 1 }, ombre: { dark: 1 }, blinde: { armor: 1 }, bouclier: { shield: 1 },
  kamikaze: { bulb: '#fb923c' }, toxique: { bulb: '#a3e635' }, electrique: { glow: '#facc15' }, glacial: { glow: '#7dd3fc' }, brasier: { glow: '#f97316', spikes: 1 }, carbonise: { glow: '#ea580c' },
  invocateur: { robe: 1, glow: '#a855f7' }, necro: { robe: 1, glow: '#a855f7' }, faucheur: { robe: 1, scythe: 1 }, soigneur: { glow: '#34d399' }, hurleur: { glow: '#f472b6' },
  abomination: { spikes: 1 }, mastodonte: { armor: 1, spikes: 1 }, yeti: { spikes: 1 }, geant: {}, reine: { glow: '#a3e635' }, leviathan: { glow: '#2dd4bf' }, patient: {},
};
function zombieModel(type, id = 0) {
  const sk = zskin(type, id);
  let [c1, c2] = E.ZCOL[type] || ['#6b8f4e', '#3f5a2c']; if (sk) { c1 = sk.skin || c1; c2 = sk.shirt || c2; }
  const T = E.ST.ztypes[type] || { r: 16 }, S = ZSHAPE[type] || {};
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const skin = new THREE.MeshStandardMaterial({ color: c1, roughness: 0.9, transparent: !!S.ghost, opacity: S.ghost ? 0.45 : 1, emissive: S.glow || (S.ghost ? '#6366f1' : '#000'), emissiveIntensity: S.glow ? 0.35 : S.ghost ? 0.6 : 0 });
  const cloth = new THREE.MeshStandardMaterial({ color: S.dark ? '#020617' : c2, roughness: 0.95, metalness: S.armor ? 0.6 : 0, transparent: !!S.ghost, opacity: S.ghost ? 0.4 : 1 });
  const eye = GLOW(T.boss ? '#fde047' : '#ff2020'), o = { g, b, skin, cloth, legs: [], arms: [], walk: Math.random() * 6, px: null, py: 0, base: 1, type };
  if (S.quad) {
    mesh(box(34, 14, 14), cloth, 0, 20, 0, b).castShadow = true; mesh(box(14, 12, 12), skin, 20, 26, 0, b); mesh(box(3, 3, 2), eye, 27, 28, 3.5, b); mesh(box(3, 3, 2), eye, 27, 28, -3.5, b);
    for (const [lx, lz] of [[12, 5], [12, -5], [-12, 5], [-12, -5]]) { const l = new THREE.Group(); l.position.set(lx, 16, lz); mesh(box(5, 16, 5), skin, 0, -8, 0, l); b.add(l); o.legs.push(l); }
  } else {
    const pants = sk?.pants ? M(sk.pants) : cloth;
    for (const sd of [1, -1]) { const l = new THREE.Group(); l.position.set(0, 32, sd * 5.5); mesh(box(9, 32, 9), pants, 0, -16, 0, l); b.add(l); o.legs.push(l); }
    const torso = mesh(S.robe ? G('robe', () => new THREE.CylinderGeometry(9, 18, 40, 8)) : box(13, 28, 22), cloth, 0, S.robe ? 40 : 46, 0, b); torso.castShadow = true;
    const head = mesh(box(15, 15, 15), skin, 1, 68, 0, b); head.castShadow = true;
    mesh(box(2, 3, 3), eye, 8.6, 70, 3.5, b); mesh(box(2, 3, 3), eye, 8.6, 70, -3.5, b);
    for (const sd of [1, -1]) { const a = new THREE.Group(); a.position.set(0, 58, sd * 14); mesh(box(7, 26, 7), skin, 0, -13, 0, a); a.rotation.z = 1.3; b.add(a); o.arms.push(a); }
    if (sk) { // tenue : chapeau, cravate, tache de sang…
      const hc = sk.hatC && M(sk.hatC, { roughness: 0.7 });
      if (sk.hat === 'helmet') { mesh(G('helm', () => new THREE.SphereGeometry(9.5, 12, 8, 0, TAU, 0, Math.PI / 2)), hc, 1, 74, 0, b); if (sk.extra === 'lamp') mesh(box(3, 4, 4), GLOW('#fef9c3'), 10, 77, 0, b); }
      if (sk.hat === 'cap') { mesh(box(16, 4, 16), hc, 1, 77, 0, b); mesh(box(9, 2, 14), hc, 11, 75.5, 0, b); }
      if (sk.hat === 'toque') mesh(G('toque', () => new THREE.CylinderGeometry(8, 7, 15, 10)), hc, 1, 83, 0, b);
      if (sk.hat === 'mohawk') mesh(box(15, 7, 3), hc, 1, 79, 0, b);
      if (sk.hat === 'band') mesh(box(16, 3, 16), hc, 1, 72, 0, b);
      if (sk.hat === 'straw') { mesh(G('brim', () => new THREE.CylinderGeometry(15, 15, 1.5, 14)), hc, 1, 76, 0, b); mesh(G('crown', () => new THREE.CylinderGeometry(8, 8.5, 6, 12)), hc, 1, 79, 0, b); }
      if (sk.extra === 'tie') mesh(box(1, 16, 3.5), M('#b91c1c'), 7, 47, 0, b);
      if (sk.extra === 'blood') { mesh(box(1, 10, 9), M('#991b1b'), 7, 50, 4, b); mesh(box(1, 6, 6), M('#7f1d1d'), 7, 38, -5, b); }
    }
    if (S.armor) { const pm = M('#64748b', { metalness: 0.8, roughness: 0.35 }); mesh(box(15, 18, 24), pm, 0, 48, 0, b); mesh(box(16, 6, 16), pm, 1, 77, 0, b); }
    if (S.shield) mesh(box(3, 46, 34), M('#71717a', { metalness: 0.9, roughness: 0.3 }), 16, 44, 0, b);
    if (S.bulb) { const m = mesh(G('bulb', () => new THREE.SphereGeometry(9, 10, 8)), GLOW(S.bulb), 8, 44, 0, b); o.bulb = m; }
    if (S.spikes) for (const sd of [1, -1]) { const c = mesh(G('spike', () => new THREE.ConeGeometry(4, 12, 6)), M('#d6d3d1'), 0, 64, sd * 12, b); c.rotation.x = sd * 0.6; }
    if (S.scythe) { const s = new THREE.Group(); mesh(box(3, 70, 3), M('#44403c'), 0, 0, 0, s); mesh(box(26, 4, 2), M('#cbd5e1', { metalness: 0.9, roughness: 0.2 }), 12, 34, 0, s); s.position.set(10, 50, 18); o.arms[0].add(s); s.position.set(0, -26, 0); }
    if (T.boss) { o.weak = mesh(G('weak', () => new THREE.SphereGeometry(5, 10, 8)), GLOW('#fde047'), -8, 50, 0, b); } // point faible dans le dos
    if (S.crawl) { b.rotation.z = -1.25; b.position.y = 8; }
  }
  o.shieldM = mesh(G('bubble', () => new THREE.SphereGeometry(48, 20, 14)), new THREE.MeshBasicMaterial({ color: '#a78bfa', transparent: true, opacity: 0.22, depthWrite: false }), 0, 40, 0, g); o.shieldM.visible = false;
  const sc = (T.r || 16) / 16 * (S.sc || 1); g.scale.setScalar(sc); o.base = sc;
  return o;
}
function humanModel(color, gun = true) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const shirt = M(color), skin = M('#e0b48a'), pants = M('#1f2937'), o = { g, b, legs: [], arms: [], walk: 0, px: null, py: 0 };
  for (const sd of [1, -1]) { const l = new THREE.Group(); l.position.set(0, 32, sd * 5.5); mesh(box(9, 32, 9), pants, 0, -16, 0, l); mesh(box(12, 5, 10), M('#111827'), 2, -30, 0, l); b.add(l); o.legs.push(l); }
  mesh(box(13, 28, 22), shirt, 0, 46, 0, b).castShadow = true; mesh(box(16, 8, 18), M('#3f3f46'), -9, 50, 0, b);
  mesh(box(14, 14, 14), skin, 1, 68, 0, b).castShadow = true; mesh(box(15, 5, 15), shirt, 1, 76, 0, b);
  for (const sd of [1, -1]) { const a = new THREE.Group(); a.position.set(0, 58, sd * 13); mesh(box(7, 24, 7), shirt, 0, -12, 0, a); a.rotation.z = 1.35; a.rotation.x = -sd * 0.35; b.add(a); o.arms.push(a); }
  if (gun) { o.gun = mesh(box(28, 5, 4), M('#1f2329', { metalness: 0.7, roughness: 0.4 }), 22, 46, 0, b); }
  return o;
}
function animWalk(o, x, y, dt, k = 1) {
  if (o.px == null) { o.px = x; o.py = y; }
  const d = Math.hypot(x - o.px, y - o.py); o.px = x; o.py = y;
  const sp = clamp(d / Math.max(dt, 0.001) / 90, 0, 1.6); o.walk += d * 0.09;
  const s = Math.sin(o.walk) * 0.65 * Math.min(1, sp) * k;
  o.legs.forEach((l, i) => { l.rotation.z = i % 2 ? s : -s; });
  return sp;
}
// arme vue à la première personne (construite selon l'arme, dans le repère caméra : l'avant est -z)
function gunModel(k) {
  const g = new THREE.Group(), W = E.ST.weapons[k] || {}, L = (E.WLEN[k] || 26) * 0.9, body = M(E.WCOL[k] || '#3a3f47', { metalness: 0.25, roughness: 0.5 }), dark = M('#25282d', { metalness: 0.3, roughness: 0.5 }), wood = M('#7c4a22');
  const cyl = (r, l, m, x, y, z) => { const c = mesh(G(`c${r},${l}`, () => new THREE.CylinderGeometry(r, r, l, 10)), m, x, y, z, g); c.rotation.x = Math.PI / 2; return c; };
  if (W.melee) {
    const blade = k === 'katana' ? M('#e5e7eb', { metalness: 0.95, roughness: 0.15 }) : M('#cbd5e1', { metalness: 0.8, roughness: 0.3 });
    mesh(box(1.2, k === 'katana' ? 3 : 5, k === 'katana' ? 46 : 30), blade, 0, 1, -L * 0.75, g); mesh(box(5, 2, 2), dark, 0, 0, -6, g); mesh(box(2.4, 2.4, 12), M('#3f1d0b'), 0, 0, 1, g);
    g.rotation.x = 0.5; return g;
  }
  const one = (ox, sc = 1) => {
    const p = new THREE.Group(); p.position.x = ox; p.scale.setScalar(sc); g.add(p);
    mesh(box(4.6, 6, L * 0.55), body, 0, 0, -L * 0.3, p);
    const br = mesh(G(`c1.2,${L * 0.5}`, () => new THREE.CylinderGeometry(1.2, 1.2, L * 0.5, 10)), dark, 0, 1, -L * 0.75, p); br.rotation.x = Math.PI / 2;
    mesh(box(3, 8, 3.5), dark, 0, -6, -L * 0.12, p).rotation.x = 0.3; // poignée
    if (W.mag) mesh(box(3, 7, 4), dark, 0, -6, -L * 0.36, p);
    return p;
  };
  if (k === 'doubleuzi') { one(-9, 0.8); one(4, 0.8); return g; }
  one(0);
  if (['pompe', 'pompeauto', 'fusil', 'sniper', 'arbalete'].includes(k)) mesh(box(4, 7, 14), wood, 0, -2, 7, g); // crosse
  if (k === 'pompe' || k === 'pompeauto') mesh(box(5, 4.5, 9), wood, 0, -2.5, -L * 0.62, g);
  if (k === 'sniper') { cyl(2.4, 16, dark, 0, 6, -L * 0.3); mesh(box(1, 1, 1), GLOW('#38bdf8'), 0, 6, -L * 0.3 - 8.2, g); }
  if (k === 'fusil' || k === 'clouteuse') mesh(box(2, 3, 8), dark, 0, 4.5, -L * 0.3, g);
  if (k === 'minigun') { const r = new THREE.Group(); r.position.set(0, 1, -L * 0.65); for (let i = 0; i < 6; i++) { const c = mesh(G('mg', () => new THREE.CylinderGeometry(0.9, 0.9, L * 0.7, 6)), dark, Math.cos(i) * 2.6, Math.sin(i) * 2.6, 0, r); c.rotation.x = Math.PI / 2; } g.add(r); g.userData.spin = r; }
  if (k === 'roquette' || k === 'lancegrenades') cyl(k === 'roquette' ? 4.5 : 3.6, L * 0.9, M('#3f6212'), 0, 2, -L * 0.45);
  if (k === 'lanceflammes') { cyl(4, 14, M('#b45309', { metalness: 0.6 }), -2, -5, -4); mesh(box(1.5, 1.5, 1.5), GLOW('#38bdf8'), 0, 1, -L * 1.0, g); }
  if (k === 'arbalete') { mesh(box(32, 2, 2), wood, 0, 2, -L * 0.85, g); mesh(box(0.8, 0.8, L * 0.8), M('#d4d4d8'), 0, 3.5, -L * 0.6, g); }
  if (k === 'scie') { const d = mesh(G('saw', () => new THREE.CylinderGeometry(7, 7, 1, 16)), M('#d4d4d8', { metalness: 0.9, roughness: 0.25 }), 0, 6, -L * 0.7, g); g.userData.spin = d; }
  const acc = { laser: '#22d3ee', plasma: '#a78bfa', tesla: '#fde047', railgun: '#818cf8', cryo: '#7dd3fc', acide: '#a3e635' }[k];
  if (acc) { mesh(box(5, 1.2, L * 0.4), GLOW(acc), 0, 3.4, -L * 0.3, g); mesh(box(5.2, 5.2, 1.2), GLOW(acc), 0, 1, -L * 0.98, g); }
  return g;
}
const emojiTex = new Map();
function emojiSprite(ic, size = 26) {
  let t = emojiTex.get(ic); if (!t) { t = canvasTex(64, 64, g => { g.font = '48px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ic, 32, 36); }, false); emojiTex.set(ic, t); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(size, size, 1); return s;
}
function glowSprite(col, size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(size, size, 1); return s; }

// ---------------- décor statique ----------------
const OBH = { twall: ZL.FLOOR + 34, building: 170, iwall: 120, wall: 120, bunker: 80, cabin: 100, container: 85, crate: 38, barrel: 46, bed: 22, labtable: 34, server: 90, sandbag: 32, crane: 28 };
const THEME = { // ciel jour, ciel nuit, intérieur
  city: ['#9fb7c9', '#0b1220'], fire: ['#8a4b2a', '#1a0a05'], forest: ['#a3b8a0', '#050d08'], snow: ['#d4dde8', '#0c1424'], port: ['#93a9ba', '#071019'], military: ['#aaa38a', '#0e0f0a'],
  lab: ['#3a4048', '#0d1014', 1], zero: ['#24402c', '#06120a', 1], hospital: ['#4a5050', '#101414', 1],
};
function buildWorld() {
  if (world) { scene.remove(world); world.traverse(o => { if (o.geometry && !o.geometry._shared) o.geometry.dispose(); }); }
  world = new THREE.Group(); scene.add(world);
  const { W, H, map } = E.ST, th = map.theme || 'city';
  groundTex?.dispose(); groundTex = new THREE.CanvasTexture(E.ground); groundTex.colorSpace = THREE.SRGBColorSpace; groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  decalTex?.dispose(); decalTex = new THREE.CanvasTexture(E.decals); decalTex.colorSpace = THREE.SRGBColorSpace;
  const top = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 });
  const gm = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: groundTex, roughness: th === 'snow' ? 0.7 : 0.95 }), W / 2, 0, H / 2, world); gm.rotation.x = -Math.PI / 2; gm.receiveShadow = true;
  const dm = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: decalTex, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), W / 2, 0.4, H / 2, world); dm.rotation.x = -Math.PI / 2; dm.receiveShadow = true; dm.renderOrder = 1;
  // au-delà de la carte : sol sombre + enceinte
  const out = mesh(new THREE.PlaneGeometry(W * 4, H * 4), M(th === 'snow' ? '#c9d3de' : '#1c1f1a'), W / 2, -0.5, H / 2, world); out.rotation.x = -Math.PI / 2;
  const fence = M(THEME[th]?.[2] ? '#2a2e33' : '#4b5057', { map: tex.concrete });
  for (const [x, y, w, d] of [[-40, -40, W + 80, 40], [-40, H, W + 80, 40], [-40, 0, 40, H], [W, 0, 40, H]]) world.add(worldBox(x, y, w, d, 150, fence, fence));
  const BCOL = ['#7d8894', '#857b70', '#80808a', '#76808c', '#8c7a66', '#6d7c8c'], CCOL = ['#b91c1c', '#1d4ed8', '#15803d', '#c2410c', '#0f766e', '#a16207'];
  for (const o of map.obs) {
    const k = o.kind, cx = o.x + o.w / 2, cy = o.y + o.h / 2, hue = o.hue || 0;
    if (k === 'tree') {
      mesh(G('trunk', () => new THREE.CylinderGeometry(5, 8, 80, 7)), M('#4a3020'), cx, 40, cy, world).castShadow = true;
      const lm = M(th === 'snow' ? '#e8eef5' : ['#1f4d2a', '#2f5a24', '#25502e'][hue % 3], { map: tex.leaf });
      for (const [dy, r] of [[95, 1], [125, 0.75], [150, 0.45]]) { const c = mesh(G('cone', () => new THREE.ConeGeometry(1, 1, 8)), lm, cx, dy, cy, world); c.scale.set(o.w * 0.9 * r, 60, o.w * 0.9 * r); c.castShadow = true; }
      continue;
    }
    if (k === 'barrel') { const m = mesh(G('barrel', () => new THREE.CylinderGeometry(1, 1, 1, 14)), M(th === 'lab' || th === 'zero' ? '#facc15' : '#3f6212', { metalness: 0.5, roughness: 0.5, map: tex.metal }), cx, 23, cy, world); m.scale.set(o.w / 2, 46, o.w / 2); m.castShadow = true; continue; }
    if (k === 'rock') { const m = mesh(G('rock', () => new THREE.DodecahedronGeometry(1, 0)), M('#6b6560', { map: tex.concrete }), cx, o.w * 0.25, cy, world); m.scale.set(o.w / 2, o.w * 0.4, o.h / 2); m.rotation.y = hue; m.castShadow = true; continue; }
    if (k === 'log') { const horiz = o.w > o.h, m = mesh(G('log', () => new THREE.CylinderGeometry(1, 1, 1, 10)), M('#5b3a1e', { map: tex.wood }), cx, Math.min(o.w, o.h) / 2, cy, world); m.scale.set(Math.min(o.w, o.h) / 2, Math.max(o.w, o.h), Math.min(o.w, o.h) / 2); m.rotation[horiz ? 'z' : 'x'] = Math.PI / 2; m.castShadow = true; continue; }
    if (k === 'car') {
      const c = o.burning ? '#2a2522' : E.CARCOL[hue % E.CARCOL.length], horiz = o.w > o.h, L = Math.max(o.w, o.h), Wd = Math.min(o.w, o.h), g = new THREE.Group();
      mesh(box(L, 24, Wd), M(c, { metalness: 0.6, roughness: 0.35 }), 0, 20, 0, g).castShadow = true; mesh(box(L * 0.5, 20, Wd - 6), M('#0f172a', { metalness: 0.8, roughness: 0.15 }), -L * 0.05, 40, 0, g);
      for (const [wx, wz] of [[L * 0.32, Wd / 2], [L * 0.32, -Wd / 2], [-L * 0.32, Wd / 2], [-L * 0.32, -Wd / 2]]) { const w = mesh(G('wheel', () => new THREE.CylinderGeometry(9, 9, 6, 12)), M('#111'), wx, 9, wz, g); w.rotation.x = Math.PI / 2; }
      if (!o.burning) for (const sd of [1, -1]) mesh(box(2, 5, 8), GLOW('#fef9c3'), L / 2, 22, sd * Wd * 0.3, g);
      g.position.set(cx, 0, cy); g.rotation.y = horiz ? 0 : Math.PI / 2; world.add(g); continue;
    }
    if (k === 'tank' && o.w <= 80) { const m = mesh(G('tube', () => new THREE.CylinderGeometry(1, 1, 1, 18)), new THREE.MeshStandardMaterial({ color: th === 'zero' ? '#4ade80' : '#7dd3fc', transparent: true, opacity: 0.55, emissive: th === 'zero' ? '#16a34a' : '#0369a1', emissiveIntensity: 0.8, roughness: 0.1 }), cx, 55, cy, world); m.scale.set(o.w / 2, 110, o.w / 2); continue; }
    if (k === 'tank') { const g = new THREE.Group(), m = M('#4d5a32', { metalness: 0.4 }); mesh(box(o.w, 30, o.h), m, 0, 18, 0, g).castShadow = true; mesh(G('turret', () => new THREE.CylinderGeometry(20, 22, 18, 12)), m, -6, 42, 0, g); const br = mesh(box(62, 8, 8), m, 30, 44, 0, g); br.castShadow = true; g.position.set(cx, 0, cy); world.add(g); continue; }
    if (k === 'furn') { // meubles du rez-de-chaussée des bâtiments à étage
      const g = new THREE.Group(), wood = M(['#7c4a22', '#5b3a1e', '#8b5a2b', '#6b4423'][o.hue % 4], { map: tex.wood }), sh = m => { m.castShadow = m.receiveShadow = true; return m; };
      if (o.p === 'shelf') { sh(mesh(box(o.w, 70, o.h), wood, 0, 35, 0, g)); for (let r = 0; r < 3; r++) for (let b = 0; b < 7; b++) mesh(box(11, 16, o.h - 6), M(['#b91c1c', '#1d4ed8', '#ca8a04', '#15803d'][(b + r) % 4]), -o.w / 2 + 12 + b * 15, 12 + r * 22, 4, g); }
      else if (o.p === 'table') { sh(mesh(box(o.w, 4, o.h), wood, 0, 30, 0, g)); for (const [lx, lz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) mesh(box(4, 28, 4), wood, lx * (o.w / 2 - 5), 14, lz * (o.h / 2 - 5), g); mesh(G('mug', () => new THREE.CylinderGeometry(3, 3, 7, 8)), M('#e5e7eb'), -10, 35, 0, g); }
      else { const c = M(['#7f1d1d', '#1e3a8a', '#365314', '#57534e'][o.hue % 4], { map: tex.leaf }); sh(mesh(box(o.w, 18, o.h), c, 0, 9, 0, g)); sh(mesh(box(9, 38, o.h), c, o.w / 2 - 4.5, 19, 0, g)); for (const z of [-1, 1]) mesh(box(o.w, 26, 8), c, 0, 13, z * (o.h / 2 - 4), g); }
      g.position.set(cx, 0, cy); world.add(g); continue;
    }
    let h = OBH[k] ?? 60, side = M('#8a8a8a', { map: tex.concrete });
    if (k === 'building') { h = 140 + ((o.w * 7 + o.h * 3) % 90); side = new THREE.MeshStandardMaterial({ color: th === 'fire' ? '#4a403a' : BCOL[hue % BCOL.length], map: tex.facade, emissiveMap: tex.facadeE, emissive: '#ffd98a', emissiveIntensity: 0, roughness: 0.9 }); side.userData.night = 1; }
    else if (k === 'cabin') side = M(['#7a5030', '#6a4228', '#8a6038'][hue % 3], { map: tex.wood });
    else if (k === 'container') side = M(CCOL[hue % 6], { map: tex.metal, metalness: 0.5, roughness: 0.5 });
    else if (k === 'crate') side = M('#a0602a', { map: tex.wood });
    else if (k === 'sandbag') side = M('#b8a57a', { map: tex.leaf });
    else if (k === 'server') side = M('#1f2937', { map: tex.metal, emissive: '#22c55e', emissiveMap: tex.metal, emissiveIntensity: 0.15 });
    else if (k === 'twall') side = M(['#9a8f84', '#8f8478', '#8a8f96', '#a08a74', '#857b70', '#7d8894'][(map.towers?.[o.tw]?.hue || 0) % 6], { map: tex.brick });
    else if (k === 'iwall' || k === 'bunker') side = M(th === 'fire' ? '#4a403a' : '#8a837c', { map: tex.brick });
    else if (k === 'wall') side = M(th === 'zero' ? '#3a4048' : th === 'hospital' ? '#e7ebe7' : '#c9d1d9', { map: tex.concrete });
    else if (k === 'bed' || k === 'labtable') side = M('#cbd5e1', { metalness: 0.3 });
    else if (k === 'crane') side = M('#facc15', { metalness: 0.5 });
    world.add(worldBox(o.x, o.y, o.w, o.h, h, side, top));
    if (k === 'crane') { mesh(box(10, 300, 10), side, cx, 150, cy, world).castShadow = true; mesh(box(260, 10, 10), side, cx + 90, 300, cy, world).castShadow = true; }
    if (k === 'building' && o.w > 120 && o.h > 120) mesh(box(30, 18, 30), M('#52525b', { map: tex.metal }), cx + o.w * 0.2, h + 9, cy - o.h * 0.15, world); // clim sur le toit
  }
  // bâtiments à étage : plancher (avec trémie d'escalier), escalier, linteau de la porte, terrasse
  for (const tw of map.towers || []) {
    const T = ZL.TWALL, F = ZL.FLOOR, st = tw.st, slab = M('#8b8580', { map: tex.concrete }), ix = tw.x + T, iy = tw.y + T, iw = tw.w - 2 * T, ih = tw.h - 2 * T;
    for (const [x, y, w, h] of [[st.x + st.w, iy, ix + iw - st.x - st.w, ih], [st.x, iy, st.w, st.y - iy], [st.x, st.y + st.h, st.w, iy + ih - st.y - st.h]]) if (w > 0 && h > 0) { const m = mesh(box(w, 8, h), slab, x + w / 2, F - 4, y + h / 2, world); m.castShadow = m.receiveShadow = true; }
    const n = 10, stepM = M('#a8a29e', { map: tex.concrete });
    for (let k = 0; k < n; k++) { const hh = (k + 1) * F / n, sy = st.y + st.h - (k + 0.5) * st.h / n; const m = mesh(box(st.w, hh, st.h / n), stepM, st.x + st.w / 2, hh / 2, sy, world); m.castShadow = m.receiveShadow = true; }
    mesh(box(4, 36, st.h), M('#3f3f46', { metalness: 0.6 }), st.x + st.w + 2, F + 18 - F * 0.5, st.y + st.h / 2, world); // rampe
    const lint = M('#7d746a', { map: tex.brick }); mesh(box(86, F + 34 - 82, T), lint, tw.x + 150 + 43, 82 + (F + 34 - 82) / 2, tw.y + tw.h - T / 2, world);
    mesh(box(46, 30, 36), M('#52525b', { map: tex.metal, metalness: 0.5 }), tw.x + tw.w - 58, F + 15, tw.y + tw.h - 52, world).castShadow = true; // clim
    const lamp = mesh(box(10, 4, 10), GLOW('#fef3c7'), tw.x + tw.w / 2, F - 10, tw.y + tw.h / 2, world); lamp.userData.lamp = 1;
    // mât + drapeau sur la terrasse : on repère les bâtiments à étage de loin
    const fx = tw.x + tw.w - 30, fy = tw.y + 30, fc = ['#f59e0b', '#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#eab308'][tw.hue % 6];
    mesh(G('fpole', () => new THREE.CylinderGeometry(2, 2.5, 190, 6)), M('#d4d4d8', { metalness: 0.7 }), fx, F + 95, fy, world);
    mesh(box(2, 34, 56), M(fc, { side: THREE.DoubleSide }), fx, F + 172, fy - 29, world);
  }
  // petits objets de décor
  for (const d of map.decor) if (d.kind === 'prop') {
    const g = new THREE.Group(), sh = (m) => { m.castShadow = true; return m; };
    switch (d.p) {
      case 'bench': sh(mesh(box(52, 4, 16), M('#7c4a22', { map: tex.wood }), 0, 18, 0, g)); mesh(box(52, 14, 3), M('#7c4a22', { map: tex.wood }), 0, 30, -8, g); for (const x of [-22, 22]) mesh(box(3, 18, 14), M('#27272a', { metalness: 0.6 }), x, 9, 0, g); break;
      case 'hydrant': sh(mesh(G('hyd', () => new THREE.CylinderGeometry(7, 8, 28, 10)), M('#dc2626', { metalness: 0.3 }), 0, 14, 0, g)); mesh(G('hydt', () => new THREE.SphereGeometry(7, 10, 6, 0, TAU, 0, Math.PI / 2)), M('#dc2626'), 0, 28, 0, g); mesh(box(24, 5, 5), M('#991b1b'), 0, 18, 0, g); break;
      case 'bin': sh(mesh(box(22, 34, 22), M('#3f6212', { map: tex.metal, metalness: 0.4 }), 0, 17, 0, g)); mesh(box(24, 3, 24), M('#1a2e05'), 0, 35, 0, g); break;
      case 'cone': sh(mesh(G('cone2', () => new THREE.ConeGeometry(9, 28, 12)), M('#f97316'), 0, 14, 0, g)); mesh(G('coneb', () => new THREE.CylinderGeometry(5.2, 6.4, 4, 12)), M('#f8fafc'), 0, 14, 0, g); break;
      case 'tire': { const t = mesh(G('tire', () => new THREE.TorusGeometry(11, 5, 8, 16)), M('#18181b', { roughness: 0.9 }), 0, 5, 0, g); t.rotation.x = Math.PI / 2; sh(t); break; }
      case 'pallet': sh(mesh(box(40, 10, 32), M('#a16207', { map: tex.wood }), 0, 5, 0, g)); if (d.x % 3 < 1) sh(mesh(box(34, 28, 28), M('#a0602a', { map: tex.wood }), 0, 24, 0, g)); break;
      case 'chair': sh(mesh(box(18, 3, 18), M(th === 'hospital' ? '#94a3b8' : '#1e3a8a'), 0, 16, 0, g)); mesh(box(18, 18, 3), M('#334155'), 0, 26, -8, g); for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) mesh(box(2, 16, 2), M('#27272a'), x, 8, z, g); break;
      case 'bush': { const lm = M(th === 'snow' ? '#e2e8f0' : '#2f5a24', { map: tex.leaf }); for (let k = 0; k < 4; k++) sh(mesh(G('bush', () => new THREE.IcosahedronGeometry(12, 0)), lm, Math.cos(k * 1.6) * 8, 10 + (k % 2) * 4, Math.sin(k * 1.6) * 7, g)); break; }
      case 'stump': sh(mesh(G('stump', () => new THREE.CylinderGeometry(11, 13, 16, 10)), M('#5b3a1e', { map: tex.wood }), 0, 8, 0, g)); break;
      case 'snowman': { const sn = M('#f8fafc', { roughness: 0.8 }); sh(mesh(G('sn1', () => new THREE.SphereGeometry(14, 12, 10)), sn, 0, 13, 0, g)); sh(mesh(G('sn2', () => new THREE.SphereGeometry(10, 12, 10)), sn, 0, 33, 0, g)); mesh(G('sn3', () => new THREE.SphereGeometry(7, 10, 8)), sn, 0, 48, 0, g); const n = mesh(G('nose', () => new THREE.ConeGeometry(1.6, 8, 6)), M('#f97316'), 7, 48, 0, g); n.rotation.z = -Math.PI / 2; break; }
    }
    g.position.set(d.x, 0, d.y); g.rotation.y = -(d.a || 0); world.add(g);
  }
  // lampadaires
  for (const d of map.decor) if (d.kind === 'lamp') { mesh(G('pole', () => new THREE.CylinderGeometry(2.5, 3.5, 150, 6)), M('#1f2937', { metalness: 0.6 }), d.x, 75, d.y, world); mesh(box(16, 5, 10), GLOW('#fef3c7'), d.x + 6, 150, d.y, world); }
  const t = THEME[th] || THEME.city; scene.userData.sky = t;
  // météo autour de la caméra : pluie (extérieur), neige, braises (ville en flammes)
  if (rain) { scene.remove(rain); rain.geometry.dispose(); }
  const N = th === 'snow' ? 900 : th === 'fire' ? 300 : t[2] ? 0 : 700, rp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { rp[i * 3] = (Math.random() - 0.5) * 1400; rp[i * 3 + 1] = Math.random() * 500; rp[i * 3 + 2] = (Math.random() - 0.5) * 1400; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  rain = new THREE.Points(rg, new THREE.PointsMaterial({ color: th === 'fire' ? '#fdba74' : th === 'snow' ? '#ffffff' : '#a5b4c8', size: th === 'snow' ? 4 : th === 'fire' ? 3 : 2.2, transparent: true, opacity: 0.8, depthWrite: false, blending: th === 'fire' ? THREE.AdditiveBlending : THREE.NormalBlending }));
  rain.userData.kind = th === 'snow' ? 'snow' : th === 'fire' ? 'ember' : 'rain'; rain.frustumCulled = false; scene.add(rain);
  built = true;
}

// ---------------- entités dynamiques (synchronisées avec l'état reçu) ----------------
function sync(name, list, idOf, make, upd) {
  const map = ents[name] ||= new Map(), seen = new Set();
  for (const it of list || []) { const id = idOf(it); seen.add(id); let o = map.get(id); if (!o) { o = make(it); map.set(id, o); dyn.add(o.g); } upd(o, it); }
  for (const [id, o] of map) if (!seen.has(id)) { map.delete(id); if (o.onGone?.()) continue; dyn.remove(o.g); }
}
const place = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const at = (o, x, y, h = 0) => o.g.position.set(x, h, y);
const lerpTo = (o, x, y, h, k) => { const p = o.g.position; if (o.fresh === undefined) { p.set(x, h, y); o.fresh = 1; } else p.set(p.x + (x - p.x) * k, p.y + (h - p.y) * k, p.z + (y - p.z) * k); };

function updateWorld(dt, now, players, zs, meI) {
  const S = E.S, t = now / 1000, kk = 1 - Math.exp(-dt * 14);
  // zombies
  sync('z', zs, z => z[0], z => { const o = zombieModel(z[3], z[0]); o.onGone = () => { if (dying.length > 40) return false; o.dieT = 0; dying.push(o); return true; }; return o; }, (o, z) => {
    const [, x, y, type, hp, a, fl] = z, T = E.ST.ztypes[type] || {};
    o.g.visible = !(fl & 4) && !(fl & 512); o.hp = hp; o.x = x; o.y = y;
    const lift = (fl & 256 ? 26 : 0) + (z[7] || 0); o.g.position.set(x, o.g.position.y + (lift - o.g.position.y) * kk, y); o.g.rotation.y = -a;
    const frozen = fl & 16, sp = frozen ? 0 : animWalk(o, x, y, dt, ZSHAPE[type]?.quad ? 1.4 : 1);
    o.arms.forEach((ar, i) => { ar.rotation.z = 1.3 + Math.sin(t * 3 + i * 2 + o.walk) * 0.12; });
    o.b.rotation.x = Math.sin(o.walk * 0.5) * 0.06 * sp; // démarche titubante
    const em = fl & 2 ? ['#ef4444', 0.8] : frozen ? ['#7dd3fc', 0.7] : fl & 64 ? ['#f59e0b', 0.45] : fl & 128 ? ['#38bdf8', 0.3] : null;
    const base = ZSHAPE[type]?.glow;
    if (em) { o.skin.emissive.set(em[0]); o.skin.emissiveIntensity = em[1]; } else { o.skin.emissive.set(base || (ZSHAPE[type]?.ghost ? '#6366f1' : '#000')); o.skin.emissiveIntensity = base ? 0.35 + Math.sin(t * 4) * 0.1 : ZSHAPE[type]?.ghost ? 0.6 : 0; }
    o.shieldM.visible = !!(fl & 8);
    if (fl & 1 && Math.random() < 0.35) P.burst(x, y, { n: 1, color: ['#fde047', '#f97316', '#ef4444'], speed: 30, life: 0.5, size: 5, grav: -80, glow: true, h: 30 + Math.random() * 40 });
    if (fl & 4 && Math.random() < 0.3) P.burst(x, y, { n: 2, color: ['#6b4f2a', '#4a3520'], speed: 60, life: 0.5, size: 4, h: 2, up: 1.5 });
    if (o.weak) o.weak.material.emissiveIntensity = 1.2 + Math.sin(t * 8);
    if (T.boss && o.base) o.g.scale.setScalar(o.base * (1 + (S.boss?.phase === 2 ? 0.08 : 0)));
  });
  for (let i = dying.length - 1; i >= 0; i--) { const o = dying[i]; o.dieT += dt; o.b.rotation.z = Math.min(1.5, o.dieT * 5) * (o.type === 'rampant' ? 0 : 1) + (o.type === 'rampant' ? -1.25 : 0); if (o.dieT > 1) o.g.position.y -= dt * 30; if (o.dieT > 2.2) { dyn.remove(o.g); o.skin.dispose(); o.cloth.dispose(); dying.splice(i, 1); } }
  // joueurs
  sync('p', players, p => p.id, p => { const o = humanModel(p.color); o.g.visible = false; return o; }, (o, p) => {
    const mine = p.id === E.api.myId, x = p.x, y = p.y;
    o.g.visible = p.alive && !p.car && (!mine || third); if (!o.g.visible) return;
    o.g.position.set(x, pH(p), y); o.g.rotation.y = -(mine ? yaw : p.a);
    animWalk(o, x, y, dt); o.b.rotation.z = p.down ? Math.PI / 2 : 0;
    const air = mine ? jumpT : p.air || 0; o.b.position.y = p.down ? 10 : air ? Math.sin(Math.PI * (1 - air / 0.55)) * 30 : 0;
    o.b.scale.y = (mine ? crouchK > 0.5 : p.cr) ? 0.72 : 1;
  });
  // balles (extrapolées entre deux images du serveur)
  if (S !== lastS) { for (const b of S.bullets) { const o = ents.bl?.get(b[0]); if (o) { const dtS = Math.max(0.016, (now - o.tl) / 1000); o.vx = (b[1] - o.lx) / dtS; o.vy = (b[2] - o.ly) / dtS; o.lx = b[1]; o.ly = b[2]; o.tl = now; } } }
  sync('bl', S.bullets, b => b[0], b => {
    const k = b[3], g = new THREE.Group(), o = { g, lx: b[1], ly: b[2], tl: now, vx: 0, vy: 0, k, ox: b[1], oy: b[2], h0: GUN_H + (b[5] ? ZL.FLOOR : 0) };
    const m = E.me, mp = E.pred || m;
    if (aim && m && mp && Math.hypot(b[1] - mp.x, b[2] - mp.y) < 80) { // ma balle : part de l'arme et file vers le point visé (même vers le ciel)
      const o3 = new THREE.Vector3(b[1], myH() + GUN_H, b[2]), P3 = new THREE.Vector3(aim.x, aim.h, aim.y), dir = aim.d > 30 ? P3.clone().sub(o3).normalize() : aim.dir.clone();
      Object.assign(o, { o3, dir, hf: Math.max(0.05, Math.hypot(dir.x, dir.z)), maxD: o3.distanceTo(P3) + 30, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir) });
    }
    if (k === 'flame') g.add(glowSprite('#f97316', 34));
    else if (k === 'plasma') g.add(glowSprite('#a78bfa', 40), mesh(G('pl', () => new THREE.SphereGeometry(4, 8, 6)), GLOW('#ede9fe')));
    else if (k === 'rocket') { mesh(box(22, 6, 6), M('#4d7c0f'), 0, 0, 0, g); g.add(glowSprite('#fb923c', 22)); }
    else if (k === 'gl' || k === 'acidb' || k === 'cryo') mesh(G('gls', () => new THREE.SphereGeometry(5, 8, 6)), k === 'gl' ? M('#4d7c0f') : GLOW(k === 'acidb' ? '#a3e635' : '#bae6fd'), 0, 0, 0, g);
    else if (k === 'saw') mesh(G('saw2', () => new THREE.CylinderGeometry(11, 11, 2, 14)), M('#d4d4d8', { metalness: 0.9, roughness: 0.25 }), 0, 0, 0, g);
    else if (k === 'bolt') mesh(box(26, 1.5, 1.5), M('#78350f'), -13, 0, 0, g);
    else mesh(box(k === 'sniper' ? 70 : 26, 1.2, 1.2), GLOW(k === 'sniper' ? '#bae6fd' : '#fde68a'), k === 'sniper' ? -35 : -13, 0, 0, g);
    return o;
  }, (o, b) => {
    const e = Math.min(0.06, (now - o.tl) / 1000); const bx = o.lx + o.vx * e, by = o.ly + o.vy * e;
    if (o.dir) { const d3 = Math.hypot(bx - o.ox, by - o.oy) / o.hf; o.g.visible = d3 < o.maxD; o.g.position.copy(o.dir).multiplyScalar(d3).add(o.o3); o.g.quaternion.copy(o.q); }
    else { o.g.position.set(bx, o.h0, by); o.g.rotation.set(0, -b[4], 0); }
    if (o.k === 'saw') o.g.rotation.z = 0; if (o.k === 'saw') o.g.children[0].rotation.y = t * 30;
    if (o.k === 'rocket' && Math.random() < 0.8) P.burst(o.g.position.x, o.g.position.z, { n: 1, color: ['#a8a29e', '#57534e'], speed: 15, life: 0.9, size: 7, grav: -30, h: o.g.position.y });
    if (o.k === 'flame' && Math.random() < 0.5) P.burst(o.g.position.x, o.g.position.z, { n: 1, color: ['#fde047', '#f97316', '#ef4444'], speed: 40, life: 0.4, size: 7, grav: -90, glow: true, h: o.g.position.y });
  });
  // barils explosifs
  sync('xb', S.xb, b => b[0], b => {
    const g = new THREE.Group(), m = mesh(G('xbar', () => new THREE.CylinderGeometry(15, 15, 44, 16)), M('#b91c1c', { metalness: 0.5, roughness: 0.45, map: tex.metal }), 0, 22, 0, g); m.castShadow = true;
    for (const y of [10, 34]) mesh(G('xband', () => new THREE.CylinderGeometry(15.6, 15.6, 3, 16)), M('#450a0a'), 0, y, 0, g);
    mesh(box(14, 10, 0.5), GLOW('#facc15'), 0, 22, 15.4, g); return { g };
  }, (o, b) => at(o, b[1], b[2]));
  // caisses cassables
  sync('bx', S.bx, b => b[0], () => { const g = new THREE.Group(), m = mesh(box(34, 34, 34), M('#b7791f', { map: tex.wood }), 0, 17, 0, g); m.castShadow = true; for (const r of [0.78, -0.78]) { const s = mesh(box(46, 4, 2), M('#713f12'), 0, 17, 17.5, g); s.rotation.z = r; const s2 = mesh(box(46, 4, 2), M('#713f12'), 0, 17, -17.5, g); s2.rotation.z = r; } return { g }; }, (o, b) => at(o, b[1], b[2]));
  // postes de ravitaillement (munitions / soins)
  sync('sup', S.sup, b => b[0], b => {
    const g = new THREE.Group(), col = b[3] === 'ammo' ? '#f59e0b' : '#22c55e';
    mesh(G('supb', () => new THREE.CylinderGeometry(30, 32, 4, 20)), M('#27272a', { metalness: 0.5 }), 0, 2, 0, g);
    const cab = mesh(box(26, 40, 18), M(b[3] === 'ammo' ? '#4d5a32' : '#e5e7eb', { metalness: 0.3 }), 0, 24, 0, g); cab.castShadow = true;
    const ring = mesh(G('supr', () => new THREE.TorusGeometry(32, 1.6, 6, 28)), GLOW(col), 0, 3, 0, g); ring.rotation.x = Math.PI / 2;
    const ic = emojiSprite(b[3] === 'ammo' ? '🔫' : '➕', 24); ic.position.y = 62; g.add(ic);
    return { g, ring, ic };
  }, (o, b) => { at(o, b[1], b[2], b[6] ? ZL.FLOOR : 0); o.ring.visible = !b[4]; o.ic.material.opacity = b[4] ? 0.3 : 1; o.ring.scale.setScalar(1 + (b[5] || 0) * 0.25); o.ic.position.y = 62 + Math.sin(t * 3) * 3; });
  // projectiles ennemis
  sync('ep', S.eproj, e => e[0], e => {
    const k = e[3], g = new THREE.Group(), o = { g, k };
    if (k === 'bone') mesh(box(16, 3, 3), M('#f5f5f4'), 0, 0, 0, g);
    else if (k === 'ice') mesh(G('ice', () => new THREE.OctahedronGeometry(8)), GLOW('#bae6fd'), 0, 0, 0, g);
    else if (k === 'rock') mesh(G('rk', () => new THREE.DodecahedronGeometry(15)), M('#78716c'), 0, 0, 0, g);
    else g.add(glowSprite({ acid: '#84cc16', shadow: '#a855f7', fire: '#f97316' }[k] || '#84cc16', 26), mesh(G('epc', () => new THREE.SphereGeometry(5, 8, 6)), GLOW({ acid: '#bef264', shadow: '#f5d0fe', fire: '#fef08a' }[k] || '#bef264')));
    return o;
  }, (o, e) => { lerpTo(o, e[1], e[2], o.k === 'rock' ? 60 : 40, kk); o.g.rotation.y = t * 12; if (o.k !== 'bone' && o.k !== 'rock' && Math.random() < 0.4) P.burst(e[1], e[2], { n: 1, color: o.k === 'shadow' ? '#a855f7' : o.k === 'fire' ? '#f97316' : '#84cc16', speed: 10, life: 0.4, size: 4, glow: true, h: 40 }); });
  // grenades / molotovs
  sync('nd', S.nades, n => n[0], n => ({ g: mesh(G('nade', () => new THREE.SphereGeometry(4, 8, 6)), n[4] ? M('#15803d') : M('#3f6212')) }), (o, n) => { lerpTo(o, n[1], n[2], (n[3] > 0 ? Math.sin((1 - n[3] / 1.1) * Math.PI) * 70 : 0) + 4, kk); if (n[4]) P.burst(n[1], n[2], { n: 1, color: ['#fde047', '#f97316'], speed: 10, life: 0.2, size: 4, glow: true, h: o.g.position.y + 4 }); });
  // dangers au sol
  sync('hz', S.hazards, h => h[0], h => { const fire = h[4] === 'fire' || h[4] === 'napalm'; const m = mesh(G('disc', () => new THREE.CircleGeometry(1, 28)), new THREE.MeshBasicMaterial({ map: tex.glow, color: fire ? '#f97316' : h[4] === 'poison' ? '#a3e635' : '#84cc16', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; return { g: m, fire }; }, (o, h) => {
    const [, x, y, r, kind, ht] = h; o.g.position.set(x, 1.2, y); o.g.scale.setScalar(r); o.g.material.opacity = 0.55 * Math.min(1, ht / 1.5);
    if (o.fire && Math.random() < (kind === 'napalm' ? 0.9 : 0.5)) P.burst(x + (Math.random() - 0.5) * r * 1.4, y + (Math.random() - 0.5) * r * 1.4, { n: 1, color: ['#fde047', '#f97316', '#ef4444'], speed: 25, life: 0.7, size: 9, grav: -110, glow: true, h: 4 });
    else if (!o.fire && Math.random() < 0.3) P.burst(x + (Math.random() - 0.5) * r, y + (Math.random() - 0.5) * r, { n: 1, color: 'rgba(190,242,100,.35)', speed: 10, life: 1.4, size: 16, grav: -15, h: 10 });
  });
  // ondes de choc
  sync('rg', S.rings, r => r[0], r => { const m = mesh(G('ring', () => new THREE.RingGeometry(0.9, 1, 48)), new THREE.MeshBasicMaterial({ color: r[5] ? '#bae6fd' : '#fecaca', transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; return { g: m }; }, (o, r) => { o.g.position.set(r[1], 3, r[2]); o.g.scale.setScalar(Math.max(1, r[3])); o.g.material.opacity = 1 - r[3] / r[4]; });
  // mines
  sync('mn', S.mines, m => m[0], () => { const g = new THREE.Group(); mesh(G('mine', () => new THREE.CylinderGeometry(9, 10, 4, 12)), M('#3f3f46', { metalness: 0.6 }), 0, 2, 0, g); const led = mesh(box(3, 2, 3), GLOW('#ef4444'), 0, 5, 0, g); return { g, led }; }, (o, m) => { at(o, m[1], m[2]); o.led.visible = !m[3] || Math.sin(t * 8) > 0; o.led.material = m[3] ? GLOW('#ef4444') : GLOW('#facc15'); });
  // tourelles
  sync('tu', S.turrets, u => u.id, u => { const g = new THREE.Group(); mesh(G('tb', () => new THREE.CylinderGeometry(12, 16, 22, 10)), M('#374151', { metalness: 0.6 }), 0, 11, 0, g); const head = new THREE.Group(); head.position.y = 30; mesh(box(18, 12, 16), M('#4b5563', { metalness: 0.6 }), 0, 0, 0, head); mesh(box(26, 4, 4), M('#111827'), 18, 1, 0, head); mesh(box(19, 2, 17), GLOW(u.color), 0, 6.5, 0, head); g.add(head); g.children[0].castShadow = true; return { g, head }; }, (o, u) => { at(o, u.x, u.y); o.head.rotation.y = -u.a; });
  // barricades
  sync('bc', S.barricades, b => b.id, b => { const g = new THREE.Group(), L = b.big ? 120 : 76; for (let k = 0; k < 4; k++) mesh(box(L, 7, 5), M(k % 2 ? '#a16207' : '#854d0e', { map: tex.wood }), 0, 8 + k * 9, (k % 2 - 0.5) * 3, g).castShadow = true; for (const sd of [-1, 1]) mesh(box(5, 44, 5), M('#525252', { metalness: 0.6 }), sd * L * 0.4, 22, 0, g); return { g }; }, (o, b) => { at(o, b.x, b.y); o.g.rotation.y = -b.a; o.g.scale.y = 0.4 + 0.6 * b.k; });
  // bonus au sol
  sync('dr', S.drops, d => d.id, d => { const [ic, col] = E.DROP[d.kind] || ['❓', '#fff']; const g = new THREE.Group(); const s = emojiSprite(ic, 26); s.position.y = 26; g.add(s, place(glowSprite(col, 60), 0, 22, 0)); return { g, s, col }; }, (o, d) => { at(o, d.x, d.y, d.h || 0); o.s.position.y = 26 + Math.sin(t * 4 + d.id) * 5; o.g.visible = !(d.t < 5 && Math.sin(t * 20) > 0); });
  // coffres
  sync('ch', S.chests, c => c[0], () => { const g = new THREE.Group(); mesh(box(40, 20, 26), M('#92400e', { map: tex.wood }), 0, 10, 0, g).castShadow = true; const lid = new THREE.Group(); lid.position.set(-20, 20, 0); mesh(box(40, 8, 26), M('#b45309', { map: tex.wood }), 20, 4, 0, lid); mesh(box(6, 6, 2), GLOW('#fde047'), 40, 2, 0, lid); g.add(lid); return { g, lid }; }, (o, c) => { at(o, c[1], c[2]); o.lid.rotation.z = c[3] ? 1.2 : 0; });
  // largage
  sync('cr', S.crate ? [S.crate] : [], () => 1, () => { const g = new THREE.Group(); mesh(box(40, 40, 40), M('#3f6212', { map: tex.wood }), 0, 20, 0, g).castShadow = true; const chute = mesh(G('chute', () => new THREE.SphereGeometry(45, 16, 8, 0, TAU, 0, Math.PI / 2)), M('#ef4444', { side: THREE.DoubleSide }), 0, 110, 0, g); return { g, chute }; }, (o, c) => { at(o, c.x, c.y, c.fall * 300); o.chute.visible = c.fall > 0; if (!c.fall && Math.random() < 0.3) P.burst(c.x, c.y, { n: 1, color: '#4ade80', speed: 20, life: 1.5, size: 8, grav: -60, glow: true, h: 40 }); });
  // voitures conduisibles
  sync('car', S.cars, c => c[0], c => carModel(c[7], c[6]), (o, c) => { lerpTo(o, c[1], c[2], 0, kk); o.g.rotation.y = -c[3]; o.g.visible = c[4] > 0; if (c[4] < 35 && Math.random() < 0.3) P.burst(c[1], c[2], { n: 1, color: ['#57534e', '#f97316'], speed: 20, life: 1, size: 9, grav: -60, h: 40 }); });
  // drones
  sync('dn', S.drones, d => d[0], d => { const g = new THREE.Group(); mesh(box(16, 6, 16), M('#1f2937', { metalness: 0.7 }), 0, 0, 0, g); mesh(box(17, 1.5, 17), GLOW(d[4]), 0, 3.5, 0, g); const rot = []; for (const [x, z] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) rot.push(mesh(box(14, 0.8, 2), M('#e5e7eb'), x, 4, z, g)); return { g, rot }; }, (o, d) => { lerpTo(o, d[1], d[2], 90 + Math.sin(t * 3 + d[0]) * 4, kk); o.g.rotation.y = -d[3]; o.rot.forEach(r => { r.rotation.y = t * 40; }); });
  // défense : générateur, pièges, projecteurs
  sync('core', S.core ? [S.core] : [], () => 1, () => { const g = new THREE.Group(); mesh(box(80, 60, 64), M('#1f2937', { map: tex.metal, metalness: 0.6 }), 0, 30, 0, g).castShadow = true; const s = mesh(box(82, 6, 66), GLOW('#38bdf8'), 0, 44, 0, g); return { g, s }; }, (o, c) => { at(o, c.x, c.y); const k = c.hp / c.max; o.s.material = GLOW(k > 0.3 ? '#38bdf8' : '#ef4444'); o.s.scale.y = 1 + Math.sin(t * 6) * 0.3; if (Math.random() < 0.15) P.burst(c.x + (Math.random() - 0.5) * 60, c.y + (Math.random() - 0.5) * 50, { n: 1, color: ['#7dd3fc', '#fff'], speed: 60, life: 0.3, size: 3, glow: true, h: 50 }); });
  sync('tr', S.traps, x => x[0], () => { const g = new THREE.Group(); mesh(G('tp', () => new THREE.CylinderGeometry(22, 22, 3, 14)), M('#292524'), 0, 1.5, 0, g); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; mesh(G('spk', () => new THREE.ConeGeometry(3, 12, 5)), M('#d6d3d1', { metalness: 0.7 }), Math.cos(a) * 14, 8, Math.sin(a) * 14, g); } return { g }; }, (o, x) => at(o, x[1], x[2]));
  sync('lt', S.lights, l => l[0], () => { const g = new THREE.Group(); mesh(G('pole', () => new THREE.CylinderGeometry(2.5, 3.5, 150, 6)), M('#374151'), 0, 60, 0, g); mesh(box(20, 14, 20), GLOW('#fef9c3'), 0, 124, 0, g); return { g }; }, (o, l) => at(o, l[1], l[2]));
  // objectif de vague
  const ob = S.objective && !S.objective.done ? S.objective : null;
  sync('ob', ob ? [ob] : [], o2 => o2.kind, o2 => {
    const g = new THREE.Group(), o = { g };
    if (o2.kind === 'generateur') { mesh(box(52, 44, 40), M('#374151', { map: tex.metal }), 0, 22, 0, g); mesh(box(54, 6, 42), GLOW('#facc15'), 0, 36, 0, g); }
    if (o2.kind === 'zone') { mesh(G('zone', () => new THREE.CylinderGeometry(1, 1, 1, 40, 1, true)), new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }), 0, 100, 0, g).scale.set(o2.r, 200, o2.r); mesh(box(3, 90, 3), M('#e5e7eb'), 0, 45, 0, g); mesh(box(26, 16, 1), GLOW('#22c55e'), 13, 82, 0, g); }
    if (o2.kind === 'caisses') o.items = [];
    return o;
  }, (o, o2) => { at(o, o2.x, o2.y); if (o.items) { (o2.items || []).forEach(([x, y, tk], i) => { let c = o.items[i]; if (!c) { c = mesh(box(28, 28, 28), M('#15803d', { map: tex.wood, emissive: '#22c55e', emissiveIntensity: 0.3 }), 0, 14, 0); dyn.add(c); o.items[i] = c; } c.position.set(x, 14, y); c.visible = !tk; c.rotation.y = t; }); o.onGone = () => { o.items.forEach(c => dyn.remove(c)); }; } });
  sync('sv', S.survivor ? [S.survivor] : [], () => 1, () => humanModel('#f59e0b', false), (o, sv) => { at(o, sv.x, sv.y); animWalk(o, sv.x, sv.y, dt); });
  sync('st', (S.strikes || []).map((s2, i) => [i, ...s2]), s2 => s2[0], () => { const g = new THREE.Group(); const r = mesh(G('ring', () => new THREE.RingGeometry(0.9, 1, 48)), new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.scale.setScalar(130); r.position.y = 2; g.add(r, mesh(box(4, 900, 4), new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.5 }), 0, 450, 0)); return { g, r }; }, (o, s2) => { at(o, s2[1], s2[2]); o.r.material.opacity = 0.5 + Math.sin(t * 20) * 0.4; });
}

// ---------------- lumières : un petit lot de lumières ponctuelles réparti sur les sources les plus proches ----------------
function updateLights(dt, px, py, night) {
  const S = E.S, c = [];
  const add = (x, y, h, col, i, d) => c.push({ x, y, h, col, i, d, k: Math.hypot(x - px, y - py) });
  if (night > 0.15) { for (const d of E.ST.map.decor) if (d.kind === 'lamp') add(d.x + 6, d.y, 140, '#ffd9a0', 2.2 * night, 420); for (const l of S.lights || []) add(l[1], l[2], 120, '#fef9c3', 3 * night, 520); }
  for (const f of E.ST.fires || []) add(f.x, f.y, 30, '#ff8a3d', 2.4, 300);
  for (const h of S.hazards) if (h[4] === 'fire' || h[4] === 'napalm') add(h[1], h[2], 20, '#ff7a2a', 1.8, h[3] * 2.5);
  if (S.core) add(S.core.x, S.core.y, 70, '#38bdf8', 2, 300);
  if (S.crate && !S.crate.fall) add(S.crate.x, S.crate.y, 50, '#4ade80', 1.5, 200);
  for (const b of S.bullets) if (b[3] === 'plasma' || b[3] === 'rocket' || b[3] === 'flame') add(b[1], b[2], GUN_H, b[3] === 'plasma' ? '#a78bfa' : '#fb923c', 1.6, 180);
  for (const z of S.zombies) if (z[3] === 'brasier' || z[3] === 'electrique' || z[3] === 'glacial') add(z[1], z[2], 50, ZSHAPE[z[3]].glow, 1.2, 200);
  for (let i = temps.length - 1; i >= 0; i--) { const f = temps[i]; f.t -= dt; if (f.t <= 0) { temps.splice(i, 1); continue; } c.push({ ...f, i: f.i * f.t / f.max, k: Math.hypot(f.x - px, f.y - py) - 2000 }); } // flashs d'explosion en priorité
  c.sort((a, b) => a.k - b.k);
  lightPool.forEach((L, i) => { const s = c[i]; if (!s || s.k > 1400) { L.intensity = 0; return; } L.position.set(s.x, s.h, s.y); L.color.set(s.col); L.intensity = s.i * (0.85 + Math.random() * 0.15 * (s.col === '#ff8a3d' ? 1 : 0)); L.distance = s.d; });
}

// ---------------- caméra & arme ----------------
const ray = new THREE.Raycaster(), CENTER = new THREE.Vector2(), FAR = new THREE.Vector3();
let aim = null, jumpT = 0, jcd = 0, crouchK = 0;
// point réellement visé par le réticule : zombie, mur ou sol (sinon le ciel)
function updateAim(pos) {
  if (!pos || !world) { aim = null; return; }
  camera.updateMatrixWorld(); ray.setFromCamera(CENTER, camera); ray.camera = camera; ray.far = 2600;
  const zs = []; for (const [, o] of ents.z || []) if (o.g.visible) zs.push(o.g);
  const h = ray.intersectObjects([world, ...zs], true).find(h => h.object.isMesh && !h.object.material.transparent);
  const P = h ? h.point : ray.ray.at(2600, FAR), d = Math.hypot(P.x - pos.x, P.z - pos.y);
  let ad = 0;
  if (h) ad = d + (zs.some(g => isIn(h.object, g)) ? 45 : 10);
  else if (ray.ray.direction.y > 0.08) ad = Math.max(60, (110 - camera.position.y) / ray.ray.direction.y * Math.hypot(ray.ray.direction.x, ray.ray.direction.z)); // vers le ciel : passe au-dessus des têtes
  aim = { x: P.x, y: P.z, h: P.y, d, ad, a: d > 30 ? Math.atan2(P.z - pos.y, P.x - pos.x) : yaw, dir: ray.ray.direction.clone(), t3: h ? h.distance : 2600 };
}
const TWS = () => E.ST?.map?.towers || [];
// modèles 3D des véhicules (avant = +x)
function carModel(type, col) {
  const g = new THREE.Group(), [L, Wd] = VSIZE[type] || VSIZE.voiture, l = L / 2, w = Wd / 2, paint = M(col, { metalness: 0.65, roughness: 0.3 }), glass = M('#0f172a', { metalness: 0.8, roughness: 0.1 }), dark = M('#27272a', { metalness: 0.5 });
  const wheel = (x, z, r, t) => { const m = mesh(G('wh' + r + t, () => new THREE.CylinderGeometry(r, r, t, 14)), M('#111'), x, r, z, g); m.rotation.x = Math.PI / 2; };
  const sh = m => { m.castShadow = true; return m; };
  if (type === 'quad') {
    sh(mesh(box(L - 14, 14, Wd - 16), paint, 0, 24, 0, g)); sh(mesh(box(20, 8, 16), dark, -4, 35, 0, g)); mesh(box(4, 16, 4), dark, l - 12, 38, 0, g); mesh(box(4, 3, Wd - 8), dark, l - 12, 46, 0, g);
    for (const [x, z] of [[l - 10, w - 4], [l - 10, -w + 4], [-l + 10, w - 4], [-l + 10, -w + 4]]) wheel(x, z, 12, 9);
    for (const sd of [1, -1]) mesh(box(2, 4, 6), GLOW('#fef9c3'), l - 6, 28, sd * 7, g);
  } else if (type === 'pickup') {
    sh(mesh(box(L, 24, Wd), paint, 0, 22, 0, g)); sh(mesh(box(34, 22, Wd - 6), paint, 8, 45, 0, g)); mesh(box(30, 16, Wd - 4), glass, 8, 46, 0, g);
    mesh(box(L * 0.42, 4, Wd - 8), dark, -l + L * 0.23, 35, 0, g); for (const z of [w - 2, -w + 2]) mesh(box(L * 0.44, 12, 3), paint, -l + L * 0.23, 40, z, g);
    for (const [x, z] of [[l - 22, w], [l - 22, -w], [-l + 22, w], [-l + 22, -w]]) wheel(x, z, 11, 8);
    for (const sd of [1, -1]) mesh(box(2, 6, 10), GLOW('#fef9c3'), l, 26, sd * 15, g);
  } else if (type === 'camion') {
    const arm = M('#4b5563', { map: tex.metal, metalness: 0.6, roughness: 0.5 });
    sh(mesh(box(L * 0.68, 52, Wd), arm, -l + L * 0.34, 44, 0, g)); mesh(box(L * 0.68 + 1, 8, Wd + 1), paint, -l + L * 0.34, 52, 0, g);
    sh(mesh(box(L * 0.3, 40, Wd - 4), arm, l - L * 0.15, 38, 0, g)); mesh(box(4, 16, Wd - 10), glass, l - 1, 46, 0, g); mesh(box(6, 10, Wd + 2), dark, l + 2, 18, 0, g); // pare-chocs
    for (const x of [l - 20, -l + 22, -l + 50]) for (const z of [w, -w]) wheel(x, z, 14, 10);
    for (const sd of [1, -1]) mesh(box(2, 6, 10), GLOW('#fef9c3'), l + 1, 30, sd * 18, g);
  } else {
    sh(mesh(box(88, 26, 44), paint, 0, 21, 0, g)); mesh(box(46, 20, 38), glass, -6, 43, 0, g);
    for (const [x, z] of [[28, 22], [28, -22], [-28, 22], [-28, -22]]) wheel(x, z, 9, 6);
    for (const sd of [1, -1]) mesh(box(2, 6, 9), GLOW('#fef9c3'), 44, 24, sd * 13, g);
  }
  return { g };
}
const myH = () => E.pred ? ZL.heightOf(E.pred, TWS()) : 0;
const pH = p => p.id === E.api.myId ? myH() : ZL.heightOf(p, TWS());
const isIn = (o, g) => { for (; o; o = o.parent) if (o === g) return true; return false; };
function aimPoint(pos) { const d = pitch < -0.04 ? clamp((third ? EYE + 40 : EYE) / Math.tan(-pitch), 40, 900) : 900; return { x: Math.round(pos.x + Math.cos(yaw) * d), y: Math.round(pos.y + Math.sin(yaw) * d) }; }
function updateCamera(dt, now, meI) {
  const S = E.S, me = E.me, t = now / 1000;
  camera.rotation.order = 'YXZ';
  if (!me) return;
  stageObj.cam.x = meI?.x ?? me.x; stageObj.cam.y = meI?.y ?? me.y;
  const car = me.car && S.cars?.find(c => c[0] === me.car);
  if (car) { // conduite : vue de derrière la voiture
    yaw += clamp(((car[3] - yaw + Math.PI * 3) % TAU) - Math.PI, -dt * 3, dt * 3);
    camera.position.set(car[1] - Math.cos(yaw) * 210, 120, car[2] - Math.sin(yaw) * 210); camera.rotation.set(-0.32, -yaw - Math.PI / 2, 0); vm && (vm.visible = false); return;
  }
  if (!me.alive) { // spectateur : vue plongeante au-dessus d'un coéquipier
    const f = S.players.find(p => p.alive) || me; camera.position.lerp(new THREE.Vector3(f.x, 620, f.y + 320), 1 - Math.exp(-dt * 2)); camera.lookAt(f.x, 0, f.y); if (vm) vm.visible = false; return;
  }
  const x = meI.x, y = meI.y, moving = (E.input?.k.u || E.input?.k.d || E.input?.k.l || E.input?.k.r || E.input?.joy.x || E.input?.joy.y);
  const by = 0, bx = 0; // pas de balancement de la caméra
  const raw = E.input?.raw || {}; jcd -= dt; jumpT = Math.max(0, jumpT - dt);
  if (raw.Space && jcd <= 0 && !jumpT && !me.down) { jumpT = 0.55; jcd = 0.85; }
  crouchK += ((raw.KeyQ && !jumpT ? 1 : 0) - crouchK) * Math.min(1, dt * 12);
  const run = (raw.ShiftLeft || raw.ShiftRight) && moving && !raw.KeyQ && !E.input?.mouse.down && !E.S.me?.tired;
  const eye = myH() + (me.down ? 16 : EYE - crouchK * 22 + Math.sin(Math.PI * (1 - jumpT / 0.55)) * (jumpT ? 22 : 0));
  if (third) { camera.position.set(x - Math.cos(yaw) * 140 + Math.sin(yaw) * 28, eye + 50 - pitch * 60, y - Math.sin(yaw) * 140 - Math.cos(yaw) * 28); }
  else camera.position.set(x, eye, y);
  camera.rotation.set(pitch, -yaw - Math.PI / 2, 0);
  // arme
  if (vmKey !== me.weapon) { if (vm) camera.remove(vm); vm = gunModel(me.weapon); vmKey = me.weapon; camera.add(vm); vm.userData.raise = 1; }
  vm.visible = !third && !me.down;
  // clic droit : viser (zoom, arme recentrée) ; lunette de précision = zoom fort
  const ads = !!(E.input?.mouse.down2 && (locked || isTouch()) && !E.ST.weapons[me.weapon]?.melee), fov = ads ? (me.weapon === 'sniper' || me.weapon === 'railgun' ? 28 : 52) : 75;
  if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 14); camera.updateProjectionMatrix(); }
  vm.userData.ads = (vm.userData.ads || 0) + ((ads ? 1 : 0) - (vm.userData.ads || 0)) * Math.min(1, dt * 14);
  const rl = (E.S.me?.reloadT || 0) > 0 ? 1 : 0; vm.userData.rl = (vm.userData.rl || 0) + (rl - (vm.userData.rl || 0)) * Math.min(1, dt * 10);
  vm.userData.raise = Math.max(0, (vm.userData.raise || 0) - dt * 4);
  recoil = Math.max(0, recoil - dt * 9); swingT = Math.max(0, swingT - dt * 5);
  vm.position.set((3.4 + bx * 0.25) * (1 - vm.userData.ads), -3.6 + vm.userData.ads * 1.6 + by * 0.2 * (1 - vm.userData.ads) - vm.userData.rl * 2.5 - vm.userData.raise * 5, -7.5 + recoil * 1.6); vm.scale.setScalar(0.3);
  vm.rotation.set(recoil * 0.18 - vm.userData.rl * 0.6 + (E.ST.weapons[me.weapon]?.melee ? 0.5 - swingT * 1.6 : 0), swingT * 1.2, vm.userData.rl * 0.3);
  if (vm.userData.spin && E.input?.mouse.down) vm.userData.spin.rotation[vm.userData.spin.geometry ? 'y' : 'z'] += dt * 40;
}

// ---------------- rendu d'une image ----------------
function frame(dt, now, players, zs, meI) {
  if (!built) return;
  const S = E.S, me = E.me, night = clamp(S.night * (S.fog ? 1 : 0.92), 0, 1), sky = scene.userData.sky || THEME.city;
  updateCamera(dt, now, meI); updateAim(E.me?.alive && !E.me.car ? meI : null);
  updateWorld(dt, now, players, zs, meI); lastS = S;
  P.update(dt); F.update(dt);
  // ciel, brouillard, soleil / lune, lampe torche
  const bg = new THREE.Color(sky[0]).lerp(new THREE.Color(sky[1]), night);
  if (S.modifier?.id === 'toxique') bg.lerp(new THREE.Color('#3f6212'), 0.35);
  if (S.modifier?.id === 'elite') bg.lerp(new THREE.Color('#7f1d1d'), 0.25);
  scene.background = bg; scene.fog.color.copy(bg); scene.fog.density = (sky[2] ? 0.0011 : 0.00045 + night * 0.0006) * (S.fog ? 2.6 : 1);
  sun.intensity = (sky[2] ? 0.5 : 2.6) * (1 - night * 0.88); sun.color.set(night > 0.5 ? '#9db4ff' : '#fff1d6'); hemi.intensity = (sky[2] ? 0.55 : 1.15) * (1 - night * 0.8) + 0.08;
  torch.intensity = night > 0.25 && me?.alive && !third ? 3.2 * night : 0;
  const px = camera.position.x, pz = camera.position.z;
  sun.position.set(px + 400, 900, pz + 250); sun.target.position.set(px, 0, pz); sun.target.updateMatrixWorld();
  flash.intensity = Math.max(0, flash.intensity - dt * 60);
  for (const m of matC.values()) if (m.userData.night) m.emissiveIntensity = night * 0.9;
  for (const o of world.children) if (o.material?.[0]?.userData?.night) o.material[0].emissiveIntensity = night * 0.9;
  updateLights(dt, stageObj.cam.x, stageObj.cam.y, night);
  // météo
  if (rain) {
    rain.position.set(px, 0, pz); const a = rain.geometry.attributes.position, k = rain.userData.kind, v = k === 'rain' ? 900 : k === 'snow' ? 60 : -50;
    rain.visible = k !== 'rain' || night > 0.5 || S.modifier?.id === 'toxique'; if (S.modifier?.id === 'toxique') rain.material.color.set('#a3e635');
    if (rain.visible) for (let i = 0; i < a.count; i++) { let y = a.array[i * 3 + 1] - v * dt; if (k === 'snow') a.array[i * 3] += Math.sin(now / 900 + i) * dt * 12; if (y < 0) y += 500; if (y > 500) y -= 500; a.array[i * 3 + 1] = y; }
    a.needsUpdate = true;
  }
  // effets ponctuels (faisceaux, éclairs, boules de feu…)
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t -= dt; const k = Math.max(0, f.t / f.max); if (f.t <= 0) { dyn.remove(f.o); f.o.geometry?.dispose?.(); fx.splice(i, 1); continue; } f.upd?.(k, f.o); }
  // textures du sol (sang qui s'efface…)
  decT -= dt; if (decT <= 0) { decT = 0.25; decalTex.needsUpdate = true; }
  // qualité automatique
  slowT = dt > 0.03 ? slowT + dt : Math.max(0, slowT - dt * 0.5);
  if (slowT > 2.5 && dpr > 0.6) { dpr = Math.max(0.6, dpr - 0.2); renderer.setPixelRatio(dpr); if (dpr < 0.9) sun.castShadow = false; P.q = 0.6; slowT = 0; }
  renderer.render(scene, camera);
  overlay(now);
  cross.style.display = me?.alive && !me.car ? '' : 'none';
  lockHint.style.display = !locked && !isTouch() && !E.shopOpen && !E.picking && me?.alive ? '' : 'none';
}
// barres de vie, noms, textes flottants
const V = new THREE.Vector3();
function proj(x, h, y) { V.set(x, h, y).project(camera); if (V.z > 1) return null; return { x: (V.x + 1) / 2 * ov.width, y: (1 - V.y) / 2 * ov.height }; }
function overlay() {
  const W = ov.width, H = ov.height; og.clearRect(0, 0, W, H);
  const r = ov.width / ov.clientWidth || 1, cx = stageObj.cam.x, cy = stageObj.cam.y;
  og.textAlign = 'center'; og.textBaseline = 'middle';
  for (const [, o] of ents.z || []) {
    if (!o.g.visible || o.hp >= 100 || Math.hypot(o.x - cx, o.y - cy) > 900) continue;
    const T = E.ST.ztypes[o.type] || {}; if (T.boss) continue;
    const p = proj(o.x, 85 * o.base + o.g.position.y, o.y); if (!p) continue; const w = 34 * r;
    og.fillStyle = 'rgba(0,0,0,.6)'; og.fillRect(p.x - w / 2, p.y, w, 5 * r); og.fillStyle = o.hp > 50 ? '#4ade80' : o.hp > 25 ? '#facc15' : '#ef4444'; og.fillRect(p.x - w / 2, p.y, w * o.hp / 100, 5 * r);
  }
  og.font = `700 ${13 * r}px Figtree, sans-serif`;
  for (const p of E.S.players) {
    if (p.id === E.api.myId || !p.alive) continue; const q = proj(p.x, 92 + pH(p), p.y); if (!q) continue;
    og.lineWidth = 3 * r; og.strokeStyle = 'rgba(0,0,0,.7)'; og.fillStyle = p.down ? '#fca5a5' : '#fff'; const txt = (p.down ? '🆘 ' : '') + p.name; og.strokeText(txt, q.x, q.y); og.fillText(txt, q.x, q.y);
    og.fillStyle = 'rgba(0,0,0,.6)'; og.fillRect(q.x - 20 * r, q.y + 9 * r, 40 * r, 4 * r); og.fillStyle = '#22c55e'; og.fillRect(q.x - 20 * r, q.y + 9 * r, 40 * r * p.hp / p.maxHp, 4 * r);
  }
  const me = E.me;
  if (me) for (const c of E.S.cars || []) if (!c[5] && c[4] > 0 && Math.hypot(me.x - c[1], me.y - c[2]) < 90) { const q = proj(c[1], 70, c[2]); if (q) { og.fillStyle = '#fde047'; og.fillText('C : conduire', q.x, q.y); } }
  for (const f of F.list) {
    const q = proj(f.x, f.h, f.y); if (!q) continue; og.globalAlpha = Math.min(1, f.life * 2);
    og.font = `800 ${Math.round(f.size * 1.15 * r)}px Figtree, sans-serif`; og.lineWidth = 4 * r; og.strokeStyle = 'rgba(0,0,0,.75)'; og.strokeText(f.text, q.x, q.y); og.fillStyle = f.color; og.fillText(f.text, q.x, q.y);
  }
  og.globalAlpha = 1;
}

// ---------------- événements du jeu (en plus des sons / textes gérés par le client 2D) ----------------
function addFx(o, max, upd) { dyn.add(o); fx.push({ o, t: max, max, upd }); }
function beam(x, y, x2, y2, col, w, max, h = GUN_H, h2 = h) {
  const A = new THREE.Vector3(x, h, y), B = new THREE.Vector3(x2, h2, y2), L = A.distanceTo(B), m = mesh(box(1, 1, 1), new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), (x + x2) / 2, (h + h2) / 2, (y + y2) / 2);
  m.scale.set(L, w, w); m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), B.sub(A).normalize()); addFx(m, max, (k, o) => { o.material.opacity = k; o.scale.y = o.scale.z = w * k; });
}
const shooterH = id => { const p = E.S.players.find(q => q.id === id); return p ? pH(p) : 0; };
function zap(pts, max) {
  const v = []; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; for (let s = 0; s < 5; s++) { const j = s ? 12 : 0; v.push(new THREE.Vector3(ax + (bx - ax) * s / 5 + (Math.random() - 0.5) * j, GUN_H + (Math.random() - 0.5) * j, ay + (by - ay) * s / 5 + (Math.random() - 0.5) * j)); } v.push(new THREE.Vector3(bx, GUN_H, by)); }
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), new THREE.LineBasicMaterial({ color: '#fef08a', transparent: true, blending: THREE.AdditiveBlending })); addFx(l, max, (k, o) => { o.material.opacity = k; });
}
function event(e) {
  if (!built) return;
  const me = E.me, myId = E.api.myId;
  switch (e.type) {
    case 'shot': {
      const W = E.ST.weapons[e.w] || {};
      if (e.id === myId) { recoil = Math.min(1.4, recoil + ({ pompe: 1.2, pompeauto: 0.8, sniper: 1.3, roquette: 1.4, revolver: 1, lancegrenades: 1, railgun: 1.4 }[e.w] || 0.45)); if (W.kind !== 'flame' && W.kind !== 'cryo') { flash.color.set(e.w === 'plasma' ? '#a78bfa' : '#ffc46b'); flash.intensity = 9; } }
      const s = glowSprite(e.w === 'plasma' ? '#c4b5fd' : '#ffd27a', W.kind === 'flame' ? 0 : 38); s.position.set(e.x + Math.cos(e.a) * 20, GUN_H + shooterH(e.id), e.y + Math.sin(e.a) * 20); if (e.id !== myId || third) addFx(s, 0.06, (k, o) => { o.material.opacity = k; });
      break;
    }
    case 'swing': if (e.id === myId) swingT = 1; break;
    case 'beam': {
      const h = GUN_H + shooterH(e.id), mine = e.id === myId && aim, L2 = Math.hypot(e.x2 - e.x, e.y2 - e.y), k = mine ? Math.min(1, L2 / Math.max(1, aim.d)) : 1;
      beam(e.x, e.y, mine ? e.x + (aim.x - e.x) * k : e.x2, mine ? e.y + (aim.y - e.y) * k : e.y2, e.rail ? '#a5b4fc' : '#67e8f9', e.rail ? 14 : 5, e.rail ? 0.35 : 0.12, h, mine ? h + (aim.h - h) * k : h); break;
    }
    case 'zapA': zap(e.pts.length > 1 ? e.pts : [[e.x, e.y], [e.x + Math.cos(e.a) * 120, e.y + Math.sin(e.a) * 120]], 0.15); break;
    case 'zap': zap(e.pts, 0.3); break;
    case 'boom': {
      const s = glowSprite('#ff9a3c', 10); s.position.set(e.x, 30, e.y); addFx(s, 0.5, (k, o) => { o.scale.setScalar(e.r * 2.6 * (1.2 - k)); o.material.opacity = k; });
      temps.push({ x: e.x, y: e.y, h: 60, col: '#ff9a3c', i: 8, d: e.r * 5, t: 0.4, max: 0.4 });
      P.burst(e.x, e.y, { n: Math.round(e.r / 5), color: ['#3f3f46', '#52525b', '#27272a'], speed: e.r * 1.2, life: 1.8, size: 16, grav: -40, drag: 1.5, h: 20 });
      break;
    }
    case 'tp': for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]]) { const m = mesh(G('pillar', () => new THREE.CylinderGeometry(30, 30, 200, 16, 1, true)), new THREE.MeshBasicMaterial({ color: '#a855f7', transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }), x, 100, y); addFx(m, 0.6, (k, o) => { o.material.opacity = k * 0.6; o.scale.x = o.scale.z = 1 + (1 - k); }); } break;
    case 'scream': case 'zheal': case 'healzone': { const m = mesh(G('ring', () => new THREE.RingGeometry(0.9, 1, 48)), new THREE.MeshBasicMaterial({ color: e.type === 'scream' ? '#f472b6' : '#34d399', transparent: true, side: THREE.DoubleSide, depthWrite: false }), e.x, 4, e.y); m.rotation.x = -Math.PI / 2; const R = e.type === 'scream' ? 320 : 170; addFx(m, 0.6, (k, o) => { o.scale.setScalar(R * (1 - k) + 10); o.material.opacity = k; }); break; }
    case 'dead': break;
  }
}

// ---------------- installation ----------------
const view = {
  parts: null, floats: null,
  mount(main, env) {
    E = env; root = main; built = false; third = false; lastS = null; vmKey = ''; vm = null; dpr = Math.min(devicePixelRatio || 1, 1.5); slowT = 0;
    for (const k in ents) delete ents[k]; dying.length = fx.length = temps.length = lightPool.length = 0;
    if (!tex.concrete) makeTextures();
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(dpr);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.className = 'z3-cv'; main.appendChild(renderer.domElement);
    ov = document.createElement('canvas'); ov.className = 'z3-ov'; main.appendChild(ov); og = ov.getContext('2d');
    cross = document.createElement('div'); cross.className = 'z3-cross'; cross.innerHTML = '<i></i>'; main.appendChild(cross);
    lockHint = document.createElement('div'); lockHint.className = 'z3-lock'; lockHint.textContent = '🖱️ Cliquez pour jouer · clic droit : viser · P : vue 1re / 3e personne'; main.appendChild(lockHint);
    scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#000', 0.0005);
    camera = new THREE.PerspectiveCamera(75, 1, 1, 5000); scene.add(camera);
    hemi = new THREE.HemisphereLight('#dbe7ff', '#3a3226', 1); scene.add(hemi);
    sun = new THREE.DirectionalLight('#fff1d6', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -800, right: 800, top: 800, bottom: -800, near: 10, far: 2500 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 1.5; scene.add(sun, sun.target);
    torch = new THREE.SpotLight('#fff6e0', 0, 1100, 0.45, 0.55, 0); torch.position.set(6, -4, 0); torch.target.position.set(0, -10, -100); camera.add(torch, torch.target);
    flash = new THREE.PointLight('#ffc46b', 0, 260, 0); flash.position.set(8, -6, -30); camera.add(flash);
    const vmLight = new THREE.PointLight('#fff2dd', 2.2, 30, 0); vmLight.position.set(-3, 5, 0); camera.add(vmLight); // éclaire l'arme tenue
    for (let i = 0; i < 8; i++) { const L = new THREE.PointLight('#fff', 0, 300, 0); lightPool.push(L); scene.add(L); }
    dyn = new THREE.Group(); scene.add(dyn);
    P = new Parts3(); F = new Floats3(); P.sys.forEach(s => scene.add(s)); view.parts = P; view.floats = F;
    const resize = () => { const w = main.clientWidth || 800, h = main.clientHeight || 600; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); ov.width = w * Math.min(devicePixelRatio || 1, 2); ov.height = h * Math.min(devicePixelRatio || 1, 2); stageObj.w = w; stageObj.h = h; };
    // souris : capture du pointeur (clic sur la vue) ; mobile : glisser sur la moitié droite pour tourner
    const cv = renderer.domElement, L = [];
    const on = (t, ev, f, o) => { t.addEventListener(ev, f, o); L.push([t, ev, f, o]); };
    on(cv, 'click', () => { if (!isTouch() && !E.shopOpen && !E.picking) cv.requestPointerLock?.(); });
    on(document, 'pointerlockchange', () => { locked = document.pointerLockElement === cv; });
    on(document, 'mousemove', e => { if (!locked) return; const k = 0.0024 * KB.sens(); yaw += e.movementX * k; pitch = clamp(pitch - e.movementY * k, -1.55, 1.55); });
    on(window, 'keydown', e => { if (e.code === 'KeyP' && !e.target.closest?.('input,textarea')) third = !third; });
    let tid = null, tx = 0, ty = 0;
    on(cv, 'touchstart', e => { for (const t of e.changedTouches) if (t.clientX > innerWidth * 0.45 && tid == null) { tid = t.identifier; tx = t.clientX; ty = t.clientY; } }, { passive: true });
    on(cv, 'touchmove', e => { for (const t of e.changedTouches) if (t.identifier === tid) { yaw += (t.clientX - tx) * 0.006; pitch = clamp(pitch - (t.clientY - ty) * 0.005, -1.55, 1.55); tx = t.clientX; ty = t.clientY; } }, { passive: true });
    on(cv, 'touchend', e => { for (const t of e.changedTouches) if (t.identifier === tid) tid = null; });
    stageObj = {
      canvas: cv, cam: { x: 0, y: 0, zoom: 1 }, w: 800, h: 600,
      shake() { }, // la vue 3D ne tremble pas
      toWorld() { const m = E.me; return m ? aimPoint(m) : { x: 0, y: 0 }; },
      destroy() { if (document.pointerLockElement === cv) document.exitPointerLock(); for (const [t, ev, f, o] of L) t.removeEventListener(ev, f, o); ro?.disconnect(); renderer.dispose(); renderer.domElement.remove(); ov.remove(); cross.remove(); lockHint.remove(); for (const s of P.sys) s.geometry.dispose(); groundTex?.dispose(); decalTex?.dispose(); world = null; rain = null; built = false; },
    };
    window.__z3 = { look: (a, b) => { yaw = a; pitch = b; }, lock: v => { locked = v; }, view: v => { third = v; }, info: () => ({ ...renderer.info.render, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, objs: dyn.children.length }) }; // pilotage des tests automatiques
    ro = new ResizeObserver(resize); ro.observe(main); resize();
    // la carte 2D (sol pré-rendu) est prête après mount : on construit le décor à la première image
    requestAnimationFrame(() => { if (E.ground && !built) buildWorld(); });
    return stageObj;
  },
  setMap() { if (renderer) { for (const k of Object.keys(ents)) { for (const o of ents[k].values()) dyn.remove(o.g); delete ents[k]; } buildWorld(); } },
  frame(dt, now, players, zs, meI) { if (!built && E.ground) buildWorld(); frame(dt, now, players, zs, meI); },
  event,
  // stéréo : la source est-elle à gauche ou à droite de la caméra ?
  pan(x, y) { const a = Math.atan2(y - stageObj.cam.y, x - stageObj.cam.x) - yaw; return Math.sin(a) * 0.85; },
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); },
  // entrées : ZQSD relatifs à la caméra (déplacement analogique), visée = direction de la caméra
  input(pos) {
    const inp = E.input, k = inp.k, j = inp.joy || { x: 0, y: 0 }, ap = aimPoint(pos);
    if (E.me?.car) return { u: !!k.u || j.y < -0.35, d: !!k.d || j.y > 0.35, l: !!k.l || j.x < -0.35, r: !!k.r || j.x > 0.35, a: +yaw.toFixed(3), f: false, f2: false, x: ap.x, y: ap.y };
    const fw = (k.u ? 1 : 0) - (k.d ? 1 : 0) - j.y, sd = (k.r ? 1 : 0) - (k.l ? 1 : 0) + j.x, fx = Math.cos(yaw), fy = Math.sin(yaw);
    let mx = fx * fw - fy * sd, my = fy * fw + fx * sd; const L = Math.hypot(mx, my); if (L > 1) { mx /= L; my /= L; }
    const fire = locked || isTouch(), A = aim ? aim.a : yaw;
    return { u: false, d: false, l: false, r: false, mx: +mx.toFixed(3), my: +my.toFixed(3), a: +(((A % TAU) + TAU) % TAU).toFixed(3), f: fire && inp.mouse.down, f2: fire && inp.mouse.down2, x: aim ? Math.round(aim.x) : ap.x, y: aim ? Math.round(aim.y) : ap.y, ad: aim ? Math.round(aim.ad) : 0, ah: aim && aim.d < 900 ? Math.max(0, Math.round(aim.h)) : 0 };
  },
};
export default make3d(view);
