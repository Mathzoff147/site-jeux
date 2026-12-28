// =====================================================================
//  AETHORIA — moteur de rendu : ciel physique et cycle jour/nuit,
//  ombres, brume par région, entités animées, effets de sorts,
//  télégraphes des boss, caméra orbitale, sélection à la souris.
// =====================================================================
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as W from './world.mjs';
import * as S from './scenery.mjs';
import * as M from './models.mjs';
import { cloud, glowDot, leaves } from './textures.mjs';
import * as CAM from './camera.mjs';
import * as RU from './rules.mjs';

export const QUALITY = {
  basse: { pr: 0.75, shadow: 0, bloom: false, grass: 0, seg: 200, far: 380 },
  moyenne: { pr: 1, shadow: 1024, bloom: false, grass: 9000, seg: 260, far: 520 },
  haute: { pr: 1.5, shadow: 2048, bloom: true, grass: 22000, seg: 320, far: 700 },
};
const EL = { physique: '#e5e7eb', feu: '#fb923c', glace: '#7dd3fc', foudre: '#c4b5fd', terre: '#d6a35c', nature: '#86efac', lumiere: '#fde68a', ombre: '#a855f7' };
export const elColor = e => EL[e] || '#fff';
const MOOD = { clair: ['#cfe3f0', 0.0016], 'sous-bois': ['#8fb59a', 0.0042], brume: ['#9aa595', 0.0065], chaleur: ['#efd9b0', 0.0022], neige: ['#aebdd0', 0.0024], braise: ['#5a3428', 0.0045] };

export async function create(parent, ST, q = 'moyenne', progress = () => {}) {
  const Q = QUALITY[q] || QUALITY.moyenne, tick = () => new Promise(r => setTimeout(r, 0));
  const renderer = new THREE.WebGLRenderer({ antialias: !Q.bloom, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.55;
  renderer.shadowMap.enabled = !!Q.shadow; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const cv = renderer.domElement; cv.className = 'ae-3d'; parent.prepend(cv);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.3, 4000);
  scene.fog = new THREE.FogExp2('#cfe3f0', 0.0016);
  // ciel physique (diffusion atmosphérique) + environnement pour les reflets
  const sky = new Sky(); sky.scale.setScalar(3500); const su = sky.material.uniforms; Object.assign(su.turbidity, { value: 6 }); su.rayleigh.value = 1.6; su.mieCoefficient.value = 0.005; su.mieDirectionalG.value = 0.85; scene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer), skyScene = new THREE.Scene(), sky2 = new Sky(); sky2.scale.setScalar(1000); sky2.material.uniforms = sky.material.uniforms; skyScene.add(sky2);
  let envRT = null; const updEnv = () => { envRT?.dispose(); envRT = pmrem.fromScene(skyScene, 0, 0.1, 1000); scene.environment = envRT.texture; };
  const sun = new THREE.DirectionalLight('#fff1d6', 3), hemi = new THREE.HemisphereLight('#bfdcff', '#5b4a3a', 0.7), moon = new THREE.DirectionalLight('#9db7ff', 0);
  if (Q.shadow) { sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 600 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; }
  scene.add(sun, sun.target, hemi, moon);
  const lantern = new THREE.PointLight('#ffcf8a', 0, 14, 1.6); scene.add(lantern);
  // torches : 3 lumières réelles au plus (les porteurs les plus proches), ombre portée seulement en qualité haute
  const torchL = Array.from({ length: 3 }, (_, i) => { const l = new THREE.PointLight('#ffa64d', 0, 24, 1.5); if (i === 0 && Q.shadow >= 2048) { l.castShadow = true; l.shadow.mapSize.set(256, 256); l.shadow.bias = -0.01; } scene.add(l); return l; });
  // étoiles
  const sg = new THREE.BufferGeometry(), sp = new Float32Array(1500 * 3); for (let i = 0; i < 1500; i++) { const a = Math.random() * 6.283, b = Math.random() * 1.4 + 0.1, r = 1800; sp.set([Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r], i * 3); } sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(stars);
  progress('Relief et sols…'); await tick();
  const ter = S.terrain(Q.seg); scene.add(ter);
  progress('Eau et ciel…'); await tick();
  updEnv(); const [sea, lava] = S.water(null); scene.add(sea, lava);
  progress('Villes, château et ruines…'); await tick();
  const bld = S.buildings(); scene.add(bld); const winMat = bld.userData.mats.win;
  progress('Forêts et végétation…'); await tick();
  const folMat = S.foliage(), leafMat = S.foliage(leaves()), veg = S.vegetation(scene, folMat, leafMat), grass = Q.grass ? S.grass(Q.grass) : null; if (grass) scene.add(grass);
  progress('Donjons…'); await tick();
  const dun = S.dungeons(); scene.add(dun);
  const dunLights = Array.from({ length: 6 }, () => { const l = new THREE.PointLight('#fff', 0, 22, 1.8); scene.add(l); return l; });
  // nuages
  const clouds = []; for (let i = 0; i < 46; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloud(), transparent: true, opacity: 0.85, depthWrite: false, fog: false })); m.position.set((Math.random() - 0.5) * 2400, 230 + Math.random() * 90, (Math.random() - 0.5) * 2400); m.scale.set(260 + Math.random() * 200, 110 + Math.random() * 60, 1); scene.add(m); clouds.push(m); }
  // particules d'ambiance (lucioles, neige, braises, poussière)
  const PN = 700, pg = new THREE.BufferGeometry(), pp = new Float32Array(PN * 3); for (let i = 0; i < PN; i++) pp.set([(Math.random() - 0.5) * 120, Math.random() * 40, (Math.random() - 0.5) * 120], i * 3); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pmat = new THREE.PointsMaterial({ map: glowDot(), size: 0.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), amb = new THREE.Points(pg, pmat); amb.frustumCulled = false; scene.add(amb);
  // post-traitement (qualité haute) : halo lumineux sur les sorts, lave, cristaux, fenêtres
  let composer = null;
  if (Q.bloom) { composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.5, 0.95)); composer.addPass(new OutputPass()); }
  const R = { yaw: 0, pitch: 0.42, dist: 9, follow: {}, camOpts: CAM.camOpts(), cam: new THREE.Vector3(), canvas: cv, w: 1, h: 1, fx: [], ents: new Map(), placeholders: 0 };
  const resize = () => { const r = parent.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); composer?.setSize(r.width, r.height); camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); R.w = r.width; R.h = r.height; };
  const ro = new ResizeObserver(resize); ro.observe(parent); resize();
  const dyn = new THREE.Group(), fxg = new THREE.Group(), teleG = new THREE.Group(); scene.add(dyn, fxg, teleG);

  // ------------------------------------------------------------ entités
  const heroDef = (c, r, sx, lk, g) => ({ race: r, sex: sx, look: lk, raceDef: ST.races[r], skinColor: ST.races[r]?.skins[lk?.skin | 0] || '#f3d2b5', color: ST.classes[c]?.color, weapon: ST.classes[c]?.weapon, shield: ST.classes[c]?.shield, robe: ST.classes[c]?.robe, cape: lk?.cape || ST.classes[c]?.color, gear: g || {}, hood: c === 'assassin' ? '#1f2937' : null });
  const gearKey = g => g ? Object.entries(g).map(([k, v]) => k + (v ? v.r[0] + (v.fx || '') + (v.w || '') : '')).join() : '';
  function ent(key, aid, make, h) {
    let e = R.ents.get(key);
    if (!e) { const b = M.build(aid, make, h); e = { o: b.o, real: b.real, aid, x: null, z: null, vx: 0, vz: 0, f: 0, mv: 0, st: { move: 0 }, seen: 0, atk: 0, cast: 0, hit: 0, air: 0, vy: 0, dodge: 0 }; dyn.add(e.o); R.ents.set(key, e); }
    e.seen = R.frameId; return e;
  }
  function drop(key) { const e = R.ents.get(key); if (!e) return; dyn.remove(e.o); if (e.mt) dyn.remove(e.mt); R.ents.delete(key); }
  // lift : hauteur du corps entier (vol, saut à cheval) ; air : saut à pied (animation du corps)
  function place(e, x, z, f, dt, run, lift = 0, air = 0) {
    if (e.x == null) { e.x = x; e.z = z; e.f = f ?? 0; }
    const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz), k = Math.min(1, dt * 12);
    if (d > 25) { e.x = x; e.z = z; } else { e.x += dx * k; e.z += dz * k; }
    const sp = d * 12; e.mv += ((sp > 0.25 ? Math.min(1, sp / 3) : 0) - e.mv) * Math.min(1, dt * 8);
    if (f != null) { let df = f - e.f; df = Math.atan2(Math.sin(df), Math.cos(df)); e.f += df * Math.min(1, dt * 12); }
    const gy = W.groundY(e.x, e.z); e.lift = e.lift == null ? lift : e.lift + (lift - e.lift) * Math.min(1, dt * 12); e.air = air;
    e.o.position.set(e.x, gy + e.lift, e.z); e.o.rotation.y = e.f;
    for (const k2 of ['atk', 'cast', 'hit', 'dodge']) if (e[k2] > 0) e[k2] = Math.max(0, e[k2] - dt * (k2 === 'cast' ? 1.6 : k2 === 'dodge' ? 3.2 : 2.6));
    Object.assign(e.st, { move: e.mv, run: run || e.mv > 0.8, air: e.air, atk: e.atk ? 1 - e.atk : 0, cast: e.cast ? 1 - e.cast : 0, hit: e.hit, dodge: e.dodge ? 1 - e.dodge : 0 });
  }
  function rideMount(e, id, dt, look, fly) {
    if (!id) { if (e.mt) { dyn.remove(e.mt); e.mt = null; e.mtId = null; } e.st.mounted = false; return; }
    const Mt = ST.mounts.find(m => m.id === id), key = id + (look | 0);
    if (e.mtId !== key) { if (e.mt) dyn.remove(e.mt); e.mt = M.build('mounts/' + id, () => M.mount(id, Mt, id === 'cheval' ? Mt.looks[look | 0] : null), 2).o; e.mtId = key; dyn.add(e.mt); }
    e.mt.position.copy(e.o.position); e.mt.position.y += e.air || 0; e.o.position.y += e.air || 0; e.mt.rotation.y = e.f; M.animate(e.mt, { move: e.mv, run: e.mv > 0.5, fly }, R.time, dt);
    e.o.position.y += e.mt.userData.seat ? e.mt.userData.seat - 0.95 : 0.7; e.st.mounted = true;
  }
  // torche tenue dans la main gauche (visible par tous)
  const v3t = new THREE.Vector3();
  function holdTorch(e, on) {
    const hand = e.o.userData.arms?.[0]?.userData.hand;
    if (on && !e.torch && hand) { e.torch = M.build('props/torche', () => M.torch(), 0.6).o; e.torch.rotation.x = Math.PI / 2; hand.add(e.torch); e.o.userData.torch = e.torch; }
    if (!on && e.torch) { e.torch.parent?.remove(e.torch); e.torch = null; e.o.userData.torch = null; }
  }
  // forme d'ours du druide : le personnage est agrandi et teinté (modèle provisoire, signalé comme les autres)
  function bear(e, on) { const s = on ? 1.45 : 1; if (e.o.scale.x !== s) e.o.scale.setScalar(s); }
  function zoneMesh(z) {
    const g = new THREE.Group(), c = elColor(z.el), m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    if (z.k === 'wall') { const L = Math.hypot(z.ax, z.az) * 2 || 8, w = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3, L), m); w.position.y = 1.5; g.add(w); }
    else { const r = new THREE.Mesh(new THREE.CircleGeometry(z.rad || 4, 40), m); r.rotation.x = -Math.PI / 2; g.add(r); }
    return g;
  }
  R.nodeHit = id => { const e = R.ents.get('o' + id); if (e) { e.shk = 1; R.burst(e.x, e.z, 'terre', 8, 0.8, 0.5); } };
  R.nodeBreak = id => { const e = R.ents.get('o' + id); if (e) { const c = RU.ORES[e.node.ore].color; for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(spriteMat(c)); s.scale.setScalar(0.25 + Math.random() * 0.3); const vx = (Math.random() - 0.5) * 7, vy = 3 + Math.random() * 5, vz = (Math.random() - 0.5) * 7, gy = e.o.position.y + 0.6; s.position.set(e.x, gy, e.z); addFx(s, 0.9, k => { s.position.set(e.x + vx * k, gy + vy * k - 9 * k * k, e.z + vz * k); s.material.opacity = 1 - k; }); } } };
  // gisement le plus proche du point visé (pour la souris)
  R.pickNode = (sx, sy) => { let best = null, bd = 70; for (const [k, e] of R.ents) { if (k[0] !== 'o') continue; const p = R.project(e.x, e.o.position.y + 0.6, e.z); if (!p.vis) continue; const d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; best = e.node.id; } } return best; };
  R.pickBag = (sx, sy) => { let best = null, bd = 60; for (const [k, e] of R.ents) { if (k[0] !== 'b') continue; const p = R.project(e.x, e.o.position.y + 0.4, e.z); if (!p.vis) continue; const d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; best = e.bag.id; } } return best; };
  // ------------------------------------------------------------ effets
  const spriteMat = c => new THREE.SpriteMaterial({ map: glowDot(), color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  function addFx(o, d, up) { fxg.add(o); R.fx.push({ o, t: 0, d, up }); }
  R.projectile = (x0, z0, x1, z1, el, d = 0.4, big) => {
    const c = elColor(el), g = new THREE.Group(), s = new THREE.Sprite(spriteMat(c)); s.scale.setScalar(big ? 1.6 : 0.8); g.add(s);
    const core = new THREE.Mesh(new THREE.SphereGeometry(big ? 0.22 : 0.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' })); g.add(core);
    const y0 = W.groundY(x0, z0) + 1.4, y1 = W.groundY(x1, z1) + 1.1, trail = [];
    addFx(g, Math.max(0.12, d), k => { g.position.set(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 1.2, z0 + (z1 - z0) * k);
      if (R.frameId % 2 === 0) { const t = new THREE.Sprite(spriteMat(c)); t.scale.setScalar(big ? 0.9 : 0.45); t.position.copy(g.position); addFx(t, 0.35, kk => { t.material.opacity = 1 - kk; t.scale.multiplyScalar(0.96); }); trail.push(t); } });
  };
  R.burst = (x, z, el, n = 14, y = 1, spread = 1) => { const c = elColor(el); for (let i = 0; i < n; i++) { const s = new THREE.Sprite(spriteMat(c)); s.scale.setScalar(0.3 + Math.random() * 0.4); const vx = (Math.random() - 0.5) * 8 * spread, vy = Math.random() * 6, vz = (Math.random() - 0.5) * 8 * spread, gy = W.groundY(x, z) + y; s.position.set(x, gy, z); addFx(s, 0.5 + Math.random() * 0.4, k => { s.position.set(x + vx * k, gy + vy * k - 6 * k * k, z + vz * k); s.material.opacity = 1 - k; }); } };
  R.ring = (x, z, r, el, d = 0.6) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: elColor(el), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, W.groundY(x, z) + 0.15, z); addFx(m, d, k => { const s = r * (0.3 + k * 0.7); m.scale.set(s, s, 1); m.material.opacity = 1 - k; }); };
  R.pillar = (x, z, el, d = 0.9, r = 1.4) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 14, 24, 1, true), new THREE.MeshBasicMaterial({ color: elColor(el), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.position.set(x, W.groundY(x, z) + 7, z); addFx(m, d, k => { m.material.opacity = (1 - k) * 0.55; m.scale.set(1 - k * 0.6, 1, 1 - k * 0.6); }); R.burst(x, z, el, 20, 0.5, 0.5); };
  R.arc = (x0, z0, x1, z1, el) => { const pts = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(new THREE.Vector3(x0 + (x1 - x0) * k + (i % 8 ? (Math.random() - 0.5) * 0.8 : 0), W.groundY(x0, z0) + 1.3 + (i % 8 ? (Math.random() - 0.5) * 0.8 : 0), z0 + (z1 - z0) * k)); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: elColor(el), transparent: true, blending: THREE.AdditiveBlending })); addFx(l, 0.25, k => { l.material.opacity = 1 - k; }); };
  R.meteor = (x, z, el) => { const s = new THREE.Sprite(spriteMat(elColor(el))); s.scale.setScalar(3); const gy = W.groundY(x, z); addFx(s, 0.45, k => { s.position.set(x - 10 * (1 - k), gy + 30 * (1 - k), z - 6 * (1 - k)); if (k > 0.97) { R.burst(x, z, el, 26, 0.3, 1.5); R.ring(x, z, 8, el); } }); };
  R.slash = (e, el) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 4, 24, 2.4), new THREE.MeshBasicMaterial({ color: elColor(el), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(e.x, e.o.position.y + 1.2, e.z); m.rotation.set(Math.PI / 2, 0, -e.f + 1.6); addFx(m, 0.22, k => { m.material.opacity = 1 - k; m.rotation.z += 0.18; m.scale.setScalar(1 + k * 0.4); }); };
  R.levelUp = (x, z) => { R.pillar(x, z, 'lumiere', 1.6, 1.8); R.ring(x, z, 6, 'lumiere', 1); };
  R.dodgeTrail = (e) => { for (let i = 0; i < 6; i++) setTimeout(() => R.burst(e.x, e.z, 'physique', 2, 0.4, 0.2), i * 40); };
  // ------------------------------------------------------------ télégraphes (zones rouges qui se remplissent)
  const teleMat = (op) => new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
  function drawTele(list) {
    while (teleG.children.length) { const c = teleG.children.pop(); c.geometry.dispose(); c.material.dispose(); }
    for (const T of list) {
      const y = (W.inDungeon(T.x) ? 0 : W.groundY(T.x, T.z)) + 0.2, add = (geo, op, yy = y) => { const m = new THREE.Mesh(geo, teleMat(op)); m.rotation.x = -Math.PI / 2; m.position.set(T.x, yy, T.z); teleG.add(m); return m; };
      if (T.k === 'circle') { add(new THREE.CircleGeometry(T.r, 48), 0.18); add(new THREE.CircleGeometry(Math.max(0.05, T.r * T.p), 48), 0.32, y + 0.02); add(new THREE.RingGeometry(T.r - 0.25, T.r, 64), 0.9, y + 0.03); }
      if (T.k === 'ring') { add(new THREE.RingGeometry(T.r0, T.r, 64), 0.18); add(new THREE.RingGeometry(T.r0, T.r0 + (T.r - T.r0) * T.p + 0.05, 64), 0.32, y + 0.02); add(new THREE.RingGeometry(T.r0 - 0.25, T.r0, 64), 0.9, y + 0.03); }
      if (T.k === 'cone') { const m = add(new THREE.CircleGeometry(T.r, 32, Math.PI / 2 - T.w, T.w * 2), 0.2); m.rotation.z = T.a; const f = add(new THREE.CircleGeometry(T.r * T.p + 0.05, 32, Math.PI / 2 - T.w, T.w * 2), 0.35, y + 0.02); f.rotation.z = T.a; }
    }
  }
  // ------------------------------------------------------------ image
  const fogCol = new THREE.Color('#cfe3f0'), sunV = new THREE.Vector3(), tmpC = new THREE.Color();
  let envAt = 0, lastTod = -1;
  R.frame = (dt, time, V, me, npcs) => {
    R.frameId = (R.frameId || 0) + 1; R.time = time; S.uniforms.uTime.value = time;
    const inD = W.inDungeon(me.x);
    // héros
    const regear = (key, gk) => { const e = R.ents.get(key); if (e && e.gk !== gk) { const keep = { x: e.x, z: e.z, f: e.f }; drop(key); return keep; } return null; }; // équipement changé : on reconstruit le modèle
    const mk = gearKey(R.myGear), kept = regear('me', mk);
    const hero = ent('me', `characters/${V.me.race}_${V.me.sex}`, () => M.humanoid(heroDef(V.me.cls, V.me.race, V.me.sex, V.me.look, R.myGear)), 1.95); hero.gk = mk; if (kept) Object.assign(hero, kept);
    place(hero, me.x, me.z, me.f, dt, me.run, me.alt || 0, me.jy || 0); hero.st.block = V.me.block; hero.st.dead = !!V.me.dead; hero.st.emote = R.emote && R.emote.until > time ? R.emote.e : null; rideMount(hero, V.me.mount, dt, V.me.mountLook, me.alt > 0.5); holdTorch(hero, V.me.torch); bear(hero, V.me.tf); M.animate(hero.o, hero.st, time, dt);
    for (const p of V.players) {
      const gk = gearKey(p.g), kp = regear('p' + p.id, gk), e = ent('p' + p.id, `characters/${p.ra}_${p.sx}`, () => M.humanoid(heroDef(p.c, p.ra, p.sx, p.lk, p.g)), 1.95); e.gk = gk; if (kp) Object.assign(e, kp);
      place(e, p.x, p.z, p.f, dt, false, p.fl ? p.y || 0 : 0, p.fl ? 0 : p.y || 0); e.st.block = p.b; e.st.dead = !!p.d; e.st.emote = e.emote && e.emote.until > time ? e.emote.e : null; rideMount(e, p.mt, dt, p.ml, !!p.fl); holdTorch(e, p.tr); bear(e, p.tf); M.animate(e.o, e.st, time, dt);
    }
    for (const m of V.mobs) { const def = ST.mobs[m.t]; if (!def) continue; const e = ent('m' + m.id, 'monsters/' + m.t, () => M.creature(def), (def.size || 1) * 1.8); e.def = def; place(e, m.x, m.z, m.a, dt, m.s); M.animate(e.o, e.st, time, dt); }
    if (!inD) for (const [id, n] of Object.entries(npcs)) { if (Math.abs(n.x - me.x) > 160 || Math.abs(n.z - me.z) > 160) continue; const e = ent('n' + id, 'characters/npc_' + id, () => M.humanoid({ sex: /a$|e$/.test(n.name.split(' ').pop()) ? 'f' : 'm', color: n.color, cape: n.color, weapon: n.role === 'quest' && id === 'aldric' ? 'lance' : null, look: { hair: (id.length % 6), hairColor: ['#3b2a20', '#d6b25e', '#7c2d12', '#e5e7eb'][id.length % 4], eyes: '#065f46' }, skinColor: '#e8c4a0', crown: id === 'reine' ? '#facc15' : null, robe: id === 'reine' || n.role === 'shop' }), 1.95); place(e, n.x, n.z, Math.atan2(me.x - n.x, me.z - n.z), dt); M.animate(e.o, e.st, time, dt); }
    // invocations, gisements, sacs de butin, zones et murs de sorts
    for (const q of V.pets || []) { const def = ST.pets?.[q.k]; if (!def) continue; const e = ent('q' + q.id, 'monsters/pet_' + q.k, () => M.creature({ ...def, id: q.k }), (def.size || 1) * 1.8); place(e, q.x, q.z, q.a, dt, !!q.m); M.animate(e.o, e.st, time, dt); }
    { const live = new Map((V.nodes || []).map(n => [n[0], n])); for (const n of RU.NODES) { if (Math.abs(n.x - me.x) > 70 || Math.abs(n.z - me.z) > 70 || W.inDungeon(n.x) !== inD) continue; const st = live.get(n.id); if (st && st[2]) continue; const ore = RU.ORES[n.ore]; const e = ent('o' + n.id, 'props/ore_' + n.ore, () => M.oreNode(ore, n.s || 1), (n.s || 1) * 1.1); e.node = n; e.hp = st ? st[1] : 100; if (e.x == null || e.x !== n.x) { e.x = n.x; e.z = n.z; e.o.position.set(n.x, (inD ? 0 : W.groundY(n.x, n.z)) - 0.1, n.z); e.o.rotation.y = n.id * 1.7; } if (e.shk > 0) { e.shk = Math.max(0, e.shk - dt * 4); e.o.position.x = n.x + Math.sin(time * 60) * 0.05 * e.shk; } } }
    for (const b of V.bags || []) { const e = ent('b' + b.id, 'props/sac_butin', () => M.lootBag(), 0.7); e.bag = b; if (e.x == null) { e.x = b.x; e.z = b.z; } e.o.position.set(b.x, W.groundY(b.x, b.z) + Math.sin(time * 2) * 0.05, b.z); e.o.userData.glow.material.opacity = 0.5 + Math.sin(time * 4) * 0.3; }
    for (const z of V.zones || []) { const e = ent('z' + z.id + z.k, 'fx/' + z.k, () => zoneMesh(z), 1); if (e.x == null) { e.x = z.x; e.z = z.z; e.o.position.set(z.x, (inD ? 0 : W.groundY(z.x, z.z)) + 0.05, z.z); if (z.k === 'wall') e.o.rotation.y = Math.atan2(z.ax, z.az); } e.o.children[0].material.opacity = 0.35 + Math.sin(time * 5) * 0.1; }
    for (const [k, e] of R.ents) if (e.seen !== R.frameId) drop(k);
    R.placeholders = [...R.ents.values()].filter(e => !e.real).length;
    // effets
    for (let i = R.fx.length - 1; i >= 0; i--) { const f = R.fx[i]; f.t += dt; const k = f.t / f.d; if (k >= 1) { fxg.remove(f.o); f.o.geometry?.dispose?.(); f.o.material?.dispose?.(); R.fx.splice(i, 1); continue; } f.up(k); }
    drawTele(V.tele || []);
    // ciel : position du soleil selon l'heure du serveur (même heure pour tous)
    const tod = V.tod, ang = (tod - 0.25) * Math.PI * 2, elev = Math.sin(ang), night = THREE.MathUtils.clamp(-elev * 4 + 0.3, 0, 1);
    sunV.set(Math.cos(ang) * 0.6, Math.max(-0.2, elev), 0.5).normalize(); su.sunPosition.value.copy(sunV);
    if (Math.abs(tod - lastTod) > 0.004 && time > envAt) { lastTod = tod; envAt = time + 8; updEnv(); }
    sun.position.set(me.x + sunV.x * 300, Math.max(30, sunV.y * 300), me.z + sunV.z * 300); sun.target.position.set(me.x, 0, me.z);
    sun.intensity = inD ? 0 : Math.max(0, elev) * 3.2; sun.color.setHSL(0.09, 0.6, 0.55 + Math.max(0, elev) * 0.35);
    moon.position.set(me.x - sunV.x * 300, 200, me.z - sunV.z * 300); moon.intensity = inD ? 0 : night * 0.5;
    hemi.intensity = inD ? 0.25 : 0.25 + (1 - night) * 0.55; hemi.color.set(night > 0.5 ? '#4b5c8a' : '#bfdcff');
    stars.material.opacity = inD ? 0 : night; stars.position.set(me.x, 0, me.z); sky.visible = !inD;
    renderer.toneMappingExposure = inD ? 0.9 : 0.42 + (1 - night) * 0.18 + night * 0.35;
    winMat.emissiveIntensity = night * 2.2; S.uniforms.uNight.value = night;
    lantern.intensity = (night > 0.3 || inD) && !V.me.torch ? 1.2 : 0; lantern.position.set(me.x, W.groundY(me.x, me.z) + 3, me.z);
    // torches : lumière réelle pour les 3 porteurs les plus proches
    const bearers = [...R.ents.values()].filter(e => e.torch).map(e => [Math.hypot(e.x - me.x, e.z - me.z), e]).sort((a, b) => a[0] - b[0]);
    torchL.forEach((l, i) => { const e = bearers[i]?.[1]; if (!e) { l.intensity = 0; return; } e.torch.getWorldPosition(v3t); l.position.set(v3t.x, v3t.y + 0.7, v3t.z); l.intensity = (night > 0.3 || inD ? 3.2 : 1.2) * (0.9 + Math.sin(time * 17 + i) * 0.06 + Math.sin(time * 29 + i * 2) * 0.05); });
    // brume et couleur de l'air selon la région
    const rg = inD ? null : W.regionAt(me.x, me.z), md = inD ? ['#0b0a10', 0.03] : MOOD[rg.mood] || MOOD.clair;
    tmpC.set(md[0]).lerp(new THREE.Color('#0e1424'), night * 0.85); fogCol.lerp(tmpC, Math.min(1, dt * 1.5)); scene.fog.color.copy(fogCol); scene.fog.density += (md[1] * (Q.far < 500 ? 1.4 : 1) - scene.fog.density) * Math.min(1, dt);
    if (inD) { scene.background = fogCol; } else scene.background = null;
    // lumières des donjons : les 6 torches les plus proches
    if (inD) { const L = dun.userData.lights.map(l => [Math.hypot(l.x - me.x, l.z - me.z), l]).sort((a, b) => a[0] - b[0]).slice(0, 6); dunLights.forEach((dl, i) => { const l = L[i]?.[1]; if (!l) { dl.intensity = 0; return; } dl.position.set(l.x, 3, l.z); dl.color.set(l.c); dl.intensity = 2.4 + Math.sin(time * 9 + i) * 0.4; }); } else dunLights.forEach(dl => { dl.intensity = 0; });
    // végétation : on n'affiche que les morceaux proches
    for (const g of veg) g.visible = !inD && Math.hypot(g.userData.cx - me.x, g.userData.cz - me.z) < Q.far + 150;
    if (grass) { grass.visible = !inD; if (!inD) grass.userData.update(me.x, me.z); }
    sea.userData.tick(time); lava.userData.tick(time); sea.visible = !inD;
    for (const c of clouds) { c.position.x += dt * 4; if (c.position.x > me.x + 1300) c.position.x -= 2600; c.material.opacity = inD ? 0 : 0.85 * (1 - night * 0.7); c.material.color.setHSL(0.6, 0.1, 1 - night * 0.7); }
    // particules d'ambiance
    const kind = inD ? 'poussiere' : rg.id === 'givre' ? 'neige' : rg.id === 'braise' ? 'braise' : rg.id === 'sylve' || night > 0.5 ? 'lucioles' : rg.id === 'ocre' ? 'poussiere' : null;
    amb.visible = !!kind;
    if (kind) {
      pmat.color.set(kind === 'neige' ? '#ffffff' : kind === 'braise' ? '#ff7a1a' : kind === 'lucioles' ? '#d9f99d' : '#e9d5a5'); pmat.size = kind === 'neige' ? 0.35 : kind === 'poussiere' ? 0.18 : 0.4; pmat.blending = kind === 'neige' || kind === 'poussiere' ? THREE.NormalBlending : THREE.AdditiveBlending;
      for (let i = 0; i < PN; i++) { const j = i * 3; if (kind === 'neige') { pp[j + 1] -= dt * 3; pp[j] += Math.sin(time + i) * dt; } else if (kind === 'braise') { pp[j + 1] += dt * 2.5; pp[j] += Math.sin(time * 2 + i) * dt; } else { pp[j] += Math.sin(time * 0.7 + i) * dt * 0.8; pp[j + 1] += Math.cos(time * 0.9 + i * 1.3) * dt * 0.5; }
        if (pp[j + 1] < 0) pp[j + 1] = 40; if (pp[j + 1] > 40) pp[j + 1] = 0; }
      pg.attributes.position.needsUpdate = true; amb.position.set(me.x, W.groundY(me.x, me.z) - 4, me.z);
    }
    // caméra orbitale : suit un point lissé (sol + hauteur des yeux), jamais le squelette ni le saut
    const want = R.dist * (camera.aspect < 1 ? 1.35 : 1) * (inD ? 0.85 : 1), F = CAM.follow(R.follow, me.x, (inD ? 0 : W.groundY(me.x, me.z)) + (V.me.mount ? 2.6 : 1.7) + (me.alt || 0), me.z, dt, R.camOpts.smooth), hy = F.y;
    const ux = Math.sin(R.yaw) * Math.cos(R.pitch), uy = Math.sin(R.pitch), uz = Math.cos(R.yaw) * Math.cos(R.pitch);
    let free = want; // collision : la caméra s'arrête devant les murs (bâtiments et donjons)
    for (let d = 1.2; d <= want; d += 0.4) { const x = F.x + ux * d, y = hy + uy * d, z = F.z + uz * d; if (inD ? !W.walkable(x, z) : W.solidAt(x, y, z) || y < W.groundY(x, z) + 0.5) { free = Math.max(1.2, d - 0.6); break; } }
    const dist = CAM.camDist(R.follow, want, free, dt);
    camera.position.set(F.x + ux * dist, hy + uy * dist, F.z + uz * dist);
    if (!inD) camera.position.y = Math.max(camera.position.y, W.groundY(camera.position.x, camera.position.z) + 0.8, W.SEA + 0.6);
    // secousse : désactivée par défaut, seulement pour les effets choisis (explosions, boss) si le joueur l'active
    if (R.shake > 0) { if (R.camOpts.shake) { camera.position.x += (Math.random() - 0.5) * R.shake * 0.5; camera.position.y += (Math.random() - 0.5) * R.shake * 0.5; } R.shake = Math.max(0, R.shake - dt * 3); }
    camera.lookAt(F.x, hy, F.z); camera.far = inD ? 300 : 4000; camera.updateProjectionMatrix();
    if (composer) composer.render(); else renderer.render(scene, camera);
  };
  // ------------------------------------------------------------ outils pour l'interface
  const v3 = new THREE.Vector3();
  R.project = (x, y, z) => { v3.set(x, y, z).project(camera); return { x: (v3.x + 1) / 2 * R.w, y: (1 - v3.y) / 2 * R.h, vis: v3.z < 1 && v3.z > -1 && Math.abs(v3.x) < 1.2 && Math.abs(v3.y) < 1.2 }; };
  R.entPos = key => { const e = R.ents.get(key); return e ? { x: e.x, y: e.o.position.y, z: e.z, h: e.o.userData.h || 2, e } : null; };
  R.anim = (key, k, v = 1) => { const e = R.ents.get(key); if (e) e[k] = v; return e; };
  // point du sol sous la souris (marche le long du rayon)
  const ray = new THREE.Raycaster();
  R.groundAt = (sx, sy) => { ray.setFromCamera(new THREE.Vector2(sx / R.w * 2 - 1, -(sy / R.h) * 2 + 1), camera); const o = ray.ray.origin, d = ray.ray.direction; for (let t = 0; t < 400; t += 0.5) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y <= W.groundY(x, z)) return { x, z }; } return null; };
  // monstre sous la souris : le plus proche du pointeur à l'écran
  R.pickMob = (sx, sy) => { let best = null, bd = 60; for (const [k, e] of R.ents) { if (k[0] !== 'm') continue; const p = R.project(e.x, e.o.position.y + (e.o.userData.h || 2) * 0.5, e.z); if (!p.vis) continue; const d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; best = +k.slice(1); } } return best; };
  R.camYaw = () => R.yaw;
  R.dispose = () => { ro.disconnect(); renderer.dispose(); pmrem.dispose(); envRT?.dispose(); cv.remove(); };
  R.renderer = renderer; R.camera = camera;
  return R;
}

// carte (minimap et grande carte) dessinée une fois à partir du relief
export function mapCanvas(px = 400) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), img = g.createImageData(px, px), tmp = new THREE.Color(), cols = W.REGIONS.map(r => new THREE.Color(r.ground));
  for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) {
    const x = -W.HALF + (i + 0.5) / px * W.SIZE, z = -W.HALF + (j + 0.5) / px * W.SIZE, h = W.height(x, z), k = (j * px + i) * 4;
    if (h < W.SEA - 0.4) tmp.set('#2a5d7c').multiplyScalar(0.7 + Math.max(-1, h / 30) * 0.3);
    else { const w = W.weights(x, z); tmp.setRGB(0, 0, 0); cols.forEach((cc, n) => { tmp.r += cc.r * w[n]; tmp.g += cc.g * w[n]; tmp.b += cc.b * w[n]; }); if (h > 65) tmp.lerp(new THREE.Color('#f1f5f9'), Math.min(1, (h - 65) / 20)); const sl = W.slope(x, z); tmp.multiplyScalar(0.8 + Math.min(0.4, h / 120) - sl * 0.15); if (W.roadDist(x, z) < 4) tmp.set('#c9b48a'); }
    img.data[k] = tmp.r * 255; img.data[k + 1] = tmp.g * 255; img.data[k + 2] = tmp.b * 255; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.fillStyle = '#3f3a36'; for (const b of W.BUILDINGS) { const x = (b.x + W.HALF) / W.SIZE * px, z = (b.z + W.HALF) / W.SIZE * px; g.fillRect(x - 1, z - 1, 2.5, 2.5); }
  return c;
}
