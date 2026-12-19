// =====================================================================
//  Moteur FPS 3D (navigateur) — Arène Néon et Tactical Strike
//  (public/games/arena.js et tactical.js réexportent ce module)
//  Rendu 3D (Three.js), déplacements locaux avec collisions, armes,
//  effets, sons, interface (vie, munitions, tableau des scores…).
//  Commandes : ZQSD/WASD bouger · Espace sauter · Souris viser/tirer
//              Clic droit zoom · R recharger · 1/2/3 ou molette armes · Tab scores
// =====================================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { endScreen } from './kit.js';

const NEON = { cyan: 0x22d3ee, magenta: 0xe879f9, yellow: 0xfacc15, lime: 0xa3e635 };
const TEAMCOL = ['#ef4444', '#3b82f6'], TEAMNAME = ['Rouges', 'Bleus'];
const THEMES = {
  neon: { fog: 0x0b0a24, fogFar: 140, hemi: [0x9aa8ff, 0x2a1840, 1.4], floor: ['#0d1026', '#3b3f8f'], floorColor: 0x6a7090, neon: true },
  industrial: { img: 'paves', fog: 0x8a7a68, fogFar: 170, hemi: [0xfff1dc, 0x4a4038, 1.7], floor: ['#57534e', '#78716c'], floorColor: 0xa8a29e, neon: false,
    box: { steel: ['#6b7280', '#4b5563'], crate: ['#a16207', '#78350f'], container: null, orange: ['#c2410c', '#7c2d12'] } },
  jungle: { img: 'herbe', fog: 0x6f8a5a, fogFar: 150, hemi: [0xf3ffd9, 0x2f3d22, 1.6], floor: ['#3f5a2c', '#5b7a3a'], floorColor: 0x9cb07a, neon: false,
    sky: [['0', '#5f8fb0'], ['.34', '#a9d3a0'], ['.5', '#e6efb8'], ['.52', '#46603a'], ['1', '#22301b']],
    box: { steel: ['#6f7568', '#4d5347'], stone: ['#8a8574', '#5f5a4b'], moss: ['#4d7a35', '#2f4f20'], crate: ['#8b5a2b', '#5c3a1a'], orange: ['#b45309', '#78350f'] } },
  ice: { img: 'neige', fog: 0xb9cfe0, fogFar: 160, hemi: [0xf4f9ff, 0x52667a, 1.35], floor: ['#c9d8e4', '#9fb4c6'], floorColor: 0xc4d3df, neon: false,
    sky: [['0', '#5b8fc4'], ['.36', '#bcdcf4'], ['.5', '#f4fbff'], ['.52', '#a9bfd0'], ['1', '#6d8497']],
    box: { steel: ['#7b8794', '#55616e'], ice: ['#a5d8f3', '#6fb3dd'], snow: ['#f4f8fb', '#cdd9e3'], crate: ['#8b5a2b', '#5c3a1a'], orange: ['#c2410c', '#7c2d12'] } },
};
const CONTAINER = [['#b91c1c', '#7f1d1d'], ['#1d4ed8', '#1e3a8a'], ['#15803d', '#14532d'], ['#ca8a04', '#854d0e']];
const ORDER = ['rifle', 'shotgun', 'rail', 'smg', 'rocket', 'pistol', 'claw'];
const SPREAD = { rifle: 0.012, shotgun: 0.085, rail: 0.004, smg: 0.03, rocket: 0.003, pistol: 0.014, claw: 0 };
const KICK = { rifle: 0.006, shotgun: 0.05, rail: 0.06, smg: 0.004, rocket: 0.07, pistol: 0.02, claw: 0 };
const ICON = { rifle: '⚡', shotgun: '💥', rail: '➶', smg: '🔫', rocket: '☄️', pistol: '🔹', claw: '🧟', fall: '☠', grenade: '💣', drone: '🛸', orbital: '☄️' };
const INFCOL = ['#e5e7eb', '#22c55e'];
// skins d'armes (boutique) : « couleur|lueur » ou « rainbow|… »
function skinCols(v) { if (!v) return null; const [a, b] = v.split('|'); return a === 'rainbow' ? { rainbow: true, glow: 0xffffff, dark: 0x1f2937 } : { dark: new THREE.Color(a).getHex(), glow: new THREE.Color(b).getHex() }; }
const GRAVITY = 24, SPEED = 8.5, JUMP = 8.2, INTERP = 100;

const CSS = `
.ar { position:fixed; inset:0; overflow:hidden; background:#000; cursor:crosshair; font-family:Inter,system-ui,sans-serif; }
.ar canvas { display:block; }
.ar-hud { position:absolute; inset:0; pointer-events:none; color:#fff; text-shadow:0 1px 3px #000; }
.ar-cross { position:absolute; left:50%; top:50%; width:0; height:0; }
.ar-cross i { position:absolute; background:#fff; box-shadow:0 0 3px #000; transition: all .06s; }
.ar-hitm { position:absolute; left:50%; top:50%; width:28px; height:28px; margin:-14px; opacity:0; transition:opacity .15s; }
.ar-hitm::before, .ar-hitm::after { content:''; position:absolute; left:50%; top:0; width:2px; height:100%; background:currentColor; transform:translateX(-50%) rotate(45deg); }
.ar-hitm::after { transform:translateX(-50%) rotate(-45deg); }
.ar-top { position:absolute; top:14px; left:50%; transform:translateX(-50%); display:flex; gap:12px; align-items:center; }
.ar-pill { background:#0009; border:1px solid #fff2; padding:6px 14px; border-radius:20px; font-weight:700; font-variant-numeric:tabular-nums; }
.ar-feed { position:absolute; top:14px; right:14px; display:flex; flex-direction:column; gap:4px; align-items:flex-end; }
.ar-feed div { background:#000a; padding:4px 10px; border-radius:6px; font-size:14px; animation: arin .2s; }
.ar-feed div.mine { border:1px solid #facc15; }
@keyframes arin { from { transform:translateX(30px); opacity:0 } }
.ar-bl { position:absolute; left:20px; bottom:20px; width:260px; }
.ar-bar { height:12px; background:#0008; border-radius:6px; overflow:hidden; margin-top:6px; border:1px solid #fff3; }
.ar-bar b { display:block; height:100%; transition:width .2s; }
.ar-hp { font-size:42px; font-weight:800; line-height:1; }
.ar-br { position:absolute; right:20px; bottom:20px; text-align:right; }
.ar-ammo { font-size:46px; font-weight:800; line-height:1; font-variant-numeric:tabular-nums; }
.ar-ammo small { font-size:20px; opacity:.6; }
.ar-slots { display:flex; gap:6px; justify-content:flex-end; margin-top:8px; }
.ar-slots span { padding:4px 10px; border-radius:6px; background:#0008; border:1px solid #fff2; font-size:13px; opacity:.6; }
.ar-slots span.on { opacity:1; border-color:#22d3ee; box-shadow:0 0 10px #22d3ee88; }
.ar-vig { position:absolute; inset:0; background:radial-gradient(ellipse at center, transparent 45%, #f00a 100%); opacity:0; transition:opacity .4s; }
.ar-dir { position:absolute; left:50%; top:50%; width:0; height:0; }
.ar-dir i { position:absolute; left:-30px; top:-160px; width:60px; height:30px; background:radial-gradient(ellipse at 50% 100%, #f33, transparent 70%); opacity:0; transition:opacity .6s; transform-origin:30px 160px; }
.ar-msg { position:absolute; left:50%; top:30%; transform:translateX(-50%); text-align:center; font-size:22px; font-weight:800; }
.ar-msg .big { font-size:44px; color:#f87171; }
.ar-pop { position:absolute; left:50%; top:62%; transform:translateX(-50%); font-weight:800; font-size:20px; color:#facc15; opacity:0; transition:opacity .3s; }
.ar-board, .ar-pause, .ar-end { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); background:#0b1020ee; border:1px solid #2c3762;
  border-radius:16px; padding:20px 24px; min-width:420px; max-width:calc(100vw - 32px); pointer-events:auto; }
.ar-board table, .ar-end table { width:100%; border-collapse:collapse; } .ar-board td, .ar-board th, .ar-end td, .ar-end th { padding:6px 10px; text-align:left; }
.ar-board tr.me, .ar-end tr.me { background:#6366f133; } .ar-board th, .ar-end th { color:#93a0c4; font-size:12px; text-transform:uppercase; }
.ar-pause h1, .ar-end h1 { margin:0 0 6px; } .ar-pause p { color:#93a0c4; }
.ar-pause label { display:flex; align-items:center; gap:10px; margin:10px 0; color:#e8ecf8; } .ar-pause input[type=range] { flex:1; } .ar-pause input[type=checkbox] { width:auto; }
.ar-pause kbd { background:#1d2540; border-radius:4px; padding:1px 6px; border:1px solid #3a4570; }
.ar-scope { position:absolute; inset:0; background:radial-gradient(circle at center, transparent 0 26vh, #000 26.3vh); opacity:0; }
.ar-scope::before, .ar-scope::after { content:''; position:absolute; background:#000c; }
.ar-scope::before { left:0; right:0; top:50%; height:1px; } .ar-scope::after { top:0; bottom:0; left:50%; width:1px; }
.ar-reload { position:absolute; left:50%; top:calc(50% + 40px); transform:translateX(-50%); width:120px; height:4px; background:#0008; border-radius:2px; overflow:hidden; opacity:0; }
.ar-reload b { display:block; height:100%; background:#22d3ee; width:0; }
.hide { display:none !important; }
.ar-cap { position:absolute; left:50%; top:60px; transform:translateX(-50%); text-align:center; font-weight:800; font-size:13px; }
.ar-cap div { width:240px; height:8px; border-radius:4px; background:rgba(0,0,0,.5); overflow:hidden; margin-top:4px; } .ar-cap b { display:block; height:100%; }
.ar-ab { position:absolute; left:300px; bottom:22px; width:64px; height:64px; border-radius:14px; background:#0009; border:2px solid #fff4; display:grid; place-items:center; font-size:30px; }
.ar-ab kbd { position:absolute; top:-8px; left:-8px; background:#1d2540; border-radius:4px; padding:0 6px; font-size:12px; } .ar-ab i { position:absolute; inset:0; border-radius:12px; background:rgba(0,0,0,.65); display:grid; place-items:center; font-style:normal; font-size:18px; font-weight:800; }
.ar-agents { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); background:#0b1020f2; border:1px solid #2c3762; border-radius:18px; padding:20px; width:min(820px,94vw); pointer-events:auto; z-index:5; }
.ar-agents h2 { margin:0 0 4px; } .ar-agents .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(140px,1fr)); gap:10px; margin-top:12px; }
.ar-agents button { background:#151b30; border:2px solid #2c3762; border-radius:14px; padding:12px; color:#fff; text-align:left; cursor:pointer; font:inherit; }
.ar-agents button:hover, .ar-agents button.on { border-color:#facc15; } .ar-agents .ic { font-size:30px; } .ar-agents button > b { display:block; } .ar-agents small { color:#93a0c4; font-size:12px; }
`;

// ---------------- Géométrie partagée avec le serveur ----------------
function rayBox(o, d, mn, mx) {
  let t0 = 0, t1 = Infinity;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < mn[a] || o[a] > mx[a]) return Infinity; continue; }
    let ta = (mn[a] - o[a]) / d[a], tb = (mx[a] - o[a]) / d[a];
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return Infinity;
  }
  return t0;
}

// ---------------- Sons synthétisés ----------------
let actx, master, noiseBuf;
function audio() {
  if (!actx) {
    actx = new AudioContext(); master = actx.createGain(); master.gain.value = 0.5; master.connect(actx.destination);
    noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return actx;
}
function sfx(kind, vol = 1) {
  if (!actx || vol < 0.02) return;
  const t = actx.currentTime;
  const env = (node, a, dur) => { const g = actx.createGain(); g.gain.setValueAtTime(a * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); node.connect(g).connect(master); return g; };
  const noise = (freq, q, a, dur) => { const n = actx.createBufferSource(); n.buffer = noiseBuf; const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; n.connect(f); env(f, a, dur); n.start(t); n.stop(t + dur); };
  const tone = (type, f0, f1, a, dur) => { const o = actx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(o, a, dur); o.start(t); o.stop(t + dur); };
  switch (kind) {
    case 'rifle': noise(1800, 0.8, 0.5, 0.09); tone('square', 420, 90, 0.12, 0.08); break;
    case 'shotgun': noise(700, 0.5, 0.9, 0.35); tone('sawtooth', 160, 40, 0.35, 0.25); break;
    case 'rail': tone('sawtooth', 1800, 120, 0.25, 0.5); noise(3000, 2, 0.4, 0.4); tone('sine', 90, 40, 0.5, 0.4); break;
    case 'smg': noise(2400, 1, 0.35, 0.05); tone('square', 520, 140, 0.08, 0.05); break;
    case 'rocket': tone('sawtooth', 300, 60, 0.35, 0.4); noise(500, 0.6, 0.5, 0.4); break;
    case 'boom': noise(180, 0.4, 1, 0.8); tone('sine', 110, 30, 0.7, 0.7); break;
    case 'hit': tone('square', 1700, 1500, 0.12, 0.05); break;
    case 'head': tone('square', 2400, 2200, 0.15, 0.08); break;
    case 'kill': tone('triangle', 880, 880, 0.25, 0.12); setTimeout(() => sfx('killb', vol), 90); break;
    case 'killb': tone('triangle', 1320, 1320, 0.25, 0.18); break;
    case 'hurt': tone('sine', 140, 60, 0.6, 0.2); noise(400, 1, 0.3, 0.12); break;
    case 'pad': tone('sine', 200, 900, 0.3, 0.35); break;
    case 'pickup': tone('triangle', 660, 1320, 0.3, 0.25); break;
    case 'reload': noise(2500, 4, 0.2, 0.05); setTimeout(() => noise(2000, 4, 0.25, 0.06), 300); break;
    case 'empty': tone('square', 300, 280, 0.08, 0.03); break;
    case 'jump': noise(600, 1, 0.08, 0.1); break;
    case 'death': tone('sawtooth', 400, 40, 0.4, 0.8); break;
  }
}

// ---------------- État ----------------
let api, root, hud, ST, S = null, raf, renderer, scene, camera, composer, bloomPass, clock;
let boxes = [], staticBoxes = [], solidMeshes = [], padMeshes = [], pickupMeshes = {}, wallMeshes = new Map(), nadeMeshes = new Map(), zoneMesh = null, TH = THEMES.neon, specIdx = 0, agentsOpen = false, endShown = false, dashT = 0;
const remotes = new Map();
const keys = {};
const me = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, onGround: false, alive: false };
let weapon = 'rifle', ammo = { rifle: 30, shotgun: 6, rail: 5, smg: 40, rocket: 3 }, reloadEnd = 0, reloadStart = 0, lastShot = 0, mouseDown = false, zoom = false;
let crouching = false, crouchK = 0, sprinting = false, kickAcc = 0; // accroupi, sprint, recul à rattraper
let jumps = 1, jumpPressed = false, slidePressed = false, slideT = 0, droneMeshes = new Map(), flagMeshes = [], hillMesh = null, orbMeshes = [];
let lastSpawnN = -1, lastCorrN = -1, lastSend = 0, lastPing = 0, rtt = 80, bob = 0, recoil = 0, shake = 0;
let sens = +(localStorage.getItem('ar-sens') || 1), quality = localStorage.getItem('ar-q') || 'high';
const fx = []; // effets temporaires { obj, life, max, update }
let viewModels = {}, muzzleLight, muzzleFlash, vmRoot;
const listeners = [];
const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); listeners.push([el, ev, fn, opt]); };

// ---------------- Construction de la scène ----------------
function gridTexture(base, line, n = 8) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = line; g.lineWidth = 2;
  for (let i = 0; i <= n; i++) { const p = i * 512 / n; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.moveTo(0, p); g.lineTo(512, p); g.stroke(); }
  g.globalAlpha = 0.25; g.lineWidth = 1;
  for (let i = 0; i < n * 4; i++) { const p = i * 512 / (n * 4); g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.moveTo(0, p); g.lineTo(512, p); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function skyTexture() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const g = c.getContext('2d');
  if (!TH.neon) {
    const gr = g.createLinearGradient(0, 0, 0, 1024);
    for (const [o, col] of TH.sky || [['0', '#3b5b8a'], ['.35', '#e0a46b'], ['.5', '#f5c58a'], ['.52', '#6b5a48'], ['1', '#3a3028']]) gr.addColorStop(+o, col);
    g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,240,220,.25)'; g.beginPath(); g.ellipse(Math.random() * 2048, 150 + Math.random() * 250, 80 + Math.random() * 120, 14 + Math.random() * 14, 0, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const grd = g.createLinearGradient(0, 0, 0, 1024);
  grd.addColorStop(0, '#020617'); grd.addColorStop(0.42, '#1e1b4b'); grd.addColorStop(0.5, '#7e22ce'); grd.addColorStop(0.53, '#0f172a'); grd.addColorStop(1, '#020617');
  g.fillStyle = grd; g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.7})`; g.beginPath(); g.arc(Math.random() * 2048, 60 + Math.random() * 380, Math.random() < 0.08 ? 1.2 : 0.6, 0, 7); g.fill(); }
  for (const cx of [512, 1536]) { // soleil rétro (deux fois : il se voit de chaque côté de l'arène)
    const sg = g.createLinearGradient(0, 380, 0, 512); sg.addColorStop(0, '#fde047'); sg.addColorStop(1, '#ec4899'); g.fillStyle = sg;
    g.save(); g.beginPath(); g.arc(cx, 512, 130, Math.PI, 0); g.clip(); g.fillRect(cx - 130, 380, 260, 132);
    g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 7; k++) g.fillRect(cx - 130, 450 + k * 9, 260, 2 + k * 0.8); g.restore();
  }
  let x = 0; while (x < 2048) { const w = 20 + Math.random() * 50, h = 15 + Math.random() * 70; g.fillStyle = '#0b0a24'; g.fillRect(x, 512 - h, w, h);
    g.fillStyle = 'rgba(232,121,249,.7)'; for (let k = 0; k < 6; k++) if (Math.random() < 0.6) g.fillRect(x + 4 + Math.random() * (w - 8), 512 - h + 5 + Math.random() * (h - 8), 2, 2); x += w + Math.random() * 8; }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let _mk;
function markerTexture() {
  if (_mk) return _mk;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#ef4444'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 6); g.lineTo(58, 32); g.lineTo(32, 58); g.lineTo(6, 32); g.closePath(); g.fill(); g.stroke();
  return (_mk = new THREE.CanvasTexture(c));
}
function labelSprite(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 34px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = '#000a'; g.strokeText(text, 128, 32); g.fillStyle = color; g.fillText(text, 128, 32);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, transparent: true }));
  s.scale.set(1.8, 0.45, 1);
  return s;
}

function boxMesh(b) {
  const geo = new THREE.BoxGeometry(b.w, b.h, b.d);
  let mesh;
  if (TH.neon || b.wall) {
    const col = b.wall ? new THREE.Color(TEAMCOL[b.team] || '#22d3ee').getHex() : (NEON[b.c] || NEON.cyan);
    const tex = gridTexture(b.wall ? '#0b1a3a' : '#2b3266', '#' + new THREE.Color(col).multiplyScalar(0.35).getHexString(), 2);
    tex.repeat.set(Math.max(1, Math.round(Math.max(b.w, b.d) / 2)), Math.max(1, Math.round(b.h / 2)));
    mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(b.wall ? { color: col, emissive: col, emissiveIntensity: 0.6, transparent: true, opacity: 0.45 } : { map: tex, roughness: 0.6, metalness: 0.2 }));
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: col })));
  } else {
    const [base, line] = b.c === 'container' ? CONTAINER[Math.abs(Math.round(b.x * 7 + b.z * 3)) % 4] : (TH.box[b.c] || TH.box.steel);
    const tex = b.c === 'crate' ? crateTexture(base, line) : gridTexture(base, line, b.c === 'container' ? 12 : 4);
    tex.repeat.set(Math.max(1, Math.round(Math.max(b.w, b.d) / (b.c === 'crate' ? b.w : 4))), Math.max(1, Math.round(b.h / (b.c === 'crate' ? b.h : 4))));
    mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: b.c === 'steel' ? 0.5 : 0.15 }));
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x1c1917, transparent: true, opacity: 0.5 })));
  }
  mesh.position.set(b.x, b.y + b.h / 2, b.z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
function crateTexture(base, line) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.08})`; g.fillRect(0, i * 32, 256, 30); }
  g.strokeStyle = line; g.lineWidth = 18; g.strokeRect(9, 9, 238, 238); g.beginPath(); g.moveTo(18, 18); g.lineTo(238, 238); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const pcolor = p => (S?.amode || ST.amode) === 'infect' ? INFCOL[p.team] : ST.mode === 'rounds' || ['tdm', 'ctf'].includes(S?.amode || ST.amode) ? TEAMCOL[p.team] : p.color;

function buildScene() {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'high' ? 2 : 1));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = quality === 'high';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  root.prepend(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = skyTexture();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  scene.fog = new THREE.Fog(TH.fog, 40, TH.fogFar);
  camera = new THREE.PerspectiveCamera(80, innerWidth / innerHeight, 0.05, 500);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  scene.add(new THREE.HemisphereLight(...TH.hemi));
  const sun = new THREE.DirectionalLight(0xffe2c4, 1.6);
  sun.position.set(30, 60, 20); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 150 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const size = ST.map.size;
  const floorTex = gridTexture(TH.floor[0], TH.floor[1], 4); floorTex.repeat.set(size / 4, size / 4);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, color: TH.floorColor, roughness: 0.7, metalness: 0.1, envMapIntensity: 0.3 });
  if (TH.img) new THREE.TextureLoader().load(`/img/mmo/sol-${TH.img}.webp`, t => { // sol dessiné (herbe, pavés, neige) dès que l'image est là
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(size / 3, size / 3); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    floorMat.map = t; floorMat.color.set(0xffffff); floorMat.needsUpdate = true; });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size + 4, size + 4), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor); solidMeshes.push(floor);

  for (const b of ST.map.boxes) { scene.add(boxMesh(b)); staticBoxes.push({ mn: [b.x - b.w / 2, b.y, b.z - b.d / 2], mx: [b.x + b.w / 2, b.y + b.h, b.z + b.d / 2] }); }
  boxes = staticBoxes.slice();
  if (ST.map.zone) {
    const z = ST.map.zone;
    const ring = new THREE.Mesh(new THREE.RingGeometry(z.r - 0.25, z.r, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(z.x, 0.03, z.z);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(z.r, z.r, 6, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false }));
    col.position.set(z.x, 3, z.z);
    const fill = new THREE.Mesh(new THREE.CircleGeometry(z.r, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false }));
    fill.rotation.x = -Math.PI / 2; fill.position.set(z.x, 0.02, z.z);
    scene.add(ring, col, fill); zoneMesh = { ring, col, fill };
  }

  for (const p of ST.map.pads) {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, 0.12, 32), new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0x22d3ee, emissiveIntensity: 0.6 }));
    disc.position.y = 0.06; g.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(p.r * 0.8, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
    ring.rotation.x = Math.PI / 2; g.add(ring);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 4), new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.8 }));
    arrow.position.y = 1; g.add(arrow);
    g.position.set(p.x, 0, p.z);
    scene.add(g); padMeshes.push({ g, ring, arrow, p });
  }

  for (const pk of ST.map.pickups) {
    const g = new THREE.Group();
    const color = { health: 0x4ade80, armor: 0x60a5fa, quad: 0xd946ef, mega: 0xf43f5e }[pk.type] || 0x60a5fa;
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2 });
    if (pk.type === 'health') { g.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.22), mat), new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.22), mat)); }
    else if (pk.type === 'quad') { g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.45), mat)); const halo = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 8, 32), mat); halo.rotation.x = Math.PI / 2; g.add(halo); }
    else if (pk.type === 'mega') { const sph = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12), mat); g.add(sph); }
    else g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.4), mat));
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x1f2937, emissive: color, emissiveIntensity: 0.25 }));
    base.position.y = -0.95;
    const holder = new THREE.Group(); holder.add(g, base);
    holder.position.set(pk.x, pk.y + 1, pk.z);
    scene.add(holder); pickupMeshes[pk.id] = { holder, g, base };
  }

  buildViewModels();
  setupComposer();
}

function setupComposer() {
  composer = null;
  if (quality !== 'high') return;
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), TH.neon ? 0.55 : 0.22, 0.45, 0.85);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
}

function buildViewModels() {
  vmRoot = new THREE.Group(); camera.add(vmRoot);
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a4262, roughness: 0.35, metalness: 0.6 });
  const glow = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9 });
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  const cyl = (r, l, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 12), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); return o; };

  const rifle = new THREE.Group();
  rifle.add(box(0.08, 0.1, 0.5, dark), box(0.085, 0.02, 0.38, glow(0x22d3ee), 0, 0.05, -0.02), cyl(0.02, 0.28, dark, 0, 0.01, -0.38),
    box(0.05, 0.14, 0.07, dark, 0, -0.1, 0.02), box(0.06, 0.12, 0.06, dark, 0, -0.09, 0.18), box(0.04, 0.05, 0.12, glow(0x22d3ee), 0, 0.09, 0.05));
  rifle.userData.muzzle = new THREE.Vector3(0, 0.01, -0.53);
  const shotgun = new THREE.Group();
  shotgun.add(box(0.13, 0.12, 0.46, dark), cyl(0.03, 0.3, dark, -0.03, 0.02, -0.36), cyl(0.03, 0.3, dark, 0.03, 0.02, -0.36),
    box(0.135, 0.025, 0.3, glow(0xfb923c), 0, -0.04, -0.02), box(0.07, 0.13, 0.08, dark, 0, -0.11, 0.12));
  shotgun.userData.muzzle = new THREE.Vector3(0, 0.02, -0.52);
  const rail = new THREE.Group();
  rail.add(box(0.07, 0.09, 0.72, dark), cyl(0.025, 0.3, dark, 0, 0.0, -0.5), cyl(0.035, 0.2, dark, 0, 0.08, 0.02), box(0.05, 0.13, 0.08, dark, 0, -0.1, 0.16));
  for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 20), glow(0xe879f9)); t.position.z = -0.12 - k * 0.09; rail.add(t); }
  rail.userData.muzzle = new THREE.Vector3(0, 0, -0.66);
  const smg = new THREE.Group();
  smg.add(box(0.07, 0.09, 0.36, dark), box(0.072, 0.02, 0.26, glow(0xa3e635), 0, 0.045, -0.02), cyl(0.018, 0.16, dark, 0, 0.0, -0.26), box(0.04, 0.18, 0.05, dark, 0, -0.12, -0.05), box(0.05, 0.11, 0.05, dark, 0, -0.08, 0.13));
  smg.userData.muzzle = new THREE.Vector3(0, 0, -0.35);
  const rocket = new THREE.Group();
  rocket.add(cyl(0.075, 0.7, dark, 0, 0.02, -0.1), cyl(0.085, 0.08, glow(0xf97316), 0, 0.02, -0.46), box(0.05, 0.13, 0.08, dark, 0, -0.1, 0.05), box(0.04, 0.06, 0.2, glow(0xf97316), 0, 0.11, -0.05));
  rocket.userData.muzzle = new THREE.Vector3(0, 0.02, -0.5);
  const pistol = new THREE.Group();
  pistol.add(box(0.06, 0.08, 0.26, dark), box(0.062, 0.015, 0.2, glow(0x38bdf8), 0, 0.045, -0.02), box(0.05, 0.15, 0.06, dark, 0, -0.1, 0.07));
  pistol.userData.muzzle = new THREE.Vector3(0, 0.01, -0.15);
  const claw = new THREE.Group();
  const flesh = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8 });
  claw.add(box(0.16, 0.1, 0.22, flesh, 0, -0.04, 0.04));
  for (let k = -1; k <= 1; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.22, 6), glow(0xa3e635)); c.rotation.x = -Math.PI / 2; c.position.set(k * 0.05, -0.02, -0.16); claw.add(c); }
  claw.userData.muzzle = new THREE.Vector3(0, 0, -0.28);
  viewModels = { rifle, shotgun, rail, smg, rocket, pistol, claw };
  for (const k of ORDER) { vmRoot.add(viewModels[k]); viewModels[k].visible = false; viewModels[k].traverse(o => { o.renderOrder = 10; }); }

  muzzleLight = new THREE.PointLight(0xffd27a, 0, 8);
  muzzleFlash = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.25), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  vmRoot.add(muzzleLight, muzzleFlash);
  vmRoot.position.set(0.26, -0.24, -0.5);
  selectWeapon('rifle', true);
}

let skinDone = false, prevOwned = '';
function applySkin(v) {
  const c = skinCols(v); if (!c) return;
  for (const k of ORDER) viewModels[k]?.traverse(o => { if (!o.material || k === 'claw') return; const m = o.material = o.material.clone(); if (m.emissiveIntensity > 0.5) { m.color.setHex(c.glow); m.emissive.setHex(c.glow); if (c.rainbow) m.userData.rainbow = true; } else { m.color.setHex(c.dark); if (c.rainbow) m.userData.rainbowDark = true; } });
}
function makeRemote(p) {
  const g = new THREE.Group();
  const col = new THREE.Color(pcolor(p));
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.3, emissive: col, emissiveIntensity: 0.15 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1f2333, roughness: 0.5, metalness: 0.6 });
  const bx = (w, h, d, m, x, y, z, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
  const legs = [-1, 1].map(sd => { const l = new THREE.Group(); l.position.set(sd * 0.15, 0.85, 0); bx(0.2, 0.5, 0.22, dark, 0, -0.25, 0, l); bx(0.19, 0.38, 0.2, mat, 0, -0.62, 0, l); bx(0.22, 0.1, 0.32, dark, 0, -0.8, -0.04, l); g.add(l); return l; });
  const body = bx(0.62, 0.6, 0.36, mat, 0, 1.12, 0, g); // torse (sa couleur sert aussi à l'effet « quad »)
  bx(0.66, 0.12, 0.4, dark, 0, 0.86, 0, g); bx(0.44, 0.5, 0.2, dark, 0, 1.14, 0.27, g); // ceinture, sac à dos
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.04, 0.38), new THREE.MeshBasicMaterial({ color: col })); belt.position.y = 1.3; g.add(belt);
  const upper = new THREE.Group(); upper.position.y = 1.4;
  for (const sd of [-1, 1]) { const a = bx(0.16, 0.5, 0.16, mat, sd * 0.38, -0.2, -0.12, upper); a.rotation.x = -1.1; a.rotation.z = sd * -0.25; }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), mat); head.position.y = 0.25; head.castShadow = true;
  bx(0.52, 0.06, 0.52, dark, 0, 0.36, 0, upper); // bord du casque
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0x67e8f9 })); visor.position.set(0, 0.26, -0.2);
  const sk = skinCols(p.skin);
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.6), sk && !sk.rainbow ? new THREE.MeshStandardMaterial({ color: sk.dark, roughness: 0.3, metalness: 0.8 }) : dark); gun.position.set(0.3, -0.15, -0.35); gun.castShadow = true;
  const gunGlow = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.02, 0.4), new THREE.MeshBasicMaterial({ color: sk ? sk.glow : col })); gunGlow.position.set(0.3, -0.08, -0.35);
  upper.add(head, visor, gun, gunGlow);
  g.add(upper);
  const label = labelSprite((p.zt ? '🧟 ' : p.bot ? '🤖 ' : '') + p.name, pcolor(p)); label.position.y = 2.25; g.add(label);
  const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: markerTexture(), depthTest: false, transparent: true })); marker.scale.set(0.7, 0.7, 1); marker.position.y = 2.7; marker.visible = false; marker.renderOrder = 20; g.add(marker);
  scene.add(g);
  if (p.zt) { visor.visible = false; g.scale.setScalar(p.zs || 1); for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 })); e.position.set(sd * 0.09, 0.28, -0.21); upper.add(e); } }
  if (((S?.amode || ST.amode) === 'infect' || p.zt) && p.team === 1) { gun.visible = false; gunGlow.visible = false; for (const sd of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.4, 6), new THREE.MeshBasicMaterial({ color: 0xa3e635 })); c.rotation.x = -Math.PI / 2; c.position.set(sd * 0.3, -0.2, -0.4); upper.add(c); } }
  return { g, upper, body, legs, marker, zs: p.zs || 1, buf: [], alive: true, color: pcolor(p), name: p.name, team: p.team, x: 0, y: 0, z: 0 };
}

// ---------------- Armes ----------------
function selectWeapon(w, silent) {
  if (!ST.weapons[w]) return;
  weapon = w; reloadEnd = 0; zoom = false;
  for (const k of ORDER) viewModels[k].visible = k === w;
  const m = viewModels[w].userData.muzzle;
  muzzleLight.position.copy(m); muzzleFlash.position.copy(m);
  recoil = 0.35; // animation de sortie
  if (!silent) api.send({ type: 'weapon', w });
  renderWeaponHud();
}
function startReload() {
  const w = ST.weapons[weapon];
  if (reloadEnd || ammo[weapon] >= w.mag || !me.alive) return;
  reloadStart = performance.now(); reloadEnd = reloadStart + w.reload;
  api.send({ type: 'reload' }); sfx('reload', 0.8); zoom = false;
}

function eyePos() { return [me.pos.x, me.pos.y + ST.eye - 0.5 * crouchK, me.pos.z]; }
function forward(yaw, pitch) { return [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]; }

function castLocal(o, d, maxT) {
  let t = rayBox(o, d, [-1e4, -1e4, -1e4], [1e4, 0, 1e4]), hit = null;
  for (const b of boxes) t = Math.min(t, rayBox(o, d, b.mn, b.mx));
  t = Math.min(t, maxT);
  for (const r of remotes.values()) {
    if (!r.alive) continue;
    const tr = rayBox(o, d, [r.x - 0.4, r.y, r.z - 0.4], [r.x + 0.4, r.y + 1.9, r.z + 0.4]);
    if (tr < t) { t = tr; hit = r; }
  }
  return { t, hit };
}

function tryFire(now) {
  const w = ST.weapons[weapon];
  if (!me.alive || reloadEnd || now - lastShot < w.rate || !(S?.phase === 'play' || S?.phase === 'live')) return;
  if (ammo[weapon] <= 0) { lastShot = now; sfx('empty'); startReload(); return; }
  const first = now - lastShot > 400; // 1er tir précis
  lastShot = now; ammo[weapon]--;
  const moving = Math.hypot(me.vel.x, me.vel.z) > 1;
  const spread = SPREAD[weapon] * (moving ? 1.6 : 1) * (me.onGround ? 1 : 2.2) * (zoom ? (weapon === 'rail' ? 0 : 0.3) : 1) * (crouching && me.onGround ? 0.6 : 1) * (first && weapon !== 'shotgun' ? 0.5 : 1);
  const o = eyePos();
  const f = new THREE.Vector3(...forward(me.yaw, me.pitch));
  const right = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, f).normalize();
  const dirs = [];
  for (let k = 0; k < w.pellets; k++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * spread;
    const d = f.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
    dirs.push([+d.x.toFixed(5), +d.y.toFixed(5), +d.z.toFixed(5)]);
  }
  api.send({ type: 'shoot', o, dirs });
  // effets locaux
  const muzzleWorld = viewModels[weapon].userData.muzzle.clone(); vmRoot.localToWorld(muzzleWorld);
  for (const d of dirs) {
    const { t, hit } = castLocal(o, d, w.range);
    const end = new THREE.Vector3(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
    tracer(zoom && weapon === 'rail' ? new THREE.Vector3(o[0], o[1] - 0.15, o[2]) : muzzleWorld, end, weapon);
    if (weapon === 'rocket') explosion(end);
    else if (!hit && t < w.range) sparks(end, weapon === 'rail' ? 0xe879f9 : 0xfde68a, weapon === 'shotgun' ? 3 : 8);
  }
  muzzleFlash.material.opacity = 1; muzzleFlash.rotation.z = Math.random() * 3; muzzleLight.intensity = 6;
  recoil = Math.min(1, recoil + (weapon === 'rifle' ? 0.25 : 0.9));
  const kick = KICK[weapon] * (zoom ? 0.5 : 1) * (crouching ? 0.7 : 1);
  me.pitch = Math.min(1.5, me.pitch + kick); kickAcc += kick;
  me.yaw += (Math.random() - 0.5) * KICK[weapon] * 0.5;
  shake = Math.max(shake, weapon === 'rifle' ? 0.02 : 0.08);
  sfx(weapon);
  renderWeaponHud();
  if (ammo[weapon] === 0) setTimeout(startReload, 250);
}

// ---------------- Effets ----------------
function addFx(obj, max, update) { scene.add(obj); fx.push({ obj, life: max, max, update }); }
function explosion(pos) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  ball.position.copy(pos);
  addFx(ball, 0.55, (f, k) => { f.obj.material.opacity = k; f.obj.scale.setScalar(0.5 + (1 - k) * 4.5); });
  const light = new THREE.PointLight(0xff8a3d, 14, 18); light.position.copy(pos);
  addFx(light, 0.4, (f, k) => { f.obj.intensity = 14 * k; });
  sparks(pos, 0xfbbf24, 26, 10, 0.7); sparks(pos, 0x57534e, 14, 4, 1.2);
  const d = pos.distanceTo(camera.position);
  sfx('boom', Math.max(0.1, 1 - d / 60)); shake = Math.max(shake, Math.max(0, 0.25 - d / 80));
}
function tracer(a, b, w) {
  if (w === 'rail') {
    const len = a.distanceTo(b);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xf0abfc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.position.copy(a).add(b).multiplyScalar(0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    addFx(beam, 0.6, (f, k) => { f.obj.material.opacity = k; f.obj.scale.set(1 + (1 - k) * 4, 1, 1 + (1 - k) * 4); });
    // spirale
    const pts = []; const dir = b.clone().sub(a); const n = Math.min(400, Math.floor(len * 6));
    const side = new THREE.Vector3(0, 1, 0).cross(dir).normalize(); const up2 = dir.clone().cross(side).normalize();
    for (let i = 0; i <= n; i++) { const t = i / n, ang = t * len * 4; pts.push(a.clone().addScaledVector(dir, t).addScaledVector(side, Math.cos(ang) * 0.12).addScaledVector(up2, Math.sin(ang) * 0.12)); }
    const sp = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xe879f9, transparent: true, blending: THREE.AdditiveBlending }));
    addFx(sp, 0.9, (f, k) => { f.obj.material.opacity = k; });
    return;
  }
  const geo = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: w === 'shotgun' ? 0xfdba74 : 0x67e8f9, transparent: true, blending: THREE.AdditiveBlending }));
  addFx(line, w === 'shotgun' ? 0.12 : 0.07, (f, k) => { f.obj.material.opacity = k; });
}
const sparkGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
function sparks(pos, color, n = 8, speed = 6, life = 0.4) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true });
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(sparkGeo, mat);
    m.position.copy(pos);
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.3 + Math.random()));
    addFx(m, life * (0.6 + Math.random() * 0.6), (f, k, dt) => { v.y -= 15 * dt; f.obj.position.addScaledVector(v, dt); f.obj.material.opacity = k; f.obj.scale.setScalar(k); });
  }
}

// ---------------- Mouvements & collisions ----------------
function overlaps(b, x, y, z) {
  const R = ST.radius;
  return x + R > b.mn[0] && x - R < b.mx[0] && z + R > b.mn[2] && z - R < b.mx[2] && y + ST.height > b.mn[1] && y < b.mx[1];
}
function moveAxis(axis, amount) {
  if (!amount) return;
  const p = me.pos, R = ST.radius;
  p.setComponent(axis, p.getComponent(axis) + amount);
  for (const b of boxes) {
    if (!overlaps(b, p.x, p.y, p.z)) continue;
    if (axis === 1) {
      if (amount < 0) { p.y = b.mx[1]; me.vel.y = 0; me.onGround = true; } else { p.y = b.mn[1] - ST.height - 0.001; me.vel.y = Math.min(0, me.vel.y); }
    } else {
      const step = b.mx[1] - p.y;
      if (step > 0 && step <= 0.55 && !boxes.some(o => o !== b && overlaps(o, p.x, b.mx[1] + 0.001, p.z))) { p.y = b.mx[1] + 0.001; continue; }
      const ci = axis === 0 ? 0 : 2;
      p.setComponent(axis, amount > 0 ? b.mn[ci] - R - 0.001 : b.mx[ci] + R + 0.001);
      me.vel.setComponent(axis, 0);
    }
  }
}
function physics(dt) {
  const frozen = S?.phase === 'buy';
  const fw = frozen ? 0 : (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), st = frozen ? 0 : (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw);
  let wx = -sin * fw + cos * st, wz = -cos * fw - sin * st;
  const L = Math.hypot(wx, wz); if (L) { wx /= L; wz /= L; }
  crouching = !frozen && (keys.KeyC || keys.ControlLeft) && me.alive;
  sprinting = !frozen && keys.ShiftLeft && fw > 0 && !zoom && !mouseDown && !crouching && !reloadEnd;
  const speed = SPEED * (zoom ? 0.55 : 1) * (sprinting ? 1.35 : crouching && !slideT ? 0.5 : 1) * (reloadEnd ? 0.9 : 1) * (S?.amode === 'infect' && S?.me?.team === 1 ? 1.2 : 1);
  if (me.onGround) {
    const k = Math.min(1, 14 * dt);
    me.vel.x += (wx * speed - me.vel.x) * k; me.vel.z += (wz * speed - me.vel.z) * k;
    jumps = 1; slideT = Math.max(0, slideT - dt);
    if (jumpPressed && !frozen) { me.vel.y = JUMP; me.onGround = false; sfx('jump', 0.5); }
    if (slidePressed && !frozen && !slideT && Math.hypot(me.vel.x, me.vel.z) > SPEED * 1.1 && ST.mode !== 'rounds') { slideT = 0.9; const L2 = Math.hypot(me.vel.x, me.vel.z); me.vel.x = me.vel.x / L2 * 15; me.vel.z = me.vel.z / L2 * 15; sfx('pad', 0.4); }
  } else {
    if (jumpPressed && jumps > 0 && !frozen && ST.mode !== 'rounds') { jumps--; me.vel.y = JUMP * 0.92; sfx('jump', 0.6); sparks(me.pos.clone(), 0x67e8f9, 10, 3, 0.3); }
    const cur = Math.hypot(me.vel.x, me.vel.z);
    me.vel.x += wx * 22 * dt; me.vel.z += wz * 22 * dt;
    const nv = Math.hypot(me.vel.x, me.vel.z), max = Math.max(cur, speed);
    if (nv > max) { me.vel.x *= max / nv; me.vel.z *= max / nv; }
  }
  jumpPressed = false; slidePressed = false;
  if (slideT > 0.45 && me.onGround) { me.vel.x *= Math.pow(0.35, dt); me.vel.z *= Math.pow(0.35, dt); }
  if (dashT > 0) { dashT -= dt; me.vel.x = -Math.sin(me.yaw) * 24; me.vel.z = -Math.cos(me.yaw) * 24; }
  // tremplins
  if (me.onGround) for (const { p } of padMeshes) {
    if (Math.hypot(me.pos.x - p.x, me.pos.z - p.z) < p.r && me.pos.y < 0.3) {
      me.vel.y = p.power; me.vel.x += p.push[0]; me.vel.z += p.push[1]; me.onGround = false; sfx('pad'); shake = 0.05;
    }
  }
  me.vel.y -= GRAVITY * dt;
  // sous-pas pour éviter de traverser les murs
  const steps = Math.ceil(Math.max(Math.abs(me.vel.x), Math.abs(me.vel.y), Math.abs(me.vel.z)) * dt / 0.3) || 1;
  const wasGround = me.onGround;
  me.onGround = false;
  for (let i = 0; i < steps; i++) {
    moveAxis(0, me.vel.x * dt / steps);
    moveAxis(2, me.vel.z * dt / steps);
    moveAxis(1, me.vel.y * dt / steps);
    if (me.pos.y < 0) { me.pos.y = 0; me.vel.y = 0; me.onGround = true; }
  }
  // coller au sol en descendant les marches
  if (wasGround && !me.onGround && me.vel.y <= 0) {
    const y0 = me.pos.y;
    let top = 0;
    for (const b of boxes) if (me.pos.x + ST.radius > b.mn[0] && me.pos.x - ST.radius < b.mx[0] && me.pos.z + ST.radius > b.mn[2] && me.pos.z - ST.radius < b.mx[2] && b.mx[1] <= y0 + 0.01) top = Math.max(top, b.mx[1]);
    if (y0 - top < 0.55) { me.pos.y = top; me.vel.y = 0; me.onGround = true; }
  }
}

// ---------------- Boucle ----------------
let rbT = 0;
function rainbowTick() { rbT += 0.01; const c = new THREE.Color().setHSL(rbT % 1, 0.9, 0.55); for (const k of ORDER) viewModels?.[k]?.traverse(o => { if (o.material?.userData?.rainbow) { o.material.color.copy(c); o.material.emissive.copy(c); } }); }
function loop() {
  if (viewModels && skinDone) rainbowTick();
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta());
  const now = performance.now();
  const t = now / 1000;

  if (me.alive) {
    physics(dt);
    if (mouseDown && document.pointerLockElement && (weapon === 'rifle' || now - lastShot > ST.weapons[weapon].rate)) tryFire(now);
    if (reloadEnd && now >= reloadEnd) { ammo[weapon] = ST.weapons[weapon].mag; reloadEnd = 0; renderWeaponHud(); }
    if (now - lastSend > 50) { lastSend = now; api.send({ type: 'move', x: +me.pos.x.toFixed(3), y: +me.pos.y.toFixed(3), z: +me.pos.z.toFixed(3), yaw: +me.yaw.toFixed(4), pitch: +me.pitch.toFixed(4), c: crouching ? 1 : 0 }); }
  }
  if (now - lastPing > 2000) { lastPing = now; api.send({ type: 'ping', c: now, rtt }); }

  // caméra
  const speedH = Math.hypot(me.vel.x, me.vel.z);
  if (me.onGround && speedH > 1) bob += dt * speedH * 1.3;
  shake *= Math.pow(0.002, dt);
  const spec = specTarget();
  if (spec) { camera.position.set(spec.x, spec.y + ST.eye, spec.z); camera.rotation.set(spec.pitchI || 0, spec.yawI || 0, 0); spec.g.visible = false; }
  else {
    crouchK += ((crouching ? 1 : 0) - crouchK) * Math.min(1, dt * 12);
    const back = kickAcc * Math.min(1, dt * 5); me.pitch -= back; kickAcc -= back; // le recul revient tout seul
    camera.position.set(me.pos.x + (Math.random() - 0.5) * shake, me.pos.y + ST.eye - 0.5 * crouchK + Math.sin(bob * 2) * 0.04 * Math.min(1, speedH / SPEED) + (Math.random() - 0.5) * shake, me.pos.z);
    camera.rotation.set(me.pitch, me.yaw, 0);
  }
  const targetFov = zoom ? (weapon === 'rail' ? 22 : 55) : sprinting && speedH > SPEED ? 88 : 80;
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 14); camera.updateProjectionMatrix();

  // arme en main
  recoil *= Math.pow(0.0005, dt);
  const aim = zoom && weapon !== 'rail';
  const tx = aim ? 0 : 0.26, ty = aim ? -0.15 : -0.24;
  vmRoot.position.x += (tx + Math.cos(bob) * 0.012 - vmRoot.position.x) * Math.min(1, dt * 16);
  vmRoot.position.y += (ty + Math.abs(Math.sin(bob)) * 0.014 - recoil * 0.03 - (reloadEnd ? 0.12 : 0) - vmRoot.position.y) * Math.min(1, dt * 16);
  vmRoot.position.z = -0.5 + recoil * 0.09;
  vmRoot.rotation.x = recoil * 0.12 + (reloadEnd ? -0.5 : 0) * 0.6;
  vmRoot.visible = me.alive && !(zoom && weapon === 'rail' && camera.fov < 35);
  muzzleFlash.material.opacity *= Math.pow(0.0001, dt); muzzleLight.intensity *= Math.pow(0.00001, dt);
  hud.scope.style.opacity = zoom && weapon === 'rail' && camera.fov < 35 ? 1 : 0;

  // joueurs distants (interpolation 100 ms dans le passé)
  const rt = now - INTERP;
  for (const r of remotes.values()) {
    const b = r.buf;
    while (b.length > 2 && b[1].t <= rt) b.shift();
    let s0 = b[0], s1 = b[1] || b[0];
    if (!s0) continue;
    const f = s1.t === s0.t ? 1 : Math.max(0, Math.min(1, (rt - s0.t) / (s1.t - s0.t)));
    r.x = s0.x + (s1.x - s0.x) * f; r.y = s0.y + (s1.y - s0.y) * f; r.z = s0.z + (s1.z - s0.z) * f;
    let dy = s1.yaw - s0.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const yaw = s0.yaw + dy * f, pitch = s0.pitch + (s1.pitch - s0.pitch) * f;
    const moving = Math.hypot(s1.x - s0.x, s1.z - s0.z) > 0.05;
    r.walk = (r.walk || 0) + (moving ? dt * 10 : 0);
    r.g.position.set(r.x, r.y + (moving ? Math.abs(Math.sin(r.walk)) * 0.06 : 0), r.z);
    r.g.rotation.y = yaw; r.upper.rotation.x = pitch * 0.8; r.yawI = yaw; r.pitchI = pitch;
    r.body.rotation.z = moving ? Math.sin(r.walk) * 0.05 : 0;
    r.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(r.walk + i * Math.PI) * 0.6 : 0; });
    r.g.visible = r.alive && r !== spec;
  }

  // décor animé
  for (const { ring, arrow } of padMeshes) { const k = (t * 1.5) % 1; ring.position.y = k * 1.5; ring.scale.setScalar(1 - k * 0.4); ring.material.opacity = 1 - k; ring.material.transparent = true; arrow.position.y = 0.8 + Math.sin(t * 4) * 0.15; arrow.rotation.y = t * 2; }
  for (const pm of Object.values(pickupMeshes)) { pm.g.rotation.y = t * 2; pm.g.position.y = Math.sin(t * 3) * 0.12; }
  if (zoneMesh && S) { const c = S.capture, col = new THREE.Color(c?.team != null && c.k > 0 ? TEAMCOL[c.team] : '#ffffff'); for (const m of Object.values(zoneMesh)) m.material.color.copy(col); zoneMesh.fill.material.opacity = 0.08 + (c?.k || 0) * 0.35; zoneMesh.ring.rotation.z = t * 0.3; }
  for (const m of nadeMeshes.values()) { m.rotation.x += dt * 8; m.position.lerp(m.userData.to, Math.min(1, dt * 15)); }
  for (const m of wallMeshes.values()) m.material.opacity = 0.35 + Math.sin(t * 4) * 0.1;

  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.life -= dt;
    if (f.life <= 0) { scene.remove(f.obj); f.obj.geometry?.dispose?.(); fx.splice(i, 1); continue; }
    f.update(f, f.life / f.max, dt);
  }

  // recharge
  hud.reload.style.opacity = reloadEnd ? 1 : 0;
  if (reloadEnd) hud.reload.firstChild.style.width = Math.min(100, (now - reloadStart) / (reloadEnd - reloadStart) * 100) + '%';
  updateCrosshair(speedH);

  if (composer) composer.render(); else renderer.render(scene, camera);
}

function specTarget() {
  if (me.alive || ST.mode !== 'rounds' || !S) return null;
  const mates = [...remotes.values()].filter(r => r.alive && r.team === S.me?.team);
  if (!mates.length) return null;
  return mates[((specIdx % mates.length) + mates.length) % mates.length];
}

// ---------------- Interface ----------------
function buildHud() {
  hud = {};
  const h = document.createElement('div'); h.className = 'ar-hud';
  h.innerHTML = `
    <div class="ar-scope"></div>
    <div class="ar-vig"></div>
    <div class="ar-cross"><i></i><i></i><i></i><i></i></div>
    <div class="ar-hitm"></div>
    <div class="ar-reload"><b></b></div>
    <div class="ar-dir"><i></i></div>
    <div class="ar-top"><span class="ar-pill ar-timer">--:--</span><span class="ar-pill ar-lead"></span><span class="ar-pill ar-ping"></span></div>
    <div class="ar-feed"></div>
    <div class="ar-msg"></div>
    <div class="ar-pop"></div>
    <div class="ar-bl"><div class="ar-hp">100</div><div class="ar-bar"><b class="hpb" style="background:#4ade80;width:100%"></b></div><div class="ar-bar"><b class="arb" style="background:#60a5fa;width:0"></b></div></div>
    <div class="ar-br"><div class="ar-wname"></div><div class="ar-ammo"></div><div class="ar-slots"></div></div>
    <div class="ar-board hide"></div>
    <div class="ar-cap hide"><span></span><div><b></b></div></div>
    <div class="ar-ab hide"></div>
    <div class="ar-agents hide"></div>
    <div class="ar-end hide"></div>
    <div class="ar-pause">
      <h1 class="ttl">⚡ Arène Néon</h1>
      <p>Cliquez pour jouer · <span class="goal">premier à <b class="fl"></b> éliminations</span></p>
      <p><kbd>ZQSD</kbd>/<kbd>WASD</kbd> bouger · <kbd>Espace</kbd> sauter · <kbd>Maj</kbd> sprint · <kbd>C</kbd> accroupi · <kbd>Clic</kbd> tirer · <kbd>Clic droit</kbd> viser<br>
      <kbd>R</kbd> recharger · <kbd>1</kbd>–<kbd>5</kbd>/molette armes · <kbd>Tab</kbd> scores · <kbd>Échap</kbd> pause</p>
      <label>Sensibilité <input type="range" min="0.2" max="3" step="0.05" class="sens"><span class="sensv"></span></label>
      <label><input type="checkbox" class="q"> Haute qualité (lueurs néon, ombres)</label>
      <div style="display:flex;gap:10px;margin-top:14px"><button class="play" style="flex:1">▶ Jouer</button><button class="ghost quit">Quitter</button></div>
    </div>`;
  root.appendChild(h);
  const q = s => h.querySelector(s);
  Object.assign(hud, {
    el: h, cross: q('.ar-cross'), hitm: q('.ar-hitm'), vig: q('.ar-vig'), dir: q('.ar-dir i'), timer: q('.ar-timer'), lead: q('.ar-lead'), ping: q('.ar-ping'),
    feed: q('.ar-feed'), msg: q('.ar-msg'), pop: q('.ar-pop'), hp: q('.ar-hp'), hpb: q('.hpb'), arb: q('.arb'), wname: q('.ar-wname'), ammo: q('.ar-ammo'),
    slots: q('.ar-slots'), board: q('.ar-board'), cap: q('.ar-cap'), ab: q('.ar-ab'), agents: q('.ar-agents'), end: q('.ar-end'), pause: q('.ar-pause'), scope: q('.ar-scope'), reload: q('.ar-reload'),
  });
  const sl = q('.sens'), sv = q('.sensv');
  sl.value = sens; sv.textContent = sens.toFixed(2);
  sl.oninput = () => { sens = +sl.value; sv.textContent = sens.toFixed(2); localStorage.setItem('ar-sens', sens); };
  const qc = q('.q'); qc.checked = quality === 'high';
  qc.onchange = () => {
    quality = qc.checked ? 'high' : 'low'; localStorage.setItem('ar-q', quality);
    renderer.shadowMap.enabled = quality === 'high'; renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'high' ? 2 : 1));
    scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    setupComposer();
  };
  q('.play').onclick = e => { e.stopPropagation(); lock(); };
  q('.quit').onclick = e => { e.stopPropagation(); api.leave(); };
  hud.pause.onclick = e => { if (e.target === hud.pause) lock(); };
}
function renderAgents() {
  const mine = S?.me?.agent;
  hud.agents.innerHTML = `<h2>🦸 Choisissez votre agent</h2><p style="color:#93a0c4;margin:0">Équipe <b style="color:${TEAMCOL[S.me.team]}">${TEAMNAME[S.me.team]}</b> · capacité sur la touche <kbd>E</kbd> · changeable pendant la préparation (touche <kbd>B</kbd>)</p>
    <div class="grid">${Object.entries(ST.agents).map(([k, a]) => `<button data-ag="${k}" class="${mine === k ? 'on' : ''}"><span class="ic">${a.icon}</span><b style="color:${a.color}">${a.name}</b><small><b>${a.ability}</b> (${a.cd} s) : ${a.desc}</small></button>`).join('')}</div>`;
  if (S?.eco && S.me) {
    const m = S.me, P = ST.prices, W = ST.weapons;
    hud.agents.insertAdjacentHTML('beforeend', `<h2 style="margin-top:16px">🛒 Armurerie — 💰 ${m.money} crédits</h2><p style="color:#93a0c4;margin:0">Victoire +3 000 · défaite +1 900 (et plus en cas de défaites d’affilée) · élimination +300. Les survivants gardent leurs armes.</p>
      <div class="grid">${['smg', 'shotgun', 'rifle', 'rocket', 'rail', 'armor'].map(k => { const own = k === 'armor' ? m.kevlar : m.owned?.includes(k); return `<button data-buy="${k}" class="${own ? 'on' : ''}" ${own || m.money < P[k] ? 'style="opacity:.55"' : ''}><span class="ic">${k === 'armor' ? '🦺' : ICON[k]}</span><b>${k === 'armor' ? 'Gilet (100)' : esc(W[k].name)}</b><small>${own ? '✔ Possédé' : `${P[k]} crédits`}</small></button>`; }).join('')}</div>`);
    hud.agents.querySelectorAll('[data-buy]').forEach(b => { b.onclick = () => { api.send({ type: 'buy', item: b.dataset.buy }); sfx('reload', 0.6); }; });
  }
  hud.agents.querySelectorAll('[data-ag]').forEach(b => { b.onclick = () => { api.send({ type: 'agent', agent: b.dataset.ag }); agentsOpen = false; hud.agents.classList.add('hide'); lock(); }; });
}
function lock() { audio(); actx.resume?.(); renderer.domElement.requestPointerLock?.(); }

function updateCrosshair(speedH) {
  const gap = 6 + (SPREAD[weapon] * 400) * (speedH > 1 ? 1.6 : 1) * (me.onGround ? 1 : 2.2) * (zoom ? 0.3 : 1) * (crouching ? 0.6 : 1) + recoil * 10;
  const [a, b, c, d] = hud.cross.children, L = weapon === 'shotgun' ? 6 : 9;
  Object.assign(a.style, { width: '2px', height: L + 'px', left: '-1px', top: -gap - L + 'px' });
  Object.assign(b.style, { width: '2px', height: L + 'px', left: '-1px', top: gap + 'px' });
  Object.assign(c.style, { width: L + 'px', height: '2px', top: '-1px', left: -gap - L + 'px' });
  Object.assign(d.style, { width: L + 'px', height: '2px', top: '-1px', left: gap + 'px' });
  hud.cross.style.opacity = me.alive && !(zoom && weapon === 'rail') ? 1 : 0;
}
function renderWeaponHud() {
  const w = ST.weapons[weapon];
  hud.wname.textContent = `${ICON[weapon]} ${w.name}`;
  hud.ammo.innerHTML = `${ammo[weapon]}<small> / ${w.mag}</small>`;
  hud.ammo.style.color = ammo[weapon] <= Math.ceil(w.mag / 5) ? '#f87171' : '#fff';
  const list = weapon === 'claw' ? ['claw'] : S?.eco ? (S.me?.owned || ['pistol']).slice().sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)) : ORDER.filter(k => k !== 'claw' && (k !== 'pistol' || ST.mode !== 'rounds'));
  hud.slots.innerHTML = list.map((k, i) => `<span class="${k === weapon ? 'on' : ''}">${i + 1} ${ICON[k]}</span>`).join('') + (ST.mode !== 'rounds' ? `<span>G 💣×${S?.me?.nades ?? 2}</span>` : '');
}
function feed(html, mine) {
  const d = document.createElement('div'); d.innerHTML = html; if (mine) d.className = 'mine';
  hud.feed.prepend(d);
  while (hud.feed.children.length > 6) hud.feed.lastChild.remove();
  setTimeout(() => d.remove(), 6000);
}
function pop(text, color = '#facc15') {
  hud.pop.textContent = text; hud.pop.style.color = color; hud.pop.style.opacity = 1;
  clearTimeout(pop.h); pop.h = setTimeout(() => { hud.pop.style.opacity = 0; }, 1600);
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nameOf = id => { const p = S?.players.find(q => q.id === id); return p ? `<b style="color:${pcolor(p)}">${esc(p.name)}</b>` : '?'; };
function scoreTable() {
  if (ST.mode === 'rounds') return [0, 1].map(t => `<h3 style="color:${TEAMCOL[t]};margin:6px 0">${TEAMNAME[t]} — ${S.score[t]}</h3><table><tr><th>Joueur</th><th>Agent</th><th>Élim.</th><th>Morts</th><th>Ping</th></tr>${S.players.filter(p => p.team === t).sort((a, b) => b.kills - a.kills).map(p =>
    `<tr class="${p.id === api.myId ? 'me' : ''}" style="${p.alive ? '' : 'opacity:.5'}"><td>${p.bot ? '🤖 ' : ''}${esc(p.name)}</td><td>${p.agent ? ST.agents[p.agent].icon : '—'}</td><td>${p.kills}</td><td>${p.deaths}</td><td>${Math.round(p.ping)}</td></tr>`).join('')}</table>`).join('');
  const rows = S.players.filter(p => !p.zt).sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
  return `<table><tr><th>#</th><th>Joueur</th><th>Élim.</th><th>Morts</th><th>Ping</th></tr>${rows.map((p, i) =>
    `<tr class="${p.id === api.myId ? 'me' : ''}"><td>${i + 1}</td><td><span class="dot" style="background:${p.color}"></span> ${esc(p.name)}</td><td>${p.kills}</td><td>${p.deaths}</td><td>${Math.round(p.ping)}</td></tr>`).join('')}</table>`;
}
// carte de rang en fin de match classé
function rankEnd(rk) {
  if (!rk) return '';
  if (rk.guest) return '<p style="color:#fbbf24">🏆 Connectez-vous pour gagner des points de classement.</p>';
  const r = rk.res, t = rk.tier, n = rk.next, pct = n ? Math.round((rk.rating - t.min) / (n.min - t.min) * 100) : 100;
  return `<div style="margin:8px auto 12px;max-width:420px;padding:12px 16px;border-radius:14px;background:#0b1224cc;border:1px solid ${t.color}66">
    <div style="font-size:22px;font-weight:800;color:${t.color}">${t.icon} ${t.name} · ${rk.rating}${r ? ` <span style="color:${r.delta >= 0 ? '#4ade80' : '#f87171'}">${r.delta >= 0 ? '+' : ''}${r.delta}</span>` : ''}</div>
    ${r ? `<div style="color:#93a0c4;font-size:13px">${r.place}ᵉ sur ${r.n}</div>` : '<div style="color:#93a0c4;font-size:13px">Arrivé en cours de match : non classé</div>'}
    <div style="height:8px;border-radius:4px;background:#1e293b;margin-top:8px;overflow:hidden"><i style="display:block;height:100%;width:${pct}%;background:${t.color}"></i></div>
    <div style="color:#93a0c4;font-size:12px;margin-top:4px">${n ? `${n.min - rk.rating} pts avant ${n.icon} ${n.name}` : 'Rang maximum !'} · ${rk.games} parties · ${rk.wins} victoires</div></div>`;
}
const fmt = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------------- Entrées ----------------
function bindInput() {
  const cv = renderer.domElement;
  on(cv, 'click', () => { if (!document.pointerLockElement) lock(); });
  on(document, 'pointerlockchange', () => {
    const locked = document.pointerLockElement === cv;
    hud.pause.classList.toggle('hide', locked || agentsOpen || endShown);
    if (!locked) { mouseDown = false; zoom = false; kickAcc = 0; for (const k in keys) keys[k] = false; }
  });
  on(document, 'mousemove', e => {
    if (document.pointerLockElement !== cv) return;
    const k = 0.0022 * sens * (zoom ? (weapon === 'rail' ? 0.3 : 0.65) : 1);
    me.yaw -= e.movementX * k; me.pitch = Math.max(-1.55, Math.min(1.55, me.pitch - e.movementY * k));
  });
  on(document, 'mousedown', e => {
    if (document.pointerLockElement !== cv) return;
    if (e.button === 0 && !me.alive) specIdx++;
    if (e.button === 0) { mouseDown = true; tryFire(performance.now()); }
    if (e.button === 2 && !reloadEnd) zoom = true;
  });
  on(document, 'mouseup', e => { if (e.button === 0) mouseDown = false; if (e.button === 2) zoom = false; });
  on(document, 'contextmenu', e => e.preventDefault());
  on(document, 'wheel', e => {
    if (document.pointerLockElement !== cv) return;
    const i = ORDER.indexOf(weapon); selectWeapon(ORDER[(i + (e.deltaY > 0 ? 1 : ORDER.length - 1)) % ORDER.length]);
  });
  on(document, 'keydown', e => {
    if (e.code === 'KeyB' && ST.mode === 'rounds' && S?.phase === 'buy') { agentsOpen = !agentsOpen; if (agentsOpen) { document.exitPointerLock?.(); renderAgents(); hud.pause.classList.add('hide'); } hud.agents.classList.toggle('hide', !agentsOpen); return; }
    if (e.code === 'Tab') { e.preventDefault(); hud.board.innerHTML = scoreTable(); hud.board.classList.remove('hide'); return; }
    if (document.pointerLockElement !== cv) return;
    keys[e.code] = true;
    if (e.code === 'KeyR') startReload();
    const dg = e.code.match(/^Digit([1-6])$/);
    if (dg && !(S?.amode === 'infect' && S?.me?.team === 1)) { const list = S?.eco ? (S.me?.owned || []).slice().sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)) : ['rifle', 'shotgun', 'rail', 'smg', 'rocket', 'pistol']; const w = list[+dg[1] - 1]; if (w) selectWeapon(w); else if (S?.eco) pop('Achetez d’autres armes pendant la préparation (touche B)', '#facc15'); }
    if (e.code === 'KeyE') api.send({ type: 'ability' });
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) jumpPressed = true; }
    if ((e.code === 'ControlLeft' || e.code === 'KeyC') && !e.repeat) slidePressed = true;
    if (e.code === 'KeyG') api.send({ type: 'nade' });
  });
  on(document, 'keyup', e => { keys[e.code] = false; if (e.code === 'Tab') hud.board.classList.add('hide'); });
  on(window, 'resize', () => {
    renderer.setSize(innerWidth, innerHeight); composer?.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  });
}

function updateModes(s) {
  // arme imposée (course aux armes, instagib)
  if (s.me && s.me.weapon !== weapon && (['gungame', 'instagib'].includes(s.amode) || (s.amode === 'infect' && (s.me.weapon === 'claw' || weapon === 'claw')))) selectWeapon(s.me.weapon, true);
  if (s.amode === 'infect' && s.me) { const inf = s.me.team === 1; hud.lead.innerHTML = `🧍 Survivants : <b>${s.survivors}</b> · 🧟 Infectés : <b>${s.players.length - s.survivors}</b> · vous êtes ${inf ? '<b style="color:#22c55e">INFECTÉ — attrapez-les !</b>' : '<b>SURVIVANT — tenez bon !</b>'}`; }
  // drapeaux
  if (s.flags && !flagMeshes.length) for (const f of s.flags) { const g = new THREE.Group(), col = new THREE.Color(TEAMCOL[f.team]).getHex(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), new THREE.MeshStandardMaterial({ color: 0xe5e7eb })); pole.position.y = 1.3; const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.04), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.8 })); cloth.position.set(0.47, 2.25, 0); g.add(pole, cloth); const base = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.06, 8, 40), new THREE.MeshBasicMaterial({ color: col })); base.rotation.x = Math.PI / 2; base.position.set(f.hx, 0.05, f.hz); scene.add(g, base); flagMeshes.push({ g, cloth }); }
  (s.flags || []).forEach((f, i) => { const m = flagMeshes[i]; if (!m) return; m.g.position.set(f.x, f.carrier ? 1.2 : 0, f.z); m.cloth.rotation.y = Math.sin(performance.now() / 300) * 0.3; });
  // colline
  if (s.hill) { if (!hillMesh) { hillMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.12, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.45, side: THREE.DoubleSide })); scene.add(hillMesh); } hillMesh.scale.set(s.hill.r, 30, s.hill.r); hillMesh.position.set(s.hill.x, 1.8, s.hill.z); hillMesh.material.color.set(s.hill.owner === api.myId ? 0x4ade80 : s.hill.owner === 'contest' ? 0xef4444 : s.hill.owner ? 0xf97316 : 0xfacc15); }
  // drones de série
  const dids = new Set(s.drones.map(d => d[0]));
  for (const [id, x, y, z] of s.drones) { let m = droneMeshes.get(id); if (!m) { m = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 1 })); scene.add(m); droneMeshes.set(id, m); } m.position.set(x, y, z); m.rotation.y += 0.1; }
  for (const [id, m] of droneMeshes) if (!dids.has(id)) { scene.remove(m); droneMeshes.delete(id); }
  // frappes orbitales (cibles)
  for (const m of orbMeshes) scene.remove(m); orbMeshes = [];
  for (const [x, z] of s.orbitals) { const m = new THREE.Mesh(new THREE.RingGeometry(8.5, 9, 48), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.1, z); scene.add(m); orbMeshes.push(m); }
  // en-tête selon le mode
  const mine = s.players.find(p => p.id === api.myId);
  if (['tdm', 'ctf'].includes(s.amode)) hud.lead.innerHTML = `<span style="color:${TEAMCOL[0]}">${TEAMNAME[0]} ${s.score[0]}</span> · <span style="color:${TEAMCOL[1]}">${s.score[1]} ${TEAMNAME[1]}</span> / ${s.amode === 'ctf' ? s.capLimit + ' 🚩' : s.fragLimit}${mine ? ` · vous êtes <b style="color:${TEAMCOL[mine.team]}">${TEAMNAME[mine.team]}</b>${mine.flag != null ? ' · 🚩 RAMENEZ LE DRAPEAU !' : ''}` : ''}`;
  if (s.amode === 'koth') { const lead = s.players.slice().sort((a, b) => b.hill - a.hill)[0]; hud.lead.innerHTML = `⛰️ ${esc(lead?.name || '')} ${lead?.hill || 0}/${s.hillLimit}${mine && lead !== mine ? ` · vous ${mine.hill}` : ''}${s.hill.owner === api.myId ? ' · <b style="color:#4ade80">VOUS TENEZ LA COLLINE</b>' : ''}`; }
  if (s.amode === 'gungame' && mine) { const lead = s.players.slice().sort((a, b) => b.gg - a.gg)[0]; hud.lead.innerHTML = `🔫 Arme ${mine.gg + 1}/${s.gungame.length} · 👑 ${esc(lead.name)} ${lead.gg + 1}/${s.gungame.length}`; }
  const rk = s.me?.ranked;
  if (rk) hud.lead.innerHTML += rk.guest ? ' · 🏆 connectez-vous pour être classé' : ` · <b style="color:${rk.tier.color}">${rk.tier.icon} ${rk.tier.name} ${rk.rating}</b>`;
  if (s.horde) { const H = s.horde; hud.timer.textContent = H.pauseIn ? `⏳ Vague ${H.n + 1} dans ${Math.ceil(H.pauseIn / 1000)} s` : `🧟 Vague ${H.n}`; hud.lead.innerHTML = `Zombies restants : <b>${H.left}</b> · 🔪 vos éliminations : <b>${mine?.kills || 0}</b>${H.best ? ` · record ${H.best}` : ''}`; return; }
  if (s.amode !== 'ffa') hud.timer.textContent = (s.phase === 'play' ? '⏱ ' : 'Prochain match ') + fmt(s.left) + ` · ${s.amodeName}`;
}
function updateRounds(s, prev) {
  const m = s.me; if (!m) return;
  if (s.eco && m.owned && !m.owned.includes(weapon)) selectWeapon(m.weapon, true);
  if (s.eco && prevOwned !== (m.owned || []).join()) { prevOwned = (m.owned || []).join(); if (m.owned.includes(m.weapon) && weapon !== m.weapon) selectWeapon(m.weapon, true); renderWeaponHud(); if (agentsOpen) renderAgents(); }
  const secs = Math.ceil(s.left / 1000);
  hud.timer.textContent = s.phase === 'buy' ? `⏳ Préparation ${secs}s` : s.phase === 'live' ? `⏱ ${fmt(s.left)}` : s.phase === 'post' ? 'Manche suivante…' : 'Fin';
  hud.lead.innerHTML = `<span style="color:${TEAMCOL[0]}">● ${s.score[0]}</span> — <span style="color:${TEAMCOL[1]}">${s.score[1]} ●</span> · Manche ${s.round} · premier à ${s.toWin}`;
  hud.ping.textContent = `${Math.round(rtt)} ms`;
  const alive = t => s.players.filter(p => p.team === t && p.alive).length;
  hud.cap.classList.toggle('hide', !ST.map.zone || s.phase !== 'live');
  if (ST.map.zone) { hud.cap.firstChild.innerHTML = `<span style="color:${TEAMCOL[0]}">${alive(0)} en vie</span> · ZONE · <span style="color:${TEAMCOL[1]}">${alive(1)} en vie</span>`; const b = hud.cap.querySelector('b'); b.style.width = `${(s.capture?.k || 0) * 100}%`; b.style.background = s.capture?.team != null ? TEAMCOL[s.capture.team] : '#fff'; }
  // capacité
  const A = m.agent && ST.agents[m.agent];
  hud.ab.classList.toggle('hide', !A);
  if (A) hud.ab.innerHTML = `<kbd>E</kbd>${A.icon}${m.abilityIn > 0 ? `<i>${Math.ceil(m.abilityIn / 1000)}</i>` : ''}`;
  // choix d'agent
  if (s.phase === 'buy' && !m.agent && !agentsOpen) { agentsOpen = true; document.exitPointerLock?.(); renderAgents(); hud.agents.classList.remove('hide'); hud.pause.classList.add('hide'); }
  if (s.phase !== 'buy' && agentsOpen) { agentsOpen = false; hud.agents.classList.add('hide'); if (!document.pointerLockElement) hud.pause.classList.remove('hide'); }
  // messages
  const spec = specTarget();
  if (s.phase === 'buy') hud.msg.innerHTML = `<div style="font-size:18px">Préparation : la manche commence dans ${secs} s</div><div style="font-size:14px;color:#cbd5e1">Touche <kbd>B</kbd> : ${s.eco ? `<b>acheter des armes</b> (💰 ${m.money} crédits) et changer d’agent` : 'changer d\'agent'}</div>`;
  else if (s.phase === 'post' && s.lastRound) hud.msg.innerHTML = `<div class="big" style="color:${s.lastRound.team != null ? TEAMCOL[s.lastRound.team] : '#fff'}">${s.lastRound.team != null ? `Manche pour les ${TEAMNAME[s.lastRound.team]}` : 'Manche nulle'}</div>${{ elimination: 'Équipe adverse éliminée', zone: 'Zone capturée', time: 'Temps écoulé' }[s.lastRound.why] || ''}`;
  else if (!me.alive && s.phase === 'live') hud.msg.innerHTML = `<div class="big">ÉLIMINÉ</div>${m.killer ? `par ${nameOf(m.killer)}<br>` : ''}${spec ? `👁 Vous regardez ${esc(spec.name)} (clic : changer)` : 'Attendez la prochaine manche'}`;
  else hud.msg.innerHTML = '';
  if (!hud.board.classList.contains('hide')) hud.board.innerHTML = scoreTable();
  if (s.over && !endShown) {
    endShown = true; document.exitPointerLock?.();
    const win = s.winnerTeam, mine = m.team === win;
    setTimeout(() => endScreen(root, api, { title: mine ? '🏆 VICTOIRE !' : '💀 DÉFAITE', sub: `${TEAMNAME[0]} ${s.score[0]} – ${s.score[1]} ${TEAMNAME[1]}`,
      rows: s.players.slice().sort((a, b) => b.kills - a.kills).map(p => ({ name: (p.bot ? '🤖 ' : '') + p.name, color: TEAMCOL[p.team], value: `${p.kills} / ${p.deaths}`, me: p.id === api.myId })), valueLabel: 'Élim. / morts' }), 1200);
  }
}

// =====================================================================
export default {
  mount(r, a) {
    api = a; ST = a.static; TH = THEMES[ST.theme] || THEMES.neon;
    boxes = []; staticBoxes = []; solidMeshes = []; padMeshes = []; pickupMeshes = {}; remotes.clear(); fx.length = 0; wallMeshes = new Map(); nadeMeshes = new Map(); zoneMesh = null; droneMeshes = new Map(); flagMeshes = []; hillMesh = null; orbMeshes = []; jumps = 1; slideT = 0;
    lastSpawnN = -1; lastCorrN = -1; S = null; endShown = false; agentsOpen = false; specIdx = 0; dashT = 0; skinDone = false; prevOwned = '';
    if (!document.getElementById('ar-css')) { const st = document.createElement('style'); st.id = 'ar-css'; st.textContent = CSS; document.head.appendChild(st); }
    root = document.createElement('div'); root.className = 'ar'; r.appendChild(root);
    clock = new THREE.Clock();
    buildHud();
    buildScene();
    bindInput();
    hud.el.querySelector('.fl').textContent = '?';
    hud.el.querySelector('.ttl').textContent = ST.map.title || (ST.mode === 'rounds' ? '🎯 Tactical Strike' : '⚡ Arène Néon');
    renderWeaponHud();
    loop();
  },

  update(s) {
    const prev = S; S = s;
    const now = performance.now();
    if (s.horde) hud.el.querySelector('.goal').textContent = 'survivez le plus de vagues possible · les morts reviennent à la vague suivante';
    else if (s.mode === 'rounds') hud.el.querySelector('.goal').textContent = `première équipe à ${s.toWin} manches · touche E : capacité`;
    else hud.el.querySelector('.fl').textContent = s.fragLimit;
    if (!skinDone) { skinDone = true; applySkin(s.players.find(p => p.id === api.myId)?.skin); }
    // joueurs distants
    const seen = new Set();
    for (const p of s.players) {
      if (p.id === api.myId) { me.alive = p.alive; continue; }
      seen.add(p.id);
      let rm = remotes.get(p.id);
      if (rm && rm.team !== p.team && (s.amode === 'infect')) { scene.remove(rm.g); rm = null; }
      if (!rm) { rm = makeRemote(p); remotes.set(p.id, rm); }
      if (!p.alive || !rm.alive) rm.buf = [];
      rm.alive = p.alive;
      rm.marker.visible = !!p.revealed && p.alive;
      if (rm.quad !== !!p.quad) { rm.quad = !!p.quad; const mt = rm.body.material; mt.emissive.set(p.quad ? 0xd946ef : rm.color); mt.emissiveIntensity = p.quad ? 1.1 : 0.15; }
      rm.buf.push({ t: now, x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch }); rm.g.scale.y = rm.zs * (p.crouch ? 0.72 : 1);
      if (rm.buf.length > 30) rm.buf.shift();
    }
    for (const [id, rm] of remotes) if (!seen.has(id)) { scene.remove(rm.g); remotes.delete(id); }
    // moi
    const m = s.me;
    if (m) {
      if (m.spawnN !== lastSpawnN) {
        lastSpawnN = m.spawnN;
        me.pos.set(m.x, m.y, m.z); me.vel.set(0, 0, 0); me.yaw = m.yaw; me.pitch = 0;
        ammo = { ...m.ammo }; reloadEnd = 0; renderWeaponHud();
      } else if (m.corrN !== lastCorrN && lastCorrN !== -1) { me.pos.set(m.x, m.y, m.z); me.vel.set(0, 0, 0); }
      lastCorrN = m.corrN;
      hud.hp.textContent = Math.max(0, m.hp);
      hud.hp.style.color = m.hp <= 30 ? '#f87171' : '#fff';
      hud.hpb.style.width = Math.max(0, m.hp) + '%';
      hud.arb.style.width = m.armor + '%';
      if (!me.alive && s.phase === 'play') {
        hud.msg.innerHTML = `<div class="big">ÉLIMINÉ</div>${m.killer && m.killer !== api.myId ? `par ${nameOf(m.killer)}<br>` : ''}${s.horde ? 'Retour à la prochaine vague si un allié survit' : `Réapparition dans ${Math.ceil(m.respawnIn / 1000)} s`}`;
      } else hud.msg.innerHTML = m.protected ? '<span style="color:#67e8f9">🛡 Protection d’apparition</span>' : '';
    }
    for (const [id, pm] of Object.entries(pickupMeshes)) pm.g.visible = s.pickups.includes(+id);
    // murs d'énergie
    const wids = new Set(s.walls.map(w => w.id));
    for (const w of s.walls) if (!wallMeshes.has(w.id)) { const m = boxMesh({ ...w, y: 0, wall: true }); scene.add(m); wallMeshes.set(w.id, m); sparks(new THREE.Vector3(w.x, 1, w.z), 0x60a5fa, 20, 5, 0.6); }
    for (const [id, m] of wallMeshes) if (!wids.has(id)) { scene.remove(m); wallMeshes.delete(id); }
    boxes = staticBoxes.concat(s.walls.map(w => ({ mn: [w.x - w.w / 2, 0, w.z - w.d / 2], mx: [w.x + w.w / 2, w.h, w.z + w.d / 2] })));
    // grenades
    const nids = new Set(s.nades.map(n => n[0]));
    for (const [id, x, y, z] of s.nades) { let m = nadeMeshes.get(id); if (!m) { m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3f6212, emissive: 0xef4444, emissiveIntensity: 0.4 })); m.position.set(x, y, z); m.userData.to = new THREE.Vector3(); scene.add(m); nadeMeshes.set(id, m); } m.userData.to.set(x, y, z); }
    for (const [id, m] of nadeMeshes) if (!nids.has(id)) { scene.remove(m); nadeMeshes.delete(id); }
    if (s.mode === 'rounds') return updateRounds(s, prev);
    // en-tête
    hud.timer.textContent = s.phase === 'play' ? '⏱ ' + fmt(s.left) : 'Prochain match ' + fmt(s.left);
    const lead = s.players.slice().sort((a, b) => b.kills - a.kills)[0];
    const mine = s.players.find(p => p.id === api.myId);
    hud.lead.innerHTML = lead ? `👑 ${esc(lead.name)} ${lead.kills}/${s.fragLimit}${mine && lead !== mine ? ` · vous ${mine.kills}` : ''}` : '';
    hud.ping.textContent = `${Math.round(rtt)} ms`;
    if (!hud.board.classList.contains('hide')) hud.board.innerHTML = scoreTable();
    updateModes(s);
    // fin de match
    if (s.phase === 'end') {
      hud.end.classList.remove('hide');
      const rows = s.players.filter(p => !p.zt).sort((a, b) => b.kills - a.kills);
      hud.end.innerHTML = `<h1>${s.horde ? `💀 Vague ${s.horde.n} atteinte` : `🏆 ${['tdm', 'ctf'].includes(s.amode) ? (s.winnerTeam != null ? `Les ${TEAMNAME[s.winnerTeam]} gagnent !` : 'Égalité !') : `${s.winner ? nameOf(s.winner) : '—'} gagne le match !`}`}</h1>
        <p style="color:#93a0c4">${s.mvp ? `⭐ MVP : <b>${nameOf(s.mvp)}</b> · ` : ''}Nouveau match dans ${Math.ceil(s.left / 1000)} s</p>${rankEnd(s.me?.ranked)}
        <table><tr><th>Joueur</th><th>Élim.</th><th>Morts</th><th>Précision</th><th>Têtes</th><th>Dégâts</th>${s.amode === 'ctf' ? '<th>🚩</th>' : s.amode === 'koth' ? '<th>⛰️</th>' : ''}</tr>${rows.map(p => `<tr class="${p.id === api.myId ? 'me' : ''}"><td><span class="dot" style="background:${pcolor(p)}"></span> ${p.bot ? '🤖 ' : ''}${esc(p.name)}${p.id === s.mvp ? ' ⭐' : ''}</td><td>${p.kills}</td><td>${p.deaths}</td><td>${p.acc} %</td><td>${p.heads}</td><td>${p.dmg}</td>${s.amode === 'ctf' ? `<td>${p.caps}</td>` : s.amode === 'koth' ? `<td>${p.hill}</td>` : ''}</tr>`).join('')}</table>`;
      hud.msg.innerHTML = '';
    } else if (prev?.phase === 'end' || !hud.end.classList.contains('hide')) hud.end.classList.add('hide');
  },

  event(e) {
    switch (e.type) {
      case 'shot': {
        if (e.by === api.myId) return;
        const r = remotes.get(e.by);
        const o = new THREE.Vector3(...e.o);
        if (r) { const side = new THREE.Vector3(Math.cos(r.g.rotation.y), 0, -Math.sin(r.g.rotation.y)); o.addScaledVector(side, 0.3).y -= 0.3; }
        for (const end of e.ends) { const v = new THREE.Vector3(end[0], end[1], end[2]); tracer(o, v, e.w); if (e.w === 'rocket') explosion(v); else if (!end[3]) sparks(v, 0xfde68a, 3); }
        const dist = o.distanceTo(camera.position);
        sfx(e.w, Math.max(0, 1 - dist / 70) * 0.7);
        break;
      }
      case 'hit':
        hud.hitm.style.color = e.kill ? '#f87171' : e.head ? '#facc15' : '#fff';
        hud.hitm.style.opacity = 1; hud.hitm.style.transform = `scale(${e.kill ? 1.5 : 1})`;
        clearTimeout(hud.hitm._h); hud.hitm._h = setTimeout(() => { hud.hitm.style.opacity = 0; }, 160);
        sfx(e.kill ? 'kill' : e.head ? 'head' : 'hit');
        break;
      case 'hurt': {
        hud.vig.style.opacity = Math.min(1, 0.4 + e.dmg / 60);
        clearTimeout(hud.vig._h); hud.vig._h = setTimeout(() => { hud.vig.style.opacity = 0; }, 250);
        const ang = Math.atan2(e.from[0] - me.pos.x, e.from[2] - me.pos.z);
        const rel = -(ang - Math.atan2(-Math.sin(me.yaw), -Math.cos(me.yaw)));
        hud.dir.style.transform = `rotate(${rel}rad)`; hud.dir.style.opacity = 1;
        clearTimeout(hud.dir._h); hud.dir._h = setTimeout(() => { hud.dir.style.opacity = 0; }, 700);
        shake = Math.max(shake, 0.06); sfx('hurt');
        break;
      }
      case 'kill': {
        const wIcon = (e.head ? '🎯 ' : '') + (ICON[e.weapon] || '');
        const mine = e.killer === api.myId || e.victim === api.myId;
        feed(e.killer ? `${nameOf(e.killer)} ${wIcon} ${nameOf(e.victim)}` : `${nameOf(e.victim)} ${ICON.fall}`, mine);
        const r = remotes.get(e.victim);
        const col = r ? r.color : '#ffffff';
        sparks(new THREE.Vector3(e.x, e.y + 1, e.z), new THREE.Color(col).getHex(), 30, 7, 1.0);
        if (e.victim === api.myId) { sfx('death'); zoom = false; mouseDown = false; }
        if (e.killer === api.myId && e.victim !== api.myId) {
          const streak = { 3: 'SÉRIE DE 3 !', 5: 'IMPARABLE !', 8: 'LÉGENDAIRE !', 12: 'DIVIN !' }[e.streak];
          pop(streak || `${e.head ? '🎯 TIR À LA TÊTE · ' : ''}Vous avez éliminé ${S?.players.find(p => p.id === e.victim)?.name || ''}`);
        }
        break;
      }
      case 'pickup':
        sfx('pickup'); pop({ health: '+50 ❤️ Santé', armor: '+50 🛡 Armure', quad: '💥 DÉGÂTS ×3 (15 s) !', mega: '💗 MÉGA-VIE : 150 PV + armure !' }[e.kind] || '', { health: '#4ade80', armor: '#60a5fa', quad: '#e879f9', mega: '#fb7185' }[e.kind]);
        break;
      case 'pong': rtt = rtt * 0.6 + (performance.now() - e.c) * 0.4; break;
      case 'info': feed(esc(e.text)); break;
      case 'matchStart': pop('⚔️ NOUVEAU MATCH !', '#22d3ee'); break;
      case 'matchEnd': zoom = false; break;
      case 'round': pop(`⚔️ MANCHE ${e.n}`, '#facc15'); sfx('pickup'); break;
      case 'live': pop('GO !', '#4ade80'); sfx('pad'); break;
      case 'roundEnd': sfx(e.team === S?.me?.team ? 'kill' : 'death', 0.8); break;
      case 'ability': {
        const p = S?.players.find(q => q.id === e.id);
        if (e.id === api.myId && e.agent === 'eclair') { dashT = 0.45; sfx('pad'); }
        if (e.agent === 'medic') sparks(new THREE.Vector3(e.x, e.y + 1, e.z), 0x4ade80, 30, 4, 0.8);
        if (e.agent === 'radar' && p && p.team === S.me?.team) pop('📡 Ennemis révélés !', '#c084fc');
        if (e.agent === 'grenade' || e.agent === 'rempart') sfx('reload', 0.6);
        break;
      }
      case 'healed': if (e.id === api.myId) { pop('+50 💉 Soin', '#4ade80'); sfx('pickup'); } break;
      case 'streak': { const T = { radar: ['📡 RADAR — ennemis visibles !', '#22d3ee'], drone: ['🛸 DRONE DE COMBAT !', '#a3e635'], orbital: ['☄️ FRAPPE ORBITALE !', '#ef4444'] }[e.kind]; if (e.id === api.myId) { pop(T[0], T[1]); sfx('kill'); } else feed(`${esc(e.name)} : ${T[0]}`); break; }
      case 'flag': { const t = { take: `🚩 ${esc(e.name)} a pris le drapeau !`, return: `🚩 ${esc(e.name)} a ramené son drapeau`, cap: `🏆 ${esc(e.name)} MARQUE pour les ${TEAMNAME[e.team]} !` }[e.kind]; pop(t.replace(/<[^>]+>/g, ''), TEAMCOL[e.team]); feed(t); sfx(e.kind === 'cap' ? 'kill' : 'pickup'); break; }
      case 'boom': { if (e.big) { const v = new THREE.Vector3(e.x, 0.5, e.z); explosion(v); sparks(v, 0xef4444, 60, 14, 1.2); } const v = new THREE.Vector3(e.x, e.y, e.z); sparks(v, 0xfb923c, 40, 10, 0.8); sparks(v, 0xfde047, 20, 6, 0.5); const d = v.distanceTo(camera.position); sfx('shotgun', Math.max(0, 1 - d / 50)); shake = Math.max(shake, Math.max(0, 0.25 - d / 120)); break; }
    }
  },

  unmount() {
    cancelAnimationFrame(raf);
    for (const [el, ev, fn, opt] of listeners) el.removeEventListener(ev, fn, opt);
    listeners.length = 0;
    if (document.pointerLockElement) document.exitPointerLock();
    renderer?.dispose(); composer = null;
    root?.remove();
  },
};
