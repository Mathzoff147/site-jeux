// =====================================================================
//  ZOMBIE SURVIVAL — affichage (navigateur)
//  6 cartes pré-rendues (ville, forêt, labo, base, ville en flammes,
//  zone zéro), éclairage dynamique, brouillard, 19 zombies + 6 boss
//  dessinés, effets de tir, boutique avec améliorations et bestiaire.
// =====================================================================
import { zsound as Z } from '../lib/zsound.js';
import * as ZL from '../lib/zlevel.js';
import { shell, endScreen, sfx, esc, css, Stage, Input, InputSender, Interp, Particles, Floaters, loop, D, hud, clamp } from '../lib/kit.js';
import * as KB from '../lib/keybind.js';

const ZCOL = {
  normal: ['#6b8f4e', '#3f5a2c'], rapide: ['#9fb84a', '#5d7024'], rampant: ['#7d6b4f', '#4a3d2a'], chien: ['#6b4f3a', '#3b2a1e'], brute: ['#4e6b3a', '#2a3b1f'],
  cracheur: ['#5fae6b', '#2f6b3a'], lanceur: ['#a8a29e', '#57534e'], kamikaze: ['#c2410c', '#7c2d12'], toxique: ['#84cc16', '#3f6212'], blinde: ['#64748b', '#334155'],
  hurleur: ['#be185d', '#701a3d'], soigneur: ['#34d399', '#065f46'], spectre: ['#a5b4fc', '#4338ca'], glacial: ['#7dd3fc', '#0c4a6e'], electrique: ['#facc15', '#854d0e'],
  sauteur: ['#a3a33a', '#4d4d1a'], fouisseur: ['#8b6b4a', '#4a3520'], invocateur: ['#7e22ce', '#3b0764'], geant: ['#3f4f2f', '#1f2a17'],
  rats: ['#6b5e55', '#3a312b'], diviseur: ['#a3be5a', '#556b2f'], enrage: ['#dc2626', '#7f1d1d'], sangsue: ['#9f1239', '#4c0519'], ombre: ['#334155', '#020617'], bouclier: ['#71717a', '#3f3f46'], carbonise: ['#292524', '#0c0a09'],
  faucheur: ['#1e1b4b', '#020617'], yeti: ['#e0f2fe', '#7dd3fc'], leviathan: ['#0f766e', '#134e4a'],
  abomination: ['#7f1d1d', '#450a0a'], reine: ['#65a30d', '#365314'], necro: ['#6d28d9', '#1e1b4b'], mastodonte: ['#6b7280', '#1f2937'], brasier: ['#ea580c', '#7c2d12'], patient: ['#e7e5e4', '#78716c'],
};
const ZDESC = {
  normal: 'Lent mais nombreux.', rapide: 'Court très vite, fragile.', rampant: 'Petit et difficile à toucher.', chien: 'Arrive en meute de 3, extrêmement rapide.',
  brute: 'Énorme réserve de vie, frappe fort.', cracheur: 'Garde ses distances et crache de l’acide.', lanceur: 'Lance des os à distance.', kamikaze: 'Fonce sur vous et explose.',
  toxique: 'Laisse un nuage empoisonné en mourant.', blinde: 'Résiste aux balles (−55 %). Utilisez explosifs, feu, laser ou Tesla.', hurleur: 'Son cri accélère les zombies proches.',
  soigneur: 'Soigne les zombies autour de lui : tuez-le en premier !', spectre: 'Traverse les murs et les obstacles.', glacial: 'Ses coups vous ralentissent.',
  electrique: 'Détruit vite tourelles et barricades, électrocute en mourant.', sauteur: 'Bondit sur vous de loin.', fouisseur: 'Se déplace sous terre, invulnérable, et surgit près de vous.',
  invocateur: 'Fait apparaître des rampants.', geant: 'Colosse qui vous projette au loin.',
  rats: 'Nuée de 6 rats rapides et fragiles.', diviseur: 'Se divise en 3 rampants en mourant.', enrage: 'Plus il est blessé, plus il est rapide.', sangsue: 'Chaque morsure le soigne de 20 %.',
  ombre: 'Invisible tant qu’elle est loin de vous.', bouclier: 'Bouclier frontal (−85 %) : prenez-le à revers, au corps à corps, au feu ou aux explosifs.', carbonise: 'Insensible au feu, laisse une traînée de flammes.',
  faucheur: 'BOSS — Fonce sur vous puis libère une faux d’ombre, appelle des Ombres.', yeti: 'BOSS — Ondes de gel qui ralentissent, éclats de glace, bonds énormes.', leviathan: 'BOSS — Lance des ancres, pluie d’acide, appelle rats et diviseurs.',
  abomination: 'BOSS — Charge dévastatrice, onde de choc, appelle des coureurs.', reine: 'BOSS — Pluie d’acide en éventail, invoque des cracheurs, garde ses distances.',
  necro: 'BOSS — Se téléporte, se protège d’un bouclier, ressuscite des hordes et lance des orbes d’ombre.', mastodonte: 'BOSS — Blindé (−70 %), ondes de choc géantes, lance des rochers.',
  brasier: 'BOSS — Immunisé au feu, laisse une traînée de flammes, anneaux de feu.', patient: 'BOSS FINAL — Deux phases : à 50 % il devient enragé et combine tous les pouvoirs.',
};
const DROP = { soin: ['❤️', '#ef4444', 'Soin pour tous !'], munitions: ['📦', '#eab308', 'Munitions !'], rage: ['😡', '#f97316', 'RAGE ×2 !'], bombe: ['☢️', '#22c55e', 'BOMBE NUCLÉAIRE !'], argent: ['💰', '#facc15', 'Jackpot !'], gel: ['🧊', '#38bdf8', 'Zombies gelés !'], invincible: ['⭐', '#fde047', 'Invincibles !'], tirrapide: ['⚡', '#a78bfa', 'Tir rapide !'] };
const BCOL = ['#475569', '#57534e', '#52525b', '#4b5563', '#5b4a3a', '#3f4f5f'];
const CARCOL = ['#b91c1c', '#1d4ed8', '#e5e7eb', '#111827', '#15803d', '#a16207', '#6b21a8'];
const WLEN = { katana: 40, clouteuse: 28, doubleuzi: 22, acide: 32, railgun: 46, pistolet: 18, machette: 30, revolver: 22, smg: 24, pompe: 30, arbalete: 30, fusil: 34, pompeauto: 32, cryo: 32, sniper: 44, lanceflammes: 32, scie: 30, lancegrenades: 30, plasma: 34, tesla: 30, laser: 36, roquette: 40, minigun: 36 };
const WCOL = { katana: '#e5e7eb', railgun: '#0f172a', acide: '#4d7c0f', machette: '#d4d4d8', lanceflammes: '#b45309', laser: '#0891b2', lancegrenades: '#4d7c0f', minigun: '#52525b', cryo: '#0ea5e9', plasma: '#7c3aed', tesla: '#ca8a04', roquette: '#3f6212', arbalete: '#78350f', scie: '#9ca3af', revolver: '#a8a29e' };
const KEYS = () => [['KeyE', 'capacité'], ['KeyC', 'véhicule'], ['KeyB', 'boutique'], ['KeyR', 'recharger'], ['KeyG', 'grenade'], ['KeyV', 'molotov'], ['KeyX', 'mine'], ['KeyT', 'tourelle'],
  ['KeyF', 'barricade'], ['KeyH', 'soin'], ['ShiftLeft', 'sprint'], ['Space', 'saut'], ['KeyQ', 'accroupi']].map(([c, t]) => `<kbd>${esc(KB.kn(c))}</kbd> ${t}`).join(' · ') + ' · <kbd>1-9</kbd> armes · <kbd>⌨️</kbd> changer les touches';

css('zs-css', `
.zs-hud .tl { position:absolute; left:14px; top:62px; max-width:320px; } .zs-hud .tr { position:absolute; right:14px; top:62px; display:flex; flex-direction:column; gap:6px; align-items:flex-end; }
.zs-hud .bl { position:absolute; left:14px; bottom:14px; width:290px; } .zs-hud .br { position:absolute; right:14px; bottom:14px; text-align:right; }
.zs-wave { font-family:'Figtree'; font-size:26px; font-weight:700; } .zs-sub { color:#cbd5e1; font-size:14px; } .zs-chap { color:#fde68a; font-size:12px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; }
.zs-prog { height:5px; border-radius:3px; background:rgba(255,255,255,.12); overflow:hidden; margin:6px 0 4px; } .zs-prog b { display:block; height:100%; background:linear-gradient(90deg,#f59e0b,#ef4444); }
.zs-mod { margin-top:6px; padding:5px 9px; border-radius:8px; background:rgba(127,29,29,.6); border:1px solid #ef444466; font-size:12px; font-weight:700; }
.zs-bars .bar { height:14px; border-radius:7px; background:rgba(0,0,0,.6); overflow:hidden; margin-top:6px; border:1px solid rgba(255,255,255,.15); position:relative; }
.zs-bars .bar b { display:block; height:100%; transition:width .2s; } .zs-bars .bar span { position:absolute; inset:0; font-size:10px; font-weight:800; display:grid; place-items:center; text-shadow:0 1px 2px #000; }
.zs-money { font-size:24px; font-weight:800; color:#fde047; margin-bottom:4px; text-shadow:0 2px 6px #000; }
.zs-inv { display:flex; gap:8px; font-size:13px; font-weight:700; margin-top:6px; flex-wrap:wrap; } .zs-inv span { background:rgba(0,0,0,.5); padding:2px 6px; border-radius:6px; } .zs-inv span.z { opacity:.35; }
.zs-fx { display:flex; gap:6px; margin-top:6px; flex-wrap:wrap; font-size:12px; font-weight:800; } .zs-fx span { padding:2px 7px; border-radius:6px; }
.zs-ammo { font-family:'Figtree'; font-size:42px; font-weight:700; line-height:1; text-shadow:0 2px 8px #000; } .zs-ammo small { font-size:18px; opacity:.6; }
.zs-wname { font-weight:700; font-size:15px; color:#e2e8f0; } .zs-wname .st { color:#fde047; }
.zs-slots { display:flex; gap:4px; justify-content:flex-end; margin-top:8px; flex-wrap:wrap; max-width:380px; margin-left:auto; }
.zs-slots span { background:rgba(0,0,0,.6); border:1px solid rgba(255,255,255,.15); border-radius:8px; padding:3px 7px; font-size:12px; font-weight:700; }
.zs-slots span.on { border-color:#fde047; box-shadow:0 0 10px #fde04788; }
.zs-team { background:rgba(0,0,0,.55); border-radius:10px; padding:5px 10px; font-size:13px; display:flex; gap:8px; align-items:center; min-width:180px; }
.zs-team .hp { flex:1; height:6px; border-radius:3px; background:rgba(255,255,255,.15); overflow:hidden; } .zs-team .hp b { display:block; height:100%; background:#22c55e; }
.zs-center { position:absolute; left:50%; top:22%; transform:translateX(-50%); text-align:center; pointer-events:none; width:90%; }
.zs-center .big { font-family:'Figtree'; font-size:54px; font-weight:700; text-shadow:0 4px 20px #000; animation: zsin .5s; } .zs-center .small { font-size:20px; color:#e5e7eb; text-shadow:0 2px 8px #000; margin-top:4px; }
@keyframes zsin { from { transform:scale(1.6); opacity:0; } }
.zs-boss { position:absolute; left:50%; top:62px; transform:translateX(-50%); width:min(560px,60vw); text-align:center; font-weight:800; color:#fecaca; text-shadow:0 2px 4px #000; letter-spacing:.05em; }
.zs-boss .bar { height:16px; border-radius:8px; background:rgba(0,0,0,.6); overflow:hidden; border:1px solid #7f1d1d; margin-top:4px; position:relative; } .zs-boss .bar b { display:block; height:100%; transition:width .2s; }
.zs-build { display:flex; flex-wrap:wrap; gap:4px; margin-top:6px; } .zs-build .gk-btn { padding:4px 8px; font-size:12px; }
.zs-boss .bar i { position:absolute; left:50%; top:0; bottom:0; width:2px; background:#fff8; } .zs-boss.sh .bar { box-shadow:0 0 14px #a78bfa; border-color:#a78bfa; }
.zs-shop { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); width:min(980px,96vw); max-height:86vh; overflow:auto; background:rgba(12,14,20,.97); border:1px solid #3f3f46; border-radius:20px; padding:18px; pointer-events:auto; box-shadow:0 30px 80px #000c; }
.zs-shop h2 { margin:0; display:flex; justify-content:space-between; align-items:center; }
.zs-shop .tabs { display:flex; gap:6px; margin:12px 0; flex-wrap:wrap; }
.zs-shop .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(205px,1fr)); gap:10px; }
.zs-shop h3 { grid-column:1/-1; margin:8px 0 0; font-size:13px; color:#a1a1aa; text-transform:uppercase; letter-spacing:.08em; }
.zs-item { border:1px solid #3f3f46; background:#18181b; border-radius:14px; padding:12px; text-align:left; color:#fff; cursor:pointer; display:flex; flex-direction:column; gap:4px; transition: border-color .15s, transform .1s; font:inherit; }
.zs-item:hover { border-color:#fde047; transform:translateY(-2px); } .zs-item.no { opacity:.5; } .zs-item.own { border-color:#16a34a; } .zs-item.static { cursor:default; } .zs-item.static:hover { transform:none; border-color:#3f3f46; }
.zs-item .ic { font-size:26px; } .zs-item b { font-size:15px; } .zs-item small { color:#a1a1aa; font-size:12px; } .zs-item .pr { color:#fde047; font-weight:800; margin-top:auto; }
.zs-item .row { display:flex; gap:6px; margin-top:auto; } .zs-item .row button { flex:1; padding:6px 4px; font-size:12px; }
.zs-item .lv { color:#fde047; letter-spacing:2px; } .zs-sw { width:26px; height:26px; border-radius:50%; display:inline-block; border:2px solid #0008; }
.zs-stats { font-size:11px; color:#a1a1aa; }
.zs-ab { position:absolute; right:14px; bottom:150px; width:64px; height:64px; border-radius:16px; background:rgba(0,0,0,.65); border:2px solid #fde047; display:grid; place-items:center; font-size:30px; pointer-events:auto; cursor:pointer; overflow:hidden; }
.zs-ab .cd { position:absolute; left:0; right:0; bottom:0; background:rgba(0,0,0,.7); } .zs-ab b { position:absolute; inset:0; display:grid; place-items:center; font-size:18px; font-weight:800; } .zs-ab kbd { position:absolute; top:2px; left:4px; }
.zs-obj { position:absolute; left:50%; top:118px; transform:translateX(-50%); background:rgba(12,14,20,.85); border:2px solid #22c55e; border-radius:12px; padding:6px 14px; font-weight:700; text-align:center; min-width:300px; }
.zs-obj .pb { height:6px; background:rgba(255,255,255,.15); border-radius:3px; overflow:hidden; margin-top:4px; } .zs-obj .pb b { display:block; height:100%; background:#22c55e; }
.zs-pick { position:absolute; inset:0; background:rgba(0,0,0,.6); display:grid; place-items:center; pointer-events:auto; z-index:30; padding:16px; }
.zs-pick .box { background:rgba(12,14,20,.97); border:1px solid #3f3f46; border-radius:20px; padding:20px; width:min(980px,96vw); max-height:90vh; overflow:auto; }
.zs-pick .cls { display:grid; grid-template-columns:repeat(auto-fill,minmax(170px,1fr)); gap:10px; margin:12px 0; }
.zs-keys { position:absolute; left:50%; bottom:14px; transform:translateX(-50%); font-size:12px; color:#cbd5e1; background:rgba(0,0,0,.5); padding:6px 12px; border-radius:14px; max-width:min(760px, calc(100% - 640px)); text-align:center; line-height:1.9; }
.zs-near { position:absolute; left:50%; bottom:112px; transform:translateX(-50%); background:rgba(0,0,0,.6); color:#f4f4f5; padding:6px 12px; border-radius:10px; font-size:14px; font-weight:600; pointer-events:none; white-space:nowrap; } .zs-near:empty { display:none; }
.zs-mini { position:absolute; right:14px; bottom:130px; border-radius:10px; border:1px solid rgba(255,255,255,.2); background:rgba(0,0,0,.5); }
.zs-ready { pointer-events:auto; margin-top:10px; }
.zs-vig { position:absolute; inset:0; pointer-events:none; background:radial-gradient(ellipse at center, transparent 50%, rgba(200,0,0,.55)); opacity:0; transition:opacity .3s; }
.zs-frost { position:absolute; inset:0; pointer-events:none; box-shadow: inset 0 0 120px 30px rgba(125,211,252,.55); opacity:0; transition:opacity .3s; }
@media (max-width:1100px) { .zs-keys { display:none; } } @media (max-width:700px) { .zs-mini { display:none; } .zs-hud .bl { width:200px; } .zs-ammo { font-size:30px; } .zs-center .big { font-size:34px; } }
`);

// prédiction locale : votre perso bouge tout de suite, le serveur le recale en douceur
let pred = null, phist = [], rtt = 120, lastPing = 0;
let V3 = null; // vue 3D branchée par Zombie 3D (public/games/zombie3d.js), sinon rendu 2D
let api, ST, S, sh, stage, input, sender, stop, parts, floats, zint, pint, ui = {}, ground, decals, dctx, endShown = false, shopOpen = false, shopTab = 'armes', me, msgT = 0, msgHTML = '', effects = [];

// ---------------- Pré-rendu des cartes ----------------
const rnd = (a, b) => a + Math.random() * (b - a);
function noiseFill(g, x, y, w, h, base, amount, n) {
  g.fillStyle = base; g.fillRect(x, y, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * amount})`; g.fillRect(x + Math.random() * w, y + Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); }
}
function blob(g, x, y, r, color, n = 6) { g.fillStyle = color; for (let k = 0; k < n; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.3) * r * 0.5, y + Math.sin(k * 2.1) * r * 0.4, r * (0.25 + Math.random() * 0.3), 0, 7); g.fill(); } }
function groundBase(g, theme, W, H) {
  if (theme === 'forest') {
    noiseFill(g, 0, 0, W, H, '#25361d', 0.14, 70000);
    for (let k = 0; k < 70; k++) { const x = rnd(0, W), y = rnd(0, H), r = rnd(60, 180), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, Math.random() < 0.5 ? 'rgba(60,45,25,.35)' : 'rgba(40,70,30,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.strokeStyle = 'rgba(92,72,44,.75)'; g.lineWidth = 46; g.lineCap = 'round';
    for (const [x0, y0, x1, y1] of [[0, H / 2, W, H / 2 + 120], [W / 2, 0, W / 2 - 100, H]]) { g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 + (x1 - x0) * 0.3, y0 - 200, x0 + (x1 - x0) * 0.7, y1 + 200, x1, y1); g.stroke(); }
  } else if (theme === 'snow') {
    noiseFill(g, 0, 0, W, H, '#dbe4ec', 0.06, 60000);
    for (let k = 0; k < 80; k++) { const x = rnd(0, W), y = rnd(0, H), r = rnd(60, 200), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, Math.random() < 0.5 ? 'rgba(148,163,184,.25)' : 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.strokeStyle = 'rgba(120,130,150,.35)'; g.lineWidth = 40; g.lineCap = 'round';
    for (const [x0, y0, x1, y1] of [[0, H / 2, W, H / 2 + 120], [W / 2, 0, W / 2 - 100, H]]) { g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 + (x1 - x0) * 0.3, y0 - 200, x0 + (x1 - x0) * 0.7, y1 + 200, x1, y1); g.stroke(); }
  } else if (theme === 'port') {
    noiseFill(g, 0, 0, W, H, '#3d4248', 0.12, 70000);
    for (let x = 0; x < W; x += 130) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 3, H); }
    g.fillStyle = '#0c4a6e'; g.fillRect(0, 0, W, 60); g.fillStyle = 'rgba(125,211,252,.25)'; for (let x = 0; x < W; x += 40) g.fillRect(x, 20 + (x % 80 ? 8 : 0), 22, 3);
    g.fillStyle = '#facc15'; g.fillRect(0, 60, W, 8); g.fillStyle = '#111'; for (let x = 0; x < W; x += 40) g.fillRect(x, 60, 20, 8);
    for (let x = 80; x < W; x += 200) D.circle(g, x, 80, 9, '#27272a', '#000', 2);
  } else if (theme === 'lab' || theme === 'zero' || theme === 'hospital') {
    const z = theme === 'zero', hos = theme === 'hospital';
    noiseFill(g, 0, 0, W, H, z ? '#1c1f24' : hos ? '#b9c4bd' : '#8b939c', 0.08, 50000);
    g.strokeStyle = z ? 'rgba(0,0,0,.45)' : 'rgba(40,45,55,.35)'; g.lineWidth = 2;
    for (let x = 0; x <= W; x += 52) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y <= H; y += 52) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    for (let k = 0; k < 120; k++) { g.fillStyle = z ? `rgba(34,197,94,${rnd(0.03, 0.08)})` : `rgba(255,255,255,${rnd(0.03, 0.1)})`; g.fillRect(Math.floor(rnd(0, W / 52)) * 52, Math.floor(rnd(0, H / 52)) * 52, 52, 52); }
    if (z) for (let k = 0; k < 30; k++) blob(g, rnd(0, W), rnd(0, H), rnd(30, 90), 'rgba(74,222,128,.12)', 8);
    if (hos) { for (let k = 0; k < 40; k++) blob(g, rnd(0, W), rnd(0, H), rnd(20, 70), 'rgba(80,60,40,.18)', 8); g.fillStyle = 'rgba(20,184,166,.25)'; for (let y = 100; y < H; y += 450) g.fillRect(0, y, W, 10); }
  } else if (theme === 'military') {
    noiseFill(g, 0, 0, W, H, '#5a5540', 0.14, 70000);
    for (let k = 0; k < 50; k++) { const x = rnd(0, W), y = rnd(0, H), r = rnd(80, 220), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, Math.random() < 0.5 ? 'rgba(80,70,45,.5)' : 'rgba(110,105,80,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.fillStyle = '#4a4a48'; g.fillRect(0, H / 2 - 60, W, 120); g.fillRect(W / 2 - 60, 0, 120, H);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 4; g.setLineDash([40, 30]); g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); g.setLineDash([]);
  } else {
    const fire = theme === 'fire';
    noiseFill(g, 0, 0, W, H, fire ? '#2a2422' : '#2b2d31', 0.12, 60000);
    for (let x = 0; x < W; x += 420) for (let y = 0; y < H; y += 380) { g.fillStyle = fire ? '#45403c' : '#4a4b50'; g.fillRect(x + 50, y + 50, 320, 280); g.fillStyle = fire ? '#36302c' : '#3a3b40'; g.fillRect(x + 62, y + 62, 296, 256); }
    g.strokeStyle = fire ? 'rgba(250,204,21,.3)' : 'rgba(250,204,21,.55)'; g.lineWidth = 4; g.setLineDash([26, 22]);
    for (let x = 0; x <= W; x += 420) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y <= H; y += 380) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.setLineDash([]);
    g.fillStyle = 'rgba(255,255,255,.35)';
    for (let x = 420; x < W; x += 420) for (let y = 380; y < H; y += 380) for (let k = -3; k <= 3; k++) { g.fillRect(x - 70 + 4, y + k * 10 - 3, 16, 6); g.fillRect(x + k * 10 - 3, y - 70 + 4, 6, 16); }
    if (fire) for (let k = 0; k < 60; k++) blob(g, rnd(0, W), rnd(0, H), rnd(30, 80), 'rgba(0,0,0,.35)', 7);
  }
}
function drawObstacle(g, o, theme) {
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
  if (o.kind !== 'tree') { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(o.x + 10, o.y + 12, o.w, o.h); }
  switch (o.kind) {
    case 'twall': case 'iwall': noiseFill(g, o.x, o.y, o.w, o.h, theme === 'fire' ? '#3a2f2a' : '#57534e', 0.15, o.w * o.h / 30); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2); break;
    case 'building': {
      const c = theme === 'fire' ? ['#3f3a36', '#33302e', '#4a3f38'][o.hue % 3] : BCOL[o.hue];
      noiseFill(g, o.x, o.y, o.w, o.h, c, 0.15, o.w * o.h / 60);
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 6; g.strokeRect(o.x + 3, o.y + 3, o.w - 6, o.h - 6);
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; g.strokeRect(o.x + 10, o.y + 10, o.w - 20, o.h - 20);
      for (let k = 0; k < Math.floor(o.w * o.h / 9000); k++) { const ax = o.x + 20 + Math.random() * (o.w - 60), ay = o.y + 20 + Math.random() * (o.h - 50); g.fillStyle = '#9ca3af'; g.fillRect(ax, ay, 26, 20); g.fillStyle = '#6b7280'; g.beginPath(); g.arc(ax + 13, ay + 10, 7, 0, 7); g.fill(); }
      if (Math.random() < (theme === 'fire' ? 1 : 0.5)) { g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(o.x + o.w * Math.random(), o.y + o.h * Math.random(), 18 + Math.random() * 30, 0, 7); g.fill(); }
      break;
    }
    case 'car': {
      const c = o.burning ? '#292524' : CARCOL[o.hue], horiz = o.w > o.h;
      g.save(); g.translate(cx, cy); if (!horiz) g.rotate(Math.PI / 2);
      const L = Math.max(o.w, o.h), Wd = Math.min(o.w, o.h);
      D.rrect(g, -L / 2, -Wd / 2, L, Wd, 10, c); D.rrect(g, -L / 2 + 4, -Wd / 2 + 4, L - 8, Wd - 8, 8, null, 'rgba(0,0,0,.3)', 2);
      D.rrect(g, -L * 0.18, -Wd / 2 + 5, L * 0.42, Wd - 10, 6, 'rgba(15,23,42,.85)'); D.rrect(g, -L * 0.12, -Wd / 2 + 8, L * 0.28, Wd - 16, 4, c);
      if (!o.burning) { g.fillStyle = '#fef9c3'; g.fillRect(L / 2 - 5, -Wd / 2 + 5, 4, 8); g.fillRect(L / 2 - 5, Wd / 2 - 13, 4, 8); }
      g.restore(); break;
    }
    case 'crate': D.rrect(g, o.x, o.y, o.w, o.h, 3, '#92400e'); g.strokeStyle = '#78350f'; g.lineWidth = 3; g.strokeRect(o.x + 3, o.y + 3, o.w - 6, o.h - 6); g.beginPath(); g.moveTo(o.x + 3, o.y + 3); g.lineTo(o.x + o.w - 3, o.y + o.h - 3); g.stroke(); break;
    case 'barrel': D.circle(g, cx, cy, o.w / 2, theme === 'lab' || theme === 'zero' ? '#facc15' : '#3f6212', '#0008', 3); D.circle(g, cx, cy, o.w / 3, null, '#0005', 2); if (theme === 'lab' || theme === 'zero') D.text(g, '☢', cx, cy, { size: 18, color: '#000', stroke: false }); break;
    case 'tree': {
      const r = o.w * 0.85, dark = theme === 'forest' || theme === 'snow';
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(cx + 10, cy + 12, r, 0, 7); g.fill();
      const cols = dark ? (Math.random() < 0.3 ? ['#1a2e12', '#243d18', '#2f4f1f'] : ['#0f2a1a', '#14532d', '#166534']) : ['#14532d', '#166534', '#15803d'];
      for (const [k, c] of [[1, cols[0]], [0.82, cols[1]], [0.55, cols[2]]]) { g.fillStyle = c; g.beginPath(); g.arc(cx - (1 - k) * r * 0.3, cy - (1 - k) * r * 0.3, r * k, 0, 7); g.fill(); }
      if (theme === 'snow') for (let k = 0; k < 5; k++) blob(g, cx - r * 0.3 + rnd(-r, r) * 0.5, cy - r * 0.3 + rnd(-r, r) * 0.5, r * rnd(0.2, 0.4), 'rgba(248,250,252,.9)', 7);
      break;
    }
    case 'rock': g.fillStyle = '#57534e'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28, rr = o.w / 2 * rnd(0.8, 1.05); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(cx - 5, cy - 6, o.w / 4, 0, 7); g.fill(); break;
    case 'log': D.rrect(g, o.x, o.y, o.w, o.h, 12, '#5b3a1e', '#2d1a0b', 2); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); if (o.w > o.h) { g.moveTo(o.x + 10, o.y + o.h * k / 4); g.lineTo(o.x + o.w - 10, o.y + o.h * k / 4); } else { g.moveTo(o.x + o.w * k / 4, o.y + 10); g.lineTo(o.x + o.w * k / 4, o.y + o.h - 10); } g.stroke(); } break;
    case 'cabin': {
      noiseFill(g, o.x, o.y, o.w, o.h, ['#5b3a1e', '#4a3020', '#6b4a2a'][o.hue], 0.15, o.w * o.h / 80);
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; for (let y = o.y + 12; y < o.y + o.h; y += 12) { g.beginPath(); g.moveTo(o.x, y); g.lineTo(o.x + o.w, y); g.stroke(); }
      g.strokeStyle = '#2d1a0b'; g.lineWidth = 6; g.strokeRect(o.x + 3, o.y + 3, o.w - 6, o.h - 6); g.beginPath(); g.moveTo(o.x, cy); g.lineTo(o.x + o.w, cy); g.stroke();
      D.rrect(g, o.x + o.w * 0.7, o.y + 12, 18, 18, 2, '#44403c'); break;
    }
    case 'furn': {
      const wood = ['#7c4a22', '#5b3a1e', '#8b5a2b', '#6b4423'][o.hue % 4];
      if (o.p === 'shelf') { D.rrect(g, o.x, o.y, o.w, o.h, 2, wood, '#2a1a0d', 2); for (let k = 0; k < 8; k++) { g.fillStyle = ['#b91c1c', '#1d4ed8', '#ca8a04', '#15803d'][k % 4]; g.fillRect(o.x + 6 + k * 14, o.y + 4, 9, o.h - 8); } }
      else if (o.p === 'table') { D.shadow(g, o.x + o.w / 2 + 3, o.y + o.h / 2 + 4, o.w / 2, o.h / 2); D.rrect(g, o.x, o.y, o.w, o.h, 4, wood, '#2a1a0d', 2); D.circle(g, o.x + o.w * 0.3, o.y + o.h / 2, 5, '#e5e7eb', '#0005', 1); }
      else { const c = ['#7f1d1d', '#1e3a8a', '#365314', '#57534e'][o.hue % 4]; D.rrect(g, o.x, o.y, o.w, o.h, 6, c, '#0008', 2); D.rrect(g, o.x + o.w - 10, o.y + 2, 8, o.h - 4, 3, '#0003'); }
      break;
    }
    case 'bed': { D.rrect(g, o.x, o.y, o.w, o.h, 6, '#94a3b8', '#334155', 2); D.rrect(g, o.x + 4, o.y + 4, o.w - 8, o.h - 8, 5, '#f1f5f9'); D.rrect(g, o.x + 8, o.y + 6, o.w - 16, 20, 6, '#fff', '#cbd5e1', 1); if (Math.random() < 0.5) blob(g, cx, cy + 10, 14, 'rgba(127,29,29,.6)', 6); D.rrect(g, o.x + 4, o.y + 34, o.w - 8, o.h - 40, 4, Math.random() < 0.5 ? '#5eead4' : '#93c5fd'); break; }
    case 'container': {
      const c = ['#b91c1c', '#1d4ed8', '#15803d', '#c2410c', '#0f766e', '#a16207'][o.hue % 6], horiz = o.w > o.h;
      D.rrect(g, o.x, o.y, o.w, o.h, 3, c, '#0008', 3);
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2;
      if (horiz) for (let x = o.x + 8; x < o.x + o.w - 4; x += 8) { g.beginPath(); g.moveTo(x, o.y + 4); g.lineTo(x, o.y + o.h - 4); g.stroke(); }
      else for (let y = o.y + 8; y < o.y + o.h - 4; y += 8) { g.beginPath(); g.moveTo(o.x + 4, y); g.lineTo(o.x + o.w - 4, y); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(o.x + 3, o.y + 3, horiz ? o.w - 6 : 6, horiz ? 6 : o.h - 6);
      D.text(g, ['MAERX', 'ZCSC', 'EVERGRN', 'CMA'][o.hue % 4], cx, cy, { size: 13, color: 'rgba(255,255,255,.55)', stroke: false }); break;
    }
    case 'crane': { D.rrect(g, o.x, o.y, o.w, o.h, 4, '#facc15', '#713f12', 3); g.strokeStyle = '#713f12'; g.lineWidth = 3; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x + o.w, o.y + o.h); g.moveTo(o.x + o.w, o.y); g.lineTo(o.x, o.y + o.h); g.stroke(); D.rrect(g, cx - 4, o.y - 140, 8, 150, 2, '#eab308', '#713f12', 1); D.circle(g, cx, cy, 10, '#27272a'); break; }
    case 'wall': noiseFill(g, o.x, o.y, o.w, o.h, theme === 'zero' ? '#2a2f36' : theme === 'hospital' ? '#e7ebe7' : '#cbd5e1', 0.1, o.w * o.h / 40); g.strokeStyle = theme === 'zero' ? '#000' : '#64748b'; g.lineWidth = 2; g.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2); break;
    case 'labtable': D.rrect(g, o.x, o.y, o.w, o.h, 4, '#e5e7eb', '#475569', 2); for (let k = 0; k < 4; k++) D.circle(g, o.x + 14 + k * 26, o.y + o.h / 2, 6, ['#22d3ee', '#a3e635', '#f472b6', '#facc15'][k], '#0006', 1); break;
    case 'server': D.rrect(g, o.x, o.y, o.w, o.h, 3, '#111827', '#374151', 2); for (let y = o.y + 8; y < o.y + o.h - 6; y += 10) { g.fillStyle = '#1f2937'; g.fillRect(o.x + 5, y, o.w - 10, 6); g.fillStyle = Math.random() < 0.5 ? '#22c55e' : '#ef4444'; g.fillRect(o.x + o.w - 12, y + 2, 3, 2); } break;
    case 'tank':
      if (o.w > 80) { // char d'assaut
        D.rrect(g, o.x, o.y, o.w, o.h, 8, '#4d5a32', '#1a1f10', 3); g.fillStyle = '#2a2f1c'; g.fillRect(o.x, o.y, o.w, 12); g.fillRect(o.x, o.y + o.h - 12, o.w, 12);
        D.circle(g, cx - 6, cy, 20, '#5d6b3c', '#1a1f10', 3); D.rrect(g, cx + 6, cy - 5, 62, 10, 3, '#3d4728', '#1a1f10', 2);
      } else { D.circle(g, cx, cy, o.w / 2, 'rgba(56,189,248,.35)', '#94a3b8', 4); D.circle(g, cx, cy, o.w / 3.5, theme === 'zero' ? 'rgba(74,222,128,.6)' : 'rgba(125,211,252,.5)'); D.circle(g, cx - 5, cy - 5, 4, 'rgba(255,255,255,.6)'); }
      break;
    case 'bunker': noiseFill(g, o.x, o.y, o.w, o.h, '#6b6b5a', 0.12, o.w * o.h / 60); g.strokeStyle = '#3a3a30'; g.lineWidth = 8; g.strokeRect(o.x + 4, o.y + 4, o.w - 8, o.h - 8); g.fillStyle = '#1a1a14'; g.fillRect(cx - 30, o.y + 10, 60, 8); D.text(g, '★', cx, cy, { size: 30, color: 'rgba(255,255,255,.25)', stroke: false }); break;
    case 'sandbag': { const n = Math.max(o.w, o.h) / 26; for (let k = 0; k < n; k++) { const horiz = o.w > o.h; D.rrect(g, horiz ? o.x + k * 26 : o.x, horiz ? o.y : o.y + k * 26, horiz ? 28 : o.w, horiz ? o.h : 28, 9, k % 2 ? '#a8956b' : '#b8a57a', '#6b5b3a', 1.5); } break; }
    default: D.rrect(g, o.x, o.y, o.w, o.h, 4, '#555');
  }
}
// petits objets de décor vus de dessus
function drawProp(g, d, theme) {
  g.save(); g.translate(d.x, d.y); g.rotate(d.a || 0);
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(4, 5, 20, 12, 0, 0, 7); g.fill();
  switch (d.p) {
    case 'bench': D.rrect(g, -26, -9, 52, 18, 3, '#7c4a22', '#3b2412', 1.5); g.fillStyle = 'rgba(0,0,0,.3)'; for (let k = -18; k <= 18; k += 9) g.fillRect(k, -8, 1.5, 16); D.rrect(g, -26, -12, 52, 4, 2, '#27272a'); break;
    case 'hydrant': D.circle(g, 0, 0, 9, '#dc2626', '#7f1d1d', 2); D.circle(g, 0, 0, 4, '#fca5a5'); g.fillStyle = '#991b1b'; g.fillRect(-13, -3, 26, 6); break;
    case 'bin': D.rrect(g, -11, -11, 22, 22, 4, '#3f6212', '#1a2e05', 2); g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(-11, 0); g.lineTo(11, 0); g.stroke(); break;
    case 'cone': D.circle(g, 0, 0, 10, '#f97316', '#7c2d12', 1.5); D.circle(g, 0, 0, 6, null, '#fff', 2); D.circle(g, 0, 0, 2.5, '#fdba74'); break;
    case 'tire': D.circle(g, 0, 0, 13, '#18181b', '#000', 1); D.circle(g, 0, 0, 6, '#3f3f46'); break;
    case 'pallet': D.rrect(g, -20, -16, 40, 32, 2, '#a16207', '#713f12', 1.5); g.fillStyle = 'rgba(0,0,0,.35)'; for (let k = -12; k <= 12; k += 8) g.fillRect(-20, k, 40, 2.5); break;
    case 'chair': D.rrect(g, -9, -9, 18, 18, 3, theme === 'hospital' ? '#94a3b8' : '#1e3a8a', '#0f172a', 1.5); D.rrect(g, -9, -13, 18, 5, 2, '#334155'); break;
    case 'bush': for (let k = 0; k < 5; k++) D.circle(g, Math.cos(k * 1.3) * 9, Math.sin(k * 1.3) * 7, 10, theme === 'snow' ? (k % 2 ? '#e2e8f0' : '#cbd5e1') : (k % 2 ? '#2f5a24' : '#3f6b2a')); break;
    case 'stump': D.circle(g, 0, 0, 12, '#5b3a1e', '#2d1a0b', 2); for (let r = 3; r < 11; r += 3) D.circle(g, 0, 0, r, null, 'rgba(0,0,0,.25)', 1); break;
    case 'snowman': D.circle(g, 0, 0, 14, '#f8fafc', '#94a3b8', 1.5); D.circle(g, 0, 0, 8, '#fff', '#cbd5e1', 1); D.circle(g, 6, 0, 2, '#f97316'); break;
  }
  g.restore();
}
// escalier vu de dessus (marches qui s'éclaircissent en montant)
function drawStairs(g, st, a) {
  const n = 9;
  for (let k = 0; k < n; k++) { const y = st.y + st.h - (k + 1) * st.h / n, c = 70 + k * 12; g.fillStyle = `rgba(${c},${c - 6},${c - 14},${a})`; g.fillRect(st.x, y, st.w, st.h / n - 1.5); }
  g.strokeStyle = `rgba(20,16,12,${a})`; g.lineWidth = 3; g.strokeRect(st.x, st.y, st.w, st.h);
  g.fillStyle = `rgba(250,204,21,${0.7 * a})`; g.beginPath(); g.moveTo(st.x + st.w / 2, st.y + 8); g.lineTo(st.x + st.w / 2 - 9, st.y + 22); g.lineTo(st.x + st.w / 2 + 9, st.y + 22); g.fill();
}
// terrasses des bâtiments à étage (transparentes quand on est au rez-de-chaussée dessous)
const TWS = () => ST.map.towers || [];
export const VSIZE = { voiture: [88, 44], quad: [56, 36], pickup: [104, 50], camion: [128, 58] }, VNAME = { voiture: 'Voiture', quad: 'Quad', pickup: 'Pick-up', camion: 'Camion blindé' };
const hOf = p => ZL.heightOf(p.id === api.myId && pred ? pred : p, TWS());
function drawRoofs(g, t) {
  const mine = pred && ZL.heightOf(pred, TWS()) < 55 ? ZL.inTower(pred.x, pred.y, TWS()) : -1;
  TWS().forEach((tw, i) => {
    if (!visible(tw.x + tw.w / 2, tw.y + tw.h / 2, 300)) return;
    g.save(); g.globalAlpha = mine === i ? 0.16 : 1;
    D.shadow(g, tw.x + tw.w / 2 + 14, tw.y + tw.h / 2 + 18, tw.w * 0.55, tw.h * 0.55, 0.35);
    g.fillStyle = ['#6b6f76', '#7a6f63', '#5f6b75', '#6d6a60', '#71665c', '#5d646c'][tw.hue || 0]; g.fillRect(tw.x, tw.y, tw.w, tw.h);
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; for (let x = tw.x + 30; x < tw.x + tw.w; x += 30) { g.beginPath(); g.moveTo(x, tw.y); g.lineTo(x, tw.y + tw.h); g.stroke(); }
    g.strokeStyle = '#3f3a36'; g.lineWidth = 12; g.strokeRect(tw.x + 6, tw.y + 6, tw.w - 12, tw.h - 12);
    g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 2; g.strokeRect(tw.x + 12, tw.y + 12, tw.w - 24, tw.h - 24);
    D.rrect(g, tw.x + tw.w - 80, tw.y + tw.h - 70, 44, 34, 4, '#52525b', '#27272a', 2);
    drawStairs(g, tw.st, 1);
    g.restore();
  });
}
function drawDrops(g, t, up) {
  for (const d of S.drops) {
    if (!!d.h !== up) continue;
    const [ic, col] = DROP[d.kind] || ['❓', '#fff'], by = Math.sin(t * 4 + d.id) * 4;
    if (d.t < 5 && Math.sin(t * 20) > 0) continue;
    const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, 28); gr.addColorStop(0, col + 'aa'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.arc(d.x, d.y, 28, 0, 7); g.fill();
    D.text(g, ic, d.x, d.y + by, { size: 24, stroke: false });
  }
}
function drawSup(g, o, t, up) {
  for (const [, x, y, kind, cd, prog, lv] of S.sup || []) {
    if (!!lv !== up || !visible(x, y)) continue;
    const col = kind === 'ammo' ? '#f59e0b' : '#22c55e';
    D.circle(g, x, y, 30, cd ? 'rgba(39,39,42,.75)' : col + '33', cd ? '#52525b' : col, 3);
    D.text(g, kind === 'ammo' ? '🔫' : '➕', x, y, { size: 20, stroke: false });
    if (cd) D.text(g, cd + ' s', x, y + 42, { size: 11, color: '#a1a1aa' });
    else if (prog > 0) { g.strokeStyle = '#fde047'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 36, -Math.PI / 2, -Math.PI / 2 + prog / 1.5 * 6.283); g.stroke(); }
    else D.circle(g, x, y, 34 + Math.sin(t * 4) * 3, null, col + '88', 2);
  }
}
function renderGround() {
  const { W, H, map } = ST, theme = map.theme || 'city';
  ground = document.createElement('canvas'); ground.width = W; ground.height = H;
  const g = ground.getContext('2d');
  groundBase(g, theme, W, H);
  for (const d of map.decor) {
    switch (d.kind) {
      case 'prop': drawProp(g, d, theme); break;
      case 'floor': { const c = ['#6b4a2e', '#5b5f66', '#7a5a3a'][d.hue || 0]; noiseFill(g, d.x, d.y, d.w, d.h, c, 0.12, d.w * d.h / 80); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; for (let y = d.y + 16; y < d.y + d.h; y += 16) { g.beginPath(); g.moveTo(d.x, y); g.lineTo(d.x + d.w, y); g.stroke(); } for (let k = 0; k < 3; k++) blob(g, d.x + rnd(30, d.w - 30), d.y + rnd(30, d.h - 30), rnd(10, 22), 'rgba(90,10,10,.35)'); break; }
      case 'park': noiseFill(g, d.x, d.y, d.w, d.h, theme === 'fire' ? '#2a2a1c' : '#2f4a24', 0.15, 3000); g.strokeStyle = '#6b5b3e'; g.lineWidth = 10; g.beginPath(); g.moveTo(d.x, d.y + d.h / 2); g.quadraticCurveTo(d.x + d.w / 2, d.y, d.x + d.w, d.y + d.h / 2); g.stroke(); break;
      case 'lot': g.fillStyle = '#26282c'; g.fillRect(d.x, d.y, d.w, d.h); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; for (let x = d.x + 10; x < d.x + d.w; x += 44) { g.beginPath(); g.moveTo(x, d.y); g.lineTo(x, d.y + 60); g.moveTo(x, d.y + d.h); g.lineTo(x, d.y + d.h - 60); g.stroke(); } break;
      case 'crack': g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.beginPath(); { let x = d.x, y = d.y; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += Math.cos(d.a + k) * d.r * 0.5; y += Math.sin(d.a + k * 0.7) * d.r * 0.5; g.lineTo(x, y); } } g.stroke(); break;
      case 'puddle': case 'oil': { const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r); gr.addColorStop(0, d.kind === 'oil' ? 'rgba(10,10,10,.6)' : 'rgba(90,110,140,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(d.x, d.y, d.r * 1.4, d.r, d.a, 0, 7); g.fill(); break; }
      case 'blood': blob(g, d.x, d.y, d.r, 'rgba(90,10,10,.55)'); break;
      case 'goo': blob(g, d.x, d.y, d.r, theme === 'zero' ? 'rgba(74,222,128,.35)' : 'rgba(132,204,22,.35)'); break;
      case 'trash': case 'papers': g.fillStyle = d.kind === 'papers' ? 'rgba(255,255,255,.7)' : ['#78716c', '#a8a29e', '#57534e'][Math.floor(Math.random() * 3)]; for (let k = 0; k < 5; k++) g.fillRect(d.x + Math.random() * 30, d.y + Math.random() * 20, d.kind === 'papers' ? 9 : 6, d.kind === 'papers' ? 12 : 4); break;
      case 'stripes': g.save(); g.translate(d.x, d.y); g.rotate(d.a); for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#111' : '#eab308'; g.fillRect(-60 + k * 20, -10, 20, 20); } g.restore(); break;
      case 'vent': D.rrect(g, d.x - 22, d.y - 22, 44, 44, 4, '#475569', '#1e293b', 2); g.strokeStyle = '#1e293b'; for (let k = -15; k <= 15; k += 6) { g.beginPath(); g.moveTo(d.x - 18, d.y + k); g.lineTo(d.x + 18, d.y + k); g.stroke(); } break;
      case 'pond': { const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r); const sn = theme === 'snow'; gr.addColorStop(0, sn ? '#bae6fd' : '#0e3b4a'); gr.addColorStop(0.85, sn ? '#7dd3fc' : '#1d4f5e'); gr.addColorStop(1, sn ? '#e0f2fe' : '#3b5a2a'); g.fillStyle = gr; g.beginPath(); g.ellipse(d.x, d.y, d.r * 1.3, d.r, 0, 0, 7); g.fill(); for (let k = 0; k < 4; k++) D.circle(g, d.x + rnd(-d.r, d.r) * 0.8, d.y + rnd(-d.r, d.r) * 0.6, 7, theme === 'snow' ? 'rgba(255,255,255,.7)' : '#15803d'); break; }
      case 'grass': g.strokeStyle = Math.random() < 0.5 ? '#3f6b2a' : '#4d7c0f'; g.lineWidth = 2; for (let k = 0; k < 7; k++) { const x = d.x + rnd(-d.r, d.r); g.beginPath(); g.moveTo(x, d.y); g.lineTo(x + rnd(-4, 4), d.y - rnd(6, 14)); g.stroke(); } break;
      case 'mushroom': D.circle(g, d.x, d.y, 6, '#dc2626'); D.circle(g, d.x - 2, d.y - 2, 1.5, '#fff'); D.circle(g, d.x + 9, d.y + 5, 4, '#dc2626'); break;
      case 'flower': for (let k = 0; k < 4; k++) D.circle(g, d.x + rnd(-12, 12), d.y + rnd(-12, 12), 3, U8(['#f9a8d4', '#fde047', '#c4b5fd', '#fff'])); break;
      case 'bones': g.strokeStyle = '#e7e5e4'; g.lineWidth = 3; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { const a = rnd(0, 6.28); g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x + Math.cos(a) * 14, d.y + Math.sin(a) * 14); g.stroke(); } D.circle(g, d.x + 6, d.y - 6, 5, '#e7e5e4'); break;
      case 'helipad': D.circle(g, d.x, d.y, d.r, '#3f3f46', '#fde047', 6); D.text(g, 'H', d.x, d.y, { size: 110, color: 'rgba(253,224,71,.8)', stroke: false }); break;
      case 'tracks': g.save(); g.translate(d.x, d.y); g.rotate(d.a); g.fillStyle = 'rgba(0,0,0,.18)'; for (let k = -6; k < 6; k++) { g.fillRect(k * 18, -26, 10, 14); g.fillRect(k * 18, 12, 10, 14); } g.restore(); break;
      case 'crater': { const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(0.7, 'rgba(30,25,15,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); break; }
      case 'blaze': blob(g, d.x, d.y, d.r * 1.4, 'rgba(0,0,0,.5)', 8); break;
      case 'drift': blob(g, d.x, d.y, d.r * 1.3, 'rgba(255,255,255,.75)', 8); blob(g, d.x + 4, d.y + 5, d.r * 0.8, 'rgba(148,163,184,.25)', 7); break;
      case 'ice': { const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 1.6); gr.addColorStop(0, 'rgba(186,230,253,.8)'); gr.addColorStop(1, 'rgba(186,230,253,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(d.x, d.y, d.r * 1.6, d.r, d.a, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(d.x - d.r, d.y); g.lineTo(d.x + d.r * 0.6, d.y - 4); g.stroke(); break; }
      case 'rope': g.strokeStyle = '#a16207'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k < 3; k++) g.arc(d.x, d.y, 6 + k * 4, 0, 6.28); g.stroke(); break;
    }
  }
  for (const o of map.obs) drawObstacle(g, o, theme);
  for (const d of map.decor) if (d.kind === 'lamp') { g.fillStyle = '#1f2937'; g.beginPath(); g.arc(d.x, d.y, 7, 0, 7); g.fill(); g.fillStyle = '#fef3c7'; g.beginPath(); g.arc(d.x, d.y, 3, 0, 7); g.fill(); }
  decals = document.createElement('canvas'); decals.width = W / 2; decals.height = H / 2; dctx = decals.getContext('2d');
  for (const tw of map.towers || []) drawStairs(g, tw.st, 1);
  ST.fires = [...map.decor.filter(d => d.kind === 'blaze'), ...map.obs.filter(o => o.burning).map(o => ({ x: o.x + o.w / 2, y: o.y + o.h / 2, r: 26 }))];
  ST.flies = map.decor.filter(d => d.kind === 'firefly');
  ui.miniBg = null;
}
const U8 = a => a[Math.floor(Math.random() * a.length)];
function splat(x, y, r, color = 'rgba(110,10,10,.7)', n = 6) {
  if (!dctx) return;
  dctx.fillStyle = color;
  for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, d = Math.random() * r; dctx.beginPath(); dctx.arc((x + Math.cos(a) * d) / 2, (y + Math.sin(a) * d) / 2, (2 + Math.random() * r * 0.35) / 2, 0, 7); dctx.fill(); }
}
// les taches (sang, acide, brûlures) s'effacent peu à peu : la carte ne se remplit jamais
let fadeT = 0;
function fadeDecals(dt) {
  fadeT += dt; if (fadeT < 1 || !dctx) return; fadeT = 0;
  dctx.save(); dctx.globalCompositeOperation = 'destination-out'; dctx.fillStyle = 'rgba(0,0,0,.06)'; dctx.fillRect(0, 0, decals.width, decals.height); dctx.restore();
}
// qualité auto : si les images mettent trop longtemps, on allège les effets (et on remonte si ça va mieux)
let lowFx = false, ftAvg = 16, ftT = 0;
function autoQuality(dt) {
  ftAvg = ftAvg * 0.95 + Math.min(100, dt * 1000) * 0.05; ftT += dt; if (ftT < 2) return; ftT = 0;
  const lo = ftAvg > 24 ? true : ftAvg < 18 ? false : lowFx;
  if (lo !== lowFx) { lowFx = lo; parts.q = lo ? 0.4 : 1; parts.max = lo ? 500 : 1500; }
}
const posture = st => { const r = input?.raw || {}; return { ...st, sp: !!(r.ShiftLeft || r.ShiftRight), cr: !!r.KeyQ, j: !!r.Space }; };
const LOW = ZL.LOW; let lvMis = 0;
function predict(dt, now, players) {
  if (!me || !me.alive || me.down || me.car || !S.me?.spd) { pred = null; phist = []; return; }
  if (!pred) pred = { x: me.x, y: me.y, r: 16, lv: me.lv || 0, onSt: me.onSt ?? null, tw: me.tw ?? null };
  const st = shopOpen ? null : posture(V3 ? V3.input(pred) : input.state(pred.x, pred.y));
  if (st) {
    let mx = (st.r ? 1 : 0) - (st.l ? 1 : 0), my = (st.d ? 1 : 0) - (st.u ? 1 : 0); const L = st.mx != null ? 1 : Math.hypot(mx, my) || 1;
    if (st.mx != null) { mx = st.mx; my = st.my; }
    const air = (me.air || 0) > 0, mul = st.cr && !air ? 0.55 : st.sp && !st.f && !S.me.tired && (mx || my) ? 1.4 : 1;
    pred.x = clamp(pred.x + mx / L * S.me.spd * mul * dt, 16, ST.W - 16); pred.y = clamp(pred.y + my / L * S.me.spd * mul * dt, 16, ST.H - 16);
    if (!pred.lv && pred.onSt == null) {
      for (const o of ST.map.obs) if (ZL.blocks(o, 0) && !(air && LOW.has(o.kind))) pushOut(pred, o);
      for (const [, x, y, rr] of [...(S.xb || []).map(b => [0, b[1], b[2], 32]), ...(S.bx || []).map(b => [0, b[1], b[2], 34])]) { const dx = pred.x - x, dy = pred.y - y, d = Math.hypot(dx, dy) || 1; if (d < rr) { pred.x = x + dx / d * rr; pred.y = y + dy / d * rr; } }
    }
    ZL.stepLevel(pred, TWS());
  }
  phist.push({ t: now, x: pred.x, y: pred.y, lv: pred.lv, onSt: pred.onSt }); while (phist.length && phist[0].t < now - 1500) phist.shift();
  const i = players.findIndex(p => p.id === api.myId);
  if (i >= 0) players[i] = { ...players[i], x: pred.x, y: pred.y, a: st ? st.a : players[i].a };
}
// compare la position serveur avec la nôtre d'il y a un aller-retour, et corrige une partie de l'écart
function reconcile(s) {
  const sp = s.players.find(p => p.id === api.myId); if (!pred || !sp) return;
  const T = performance.now() - rtt - 20, h = phist.find(e => e.t >= T) || phist[phist.length - 1]; if (!h) return;
  const ex = sp.x - h.x, ey = sp.y - h.y;
  lvMis = (h.lv || 0) !== (sp.lv || 0) || (h.onSt ?? null) !== (sp.onSt ?? null) ? lvMis + 1 : 0; // étage différent du serveur plusieurs fois de suite : on se recale
  if (Math.hypot(ex, ey) > 110 || lvMis > 3) { Object.assign(pred, { x: sp.x, y: sp.y, lv: sp.lv || 0, onSt: sp.onSt ?? null, tw: sp.tw ?? null }); phist = []; lvMis = 0; return; } // recul, téléportation…
  const k = 0.18; pred.x += ex * k; pred.y += ey * k; for (const e of phist) { e.x += ex * k; e.y += ey * k; }
}
function pushOut(c, o) {
  const nx = clamp(c.x, o.x, o.x + o.w), ny = clamp(c.y, o.y, o.y + o.h), dx = c.x - nx, dy = c.y - ny, d = Math.hypot(dx, dy);
  if (d >= c.r) return;
  if (d === 0) { const l = c.x - o.x, r = o.x + o.w - c.x, t = c.y - o.y, b = o.y + o.h - c.y, m = Math.min(l, r, t, b); if (m === l) c.x = o.x - c.r; else if (m === r) c.x = o.x + o.w + c.r; else if (m === t) c.y = o.y - c.r; else c.y = o.y + o.h + c.r; return; }
  c.x = nx + dx / d * c.r; c.y = ny + dy / d * c.r;
}
// ne copie que la partie visible de la carte pré-rendue (au lieu des 2600×1800 px à chaque image)
function blitView(g, img) {
  const v = stage.view(), kx = img.width / ST.W, ky = img.height / ST.H;
  const x0 = clamp(Math.floor(v.x0) - 40, 0, ST.W), y0 = clamp(Math.floor(v.y0) - 40, 0, ST.H), x1 = clamp(Math.ceil(v.x1) + 40, 0, ST.W), y1 = clamp(Math.ceil(v.y1) + 40, 0, ST.H);
  if (x1 > x0 && y1 > y0) g.drawImage(img, x0 * kx, y0 * ky, (x1 - x0) * kx, (y1 - y0) * ky, x0, y0, x1 - x0, y1 - y0);
}
const visible = (x, y, m = 120) => { const z = stage.cam.zoom, hw = stage.w / 2 / z + m, hh = stage.h / 2 / z + m; return Math.abs(x - stage.cam.x) < hw && Math.abs(y - stage.cam.y) < hh; };

// ---------------- Armes (vue de dessus, canon vers +x) ----------------
const RECOIL = {}; // dernier tir de chaque joueur → recul + éclair au bout du canon
// pièce d'arme avec volume : dégradé (haut éclairé, bas sombre), liseré lumineux, contour
const shadeCache = new Map();
function shade(hex, f) { const k = hex + f; let v = shadeCache.get(k); if (v) return v; const c = hex.match(/\w\w/g)?.map(h => parseInt(h, 16)) || [80, 80, 80]; v = `rgb(${c.map(x => Math.round(clamp(f > 0 ? x + (255 - x) * f : x * (1 + f), 0, 255))).join(',')})`; shadeCache.set(k, v); return v; }
function gp(g, x, y, w, h, r, fill, hi = 'rgba(255,255,255,.22)') {
  if (fill[0] === '#' && fill.length === 7) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, shade(fill, 0.28)); gr.addColorStop(0.45, fill); gr.addColorStop(1, shade(fill, -0.45)); D.rrect(g, x, y, w, h, r, gr, 'rgba(0,0,0,.7)', 1); }
  else D.rrect(g, x, y, w, h, r, fill, 'rgba(0,0,0,.7)', 1);
  g.fillStyle = hi; g.fillRect(x + r * 0.6 + 0.5, y + 0.8, Math.max(0, w - r * 1.2 - 1), Math.max(0.8, h * 0.16));
}
const bolt = (g, x, y) => { D.circle(g, x, y, 0.9, '#d4d4d8'); };
function grip(g, x, col = '#1f2329', ang = 0.28, len = 8) { g.save(); g.translate(x, 2); g.rotate(ang); gp(g, -2, 0, 4.5, len, 1.4, col); g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 2; i < len - 1; i += 2) g.fillRect(-1.5, i, 3.5, 0.7); g.restore(); }
function guard(g, x) { g.strokeStyle = '#15171b'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x - 4, 3.2); g.quadraticCurveTo(x - 3.5, 7, x + 1, 6.5); g.stroke(); }
function stock(g, x, col, h = 6) { g.fillStyle = col; g.beginPath(); g.moveTo(x, -h / 2 + 0.5); g.lineTo(x - 10, -h / 2 - 0.5); g.lineTo(x - 11, h / 2 + 2); g.lineTo(x, h / 2); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 1; g.stroke(); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x - 9.5, -h / 2, 9, 1); }
function muzzle(g, x, h = 4.4) { gp(g, x, -h / 2, 3.2, h, 0.8, '#121418'); g.fillStyle = '#000'; g.fillRect(x + 2.6, -0.7, 0.8, 1.4); }
function rail(g, x, w) { g.fillStyle = '#16181c'; g.fillRect(x, -6.2, w, 1.6); g.fillStyle = '#3b4048'; for (let i = x + 1; i < x + w - 1; i += 2.2) g.fillRect(i, -6.2, 1, 1); }
function glowDot(g, x, y, r, col) { g.save(); g.globalCompositeOperation = 'lighter'; D.circle(g, x, y, r * 2.2, col.replace(/[\d.]+\)$/, '0.25)')); D.circle(g, x, y, r, col); g.restore(); }
function drawGun(g, w, L, t, k) {
  const M = '#2b2f36', M2 = '#4a515c', SIL = '#b4b9c2', WOOD = '#8a5428', WOOD2 = '#5e3618';
  g.save(); g.translate(-k * 3, 0); // recul
  let tip = 6 + L;
  switch (w) {
    case 'pistolet': grip(g, 11, '#2a2d33', 0.3, 7); guard(g, 15); gp(g, 8, -3.6, 16, 6.2, 1.8, M2); g.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < 4; i++) g.fillRect(9.5 + i * 1.6, -3, 0.8, 3.2); gp(g, 22, -2, 3.5, 4, 0.8, M); D.circle(g, 22.5, -4.2, 0.9, '#f8fafc'); tip = 26; break;
    case 'revolver': grip(g, 9, WOOD, 0.45, 8); guard(g, 14); gp(g, 8, -3.2, 8, 6, 2, '#5a5550'); D.circle(g, 15.5, 0, 5, SIL, 'rgba(0,0,0,.7)', 1); D.circle(g, 15.5, 0, 3.6, null, 'rgba(0,0,0,.25)', 1); for (let i = 0; i < 6; i++) D.circle(g, 15.5 + Math.cos(i * 1.047 + 0.5) * 2.8, Math.sin(i * 1.047 + 0.5) * 2.8, 0.9, '#3f3f46'); gp(g, 19.5, -2.4, 12, 3.8, 1.4, SIL); gp(g, 19.5, -4.2, 12, 1.8, 0.6, '#9aa0a8'); tip = 32; break;
    case 'smg': grip(g, 12, '#1f2329', 0.15, 8); gp(g, 15, 3, 3.6, 9, 1, '#3a3f47'); guard(g, 16); gp(g, 7, -4.2, 18, 8.4, 2, M); rail(g, 10, 10); gp(g, 24, -2.2, 7, 4.2, 1, M2); muzzle(g, 30, 5); g.strokeStyle = '#1a1c20'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(7, -2); g.lineTo(1, -2); g.lineTo(1, 3); g.lineTo(7, 3); g.stroke(); tip = 34; break;
    case 'pompe': stock(g, 7, WOOD2); grip(g, 9, WOOD2, 0.4, 6); guard(g, 13); gp(g, 6, -3.6, 13, 7, 2, M); gp(g, 17, -2.8, 22, 3.6, 1.4, M2); gp(g, 17, 0.6, 18, 2.4, 1, '#3a3f47'); gp(g, 21, -4.4, 10, 8.8, 2.5, WOOD); g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 4; i++) g.fillRect(22 + i * 2.2, -4.2, 0.9, 8.4); D.circle(g, 38, -2.6, 0.9, '#e5e7eb'); tip = 39; break;
    case 'pompeauto': stock(g, 7, '#2a2d33', 7); grip(g, 12, '#1f2329', 0.25, 7); gp(g, 7, -4.4, 20, 8.8, 2, M); D.circle(g, 17, 7.5, 5.4, '#3a3a40', 'rgba(0,0,0,.7)', 1); D.circle(g, 17, 7.5, 3.4, null, '#71717a', 1); D.circle(g, 17, 7.5, 1.3, '#a1a1aa'); rail(g, 9, 14); gp(g, 26, -2.6, 13, 5.2, 1.8, M2); g.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 4; i++) D.circle(g, 28 + i * 3, 0, 0.8, '#111'); muzzle(g, 38, 6); tip = 42; break;
    case 'fusil': stock(g, 6, '#2a2d33', 7); grip(g, 13, '#1f2329', 0.28, 8); guard(g, 17); gp(g, 6, -3.8, 22, 7.4, 2, M); g.save(); g.translate(19, 3.6); g.rotate(0.18); gp(g, -1.8, 0, 4.4, 8, 1.2, '#3a3f47'); g.restore(); rail(g, 9, 14); gp(g, 11, -8.4, 11, 3, 1.4, '#111827'); D.circle(g, 21.5, -7, 1.2, '#22d3ee'); gp(g, 27, -3, 10, 6, 1.6, '#3a3f47'); g.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 3; i++) g.fillRect(28.5 + i * 2.6, -2.2, 1.2, 4.4); gp(g, 36, -1.6, 4, 3.2, 0.8, M2); muzzle(g, 39.5, 4.6); tip = 43; break;
    case 'sniper': stock(g, 6, '#3d4a35', 8); grip(g, 12, '#2a3326', 0.35, 7); guard(g, 16); gp(g, 6, -3.8, 20, 7.6, 2, '#4a5a40'); gp(g, 25, -1.7, 25, 3.4, 1.2, M); gp(g, 9, -10, 18, 5.4, 2.6, '#14181f'); gp(g, 8, -10.6, 3, 6.6, 1.2, '#1f2937'); gp(g, 25, -10.6, 3, 6.6, 1.2, '#1f2937'); glowDot(g, 28.5, -7.3, 1.4, 'rgba(96,165,250,.9)'); g.strokeStyle = '#18181b'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(33, 1.6); g.lineTo(30, 8); g.moveTo(33, 1.6); g.lineTo(37, 8); g.stroke(); gp(g, 49, -3.2, 4.5, 6.4, 1, '#121418'); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(50, -3.2, 0.8, 6.4); g.fillRect(51.6, -3.2, 0.8, 6.4); tip = 54; break;
    case 'arbalete': stock(g, 7, WOOD2, 5); gp(g, 6, -3, 27, 6, 2, WOOD); grip(g, 12, WOOD2, 0.35, 6); g.strokeStyle = '#2a1a0c'; g.lineWidth = 3.4; g.beginPath(); g.arc(22, 0, 13, -1.25, 1.25); g.stroke(); g.strokeStyle = '#7c4a21'; g.lineWidth = 1.4; g.beginPath(); g.arc(22, 0, 13, -1.2, 1.2); g.stroke(); g.strokeStyle = '#e7e5e4'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(22 + Math.cos(-1.25) * 13, Math.sin(-1.25) * 13); g.lineTo(14 - k * 4, 0); g.lineTo(22 + Math.cos(1.25) * 13, Math.sin(1.25) * 13); g.stroke(); gp(g, 14, -1, 21, 2, 1, '#d6d3d1'); g.fillStyle = '#cbd5e1'; g.beginPath(); g.moveTo(35, -2.6); g.lineTo(39.5, 0); g.lineTo(35, 2.6); g.fill(); g.fillStyle = '#b91c1c'; g.fillRect(14, -1.8, 3, 3.6); tip = 40; break;
    case 'scie': { gp(g, 5, -6.5, 14, 13, 3.5, '#ea580c'); g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 3; i++) g.fillRect(7, -4 + i * 3, 9, 1); gp(g, 8, -9.5, 7, 3.4, 1.2, M); grip(g, 9, '#27272a', 0.2, 6); gp(g, 18, -3.8, 19, 7.6, 3.8, '#a7adb5'); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(20, -2.8, 15, 1); const o = (t * 60) % 4; g.fillStyle = '#3f3f46'; for (let x = 18 + o; x < 37; x += 4) { g.beginPath(); g.moveTo(x, -3.8); g.lineTo(x + 1.5, -5.8); g.lineTo(x + 3, -3.8); g.fill(); g.beginPath(); g.moveTo(x, 3.8); g.lineTo(x + 1.5, 5.8); g.lineTo(x + 3, 3.8); g.fill(); } tip = 37; break; }
    case 'lancegrenades': stock(g, 6, '#27272a', 6); grip(g, 10, '#1f2329', 0.3, 7); gp(g, 6, -4, 12, 8, 2, M); D.circle(g, 19.5, 0, 7.4, '#4d7c0f', 'rgba(0,0,0,.7)', 1); D.circle(g, 19.5, 0, 7.4, null, 'rgba(255,255,255,.15)', 1); for (let i = 0; i < 6; i++) { const a = i * 1.047 + t; D.circle(g, 19.5 + Math.cos(a) * 4.3, Math.sin(a) * 4.3, 1.5, '#1a2e05', '#84cc16', 0.6); } D.circle(g, 19.5, 0, 1.4, '#a3a3a3'); gp(g, 26, -4.4, 11, 8.8, 3, '#3f6212'); muzzle(g, 36.5, 9); tip = 40; break;
    case 'lanceflammes': { gp(g, -1, -7.5, 9, 15, 4.5, '#b45309'); g.fillStyle = '#fde68a'; g.fillRect(1, -1, 5, 2); grip(g, 13, '#27272a', 0.3, 7); gp(g, 8, -3.2, 10, 6.4, 2, M); gp(g, 17, -2.4, 15, 4.8, 2, M2); g.strokeStyle = '#18181b'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(4, 6.5); g.quadraticCurveTo(10, 10, 16, 3); g.stroke(); gp(g, 31, -3.6, 5, 7.2, 1.5, '#18181b'); const f = 0.6 + Math.sin(t * 30) * 0.25; g.save(); g.globalCompositeOperation = 'lighter'; D.circle(g, 38, 0, 3.4 * f + 1.6, `rgba(96,165,250,${0.8 * f})`); D.circle(g, 38.6, 0, 2 * f, 'rgba(253,224,71,.9)'); g.restore(); tip = 39; break; }
    case 'cryo': { stock(g, 6, '#cbd5e1', 6); grip(g, 12, '#334155', 0.3, 7); gp(g, 6, -4.2, 18, 8.4, 2.5, '#e5e7eb'); gp(g, 9, -9, 11, 4.6, 2, '#bae6fd'); g.fillStyle = 'rgba(14,165,233,.5)'; g.fillRect(10, -8.2, 9 * (0.6 + 0.4 * Math.sin(t * 2)), 2.8); gp(g, 23, -2.6, 12, 5.2, 2, M2); for (let i = 0; i < 3; i++) glowDot(g, 26 + i * 3.6, 0, 1.6, `rgba(125,211,252,${0.55 + 0.35 * Math.sin(t * 8 + i)})`); muzzle(g, 35, 5.4); tip = 38; break; }
    case 'plasma': { stock(g, 6, '#1e1b4b', 7); grip(g, 12, '#1e1b4b', 0.3, 7); gp(g, 6, -4.6, 22, 9.2, 3, '#3730a3'); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(9, 1.5, 15, 1); gp(g, 13, -8, 8, 3.4, 1.2, '#4c1d95'); glowDot(g, 17, -6.3, 1.1, 'rgba(216,180,254,.95)'); gp(g, 26, -6.5, 3.4, 4, 1, '#4c1d95'); gp(g, 26, 2.5, 3.4, 4, 1, '#4c1d95'); const q = 0.65 + Math.sin(t * 9) * 0.25; g.save(); g.globalCompositeOperation = 'lighter'; D.circle(g, 32, 0, 8 * q, `rgba(167,139,250,${0.45 * q})`); D.circle(g, 32, 0, 3.6, 'rgba(237,233,254,.95)'); g.restore(); tip = 36; break; }
    case 'tesla': { grip(g, 11, '#27272a', 0.3, 7); gp(g, 5, -4.4, 19, 8.8, 2.5, '#3f3f46'); for (let i = 0; i < 3; i++) { D.circle(g, 11 + i * 5, 0, 4.6, null, '#a16207', 2.4); D.circle(g, 11 + i * 5, 0, 4.6, null, '#facc15', 0.8); } gp(g, 24, -1.6, 6, 3.2, 1, M2); D.circle(g, 33, 0, 5.6, '#fde047', '#854d0e', 2); glowDot(g, 33, 0, 2.6, 'rgba(254,249,195,.95)');
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(253,224,71,.9)'; g.lineWidth = 1.2; g.beginPath(); for (let a = 0; a < 3; a++) { const an = t * 13 + a * 2.1; let x = 33, y = 0; g.moveTo(x, y); for (let j = 0; j < 3; j++) { x += Math.cos(an + j) * 3 + (Math.random() - 0.5) * 2; y += Math.sin(an + j) * 3 + (Math.random() - 0.5) * 2; g.lineTo(x, y); } } g.stroke(); g.restore(); tip = 38; break; }
    case 'laser': { stock(g, 6, '#cbd5e1', 6); grip(g, 13, '#475569', 0.3, 7); gp(g, 6, -4.2, 29, 8.4, 4, '#e2e8f0', 'rgba(255,255,255,.6)'); gp(g, 12, -7, 11, 3, 1.2, '#94a3b8'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(34,211,238,${0.7 + Math.sin(t * 12) * 0.25})`; g.fillRect(9, -1, 26, 2); g.fillStyle = 'rgba(34,211,238,.25)'; g.fillRect(9, -2.4, 26, 4.8); g.restore(); glowDot(g, 36.5, 0, 2.4, 'rgba(165,243,252,.95)'); tip = 39; break; }
    case 'roquette': gp(g, 2, -6.2, 40, 12.4, 5, '#4d7c0f'); g.fillStyle = 'rgba(0,0,0,.25)'; for (const x of [10, 30]) g.fillRect(x, -6, 1.6, 12); gp(g, 13, -10, 10, 4.4, 1.6, '#1a2e05'); glowDot(g, 21.5, -7.8, 0.9, 'rgba(248,113,113,.95)'); grip(g, 16, '#27272a', 0.15, 7); grip(g, 26, '#27272a', 0.15, 5); g.fillStyle = '#b91c1c'; g.beginPath(); g.moveTo(42, -5); g.quadraticCurveTo(50, -2, 51, 0); g.quadraticCurveTo(50, 2, 42, 5); g.fill(); g.fillStyle = '#fca5a5'; g.fillRect(43, -3.5, 3, 1); gp(g, 40, -6.8, 3, 13.6, 1, '#1a2e05'); gp(g, -1, -6.8, 3.4, 13.6, 1, '#1a2e05'); tip = 52; break;
    case 'minigun': { gp(g, 4, -7.5, 16, 15, 4, '#3f3f46'); g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 4; i++) g.fillRect(6, -5 + i * 3, 12, 1); gp(g, 7, 7, 7, 6, 1.5, '#78350f'); g.fillStyle = '#ca8a04'; for (let i = 0; i < 4; i++) g.fillRect(8 + i * 1.5, 12.5, 1, 2.4); grip(g, 12, '#1f2329', -0.1, 6); const sp = t * (k > 0 ? 40 : 6); for (let i = 0; i < 6; i++) { const yy = Math.sin(sp + i * 1.047) * 4.4, front = Math.cos(sp + i * 1.047) > 0; g.fillStyle = front ? '#8a8f98' : '#3f3f46'; g.fillRect(19, yy - 1, 23, 2); if (front) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(19, yy - 1, 23, 0.6); } } gp(g, 19, -6.5, 3, 13, 1, M); gp(g, 30, -6, 2.4, 12, 1, M); gp(g, 40, -6.5, 3, 13, 1, M); tip = 44; break; }
    case 'clouteuse': grip(g, 10, '#27272a', 0.25, 8); gp(g, 5, -5.2, 15, 10.4, 3, '#eab308'); g.fillStyle = '#18181b'; g.fillRect(6, -1, 13, 1.4); gp(g, 19, -3.2, 10, 6.4, 2, M2); D.circle(g, 13, -8, 4.2, '#a1a1aa', '#0008', 1); for (let i = 0; i < 5; i++) D.circle(g, 13 + Math.cos(i * 1.256 + t) * 2.6, -8 + Math.sin(i * 1.256 + t) * 2.6, 0.7, '#e5e7eb'); gp(g, 28, -2.2, 3.4, 4.4, 1, '#18181b'); g.fillStyle = '#d4d4d8'; g.fillRect(31, -0.5, 2.5, 1); tip = 34; break;
    case 'doubleuzi': for (const sd of [-1, 1]) { g.save(); g.translate(0, sd * 7); grip(g, 11, '#1f2329', 0.15, 6); gp(g, 7, -3.6, 15, 7.2, 1.8, M); rail(g, 9, 7); gp(g, 21, -1.9, 6, 3.8, 1, M2); muzzle(g, 26.5, 4); g.restore(); } tip = 30; break;
    case 'acide': { stock(g, 6, '#365314', 6); grip(g, 12, '#1a2e05', 0.3, 7); gp(g, 6, -4.6, 17, 9.2, 3, '#3f6212'); D.circle(g, 12, -9, 5.8, 'rgba(163,230,53,.88)', '#1a2e05', 1.5); D.circle(g, 12, -9, 5.8, null, 'rgba(255,255,255,.25)', 0.8); for (let i = 0; i < 3; i++) D.circle(g, 10.5 + i * 1.6, -9 + Math.sin(t * 5 + i * 2) * 2.2, 0.9 + i * 0.2, 'rgba(236,252,203,.85)'); gp(g, 22, -3.2, 12, 6.4, 2, '#365314'); g.strokeStyle = '#1a2e05'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(14, -4); g.lineTo(23, -2); g.stroke(); gp(g, 33, -4.2, 3.4, 8.4, 1, '#1a2e05'); glowDot(g, 37, 0, 1.4, 'rgba(163,230,53,.9)'); tip = 38; break; }
    case 'railgun': { stock(g, 5, '#0f172a', 7); grip(g, 10, '#0f172a', 0.3, 7); gp(g, 4, -5.2, 17, 10.4, 3, '#1e293b'); gp(g, 18, -6.4, 30, 3, 1, '#64748b'); gp(g, 18, 3.4, 30, 3, 1, '#64748b'); for (const x of [24, 34, 44]) gp(g, x, -7, 2.4, 14, 0.8, '#334155'); g.save(); g.globalCompositeOperation = 'lighter'; const q = 0.5 + Math.sin(t * 10) * 0.3; for (let i = 0; i < 6; i++) D.circle(g, 21 + i * 4.8, 0, 2.2, `rgba(56,189,248,${q})`); g.fillStyle = `rgba(56,189,248,${q * 0.35})`; g.fillRect(19, -2.4, 29, 4.8); g.restore(); gp(g, 8, -9.5, 10, 4.2, 2, '#334155'); glowDot(g, 15, -7.4, 0.9, 'rgba(56,189,248,.95)'); tip = 50; break; }
    default: gp(g, 6, -4, L, 8, 3, WCOL[w] || '#1f2937');
  }
  if (k > 0.01 && !['scie', 'lanceflammes', 'cryo', 'laser', 'railgun'].includes(w)) { // éclair de bouche
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(tip + 2, 0); g.globalAlpha = k;
    const c = w === 'plasma' ? '196,181,253' : w === 'tesla' ? '253,224,71' : '255,220,120';
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 12); gr.addColorStop(0, `rgba(255,255,240,1)`); gr.addColorStop(0.4, `rgba(${c},.8)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr;
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 4 : 10 + (i === 0 ? 6 : 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.75); } g.fill(); g.restore();
  }
  g.restore();
}

// ---------------- Personnages ----------------
function drawPlayer(g, p, t) {
  if (!p.alive || p.car) return;
  const jh = p.air ? Math.sin(Math.PI * (1 - p.air / 0.55)) : 0;
  D.shadow(g, p.x + 4 + jh * 10, p.y + 6 + jh * 14, 18 * (1 - jh * 0.3), 12 * (1 - jh * 0.3));
  if (p.inv) { const gr = g.createRadialGradient(p.x, p.y, 10, p.x, p.y, 34); gr.addColorStop(0, 'rgba(253,224,71,0)'); gr.addColorStop(1, `rgba(253,224,71,${0.4 + Math.sin(t * 12) * 0.2})`); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, 34, 0, 7); g.fill(); }
  g.save(); g.translate(p.x, p.y - jh * 6); if (jh || p.cr) g.scale(1 + jh * 0.25 - (p.cr ? 0.12 : 0), 1 + jh * 0.25 - (p.cr ? 0.12 : 0));
  if (p.down) { g.globalAlpha = 0.7; g.rotate(0.9); }
  g.rotate(p.a);
  const w = p.weapon, long = WLEN[w] || 24, wcol = WCOL[w] || '#1f2937';
  if (w === 'katana') { const sw = effects.find(e => e.kind === 'swing' && e.id === p.id); const off = sw ? (1 - sw.t / 0.2) * 2 - 1 : 0; g.save(); g.rotate(off * 1.3); D.rrect(g, 8, -2.5, 12, 5, 2, '#111827'); D.rrect(g, 19, -5, 3, 10, 1, '#ca8a04'); g.fillStyle = '#f1f5f9'; g.beginPath(); g.moveTo(22, -2.5); g.quadraticCurveTo(22 + long * 0.6, -4, 22 + long, -1); g.lineTo(22 + long - 6, 2.5); g.lineTo(22, 2.5); g.fill(); g.fillStyle = 'rgba(148,163,184,.8)'; g.fillRect(24, 0.5, long - 8, 1.2); g.restore(); }
  else if (w === 'machette') { const sw = effects.find(e => e.kind === 'swing' && e.id === p.id); const off = sw ? (1 - sw.t / 0.2) * 2 - 1 : 0; g.save(); g.rotate(off * 1.1); D.rrect(g, 10, -3, 6, 6, 2, '#451a03'); g.fillStyle = '#e4e4e7'; g.beginPath(); g.moveTo(16, -4); g.lineTo(16 + long, -2); g.lineTo(16 + long + 4, 2); g.lineTo(16, 4); g.fill(); g.restore(); }
  else drawGun(g, w, long, t, clamp(1 - (performance.now() - (RECOIL[p.id] || 0)) / 90, 0, 1));
  D.rrect(g, -12, -15, 20, 30, 10, p.color, 'rgba(0,0,0,.5)', 2);
  D.circle(g, 14, 9, 5, '#e2b08a', '#0006', 1);
  D.circle(g, -1, 0, 9.5, '#e2b08a', 'rgba(0,0,0,.4)', 1.5);
  D.circle(g, -3, 0, 8, '#3f2a1d');
  g.restore();
  if (p.rage) D.circle(g, p.x, p.y, 24, null, `rgba(249,115,22,${0.5 + Math.sin(t * 10) * 0.3})`, 3);
  if (p.rapid) D.circle(g, p.x, p.y, 27, null, `rgba(167,139,250,${0.5 + Math.sin(t * 14) * 0.3})`, 2);
  if (p.chill) D.circle(g, p.x, p.y, 21, 'rgba(125,211,252,.25)', '#7dd3fc', 2);
  D.text(g, (p.cls ? ST.classes[p.cls].icon + ' ' : '') + p.name, p.x, p.y - 32, { size: 12, color: p.id === api.myId ? '#fde047' : '#fff' });
  if (!p.down) D.bar(g, p.x - 20, p.y - 25, 40, 5, p.hp / p.maxHp, p.hp / p.maxHp > 0.4 ? '#22c55e' : '#ef4444');
  else {
    D.text(g, `🆘 ${p.downT}s`, p.x, p.y + 32, { size: 13, color: '#fca5a5' });
    if (p.revive > 0) { g.strokeStyle = '#4ade80'; g.lineWidth = 4; g.beginPath(); g.arc(p.x, p.y, 26, -Math.PI / 2, -Math.PI / 2 + p.revive / 3 * Math.PI * 2); g.stroke(); }
  }
}

// apparences des zombies de base : choisies d'après l'id (identiques pour tous les joueurs)
export const ZSKINS = [
  { name: 'Classique' },
  { name: 'Ouvrier', shirt: '#ea580c', pants: '#1e3a8a', hat: 'helmet', hatC: '#facc15' },
  { name: 'Policier', shirt: '#1e3a8a', pants: '#0f172a', hat: 'cap', hatC: '#0f172a' },
  { name: 'Infirmier', shirt: '#e2e8f0', pants: '#cbd5e1', extra: 'blood' },
  { name: 'Cuisinier', shirt: '#f5f5f4', pants: '#27272a', hat: 'toque', hatC: '#ffffff' },
  { name: 'Soldat', shirt: '#4d5a32', pants: '#3f4a28', hat: 'helmet', hatC: '#3f4a28' },
  { name: 'Punk', shirt: '#18181b', pants: '#334155', hat: 'mohawk', hatC: '#ec4899', skin: '#8fb06c' },
  { name: 'Employé', shirt: '#3f3f46', pants: '#18181b', extra: 'tie' },
  { name: 'Joggeur', shirt: '#dc2626', pants: '#111827', hat: 'band', hatC: '#ffffff' },
  { name: 'Pompier', shirt: '#92400e', pants: '#78350f', hat: 'helmet', hatC: '#b91c1c' },
  { name: 'Écolier', shirt: '#2563eb', pants: '#475569', hat: 'cap', hatC: '#dc2626', skin: '#86a466' },
  { name: 'Fermier', shirt: '#1d4ed8', pants: '#1e3a8a', hat: 'straw', hatC: '#d6b45a', skin: '#789857' },
  { name: 'Touriste', shirt: '#f472b6', pants: '#e7e5e4', hat: 'cap', hatC: '#facc15', skin: '#9ab872' },
  { name: 'Mineur', shirt: '#57534e', pants: '#292524', hat: 'helmet', hatC: '#fbbf24', extra: 'lamp' },
];
const SKIN_TYPES = new Set(['normal', 'rapide', 'brute']);
export const zskin = (type, id) => SKIN_TYPES.has(type) ? ZSKINS[(id * 7919 + 13) % ZSKINS.length] : null;
function drawHat(g, r, sk) {
  const hx = r * 0.1, hr = r * 0.62, c = sk.hatC;
  if (sk.extra === 'blood') { D.circle(g, -r * 0.3, r * 0.4, r * 0.28, '#991b1b'); D.circle(g, -r * 0.05, -r * 0.45, r * 0.18, '#b91c1c'); }
  if (sk.extra === 'tie') { g.fillStyle = '#b91c1c'; g.fillRect(-r * 0.6, -r * 0.08, r * 0.55, r * 0.16); }
  switch (sk.hat) {
    case 'helmet': D.circle(g, hx, 0, hr * 1.05, c, 'rgba(0,0,0,.45)', 1.5); if (sk.extra === 'lamp') D.circle(g, hx + hr * 0.8, 0, r * 0.16, '#fef9c3'); break;
    case 'cap': D.circle(g, hx - 1, 0, hr * 0.95, c, 'rgba(0,0,0,.4)', 1.5); g.fillStyle = c; g.fillRect(hx + hr * 0.5, -hr * 0.6, hr * 0.7, hr * 1.2); break;
    case 'toque': D.circle(g, hx - 1, 0, hr * 1.1, c, '#d4d4d8', 2); break;
    case 'mohawk': g.fillStyle = c; g.fillRect(hx - hr, -r * 0.1, hr * 2, r * 0.2); break;
    case 'band': g.strokeStyle = c; g.lineWidth = r * 0.14; g.beginPath(); g.arc(hx, 0, hr * 0.85, 0, 7); g.stroke(); break;
    case 'straw': D.circle(g, hx, 0, hr * 1.55, c, '#a16207', 1.5); D.circle(g, hx, 0, hr * 0.8, '#b8923a'); break;
  }
}
function zBody(g, r, c1, c2, t, id, armK = 1.3) {
  const arm = r * armK;
  for (const s of [-1, 1]) { g.strokeStyle = c2; g.lineWidth = r * 0.42; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, s * r * 0.6); g.lineTo(arm + Math.sin(t * 9 + id + s) * 3, s * r * 0.45); g.stroke(); D.circle(g, arm + Math.sin(t * 9 + id + s) * 3, s * r * 0.45, r * 0.24, c1); }
  D.rrect(g, -r * 0.75, -r, r * 1.3, r * 2, r * 0.6, c2, 'rgba(0,0,0,.45)', 2);
  D.circle(g, r * 0.1, 0, r * 0.62, c1, 'rgba(0,0,0,.4)', 1.5);
}
function eyes(g, r, col = '#ff2d2d') { for (const s of [-1, 1]) D.circle(g, r * 0.45, s * r * 0.22, Math.max(1.6, r * 0.1), col); }

function drawZombie(g, z, t) {
  const [id, x, y, type, hp, a, fl] = z;
  if (!visible(x, y)) return;
  const elite = fl & 64, hid = fl & 512, under = fl & 4, frozen = fl & 16, buff = fl & 32, shield = fl & 8, burn = fl & 1, charge = fl & 2, leap = fl & 256;
  const T = ST.ztypes[type] || { r: 16 }, r = T.r * (elite ? 1.15 : 1), [c1, c2] = ZCOL[type] || ZCOL.normal, boss = T.boss;
  if (under) { // fouisseur sous terre : monticule de terre
    g.fillStyle = '#4a3520'; g.beginPath(); g.ellipse(x, y, r * 1.1, r * 0.7, a, 0, 7); g.fill();
    if (Math.random() < 0.3) parts.burst(x, y, { n: 1, color: ['#6b4f2a', '#4a3520'], speed: 60, life: 0.4, size: 3, grav: 120 });
    return;
  }
  const wob = Math.sin(t * 7 + id) * 0.18;
  if (leap) D.shadow(g, x + 10, y + 16, r, r * 0.5, 0.2); else D.shadow(g, x + 4, y + 6, r * 1.1, r * 0.7);
  if (elite) { const gr = g.createRadialGradient(x, y, r * 0.6, x, y, r * 1.9); gr.addColorStop(0, 'rgba(250,204,21,0)'); gr.addColorStop(1, `rgba(250,204,21,${0.25 + Math.sin(t * 6 + id) * 0.12})`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 1.9, 0, 7); g.fill(); }
  if (buff) D.circle(g, x, y, r + 5, null, `rgba(244,63,94,${0.5 + Math.sin(t * 20) * 0.4})`, 2);
  if (boss) { const wx = x - Math.cos(a) * r * 0.95, wy = y - Math.sin(a) * r * 0.95; D.circle(g, wx, wy, 9 + Math.sin(t * 8) * 2, `rgba(250,204,21,${0.6 + Math.sin(t * 8) * 0.3})`, '#fff', 2); }
  if (boss) { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2); gr.addColorStop(0, c1 + '00'); gr.addColorStop(1, c1 + '55'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2, 0, 7); g.fill(); }
  g.save(); g.translate(x, y - (leap ? 10 : 0)); g.rotate(a + wob * 0.4);
  if (type === 'spectre') g.globalAlpha = 0.45 + Math.sin(t * 3 + id) * 0.15;
  if (type === 'ombre') g.globalAlpha = hid ? 0.07 + Math.sin(t * 5 + id) * 0.04 : 0.9;
  switch (type) {
    case 'rampant':
      g.fillStyle = c2; g.beginPath(); g.ellipse(-2, 0, r * 1.2, r * 0.8, 0, 0, 7); g.fill();
      for (const s of [-1, 1]) { g.strokeStyle = c1; g.lineWidth = 4; g.beginPath(); g.moveTo(0, s * 5); g.lineTo(r + 4, s * (r + Math.sin(t * 12 + id) * 4)); g.stroke(); }
      D.circle(g, r * 0.7, 0, r * 0.6, c1); eyes(g, r); break;
    case 'chien': {
      const run = Math.sin(t * 22 + id) * 4;
      g.fillStyle = c2; g.beginPath(); g.ellipse(-2, 0, r * 1.4, r * 0.65, 0, 0, 7); g.fill();
      g.strokeStyle = c2; g.lineWidth = 3.5; g.lineCap = 'round';
      for (const [lx, s] of [[r * 0.8, 1], [r * 0.8, -1], [-r, 1], [-r, -1]]) { g.beginPath(); g.moveTo(lx, s * r * 0.4); g.lineTo(lx + (s > 0 ? run : -run), s * r * 0.95); g.stroke(); }
      g.beginPath(); g.moveTo(-r * 1.3, 0); g.lineTo(-r * 2, Math.sin(t * 10 + id) * 5); g.stroke();
      g.fillStyle = c1; g.beginPath(); g.ellipse(r * 1.3, 0, r * 0.65, r * 0.45, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.fillRect(r * 1.6, -2, 5, 1.5); g.fillRect(r * 1.6, 1, 5, 1.5);
      for (const s of [-1, 1]) D.circle(g, r * 1.35, s * r * 0.22, 1.8, '#ff2d2d'); break;
    }
    case 'sauteur':
      for (const s of [-1, 1]) { g.strokeStyle = c2; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * 0.3, s * r * 0.5); g.lineTo(-r * 1.2, s * r * 1.2); g.lineTo(-r * 0.4, s * r * 1.5); g.stroke(); }
      zBody(g, r * 0.9, c1, c2, t, id, 1.6); eyes(g, r * 0.9, '#fde047'); break;
    case 'fouisseur':
      zBody(g, r, c1, c2, t, id, 1.1);
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.strokeStyle = '#e7e5e4'; g.lineWidth = 2; g.beginPath(); g.moveTo(r * 1.2, s * r * 0.45 + (k - 1) * 3); g.lineTo(r * 1.6, s * r * 0.5 + (k - 1) * 5); g.stroke(); }
      eyes(g, r, '#fbbf24'); break;
    case 'geant':
      zBody(g, r, c1, c2, t, id, 1.05);
      g.fillStyle = '#292524'; g.fillRect(-r * 0.55, -r * 0.75, r * 0.4, r * 1.5);
      for (const s of [-1, 1]) D.circle(g, r * 1.05, s * r * 0.45, r * 0.32, '#57534e', '#1c1917', 2);
      eyes(g, r); break;
    case 'abomination': case 'patient': {
      const p2 = type === 'patient' && S?.boss?.phase === 2;
      zBody(g, r, p2 ? '#fca5a5' : c1, p2 ? '#7f1d1d' : c2, t, id, 1.1);
      if (type === 'abomination') for (const s of [-1, 1]) { g.fillStyle = '#e5e7eb'; g.beginPath(); g.moveTo(r * 0.2, s * r * 0.4); g.lineTo(r * 0.5, s * r * 0.95); g.lineTo(r * 0.45, s * r * 0.35); g.fill(); }
      else { g.strokeStyle = '#a8a29e'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-r * 0.5, (k - 1.5) * r * 0.35); g.quadraticCurveTo(-r * 1.2, (k - 1.5) * r * 0.5 + Math.sin(t * 3 + k) * 6, -r * 1.5, (k - 1.5) * r * 0.7); g.stroke(); } D.rrect(g, -r * 0.4, -r * 0.6, r * 0.6, r * 1.2, 4, 'rgba(255,255,255,.4)'); }
      for (let k = 0; k < 5; k++) D.circle(g, -r * 0.3 + Math.cos(k * 2.3) * r * 0.4, Math.sin(k * 1.7) * r * 0.6, r * 0.12, p2 ? '#ef4444' : '#a3e635');
      eyes(g, r, p2 ? '#fde047' : '#ff2d2d'); break;
    }
    case 'reine': {
      const pulse = 1 + Math.sin(t * 4) * 0.05;
      g.fillStyle = c2; g.beginPath(); g.ellipse(-r * 0.4, 0, r * 1.25 * pulse, r * pulse, 0, 0, 7); g.fill();
      for (let k = 0; k < 7; k++) { const aa = k / 7 * 6.28; D.circle(g, -r * 0.4 + Math.cos(aa) * r * 0.8, Math.sin(aa) * r * 0.65, r * 0.22 * pulse, '#bef264', '#365314', 2); }
      D.circle(g, r * 0.6, 0, r * 0.5, c1, '#1a2e05', 2); D.circle(g, r * 0.9, 0, r * 0.2, '#365314');
      for (const s of [-1, 1]) D.circle(g, r * 0.7, s * r * 0.25, 3.5, '#fde047'); break;
    }
    case 'necro': {
      g.fillStyle = c2; g.beginPath(); g.moveTo(r * 0.6, 0); g.lineTo(-r, -r * 0.9); g.lineTo(-r * 0.8, r * 0.9); g.closePath(); g.fill();
      for (const s of [-1, 1]) { g.strokeStyle = c1; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, s * r * 0.5); g.lineTo(r * 0.9, s * r * 0.7); g.stroke(); }
      g.strokeStyle = '#a16207'; g.lineWidth = 4; g.beginPath(); g.moveTo(r * 0.9, r * 0.7); g.lineTo(r * 1.6, r * 0.9); g.stroke(); D.circle(g, r * 1.65, r * 0.9, 7, '#c084fc');
      D.circle(g, r * 0.15, 0, r * 0.45, '#e7e5e4', '#4c1d95', 2); for (const s of [-1, 1]) D.circle(g, r * 0.35, s * r * 0.16, 4, '#a855f7');
      g.restore(); g.save(); g.translate(x, y);
      for (let k = 0; k < 5; k++) { const aa = t * 1.5 + k / 5 * 6.28; D.text(g, '✦', Math.cos(aa) * r * 1.5, Math.sin(aa) * r * 1.5, { size: 14, color: '#c084fc', stroke: false }); }
      break;
    }
    case 'rats': {
      const run = Math.sin(t * 26 + id) * 2;
      g.fillStyle = c2; g.beginPath(); g.ellipse(0, 0, r * 1.3, r * 0.7, 0, 0, 7); g.fill(); D.circle(g, r * 1.1, 0, r * 0.55, c1);
      g.strokeStyle = '#d6a5a5'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-r * 1.2, 0); g.quadraticCurveTo(-r * 2, run * 2, -r * 2.6, -run); g.stroke();
      for (const s of [-1, 1]) D.circle(g, r * 1.3, s * r * 0.25, 1.3, '#ff2d2d'); break;
    }
    case 'diviseur':
      zBody(g, r, c1, c2, t, id, 1.2);
      g.strokeStyle = '#365314'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-r * 0.6, s * r * 0.15); g.lineTo(r * 0.6, s * r * 0.05); g.stroke(); }
      for (let k = 0; k < 3; k++) D.circle(g, -r * 0.3 + k * r * 0.25, Math.sin(t * 6 + k) * r * 0.3, r * 0.18, '#d9f99d', '#365314', 1);
      eyes(g, r, '#fde047'); break;
    case 'enrage': {
      const k = 1 - hp / 100;
      zBody(g, r, k > 0.5 ? '#f87171' : c1, c2, t * (1 + k * 2), id, 1.35);
      for (let i = 0; i < 3; i++) { g.strokeStyle = '#450a0a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r * 0.5, (i - 1) * r * 0.4); g.lineTo(r * 0.2, (i - 1) * r * 0.4 + 3); g.stroke(); }
      eyes(g, r, '#fde047'); break;
    }
    case 'sangsue':
      g.fillStyle = c2; g.beginPath(); g.ellipse(-r * 0.3, 0, r * 1.3, r * 0.8, 0, 0, 7); g.fill();
      for (let k = 0; k < 4; k++) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(-r * 0.3, 0, r * (0.3 + k * 0.25), -1.2, 1.2); g.stroke(); }
      D.circle(g, r * 0.7, 0, r * 0.55, c1, '#4c0519', 2); g.fillStyle = '#fecdd3'; for (let k = 0; k < 8; k++) { const aa = k / 8 * 6.28; g.fillRect(r * 0.7 + Math.cos(aa) * r * 0.3 - 1, Math.sin(aa) * r * 0.3 - 1, 2.5, 2.5); }
      D.circle(g, r * 0.7, 0, r * 0.2, '#1a0006'); break;
    case 'ombre':
      g.fillStyle = c2; g.beginPath(); for (let k = 0; k < 10; k++) { const aa = k / 10 * 6.28, rr = r * (1 + Math.sin(t * 8 + k * 2 + id) * 0.25); g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } g.fill();
      D.circle(g, r * 0.2, 0, r * 0.6, c1); eyes(g, r, '#a5f3fc'); break;
    case 'bouclier':
      zBody(g, r, c1, c2, t, id, 1.0);
      g.fillStyle = '#9ca3af'; g.beginPath(); g.arc(r * 0.4, 0, r * 1.35, -1.0, 1.0); g.lineTo(r * 0.4 + Math.cos(1) * r * 0.9, Math.sin(1) * r * 0.9); g.arc(r * 0.4, 0, r * 0.9, 1.0, -1.0, true); g.fill();
      g.strokeStyle = '#27272a'; g.lineWidth = 2.5; g.beginPath(); g.arc(r * 0.4, 0, r * 1.35, -1.0, 1.0); g.stroke();
      g.fillStyle = '#fde047'; g.fillRect(r * 1.55, -3, 3, 6); eyes(g, r, '#fb923c'); break;
    case 'carbonise':
      zBody(g, r, c1, c2, t, id, 1.3);
      for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(249,115,22,${0.5 + Math.sin(t * 6 + k) * 0.4})`; g.lineWidth = 1.5; g.beginPath(); const aa = k * 1.1; g.moveTo(Math.cos(aa) * r * 0.2, Math.sin(aa) * r * 0.2); g.lineTo(Math.cos(aa + 0.4) * r * 0.8, Math.sin(aa + 0.4) * r * 0.8); g.stroke(); }
      eyes(g, r, '#fb923c'); break;
    case 'faucheur': {
      g.fillStyle = c2; g.beginPath(); g.moveTo(r * 0.5, 0); g.lineTo(-r * 1.2, -r); for (let k = 0; k < 5; k++) g.lineTo(-r * (1.2 + (k % 2) * 0.35 + Math.sin(t * 6 + k) * 0.1), -r + k * r * 0.5); g.lineTo(-r * 1.2, r); g.closePath(); g.fill();
      D.circle(g, r * 0.2, 0, r * 0.5, '#0f0a1e', '#4338ca', 2); for (const s of [-1, 1]) D.circle(g, r * 0.4, s * r * 0.17, 4, '#67e8f9');
      g.strokeStyle = '#78350f'; g.lineWidth = 5; g.beginPath(); g.moveTo(-r * 0.4, r * 0.9); g.lineTo(r * 1.4, -r * 0.6); g.stroke();
      g.fillStyle = '#e5e7eb'; g.beginPath(); g.moveTo(r * 1.4, -r * 0.6); g.quadraticCurveTo(r * 1.9, r * 0.2, r * 1.1, r * 0.9); g.quadraticCurveTo(r * 1.5, r * 0.1, r * 1.25, -r * 0.45); g.fill(); break;
    }
    case 'yeti':
      zBody(g, r, c1, '#bae6fd', t, id, 1.15);
      for (let k = 0; k < 14; k++) { const aa = k / 14 * 6.28; g.strokeStyle = '#f8fafc'; g.lineWidth = 4; g.beginPath(); g.moveTo(Math.cos(aa) * r * 0.7, Math.sin(aa) * r * 0.9); g.lineTo(Math.cos(aa) * r * 1.05, Math.sin(aa) * r * 1.15); g.stroke(); }
      for (let k = 0; k < 4; k++) { g.fillStyle = '#7dd3fc'; g.beginPath(); const aa = -0.9 + k * 0.6; g.moveTo(-r * 0.3 + Math.cos(aa) * r * 0.5, Math.sin(aa) * r * 0.5); g.lineTo(-r * 0.9 + Math.cos(aa) * r * 0.2, Math.sin(aa) * r * 1.1); g.lineTo(-r * 0.2 + Math.cos(aa + 0.2) * r * 0.5, Math.sin(aa + 0.2) * r * 0.5); g.fill(); }
      eyes(g, r, '#0369a1'); break;
    case 'leviathan':
      for (let k = 0; k < 6; k++) { const aa = Math.PI + (k - 2.5) * 0.45; g.strokeStyle = k % 2 ? c1 : '#115e59'; g.lineWidth = r * 0.22; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * 0.3, 0); g.quadraticCurveTo(Math.cos(aa) * r * 1.3, Math.sin(aa) * r * 1.3 + Math.sin(t * 3 + k) * 12, Math.cos(aa + Math.sin(t * 2 + k) * 0.3) * r * 2, Math.sin(aa + Math.sin(t * 2 + k) * 0.3) * r * 2); g.stroke(); }
      g.fillStyle = c2; g.beginPath(); g.ellipse(0, 0, r * 1.05, r * 0.85, 0, 0, 7); g.fill();
      for (let k = 0; k < 9; k++) D.circle(g, Math.cos(k * 2.4) * r * 0.6, Math.sin(k * 1.9) * r * 0.55, r * 0.09, '#5eead4');
      g.fillStyle = '#042f2e'; g.beginPath(); g.ellipse(r * 0.7, 0, r * 0.25, r * 0.45, 0, 0, 7); g.fill();
      g.fillStyle = '#f0fdfa'; for (let k = 0; k < 6; k++) { g.beginPath(); const yy = (k - 2.5) * r * 0.14; g.moveTo(r * 0.55, yy); g.lineTo(r * 0.78, yy + 3); g.lineTo(r * 0.55, yy + 6); g.fill(); }
      for (const s of [-1, 1]) D.circle(g, r * 0.45, s * r * 0.55, 5, '#fde047'); break;
    case 'mastodonte':
      zBody(g, r, c1, c2, t, id, 1.0);
      for (let k = 0; k < 3; k++) D.rrect(g, -r * 0.7 + k * r * 0.35, -r * 0.85, r * 0.3, r * 1.7, 4, '#9ca3af', '#111827', 2);
      for (const s of [-1, 1]) { g.fillStyle = '#e7e5e4'; g.beginPath(); g.moveTo(r * 0.4, s * r * 0.3); g.lineTo(r * 1.1, s * r * 0.75); g.lineTo(r * 0.5, s * r * 0.5); g.fill(); }
      eyes(g, r, '#f97316'); break;
    case 'brasier':
      zBody(g, r, '#f97316', '#7c2d12', t, id, 1.1);
      for (let k = 0; k < 8; k++) D.circle(g, -r * 0.2 + Math.cos(k * 1.9 + t * 3) * r * 0.5, Math.sin(k * 2.3 + t * 2) * r * 0.6, r * 0.15, k % 2 ? '#fde047' : '#ef4444');
      eyes(g, r, '#fff7ae'); break;
    default: {
      const sk = zskin(type, id);
      zBody(g, r, sk?.skin || c1, sk?.shirt || c2, t, id, type === 'brute' ? 1.1 : type === 'rapide' ? 1.45 : 1.3);
      if (sk) drawHat(g, r, sk);
    }
      if (type === 'blinde') { g.fillStyle = '#94a3b8'; g.fillRect(r * 0.9, -r * 0.95, r * 0.3, r * 1.9); g.strokeStyle = '#1e293b'; g.lineWidth = 2; g.strokeRect(r * 0.9, -r * 0.95, r * 0.3, r * 1.9); D.circle(g, r * 0.1, 0, r * 0.62, '#475569', '#0f172a', 2); g.fillStyle = '#0f172a'; g.fillRect(r * 0.4, -r * 0.35, r * 0.2, r * 0.7); }
      if (type === 'kamikaze') { g.fillStyle = '#fbbf24'; g.fillRect(-r * 0.7, -r * 0.5, r * 0.5, r); D.circle(g, -r * 0.45, 0, 3, Math.sin(t * 20) > 0 ? '#ef4444' : '#7f1d1d'); }
      if (type === 'invocateur') { g.strokeStyle = `rgba(192,132,252,${0.5 + Math.sin(t * 5) * 0.3})`; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r * 1.5, 0, 7); g.stroke(); }
      if (type === 'cracheur' || type === 'toxique') D.circle(g, r * 0.55, 0, r * 0.28, '#a3e635');
      if (type === 'lanceur') { g.strokeStyle = '#f5f5f4'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(r * 1.1, -r * 0.6); g.lineTo(r * 1.6, -r * 1.1); g.stroke(); }
      if (type === 'hurleur') { D.circle(g, r * 0.6, 0, r * 0.25, '#1f0010'); for (let k = 1; k <= 2; k++) { g.strokeStyle = `rgba(244,114,182,${0.5 - ((t * 2 + k * 0.5) % 1) * 0.5})`; g.lineWidth = 2; g.beginPath(); g.arc(r * 0.6, 0, r * (0.5 + ((t * 2 + k * 0.5) % 1)), -0.8, 0.8); g.stroke(); } }
      if (type === 'soigneur') { g.fillStyle = '#fff'; g.fillRect(-r * 0.55, -r * 0.12, r * 0.6, r * 0.24); g.fillRect(-r * 0.37, -r * 0.3, r * 0.24, r * 0.6); g.strokeStyle = `rgba(52,211,153,${0.3 + Math.sin(t * 4) * 0.2})`; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 2.2, 0, 7); g.stroke(); }
      if (type === 'glacial') for (let k = 0; k < 4; k++) { g.fillStyle = '#e0f2fe'; g.beginPath(); const aa = k * 1.57 + 0.6; g.moveTo(Math.cos(aa) * r * 0.6, Math.sin(aa) * r * 0.6); g.lineTo(Math.cos(aa) * r * 1.2, Math.sin(aa) * r * 1.2); g.lineTo(Math.cos(aa + 0.3) * r * 0.6, Math.sin(aa + 0.3) * r * 0.6); g.fill(); }
      if (type === 'electrique' && Math.random() < 0.4) { g.strokeStyle = '#fef08a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); for (let k = 0; k < 4; k++) g.lineTo(rnd(-r * 1.4, r * 1.4), rnd(-r * 1.4, r * 1.4)); g.stroke(); }
      eyes(g, r, type === 'invocateur' ? '#e9d5ff' : type === 'spectre' ? '#e0e7ff' : type === 'glacial' ? '#e0f2fe' : type === 'electrique' ? '#fff' : '#ff2d2d');
  }
  g.restore();
  g.globalAlpha = 1;
  if (elite) D.text(g, '👑', x, y - r - (hp < 100 ? 20 : 10), { size: 12, stroke: false });
  if (frozen) { D.circle(g, x, y, r + 3, 'rgba(186,230,253,.45)', '#e0f2fe', 2); }
  if (shield) D.circle(g, x, y, r + 12, `rgba(167,139,250,.18)`, `rgba(196,181,253,${0.6 + Math.sin(t * 15) * 0.3})`, 3);
  if (type === 'toxique' && Math.random() < 0.15) parts.burst(x, y, { n: 1, color: 'rgba(163,230,53,.5)', speed: 20, life: 1, size: 8, grav: -20 });
  if (type === 'brasier' || burn) parts.burst(x + (Math.random() - 0.5) * r, y + (Math.random() - 0.5) * r, { n: type === 'brasier' ? 3 : 1, color: ['#f97316', '#facc15'], speed: 30, life: 0.4, size: type === 'brasier' ? 9 : 5, grav: -60, glow: true });
  if (charge) D.circle(g, x, y, r + 8, null, `rgba(239,68,68,${0.5 + Math.sin(t * 25) * 0.5})`, 4);
  if (type === 'carbonise' && Math.random() < 0.4) parts.burst(x, y, { n: 1, color: ['#f97316', '#44403c'], speed: 20, life: 0.5, size: 5, grav: -50, glow: true });
  if (type === 'yeti' && Math.random() < 0.3) parts.burst(x, y, { n: 1, color: '#e0f2fe', speed: 40, life: 0.6, size: 4 });
  if (hp < 100 && !boss && !hid) D.bar(g, x - r, y - r - 10, r * 2, 4, hp / 100, elite ? '#f59e0b' : '#ef4444');
}

// ---------------- Effets dessinés (éclairs, coups) ----------------
function addFx(e) { effects.push(e); if (effects.length > 80) effects.shift(); }
function drawFx(g, dt) {
  for (const e of effects) {
    e.t -= dt; const k = Math.max(0, e.t / e.max);
    if (e.kind === 'zap') {
      g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(254,240,138,${k})`; g.lineWidth = 3 * k + 1; g.beginPath();
      e.pts.forEach(([x, y], i) => { if (!i) g.moveTo(x, y); else { const [px, py] = e.pts[i - 1]; for (let s = 1; s <= 4; s++) g.lineTo(px + (x - px) * s / 4 + (s < 4 ? rnd(-10, 10) : 0), py + (y - py) * s / 4 + (s < 4 ? rnd(-10, 10) : 0)); } });
      g.stroke(); g.strokeStyle = `rgba(255,255,255,${k})`; g.lineWidth = 1; g.stroke(); g.globalCompositeOperation = 'source-over';
    } else if (e.kind === 'swing') {
      g.strokeStyle = `rgba(255,255,255,${k * 0.7})`; g.lineWidth = 6; g.beginPath(); g.arc(e.x, e.y, 52, e.a - 1.1, e.a + 1.1); g.stroke();
    } else if (e.kind === 'beam') {
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      g.strokeStyle = e.rail ? `rgba(129,140,248,${k * 0.8})` : `rgba(34,211,238,${k * 0.6})`; g.lineWidth = (e.rail ? 22 : 10) * k; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x2, e.y2); g.stroke();
      g.strokeStyle = `rgba(255,255,255,${k})`; g.lineWidth = 2.5; g.stroke(); g.globalCompositeOperation = 'source-over';
    } else if (e.kind === 'tp') {
      for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]]) D.circle(g, x, y, 60 * (1 - k) + 10, null, `rgba(168,85,247,${k})`, 5);
    } else if (e.kind === 'scream') { D.circle(g, e.x, e.y, 320 * (1 - k), null, `rgba(244,114,182,${k * 0.7})`, 4); }
    else if (e.kind === 'heal') { D.circle(g, e.x, e.y, 170 * (1 - k * 0.5), null, `rgba(52,211,153,${k * 0.6})`, 3); }
  }
  effects = effects.filter(e => e.t > 0);
}

// ---------------- Sons d'ambiance : vent / pluie, pas, grognements des zombies proches ----------------
let fleshT = 0, ambT = 0, stepD = 0, stepP = null, groanT = 2;
const panOf = (x, y) => x == null ? 0 : V3 ? V3.pan(x, y) : clamp((x - stage.cam.x) / 700, -1, 1); // stéréo : gauche / droite selon la source
function soundTick(dt, zs, players) {
  const th = ST.map.theme;
  if ((ambT -= dt) <= 0) { ambT = 0.5; Z.ambience(th, S.night); }
  const p = players.find(q => q.id === api.myId);
  if (p && p.alive && !p.car && !p.down) {
    if (stepP) stepD += Math.hypot(p.x - stepP.x, p.y - stepP.y);
    stepP = { x: p.x, y: p.y };
    if (stepD > 40) { stepD = 0; Z.step(th === 'snow' ? 'snow' : th === 'forest' ? 'forest' : ['lab', 'hospital', 'zero'].includes(th) ? 'indoor' : 'ground', V3 ? 0.3 : 0.18); }
  }
  if ((groanT -= dt) <= 0 && p) {
    const near = zs.filter(z => Math.hypot(z[1] - p.x, z[2] - p.y) < 800 && !(z[6] & 4));
    groanT = near.length ? 2.4 / Math.min(4, near.length) + Math.random() * 0.8 : 1.5;
    const z = near[Math.floor(Math.random() * near.length)];
    if (z) { const k = z[3], T = ST.ztypes[k] || {}, d = Math.hypot(z[1] - p.x, z[2] - p.y); Z.groan(T.boss ? 'roar' : k === 'chien' || k === 'rats' ? k : k === 'rapide' || k === 'enrage' ? 'rapide' : 'normal', (1 - d / 800) * (T.boss ? 0.7 : 0.45), panOf(z[1], z[2])); }
  }
}

// ---------------- Rendu principal ----------------
function frame(dt, now) {
  if (!S || !ground) return;
  const t = now / 1000;
  me = S.players.find(p => p.id === api.myId);
  const players = pint.all(), zs = zint.all().map(z => { const r = z.raw.slice(); r[1] = z.x; r[2] = z.y; r[5] = z.a; return r; });
  predict(dt, now, players); soundTick(dt, zs, players);
  if (V3) {
    const meI = players.find(p => p.id === api.myId) || me;
    if (now - lastPing > 2000) { lastPing = now; api.send({ type: 'ping', c: now }); }
    sender.push(me && meI && !shopOpen ? posture(V3.input(meI)) : { u: 0, d: 0, l: 0, r: 0, a: me?.a || 0, f: false, f2: false, x: 0, y: 0 });
    fadeDecals(dt); V3.frame(dt, now, players, zs, meI); renderHud(); drawMini(); return;
  }
  autoQuality(dt);
  fadeDecals(dt);
  const meI = players.find(p => p.id === api.myId) || me;
  if (meI) stage.follow(meI.x, meI.y, dt, 6, 1);
  if (me && !shopOpen) sender.push(posture(input.state(meI.x, meI.y)));
  if (now - lastPing > 2000) { lastPing = now; api.send({ type: 'ping', c: now }); }
  else if (shopOpen) sender.push({ u: 0, d: 0, l: 0, r: 0, a: me?.a || 0, f: false, f2: false, x: 0, y: 0 });
  parts.update(dt); floats.update(dt);
  const g = stage.g, theme = ST.map.theme;
  stage.begin(dt);
  blitView(g, ground); blitView(g, decals);
  // dangers au sol
  for (const [, x, y, r, kind, ht] of S.hazards) {
    const fade = Math.min(1, ht / 1.5);
    if (kind === 'fire' || kind === 'napalm') {
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(253,186,116,${0.55 * fade})`); gr.addColorStop(0.6, `rgba(234,88,12,${0.4 * fade})`); gr.addColorStop(1, 'rgba(127,29,29,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      if (Math.random() < (kind === 'napalm' ? 0.9 : 0.4)) parts.burst(x + rnd(-r, r) * 0.7, y + rnd(-r, r) * 0.7, { n: 1, color: ['#fde047', '#f97316', '#ef4444'], speed: 30, life: 0.6, size: 8, grav: -90, glow: true });
    } else {
      const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = kind === 'poison' ? '163,230,53' : '132,204,22';
      gr.addColorStop(0, `rgba(${c},${0.45 * fade})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      if (kind === 'poison' && Math.random() < 0.3) parts.burst(x + rnd(-r, r) * 0.6, y + rnd(-r, r) * 0.6, { n: 1, color: 'rgba(190,242,100,.4)', speed: 15, life: 1.2, size: 14, grav: -15 });
    }
  }
  // feux de décor
  for (const f of ST.fires) if (visible(f.x, f.y) && Math.random() < 0.6) parts.burst(f.x + rnd(-f.r, f.r) * 0.6, f.y + rnd(-f.r, f.r) * 0.6, { n: 1, color: ['#fde047', '#f97316', '#ef4444', '#44403c'], speed: 40, life: 0.8, size: 10, grav: -100, glow: true });
  // mines
  for (const [, x, y, armed] of S.mines) { D.circle(g, x, y, 10, '#3f3f46', '#18181b', 2); D.circle(g, x, y, 3, armed ? (Math.sin(t * 8) > 0 ? '#ef4444' : '#7f1d1d') : '#facc15'); }
  // mode Défense : générateur, pièges, projecteurs
  for (const [, x, y] of S.traps || []) { if (!visible(x, y)) continue; D.circle(g, x, y, 22, 'rgba(41,37,36,.8)', '#78716c', 2); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; g.fillStyle = '#d6d3d1'; g.beginPath(); g.moveTo(x + Math.cos(a) * 14 - 3, y + Math.sin(a) * 14); g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14 - 8); g.lineTo(x + Math.cos(a) * 14 + 3, y + Math.sin(a) * 14); g.fill(); } }
  for (const [, x, y, hp] of S.lights || []) { const gr = g.createRadialGradient(x, y, 0, x, y, 260); gr.addColorStop(0, 'rgba(254,249,195,.22)'); gr.addColorStop(1, 'rgba(254,249,195,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 260, 0, 7); g.fill(); D.rrect(g, x - 12, y - 12, 24, 24, 5, '#374151', '#fde047', 2); D.circle(g, x, y, 7, '#fef9c3'); if (hp < 100) D.bar(g, x - 16, y - 22, 32, 4, hp / 100, '#fde047'); }
  if (S.core) { const c = S.core, k = c.hp / c.max; D.shadow(g, c.x + 6, c.y + 10, 52, 22); D.circle(g, c.x, c.y, 70 + Math.sin(t * 3) * 4, null, `rgba(56,189,248,${0.25 + 0.2 * k})`, 3); D.rrect(g, c.x - 40, c.y - 32, 80, 64, 10, '#1f2937', k > 0.3 ? '#38bdf8' : '#ef4444', 4); D.text(g, '⚡', c.x, c.y - 2, { size: 30, stroke: false }); D.bar(g, c.x - 50, c.y - 50, 100, 8, k, k > 0.5 ? '#22c55e' : k > 0.25 ? '#facc15' : '#ef4444'); if (Math.random() < 0.15) parts.burst(c.x + rnd(-30, 30), c.y + rnd(-20, 20), { n: 1, color: ['#7dd3fc', '#fff'], speed: 60, life: 0.3, size: 3, glow: true }); }
  // barricades
  for (const b of S.barricades) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); D.shadow(g, 4, 6, 36, 12); for (let k = -2; k <= 2; k++) D.rrect(g, -38, k * 5 - 2, 76, 6, 2, k % 2 ? '#a16207' : '#854d0e', '#451a03', 1); g.fillStyle = '#525252'; g.fillRect(-30, -12, 5, 24); g.fillRect(25, -12, 5, 24); g.restore(); D.bar(g, b.x - 24, b.y - 22, 48, 4, b.k, '#eab308'); }
  // largage
  if (S.crate) {
    const c = S.crate, h = c.fall * 120;
    D.shadow(g, c.x, c.y + 4, 26 * (1 - c.fall / 4), 12 * (1 - c.fall / 4), 0.4);
    if (c.fall > 0) { g.strokeStyle = '#e5e7eb'; g.lineWidth = 1; g.beginPath(); g.moveTo(c.x - 16, c.y - h); g.lineTo(c.x - 30, c.y - h - 40); g.moveTo(c.x + 16, c.y - h); g.lineTo(c.x + 30, c.y - h - 40); g.stroke(); g.fillStyle = '#ef4444'; g.beginPath(); g.arc(c.x, c.y - h - 40, 34, Math.PI, 0); g.fill(); }
    else { const gr = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, 60); gr.addColorStop(0, 'rgba(34,197,94,.5)'); gr.addColorStop(1, 'rgba(34,197,94,0)'); g.fillStyle = gr; g.beginPath(); g.arc(c.x, c.y, 60, 0, 7); g.fill(); if (Math.random() < 0.3) parts.burst(c.x, c.y - 10, { n: 1, color: '#4ade80', speed: 40, life: 1.2, size: 6, grav: -60 }); }
    D.rrect(g, c.x - 20, c.y - 20 - h, 40, 40, 4, '#3f6212', '#1a2e05', 3); D.text(g, '🎁', c.x, c.y - h, { size: 20, stroke: false });
  }
  // bonus, postes de ravitaillement, caisses cassables
  drawDrops(g, t, false); drawSup(g, null, t, false);
  for (const [, x, y] of S.bx || []) { if (!visible(x, y)) continue; D.shadow(g, x + 4, y + 6, 20, 12); D.rrect(g, x - 17, y - 17, 34, 34, 3, '#b7791f', '#713f12', 2.5); g.strokeStyle = '#713f12'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 14, y - 14); g.lineTo(x + 14, y + 14); g.moveTo(x + 14, y - 14); g.lineTo(x - 14, y + 14); g.stroke(); }
  // tourelles
  for (const tu of S.turrets) { D.shadow(g, tu.x + 3, tu.y + 5, 20, 12); D.circle(g, tu.x, tu.y, 18, '#374151', tu.color, 3); g.save(); g.translate(tu.x, tu.y); g.rotate(tu.a); D.rrect(g, 0, -4, 28, 8, 3, '#111827'); D.rrect(g, -8, -9, 18, 18, 5, '#4b5563'); g.restore(); D.bar(g, tu.x - 18, tu.y - 28, 36, 4, tu.ammo, '#38bdf8'); }
  // barils explosifs
  for (const [, x, y] of S.xb || []) { if (!visible(x, y)) continue; D.shadow(g, x + 3, y + 6, 17, 11); D.circle(g, x, y, 16, '#b91c1c', '#450a0a', 2.5); D.circle(g, x, y, 10, null, 'rgba(0,0,0,.35)', 2); D.text(g, '🔥', x, y + 1, { size: 12, stroke: false }); }
  // coffres
  for (const [, x, y, op] of S.chests || []) { if (!visible(x, y)) continue; D.shadow(g, x + 3, y + 12, 22, 8); D.rrect(g, x - 20, y - 14, 40, 28, 5, op ? '#44403c' : '#92400e', op ? '#57534e' : '#fde047', 2); if (!op) { D.rrect(g, x - 20, y - 14, 40, 9, 4, '#b45309'); D.circle(g, x, y - 2, 4, '#fde047'); if (Math.random() < 0.05) parts.burst(x, y - 10, { n: 1, color: '#fde047', speed: 30, life: 0.6, size: 3, grav: -40, glow: true }); } }
  // objectif
  const ob = S.objective;
  if (ob && !ob.done) {
    if (ob.kind === 'generateur') { D.rrect(g, ob.x - 26, ob.y - 20, 52, 40, 6, '#374151', '#facc15', 3); D.text(g, '⚡', ob.x, ob.y, { size: 22, stroke: false }); D.circle(g, ob.x, ob.y, 80, null, `rgba(250,204,21,${0.3 + Math.sin(t * 5) * 0.2})`, 3); D.bar(g, ob.x - 30, ob.y - 34, 60, 6, ob.prog / ob.need, '#facc15'); }
    if (ob.kind === 'zone') { D.circle(g, ob.x, ob.y, ob.r, 'rgba(34,197,94,.12)', `rgba(34,197,94,${0.5 + Math.sin(t * 4) * 0.3})`, 4); D.text(g, '🚩', ob.x, ob.y, { size: 30, stroke: false }); }
    if (ob.kind === 'caisses') for (const [x, y, tk] of ob.items || []) if (!tk) { D.rrect(g, x - 14, y - 14, 28, 28, 4, '#15803d', '#bbf7d0', 2); D.text(g, '📦', x, y, { size: 16, stroke: false }); D.circle(g, x, y, 30 + Math.sin(t * 6) * 4, null, 'rgba(74,222,128,.6)', 2); }
  }
  if (S.survivor) { const sv = S.survivor; D.shadow(g, sv.x + 3, sv.y + 8, 14, 8); D.circle(g, sv.x, sv.y, 14, '#f59e0b', '#78350f', 2); D.circle(g, sv.x, sv.y - 2, 7, '#fde68a'); D.bar(g, sv.x - 18, sv.y - 26, 36, 4, sv.hp / 100, '#4ade80'); D.text(g, '🧑 Survivant', sv.x, sv.y - 36, { size: 11 }); D.circle(g, ST.W / 2, ST.H / 2, 140, null, 'rgba(74,222,128,.5)', 3); }
  // voitures
  for (const [, x, y, a, hpk, dr, col, type] of S.cars || []) { if (!visible(x, y) || hpk <= 0) continue; const [L, Wd] = VSIZE[type] || VSIZE.voiture, l = L / 2, w = Wd / 2; D.shadow(g, x + 5, y + 8, l + 2, w + 2); g.save(); g.translate(x, y); g.rotate(a);
    if (type === 'quad') { for (const [wx, wy] of [[l - 8, -w], [l - 8, w - 8], [-l + 2, -w], [-l + 2, w - 8]]) D.rrect(g, wx - 4, wy, 12, 8, 3, '#111'); D.rrect(g, -l + 6, -w + 6, L - 12, Wd - 12, 8, col, '#000', 2); D.rrect(g, -6, -5, 18, 10, 4, '#1f2937'); g.fillStyle = '#d4d4d8'; g.fillRect(l - 10, -w + 4, 4, Wd - 8); }
    else if (type === 'pickup') { D.rrect(g, -l, -w, L, Wd, 10, col, '#000', 2); D.rrect(g, -l + 6, -w + 6, L * 0.48, Wd - 12, 4, 'rgba(0,0,0,.35)'); D.rrect(g, 4, -w + 5, 26, Wd - 10, 6, 'rgba(15,23,42,.85)'); }
    else if (type === 'camion') { D.rrect(g, -l, -w, L, Wd, 6, '#4b5563', '#000', 2); D.rrect(g, -l + 4, -w + 4, L * 0.66, Wd - 8, 3, col); for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-l + 10 + k * 20, -w + 4, 3, Wd - 8); } D.rrect(g, l - 36, -w + 6, 26, Wd - 12, 5, 'rgba(15,23,42,.9)'); g.fillStyle = '#9ca3af'; g.fillRect(l - 4, -w + 2, 5, Wd - 4); }
    else { D.rrect(g, -l, -w, L, Wd, 12, col, '#000', 2); D.rrect(g, -6, -18, 30, 36, 6, 'rgba(15,23,42,.85)'); D.rrect(g, -34, -18, 22, 36, 6, 'rgba(15,23,42,.6)'); }
    g.fillStyle = '#fef9c3'; g.fillRect(l - 4, -w + 4, 5, 9); g.fillRect(l - 4, w - 13, 5, 9); g.restore(); if (hpk < 100) D.bar(g, x - 30, y - 36, 60, 5, hpk / 100, hpk > 40 ? '#4ade80' : '#ef4444'); if (!dr && me && Math.hypot(me.x - x, me.y - y) < 90) D.text(g, `C : conduire (${VNAME[type] || 'Voiture'})`, x, y - w - 24, { size: 12, color: '#fde047' }); if (hpk < 35 && Math.random() < 0.3) parts.burst(x, y, { n: 1, color: ['#57534e', '#f97316'], speed: 30, life: 0.8, size: 8, grav: -50 }); }
  // frappes aériennes (cibles)
  for (const [x, y, tt] of S.strikes || []) { D.circle(g, x, y, 130, 'rgba(239,68,68,.08)', `rgba(239,68,68,${0.5 + Math.sin(t * 20) * 0.4})`, 3); D.text(g, '🎯', x, y, { size: 20, stroke: false }); }
  for (const z of zs) if (!(z[7] > 55)) drawZombie(g, z, t);
  for (const p of players) if (hOf(p) <= 55) drawPlayer(g, p, t);
  drawRoofs(g, t); drawDrops(g, t, true); drawSup(g, null, t, true);
  for (const z of zs) if (z[7] > 55) drawZombie(g, z, t);
  for (const p of players) if (hOf(p) > 55) drawPlayer(g, p, t);
  // drones
  for (const [, x, y, a, color, hpk] of S.drones) {
    D.shadow(g, x + 8, y + 18, 14, 6, 0.25);
    g.save(); g.translate(x, y); for (const [dx, dy] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) { D.circle(g, dx, dy, 7, 'rgba(203,213,225,.35)'); g.strokeStyle = '#e5e7eb'; g.lineWidth = 1.5; g.beginPath(); const sp = t * 40; g.moveTo(dx + Math.cos(sp) * 7, dy + Math.sin(sp) * 7); g.lineTo(dx - Math.cos(sp) * 7, dy - Math.sin(sp) * 7); g.stroke(); }
    g.rotate(a); D.rrect(g, -9, -9, 18, 18, 5, '#1f2937', color, 2); D.rrect(g, 6, -2, 12, 4, 2, '#111'); g.restore();
    D.circle(g, x, y, 3, Math.sin(t * 6) > 0 ? '#ef4444' : '#22c55e');
    if (hpk < 100) D.bar(g, x - 14, y - 24, 28, 3, hpk / 100, '#38bdf8');
  }
  // projectiles des joueurs
  g.lineCap = 'round';
  for (const [, x, y, kind, a] of S.bullets) {
    if (kind === 'flame') { g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 0, x, y, 16); gr.addColorStop(0, 'rgba(255,220,120,.9)'); gr.addColorStop(0.5, 'rgba(249,115,22,.5)'); gr.addColorStop(1, 'rgba(220,38,38,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; continue; }
    if (kind === 'gl') { D.circle(g, x, y, 6, '#4d7c0f', '#000', 1); continue; }
    if (kind === 'rocket') { g.save(); g.translate(x, y); g.rotate(a); D.rrect(g, -12, -4, 22, 8, 3, '#4d7c0f', '#000', 1); g.fillStyle = '#b91c1c'; g.beginPath(); g.moveTo(10, -4); g.lineTo(16, 0); g.lineTo(10, 4); g.fill(); g.restore(); parts.burst(x - Math.cos(a) * 12, y - Math.sin(a) * 12, { n: 2, color: ['#fde047', '#f97316', '#6b7280'], speed: 60, life: 0.4, size: 6, glow: true }); continue; }
    if (kind === 'plasma') { g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 0, x, y, 14); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.4, 'rgba(167,139,250,.8)'); gr.addColorStop(1, 'rgba(124,58,237,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; continue; }
    if (kind === 'cryo') { D.circle(g, x, y, 5, '#e0f2fe', '#38bdf8', 2); continue; }
    if (kind === 'acidb') { D.circle(g, x, y, 7, '#a3e635', '#365314', 2); D.circle(g, x - 2, y - 2, 2, '#ecfccb'); if (Math.random() < 0.5) parts.burst(x, y, { n: 1, color: '#84cc16', speed: 10, life: 0.3, size: 3 }); continue; }
    if (kind === 'saw') { g.save(); g.translate(x, y); g.rotate(t * 30); D.circle(g, 0, 0, 11, '#d4d4d8', '#52525b', 2); for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.fillStyle = '#a1a1aa'; g.beginPath(); g.moveTo(9, -3); g.lineTo(14, 0); g.lineTo(9, 3); g.fill(); } g.restore(); continue; }
    if (kind === 'bolt') { g.strokeStyle = '#78350f'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - Math.cos(a) * 26, y - Math.sin(a) * 26); g.lineTo(x, y); g.stroke(); D.circle(g, x, y, 3, '#d4d4d8'); continue; }
    const L = kind === 'sniper' ? 60 : 22;
    g.strokeStyle = kind === 'sniper' ? 'rgba(186,230,253,.95)' : 'rgba(253,224,71,.9)'; g.lineWidth = kind === 'sniper' ? 3 : 2.2;
    g.beginPath(); g.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); g.lineTo(x, y); g.stroke();
  }
  // projectiles ennemis
  for (const [, x, y, kind] of S.eproj) {
    if (kind === 'acid') { D.circle(g, x, y, 7, '#84cc16', '#365314', 2); if (Math.random() < 0.5) parts.burst(x, y, { n: 1, color: '#a3e635', speed: 10, life: 0.3, size: 3 }); }
    else if (kind === 'bone') { g.save(); g.translate(x, y); g.rotate(t * 15); g.strokeStyle = '#f5f5f4'; g.lineWidth = 4; g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.stroke(); D.circle(g, -8, 0, 3, '#f5f5f4'); D.circle(g, 8, 0, 3, '#f5f5f4'); g.restore(); }
    else if (kind === 'shadow') { g.globalCompositeOperation = 'lighter'; D.circle(g, x, y, 11, 'rgba(126,34,206,.7)'); D.circle(g, x, y, 5, '#f5d0fe'); g.globalCompositeOperation = 'source-over'; if (Math.random() < 0.5) parts.burst(x, y, { n: 1, color: '#a855f7', speed: 10, life: 0.4, size: 5, glow: true }); }
    else if (kind === 'ice') { g.save(); g.translate(x, y); g.rotate(t * 8); g.fillStyle = '#e0f2fe'; g.beginPath(); for (let k = 0; k < 6; k++) { const aa = k / 6 * 6.28, rr = k % 2 ? 4 : 10; g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } g.fill(); g.strokeStyle = '#38bdf8'; g.lineWidth = 1.5; g.stroke(); g.restore(); }
    else if (kind === 'rock') { D.shadow(g, x + 6, y + 14, 14, 6); D.circle(g, x, y - 8, 15, '#78716c', '#292524', 3); }
    else if (kind === 'fire') { g.globalCompositeOperation = 'lighter'; D.circle(g, x, y, 10, 'rgba(249,115,22,.8)'); D.circle(g, x, y, 5, '#fef08a'); g.globalCompositeOperation = 'source-over'; parts.burst(x, y, { n: 1, color: ['#f97316', '#facc15'], speed: 20, life: 0.3, size: 6, glow: true }); }
  }
  // ondes de choc
  for (const [, x, y, r, max, ice] of S.rings) { const k = 1 - r / max; g.strokeStyle = ice ? `rgba(186,230,253,${k})` : `rgba(254,202,202,${k})`; g.lineWidth = 10 * k + 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = `rgba(127,29,29,${k * 0.6})`; g.lineWidth = 20 * k; g.beginPath(); g.arc(x, y, Math.max(1, r - 12), 0, 7); g.stroke(); }
  for (const [, x, y, nt, molo] of S.nades) {
    const h = nt > 0 ? Math.sin((1 - nt / 1.1) * Math.PI) * 18 : 0; D.shadow(g, x, y + 4, 6, 3);
    if (molo) { D.rrect(g, x - 4, y - h - 8, 8, 14, 3, '#15803d', '#052e16', 1); parts.burst(x, y - h - 9, { n: 1, color: ['#fde047', '#f97316'], speed: 20, life: 0.2, size: 4, glow: true }); }
    else { D.circle(g, x, y - h, 6, '#3f6212', '#000', 1.5); if (Math.sin(t * 30) > 0) D.circle(g, x, y - h - 3, 2, '#ef4444'); }
  }
  drawFx(g, dt);
  // lucioles
  for (const f of ST.flies) { const fx = f.x + Math.sin(t * 0.7 + f.x) * 60, fy = f.y + Math.cos(t * 0.5 + f.y) * 40; D.circle(g, fx, fy, 2.5, `rgba(253,230,138,${0.5 + Math.sin(t * 4 + f.y) * 0.5})`); }
  parts.draw(g, stage.view());
  floats.draw(g);
  // lumière
  stage.screen();
  const night = S.night, k = stage.cam.zoom;
  const dark = clamp(night * (S.fog ? 0.94 : 0.88), 0, 0.94);
  if (dark > 0.02) {
    const lights = [], L = (wx, wy, r, kk = 1) => { const sc = stage.toScreen(wx, wy); if (sc.x > -r * k && sc.y > -r * k && sc.x < stage.w + r * k && sc.y < stage.h + r * k) lights.push({ x: sc.x, y: sc.y, r: r * k, k: kk }); };
    const fl = S.fog ? 0.6 : 1;
    for (const p of players) if (p.alive) { L(p.x, p.y, 120 * fl); L(p.x + Math.cos(p.a) * 170 * fl, p.y + Math.sin(p.a) * 170 * fl, 200 * fl, 0.9); }
    for (const d of ST.map.decor) if (d.kind === 'lamp') L(d.x, d.y, 150, 0.8);
    for (const f of ST.fires) L(f.x, f.y, 130, 0.8);
    if (!lowFx) for (const f of ST.flies) L(f.x + Math.sin(t * 0.7 + f.x) * 60, f.y + Math.cos(t * 0.5 + f.y) * 40, 40, 0.6);
    for (const h of S.hazards) L(h[1], h[2], h[3] * 1.4, h[4] === 'fire' || h[4] === 'napalm' ? 0.8 : 0.35);
    for (const tu of S.turrets) L(tu.x, tu.y, 70, 0.6);
    for (const l of S.lights || []) L(l[1], l[2], 280, 1);
    if (S.core) L(S.core.x, S.core.y, 170, 0.8);
    for (const b of S.bullets) if (b[3] === 'plasma' || b[3] === 'rocket') L(b[1], b[2], 70, 0.6);
    for (const z of zs) if (z[3] === 'electrique' || z[3] === 'brasier' || z[3] === 'carbonise' || z[3] === 'glacial' || z[3] === 'spectre' || (z[6] & 64)) L(z[1], z[2], z[3] === 'brasier' ? 160 : 50, 0.5);
    if (S.crate) L(S.crate.x, S.crate.y, 90, 0.7);
    D.darkness(g, stage.w, stage.h, dark, lights);
  }
  // teintes d'ambiance
  if (theme === 'fire') { g.fillStyle = `rgba(234,88,12,${0.08 + Math.sin(t * 2) * 0.03})`; g.fillRect(0, 0, stage.w, stage.h); for (let n = 0; n < 40; n++) { const x = (n * 131 + t * 40) % stage.w, y = stage.h - ((n * 211 + t * 70) % stage.h); D.circle(g, x, y, 1.6, 'rgba(253,186,116,.7)'); } }
  if (theme === 'zero') { g.fillStyle = 'rgba(34,197,94,.06)'; g.fillRect(0, 0, stage.w, stage.h); }
  if (theme === 'hospital' && Math.sin(t * 13) > 0.97) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, stage.w, stage.h); } // néons qui grésillent
  if (theme === 'snow') { g.fillStyle = 'rgba(224,242,254,.08)'; g.fillRect(0, 0, stage.w, stage.h); for (let n = 0; n < 140; n++) { const x = (n * 97 + Math.sin(t + n) * 30 + t * 30) % stage.w, y = (n * 173 + t * (60 + n % 5 * 20)) % stage.h; D.circle(g, x, y, 1 + n % 3, 'rgba(255,255,255,.8)'); } }
  if (S.modifier?.id === 'elite') { g.fillStyle = 'rgba(153,27,27,.12)'; g.fillRect(0, 0, stage.w, stage.h); }
  if (S.fog) { for (let n = 0; n < 6; n++) { const x = (n * 400 + t * 25) % (stage.w + 600) - 300, y = (n * 237) % stage.h; const gr = g.createRadialGradient(x, y, 0, x, y, 340); gr.addColorStop(0, 'rgba(200,210,220,.18)'); gr.addColorStop(1, 'rgba(200,210,220,0)'); g.fillStyle = gr; g.fillRect(x - 340, y - 340, 680, 680); } }
  if (night > 0.5 && !['lab', 'zero', 'fire', 'hospital', 'snow'].includes(theme)) { g.strokeStyle = 'rgba(180,200,255,.25)'; g.lineWidth = 1; g.beginPath(); for (let n = 0; n < 120; n++) { const x = (n * 97 + t * 600) % stage.w, y = (n * 173 + t * 1400) % stage.h; g.moveTo(x, y); g.lineTo(x - 4, y + 14); } g.stroke(); }
  if (S.modifier?.id === 'toxique') { g.strokeStyle = 'rgba(163,230,53,.3)'; g.lineWidth = 1.5; g.beginPath(); for (let n = 0; n < 90; n++) { const x = (n * 97 + t * 300) % stage.w, y = (n * 173 + t * 900) % stage.h; g.moveTo(x, y); g.lineTo(x - 3, y + 10); } g.stroke(); }
  renderHud();
  drawMini();
}

// Message d'aide quand on est près d'un objet avec lequel on peut interagir
function nearHint() {
  if (!pred || !me?.alive || me.down || !S) return '';
  const tw = TWS(), up = ZL.levelOf(pred, tw) === 1, d = (x, y) => Math.hypot(pred.x - x, pred.y - y);
  for (const [, x, y, kind, cd, , lv] of S.sup || []) if (!!lv === up && d(x, y) < 70) {
    const what = kind === 'ammo' ? 'de munitions' : 'de soin';
    return cd ? `⏳ Station ${what} : prête dans ${cd} s` : `${kind === 'ammo' ? '🔫' : '➕'} Reste sur la station ${what} pour l’utiliser`;
  }
  if (pred.onSt != null) return '🪜 Escalier : monte vers la terrasse ou redescends';
  if (up) return '🏢 Terrasse : les zombies doivent prendre l’escalier pour t’atteindre';
  for (const t of tw) if (d(t.st.x + t.st.w / 2, t.st.y + t.st.h) < 90) return '🪜 Escalier : avance tout droit pour monter sur la terrasse';
  if (ZL.inTower(pred.x, pred.y, tw) >= 0) return '🏠 Rez-de-chaussée : l’escalier mène à la terrasse et à une station';
  for (const b of S.xb || []) if (d(b[1], b[2]) < 110) return '🛢️ Baril explosif : tire dessus quand les zombies l’entourent';
  for (const b of S.bx || []) if (d(b[1], b[2]) < 80) return '📦 Caisse : casse-la (tir ou coup) pour peut-être trouver un bonus';
  return '';
}
function renderHud() {
  if (!me) return;
  { const h = nearHint(); if (ui.near && ui.near._h !== h) { ui.near._h = h; ui.near.textContent = h; } }
  const W = ST.weapons, w = W[me.weapon], am = S.me?.ammo[me.weapon], lvl = S.me?.wl[me.weapon] || 1;
  // vague / chapitre
  const phase = S.phase === 'pause' ? (S.wave ? `Prochaine vague dans <b>${Math.ceil(S.timer)}</b> s` : `Préparez-vous… <b>${Math.ceil(S.timer)}</b> s`) : `🧟 ${S.left} zombies restants`;
  const camp = S.mode === 'campagne', chW = camp ? S.wave - (S.chapter - 1) * S.perChapter : 0;
  const head = camp ? `<div class="zs-chap">Chapitre ${S.chapter} / ${S.chapters} — ${esc(S.chapterName)}</div><div class="zs-wave">Vague ${Math.max(0, Math.min(chW, S.perChapter))} / ${S.perChapter}${chW >= S.perChapter ? ' ☠️' : ''}</div>`
    : `<div class="zs-chap">${{ horde: '🔥 Horde sans pause', defense: '🏰 Défense de la base', hebdo: '📅 Défi de la semaine' }[S.mode] || 'Survie'} — ${esc(S.chapterName)}</div><div class="zs-wave">Vague ${S.wave}</div>`;
  const prog = S.phase === 'wave' && S.waveTotal ? `<div class="zs-prog"><b style="width:${clamp(1 - S.left / S.waveTotal, 0, 1) * 100}%"></b></div>` : '';
  set('tl', `<div class="gk-panel">${head}${prog}<div class="zs-sub">${phase}</div><div class="zs-sub">☠️ ${S.totalKills} tués · ${S.night > 0.6 ? '🌙 Nuit' : S.night > 0.3 ? '🌆 Crépuscule' : '☀️ Jour'}</div>
    ${S.core ? `<div class="zs-sub">⚡ Générateur : <b style="color:${S.core.hp / S.core.max > 0.3 ? '#4ade80' : '#f87171'}">${S.core.hp} / ${S.core.max}</b></div><div class="zs-build pe">${Object.entries(ST.build).map(([k, b], i) => `<button class="gk-btn" data-build="${k}" title="${esc(b.desc)}">${b.icon} ${b.price}$ <kbd>${'NKLU'[i]}</kbd></button>`).join('')}</div>` : ''}
    ${S.weekly && (S.wave === 0 || S.over) ? `<div class="zs-sub">🏆 Classement de la semaine :<br>${S.weekly.board.slice(0, 5).map((b, i) => `${i + 1}. <b>${esc(b.name)}</b> — vague ${b.wave} (${b.kills} ☠️)`).join('<br>') || 'Personne encore : soyez le premier !'}</div>` : ''}
    ${S.forced ? `<div class="zs-mod">📅 Imposé cette semaine : ${S.forced.map(m => `${m.icon} ${esc(m.name)}`).join(' + ')} · difficulté Difficile</div>` : ''}
    ${S.modifier ? `<div class="zs-mod">${S.modifier.icon} ${esc(S.modifier.name)} — ${esc(S.modifier.desc)} <span style="color:#fde047">(+30 % $)</span></div>` : ''}
    ${S.phase === 'pause' && S.wave ? `<button class="gk-btn primary zs-ready pe" data-ready ${me.ready ? 'disabled' : ''}>${me.ready ? 'Prêt ✔' : '⏭ Je suis prêt (Entrée)'}</button>` : ''}</div>`);
  set('tr', S.players.filter(p => p.id !== api.myId).map(p => `<div class="zs-team"><span class="dot" style="background:${p.color}"></span><span>${esc(p.name)}</span>${!p.alive ? '💀' : p.down ? '🆘' : `<span class="hp"><b style="width:${p.hp / p.maxHp * 100}%"></b></span>`}<small>${p.kills}☠️</small></div>`).join(''));
  const m = S.me, inv = (ic, n, key) => `<span class="${n ? '' : 'z'}" title="${key}">${ic} ${n}</span>`;
  set('bl', `<div class="zs-money">💰 ${me.money} $</div><div class="zs-bars">
    <div class="bar"><b style="width:${me.hp / me.maxHp * 100}%;background:linear-gradient(90deg,#16a34a,#4ade80)"></b><span>❤️ ${me.hp} / ${me.maxHp}</span></div>
    ${m.stam < 0.99 ? `<div class="bar" style="height:6px"><b style="width:${m.stam * 100}%;background:${m.tired ? '#ef4444' : '#facc15'}"></b></div>` : ''}
    ${me.armor ? `<div class="bar"><b style="width:${me.armor / 1.5}%;background:linear-gradient(90deg,#2563eb,#60a5fa)"></b><span>🛡️ ${me.armor}</span></div>` : ''}</div>
    <div class="zs-inv">${inv('💣', m.grenades, 'G')}${inv('🍾', m.molotovs, 'V')}${inv('💥', m.mines, 'X')}${inv('🗼', m.turrets, 'T')}${inv('🧱', m.barricades, 'F')}${inv('🩹', m.medkits, 'H')}${m.reviveKit ? '<span>💉</span>' : ''}${m.drone ? '<span>🛸</span>' : ''}</div>
    <div class="zs-fx">${me.rage ? '<span style="background:#9a3412">😡 Rage ×2</span>' : ''}${me.rapid ? '<span style="background:#5b21b6">⚡ Tir rapide</span>' : ''}${me.inv ? '<span style="background:#854d0e">⭐ Invincible</span>' : ''}${me.chill ? '<span style="background:#075985">❄️ Ralenti</span>' : ''}</div>`);
  const res = am ? (am.res < 0 ? '∞' : am.res) : 0;
  set('br', `<div class="zs-wname">${w.icon} ${esc(w.name)} <span class="st">${'★'.repeat(lvl)}${'☆'.repeat(ST.maxW - lvl)}</span></div>
    ${w.melee ? '<div class="zs-ammo">⚔️</div>' : `<div class="zs-ammo" style="color:${am && am.mag <= am.max * 0.2 ? '#f87171' : '#fff'}">${m.reloadT > 0 ? '<span style="font-size:22px">Recharge…</span>' : am?.mag ?? 0}<small> / ${res}</small></div>`}
    <div class="zs-slots">${m.owned.map((k, i) => `<span class="${k === me.weapon ? 'on' : ''}">${i < 9 ? i + 1 : ''} ${W[k].icon}</span>`).join('')}</div>`);
  const rd = ui.hud.querySelector('[data-ready]'); if (rd) rd.onclick = () => api.send({ type: 'skip' });
  ui.hud.querySelectorAll('[data-build]').forEach(b => { b.onclick = () => api.send({ type: 'build', k: b.dataset.build }); });
  ui.boss.style.display = S.boss ? '' : 'none';
  if (S.boss) {
    const b = S.boss, col = { abomination: '#991b1b,#ef4444', reine: '#3f6212,#a3e635', necro: '#4c1d95,#a855f7', mastodonte: '#374151,#9ca3af', brasier: '#9a3412,#fbbf24', patient: b.phase === 2 ? '#7f1d1d,#fde047' : '#57534e,#e7e5e4' }[b.type] || '#991b1b,#ef4444';
    ui.boss.className = 'zs-boss' + (b.shield ? ' sh' : '');
    const html = `☠️ ${esc(b.name.toUpperCase())} — PHASE ${b.bph || 1}/3${b.shield ? ' 🛡️' : ''}<div class="bar"><b style="width:${b.hp / b.max * 100}%;background:linear-gradient(90deg,${col})"></b><i style="left:33%"></i><i style="left:66%"></i></div><div style="font-size:11px;font-weight:600;color:#fde68a">🎯 Point faible lumineux dans son dos : dégâts ×2,2</div>`;
    if (ui.boss._h !== html) { ui.boss._h = html; ui.boss.innerHTML = html; }
  }
  if (msgT > 0) { msgT -= 1 / 60; if (ui.center.innerHTML !== msgHTML) ui.center.innerHTML = msgHTML; } else if (ui.center.innerHTML && me.alive && !me.down) ui.center.innerHTML = '';
  if (!me.alive && !S.over) { const h = `<div class="big" style="color:#f87171">💀 Vous êtes mort</div><div class="small">Vous reviendrez au début de la prochaine vague</div>`; if (ui.center._d !== h) { ui.center.innerHTML = h; ui.center._d = h; } }
  else if (me.down) ui.center.innerHTML = `<div class="big" style="color:#fca5a5">🆘 À terre !</div><div class="small">${m.reviveKit ? 'Votre kit de réanimation vous relève…' : `Un coéquipier doit rester près de vous pour vous relever (${me.downT} s)`}</div>`;
  else ui.center._d = '';
  ui.vig.style.opacity = me.alive && me.hp / me.maxHp < 0.3 ? 0.5 + Math.sin(performance.now() / 200) * 0.2 : 0;
  ui.frost.style.opacity = me.chill ? 1 : 0;
  if (shopOpen) renderShop();
  // capacité de classe
  if (m.cls) { const C = ST.classes[m.cls]; ui.ab.style.display = ''; const h = `<kbd>E</kbd>${C.icon}${m.abT > 0 ? `<div class="cd" style="height:${m.abT / m.abMax * 100}%"></div><b>${Math.ceil(m.abT)}</b>` : ''}`; if (ui.ab._h !== h) { ui.ab._h = h; ui.ab.innerHTML = h; ui.ab.title = `${C.ability} — ${C.desc}`; } } else ui.ab.style.display = 'none';
  // objectif
  const o = S.objective, oh = o && !o.done ? `<div class="zs-obj">${{ generateur: '⚡', zone: '🚩', survivant: '🧑', caisses: '📦' }[o.kind]} ${esc(o.name)}<div style="font-size:12px;color:#a1a1aa;font-weight:500">${esc(o.desc)}${S.survivor ? ` · ❤️ ${S.survivor.hp} %` : ''}</div><div class="pb"><b style="width:${Math.min(1, o.prog / o.need) * 100}%"></b></div></div>` : '';
  set('obj', oh);
  // choix de classe + labo (avant la 1re vague)
  const wantPick = !m.cls && S.wave === 0 && !S.over;
  if (wantPick !== !!ui.pick._open || (wantPick && ui.pick._ps !== m.prog?.ps)) { ui.pick._open = wantPick; ui.pick._ps = m.prog?.ps; renderPick(m); }
}
function renderPick(m) {
  if (!ui.pick._open) { ui.pick.innerHTML = ''; return; }
  const L = ST.labo, up = m.prog?.up || {};
  ui.pick.innerHTML = `<div class="zs-pick"><div class="box"><h2 style="margin:0">🧟 Choisissez votre classe</h2><p style="color:#a1a1aa;margin:4px 0">Chaque classe a un bonus et une capacité spéciale (touche <kbd>E</kbd>). Départ dans ${Math.ceil(S.timer)} s.</p>
    <div class="cls">${Object.entries(ST.classes).map(([k, c]) => `<button class="zs-item" data-cls="${k}"><span class="ic">${c.icon}</span><b>${esc(c.name)}</b><small style="color:#fde047">${esc(c.ability)}</small><small>${esc(c.desc)}</small></button>`).join('')}</div>
    <h3 style="margin:14px 0 4px">🧪 Labo — améliorations permanentes</h3><p style="color:#a1a1aa;margin:0 0 8px">${m.guest ? 'Créez un compte pour gagner des points de survie et garder vos améliorations.' : `Points de survie : <b style="color:#4ade80">${m.prog?.ps || 0}</b> · gagnés à chaque partie (vagues, éliminations, victoire). Meilleure vague : ${m.prog?.best || 0}.`}</p>
    <div class="cls">${Object.entries(L).map(([k, l]) => { const lv = up[k] || 0, c = l.costs[lv]; return `<button class="zs-item ${m.guest || lv >= l.max || (m.prog?.ps || 0) < c ? 'no' : ''}" data-labo="${k}"><span class="ic">${l.icon}</span><b>${esc(l.name)}</b><small>${esc(l.desc)}</small><small class="lv">${'●'.repeat(lv)}${'○'.repeat(l.max - lv)}</small><span class="pr">${lv >= l.max ? 'MAX' : c + ' PS'}</span></button>`; }).join('')}</div></div></div>`;
  ui.pick.querySelectorAll('[data-cls]').forEach(b => { b.onclick = () => { api.send({ type: 'class', cls: b.dataset.cls }); sfx.play('level'); ui.pick._open = false; renderPick(m); }; });
  ui.pick.querySelectorAll('[data-labo]').forEach(b => { b.onclick = () => api.send({ type: 'labo', k: b.dataset.labo }); });
}
const set = (k, html) => { const el = ui[k]; if (el._h !== html) { el._h = html; el.innerHTML = html; } };

function drawMini() {
  const c = ui.mini, g = c.getContext('2d'), k = c.width / ST.W;
  if (!ui.miniBg) { ui.miniBg = document.createElement('canvas'); ui.miniBg.width = c.width; ui.miniBg.height = c.height; const mg = ui.miniBg.getContext('2d'); mg.fillStyle = '#1f2937'; mg.fillRect(0, 0, c.width, c.height); mg.fillStyle = '#4b5563'; for (const o of ST.map.obs) mg.fillRect(o.x * k, o.y * k, Math.max(1, o.w * k), Math.max(1, o.h * k)); mg.fillStyle = 'rgba(245,158,11,.45)'; mg.strokeStyle = '#f59e0b'; for (const t of TWS()) { mg.fillRect(t.x * k, t.y * k, t.w * k, t.h * k); mg.strokeRect(t.x * k + .5, t.y * k + .5, t.w * k, t.h * k); } }
  g.drawImage(ui.miniBg, 0, 0);
  for (const z of S.zombies) { const boss = ST.ztypes[z[3]]?.boss; g.fillStyle = boss ? '#f0abfc' : z[6] & 64 ? '#fbbf24' : '#ef4444'; const s = boss ? 6 : 2; g.fillRect(z[1] * k - s / 2, z[2] * k - s / 2, s, s); }
  for (const [, x, y, kind, cd] of S.sup || []) { g.fillStyle = cd ? '#52525b' : kind === 'ammo' ? '#fb923c' : '#22c55e'; g.fillRect(x * k - 2, y * k - 2, 4, 4); }
  if (S.crate) { g.fillStyle = '#4ade80'; g.fillRect(S.crate.x * k - 3, S.crate.y * k - 3, 6, 6); }
  for (const d of S.drops) { g.fillStyle = '#fde047'; g.fillRect(d.x * k - 1, d.y * k - 1, 2, 2); }
  for (const p of S.players) if (p.alive) { g.fillStyle = p.color; g.beginPath(); g.arc(p.x * k, p.y * k, p.id === api.myId ? 3.5 : 2.5, 0, 7); g.fill(); }
}

// ---------------- Boutique ----------------
function renderShop() {
  const W = ST.weapons, SH = ST.shop, mine = S.me, money = me.money;
  let items = '';
  if (shopTab === 'armes') {
    let tier = -1;
    items = ST.order.map(k => {
      const w = W[k], own = mine.owned.includes(k), lvl = mine.wl[k] || 0;
      const head = w.tier !== tier ? `<h3>${['Armes de base', 'Niveau 1', 'Niveau 2', 'Niveau 3', 'Armes lourdes'][w.tier]}</h3>` : ''; tier = w.tier;
      const stats = `<span class="zs-stats">Dégâts ${w.dmg}${w.pellets > 1 ? '×' + w.pellets : ''} · ${Math.round(1 / w.rate)} tirs/s${w.mag ? ` · Chargeur ${w.mag}` : ''}${w.pierce > 1 ? ' · Perforant' : ''}${w.aoe ? ' · Explosif' : ''}${w.melee ? ' · Corps à corps' : ''}${w.chain ? ' · Arc électrique' : ''}${w.kind === 'cryo' ? ' · Gèle' : ''}${w.kind === 'flame' ? ' · Brûle' : ''}${w.kind === 'saw' ? ' · Rebondit' : ''}</span>`;
      if (!own) return `${head}<button class="zs-item ${money < w.price ? 'no' : ''}" data-buy="${k}"><span class="ic">${w.icon}</span><b>${esc(w.name)}</b>${stats}<span class="pr">${w.price} $</span></button>`;
      const up = lvl < ST.maxW ? ST.upPrices[k][lvl - 1] : null;
      return `${head}<div class="zs-item own static"><span class="ic">${w.icon} <span class="lv">${'★'.repeat(lvl)}${'☆'.repeat(ST.maxW - lvl)}</span></span><b>${esc(w.name)}</b>${stats}
        <div class="row">${w.ammoPrice ? `<button class="gk-btn ${money < w.ammoPrice ? 'ghost' : ''}" data-buy="${k}">📦 ${w.ammoPrice} $</button>` : ''}${up ? `<button class="gk-btn primary" data-up="${k}" ${money < up ? 'disabled' : ''}>⬆ Niv. ${lvl + 1} : ${up} $</button>` : '<button class="gk-btn" disabled>Niveau max</button>'}</div></div>`;
    }).join('');
  } else if (shopTab === 'bestiaire') {
    items = Object.entries(ST.ztypes).map(([k, z]) => `<div class="zs-item static" style="${z.boss ? 'border-color:#7f1d1d' : ''}"><span><span class="zs-sw" style="background:radial-gradient(circle at 40% 40%, ${ZCOL[k][0]}, ${ZCOL[k][1]})"></span></span><b>${z.boss ? '☠️ ' : ''}${esc(z.name)}</b><small>${esc(ZDESC[k] || '')}</small></div>`).join('')
      + `<div class="zs-item static" style="border-color:#a16207"><span class="ic">👑</span><b>Élites</b><small>Version dorée d’un zombie : vie ×2,5, plus forte, rapporte ×3 et lâche souvent un bonus.</small></div>`
      + `<h3>Bonus au sol</h3>` + Object.entries(DROP).map(([, [ic, , l]]) => `<div class="zs-item static"><span class="ic">${ic}</span><b>${esc(l)}</b></div>`).join('')
      + `<div class="zs-item static"><span class="ic">🎁</span><b>Largage</b><small>Toutes les 3 vagues : nouvelle arme, amélioration gratuite ou ravitaillement pour toute l’équipe.</small></div>`;
  } else items = Object.entries(SH).filter(([, it]) => shopTab === 'atouts' ? it.perk : !it.perk).map(([k, it]) => {
    const lvl = mine.perks[k] || 0, price = it.perk ? Math.round(it.price * (1 + lvl * 0.6)) : it.price, maxed = it.perk && lvl >= it.max;
    return `<button class="zs-item ${money < price || maxed ? 'no' : ''} ${lvl ? 'own' : ''}" data-buy="${k}"><span class="ic">${it.icon}</span><b>${esc(it.name)}</b><small>${esc(it.desc || '')}</small>
      ${it.perk ? `<small class="lv">${'●'.repeat(lvl)}${'○'.repeat(it.max - lvl)}</small>` : ''}<span class="pr">${maxed ? 'MAX' : price + ' $'}</span></button>`;
  }).join('');
  const html = `<h2><span>🛒 Boutique</span><span style="color:#fde047">💰 ${money} $</span></h2>
    <div class="tabs">${[['armes', '🔫 Armes'], ['equipement', '🎒 Équipement'], ['atouts', '⭐ Atouts'], ['bestiaire', '📖 Bestiaire']].map(([k, l]) => `<button class="gk-btn ${shopTab === k ? 'primary' : ''}" data-tab="${k}">${l}</button>`).join('')}<span style="flex:1"></span><button class="gk-btn ghost" data-close>Fermer (B)</button></div>
    <div class="grid">${items}</div>`;
  if (ui.shop._h === html) return;
  const sc = ui.shop.scrollTop;
  ui.shop._h = html; ui.shop.innerHTML = html; ui.shop.scrollTop = sc;
  ui.shop.querySelectorAll('[data-buy]').forEach(b => { b.onclick = () => api.send({ type: 'buy', item: b.dataset.buy }); });
  ui.shop.querySelectorAll('[data-up]').forEach(b => { b.onclick = () => api.send({ type: 'buy', item: b.dataset.up, upgrade: true }); });
  ui.shop.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { shopTab = b.dataset.tab; ui.shop.scrollTop = 0; renderShop(); }; });
  ui.shop.querySelector('[data-close]').onclick = toggleShop;
}
function toggleShop() { shopOpen = !shopOpen; if (shopOpen) V3?.unlock(); ui.shop.style.display = shopOpen ? '' : 'none'; ui.shop._h = ''; if (shopOpen) renderShop(); }
function bigMsg(html, dur = 3, sub = '') { msgHTML = `<div class="big">${html}</div>${sub ? `<div class="small">${sub}</div>` : ''}`; msgT = dur * 60; }

const game = {
  mount(r, a) {
    api = a; ST = a.static; endShown = false; shopOpen = false; effects = [];
    sh = shell(r, api, { title: V3 ? 'Zombie 3D' : 'Zombie Survival', icon: '🧟', overlay: true });
    stage = V3 ? V3.mount(sh.main, ENV) : new Stage(sh.main, { bg: '#111' });
    parts = V3 ? V3.parts : new Particles(); floats = V3 ? V3.floats : new Floaters();
    zint = new Interp(110); pint = new Interp(110);
    sender = new InputSender(api);
    ui.hud = hud(sh.main, `<div class="zs-vig"></div><div class="zs-frost"></div><div class="tl"></div><div class="tr"></div><div class="bl"></div><div class="br"></div><div class="zs-boss" style="display:none"></div><div class="zs-center"></div>
      <canvas class="zs-mini" width="208" height="144"></canvas><div class="zs-keys">${KEYS()}</div><div class="zs-near"></div>
      <div class="zs-shop pe" style="display:none"></div><div class="zs-ab" style="display:none"></div><div class="zs-objw"></div><div class="zs-pickw"></div>`);
    ui.hud.classList.add('zs-hud');
    for (const k of ['tl', 'tr', 'bl', 'br']) ui[k] = ui.hud.querySelector('.' + k);
    Object.assign(ui, { center: ui.hud.querySelector('.zs-center'), shop: ui.hud.querySelector('.zs-shop'), vig: ui.hud.querySelector('.zs-vig'), frost: ui.hud.querySelector('.zs-frost'), near: ui.hud.querySelector('.zs-near'), mini: ui.hud.querySelector('.zs-mini'), boss: ui.hud.querySelector('.zs-boss'), ab: ui.hud.querySelector('.zs-ab'), obj: ui.hud.querySelector('.zs-objw'), pick: ui.hud.querySelector('.zs-pickw') });
    ui.ab.onclick = () => { const w = input.world(); api.send({ type: 'ability', x: w.x, y: w.y }); };
    renderGround();
    input = new Input(stage, {
      onKey: (code) => {
        if (code === 'KeyB' || code === 'Tab') { toggleShop(); return; }
        if (code === 'Escape' && shopOpen) { toggleShop(); return; }
        const w = () => input.world();
        if (code === 'KeyR') api.send({ type: 'reload' });
        if (code === 'KeyG') api.send({ type: 'grenade', ...w() });
        if (code === 'KeyV') api.send({ type: 'molotov', ...w() });
        if (code === 'KeyX') api.send({ type: 'mine' });
        if (code === 'KeyH') api.send({ type: 'medkit' });
        if (code === 'KeyT') api.send({ type: 'turret' });
        if (code === 'KeyF') api.send({ type: 'barricade' });
        if (code === 'Enter') api.send({ type: 'skip' });
        if (code === 'KeyE') api.send({ type: 'ability', ...w() });
        if (code === 'KeyC') api.send({ type: 'car' });
        const bk = { KeyN: 'mur', KeyK: 'piege', KeyL: 'projecteur', KeyU: 'reparer' }[code]; if (bk && S?.core) api.send({ type: 'build', k: bk });
        const m = code.match(/^Digit([1-9])$/);
        if (m) { const k = S?.me?.owned[+m[1] - 1]; if (k) api.send({ type: 'weapon', w: k }); }
      },
      onWheel: d => api.send({ type: 'weapon', dir: d }),
    });
    window.addEventListener('keydown', ui.tabBlock = e => { if (e.code === 'Tab') e.preventDefault(); });
    window.addEventListener('kb-change', ui.kbc = () => { const k = r.querySelector('.zs-keys'); if (k) k.innerHTML = KEYS(); });
    // tactile : boutons saut / accroupi / sprint (maintenus = touche enfoncée)
    if (input.pad) [['⤒', 'Space', 140], ['⤓', 'KeyQ', 200], ['»', 'ShiftLeft', 260]].forEach(([lbl, code, b]) => {
      const el = document.createElement('div'); el.textContent = lbl;
      el.style.cssText = `position:absolute;right:40px;bottom:${b}px;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-size:22px;color:#fff;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.25);touch-action:none;pointer-events:auto`;
      el.addEventListener('touchstart', e => { e.preventDefault(); input.raw[code] = true; }, { passive: false });
      el.addEventListener('touchend', () => { input.raw[code] = false; });
      input.pad.appendChild(el);
    });
    stop = loop(frame);
    bigMsg(ST.mapKey && ST.chapters ? '🧟 Préparez-vous !' : 'Préparez-vous !', 3);
  },
  update(s) {
    S = s;
    pint.push(s.players, ['x', 'y', 'a']); reconcile(s);
    zint.push(s.zombies.map(z => ({ id: z[0], x: z[1], y: z[2], a: z[5], raw: z })), ['x', 'y', 'a']);
    if (s.over && !endShown) {
      endShown = true;
      endScreen(sh.main, api, { title: s.win ? '🏆 Victoire ! Le Patient Zéro est vaincu' : `💀 L’équipe est tombée à la vague ${s.wave}`, sub: `${s.mode === 'campagne' ? `Chapitre ${s.chapter} / ${s.chapters} · ` : s.mode === 'horde' ? 'Mode Horde · ' : ''}${s.totalKills} zombies éliminés · difficulté ${s.difficulty}${s.me?.psGain != null ? ` · 🧪 +${s.me.psGain} points de survie${s.me.guest ? ' (créez un compte pour les garder)' : ''}` : ''}`,
        rows: s.players.slice().sort((a, b) => b.kills - a.kills).map(p => ({ name: p.name, color: p.color, value: `${p.kills} ☠️ · ${p.deaths} morts`, me: p.id === api.myId })), valueLabel: 'Éliminations' });
    }
  },
  event(e) {
    if (!stage) return;
    V3?.event(e);
    const near = (x, y) => { if (x == null) return 1; const d = Math.hypot(x - stage.cam.x, y - stage.cam.y); return clamp(1 - d / 1100, 0, 1); };
    const nameOf = id => S?.players.find(q => q.id === id)?.name || '';
    const pan = panOf;
    if (e.type === 'pong') { rtt = rtt * 0.7 + clamp(performance.now() - e.c, 0, 1000) * 0.3; return; }
    switch (e.type) {
      case 'shot': {
        const w = ST.weapons[e.w]; RECOIL[e.id] = performance.now();
        Z.gun(e.w, near(e.x, e.y) * (e.id === api.myId ? 0.75 : 0.55), e.id === api.myId ? 0 : pan(e.x, e.y));
        if (e.w === 'lanceflammes') { parts.burst(e.x, e.y, { n: 4, color: ['#fde047', '#f97316', '#ef4444'], speed: 380, life: 0.45, size: 9, dir: e.a, spread: 0.5, drag: 3, glow: true }); break; }
        if (e.w === 'cryo') { parts.burst(e.x, e.y, { n: 2, color: ['#e0f2fe', '#7dd3fc'], speed: 200, life: 0.3, size: 4, dir: e.a, spread: 0.4, glow: true }); break; }
        parts.burst(e.x + Math.cos(e.a) * 6, e.y + Math.sin(e.a) * 6, { n: 5, color: e.w === 'plasma' ? ['#ddd6fe', '#a78bfa'] : ['#fff7ae', '#fbbf24'], speed: 220, life: 0.08, size: 5, dir: e.a, spread: 0.7, glow: true });
        if (w.kind === 'b' || w.kind === 'sniper') parts.burst(e.x, e.y, { n: 1, color: '#d4a017', speed: 120, life: 0.6, size: 2, dir: e.a + Math.PI / 2, spread: 0.6, drag: 4, shrink: false });
        if (e.id === api.myId) stage.shake({ pompe: 7, pompeauto: 6, sniper: 7, lancegrenades: 6, roquette: 10, revolver: 5, arbalete: 3 }[e.w] || 1.5);
        break;
      }
      case 'swing': Z.gun('swish', near(e.x, e.y) * 0.7, pan(e.x, e.y)); addFx({ kind: 'swing', id: e.id, x: e.x, y: e.y, a: e.a, t: 0.2, max: 0.2 }); break;
      case 'tshot': Z.gun('turret', near(e.x, e.y) * 0.3, pan(e.x, e.y)); parts.burst(e.x + Math.cos(e.a) * 26, e.y + Math.sin(e.a) * 26, { n: 3, color: '#fde68a', speed: 200, life: 0.06, size: 4, dir: e.a, spread: 0.6, glow: true }); break;
      case 'beam': Z.gun(e.rail ? 'railgun' : 'laser', near(e.x, e.y) * 0.6, pan(e.x, e.y)); addFx({ kind: 'beam', x: e.x, y: e.y, x2: e.x2, y2: e.y2, rail: e.rail, t: e.rail ? 0.35 : 0.12, max: e.rail ? 0.35 : 0.12 }); if (e.rail) stage.shake(6); parts.burst(e.x2, e.y2, { n: 3, color: ['#67e8f9', '#e0f2fe'], speed: 120, life: 0.25, size: 4, glow: true }); break;
      case 'zapA': Z.gun('tesla', near(e.x, e.y) * 0.6, pan(e.x, e.y)); if (e.pts.length > 1) addFx({ kind: 'zap', pts: e.pts, t: 0.2, max: 0.2 }); else addFx({ kind: 'zap', pts: [[e.x, e.y], [e.x + Math.cos(e.a) * 120, e.y + Math.sin(e.a) * 120]], t: 0.12, max: 0.12 }); for (const [x, y] of e.pts.slice(1)) parts.burst(x, y, { n: 4, color: ['#fef08a', '#fff'], speed: 150, life: 0.2, size: 3, glow: true }); break;
      case 'zap': addFx({ kind: 'zap', pts: e.pts, t: 0.3, max: 0.3 }); Z.gun('tesla', 0.5); break;
      case 'boxBreak': parts.burst(e.x, e.y, { n: 16, color: ['#b7791f', '#713f12', '#fcd34d'], speed: 190, life: 0.7, size: 5, grav: 260 }); Z.play('dirt', near(e.x, e.y) * 0.6, pan(e.x, e.y)); break;
      case 'spark': parts.burst(e.x, e.y, { n: 4, color: '#fde68a', speed: 160, life: 0.2, size: 2 }); break;
      case 'blood': if (performance.now() - fleshT > 45) { fleshT = performance.now(); Z.play('flesh', near(e.x, e.y) * 0.35, pan(e.x, e.y)); } parts.burst(e.x, e.y, { n: 6, color: ['#7f1d1d', '#b91c1c'], speed: 160, life: 0.4, size: 3, dir: e.a, spread: 1 }); splat(e.x + Math.cos(e.a) * 14, e.y + Math.sin(e.a) * 14, 14, 'rgba(110,10,10,.5)', 3); break;
      case 'crit': floats.add(e.x, e.y - 24, 'CRITIQUE !', '#fb923c', 14); sfx.play('hit', 0.5); break;
      case 'freeze': parts.burst(e.x, e.y, { n: 14, color: ['#e0f2fe', '#7dd3fc', '#fff'], speed: 160, life: 0.5, size: 4, glow: true }); sfx.play('hit', 0.5, 0.6); break;
      case 'zdie': {
        const T = ST.ztypes[e.z] || {}, big = T.boss ? 4 : e.z === 'geant' ? 3 : e.z === 'brute' ? 2 : 1;
        const col = { cracheur: 'rgba(77,124,15,.55)', toxique: 'rgba(132,204,22,.6)', spectre: 'rgba(129,140,248,.35)', glacial: 'rgba(186,230,253,.5)', electrique: 'rgba(250,204,21,.4)', brasier: 'rgba(30,20,10,.7)', reine: 'rgba(77,124,15,.65)', necro: 'rgba(88,28,135,.6)' }[e.z] || 'rgba(100,8,8,.65)';
        parts.burst(e.x, e.y, { n: 16 * big, color: e.z === 'spectre' ? ['#c7d2fe', '#818cf8'] : e.z === 'glacial' ? ['#e0f2fe', '#7dd3fc'] : ['#7f1d1d', '#991b1b', '#4d7c0f'], speed: 220, life: 0.6, size: 4 });
        if (e.elite) parts.burst(e.x, e.y, { n: 20, color: ['#fde047', '#f59e0b'], speed: 260, life: 0.7, size: 4, glow: true });
        splat(e.x, e.y, 26 * big, col, 10 * big);
        if (Math.random() < 0.45) Z.groan(T.boss ? 'roar' : e.z === 'chien' || e.z === 'rats' ? e.z : 'zdie', near(e.x, e.y) * 0.6, pan(e.x, e.y));
        break;
      }
      case 'bossDown': bigMsg(`☠️ ${esc(e.name)} vaincu !`, 3.5, '+300 $ pour chaque survivant'); sfx.play('win'); stage.shake(20); break;
      case 'phase': bigMsg(`🔥 ${esc(e.name)} — PHASE ${e.n || 2} !`, 3, e.n ? 'Bouclier, renforts et attaques plus rapides… visez son point faible !' : 'Il devient enragé…'); sfx.play('bad'); break;
      case 'weak': floats.add(e.x, e.y - 20, 'POINT FAIBLE !', '#facc15', 15); parts.burst(e.x, e.y, { n: 8, color: ['#fde047', '#fff'], speed: 160, life: 0.3, size: 3, glow: true }); break;
      case 'coreHit': parts.burst(e.x, e.y, { n: 6, color: ['#7dd3fc', '#fff'], speed: 120, life: 0.3, size: 3, glow: true }); if (Math.random() < 0.3) sfx.play('hit', 0.4); break;
      case 'coreDown': bigMsg('💥 Le générateur est détruit !', 4); sfx.play('lose'); stage.shake(20); break;
      case 'weekly': api.toast(`📅 Classement de la semaine : ${e.board.slice(0, 5).map((b, i) => `${i + 1}. ${b.name} (vague ${b.wave})`).join(' · ')}`); break;
      case 'boom': {
        Z.play('boom', near(e.x, e.y) * Math.min(1.2, 0.5 + e.r / 200), pan(e.x, e.y));
        parts.burst(e.x, e.y, { n: Math.round(e.r / 3), color: ['#fde047', '#f97316', '#ef4444', '#fff7ae'], speed: e.r * 4, life: 0.55, size: 9, glow: true, drag: 4 });
        parts.burst(e.x, e.y, { n: Math.round(e.r / 5), color: ['#3f3f46', '#52525b', '#27272a'], speed: e.r * 2, life: 1.2, size: 12, grav: -30, drag: 2 });
        splat(e.x, e.y, e.r * 0.6, 'rgba(20,20,20,.5)', 8);
        stage.shake(clamp(e.r / 8 * near(e.x, e.y), 2, 18));
        break;
      }
      case 'money': floats.add(e.x, e.y - 20, `+${e.n} $`, '#fde047', 15); break;
      case 'hurt': Z.groan('hurt', 0.55); Z.play('flesh', 0.5); stage.shake(5); ui.vig.style.opacity = 0.8; break;
      case 'bite': parts.burst(e.x, e.y, { n: 6, color: '#b91c1c', speed: 120, life: 0.3, size: 3 }); break;
      case 'acid': {
        const c = { ice: ['#e0f2fe', '#7dd3fc'], acid: ['#a3e635', '#65a30d'], bone: ['#f5f5f4', '#a8a29e'], shadow: ['#a855f7', '#581c87'], fire: ['#fde047', '#f97316'], rock: ['#78716c', '#44403c'] }[e.k] || ['#a3e635', '#65a30d'];
        parts.burst(e.x, e.y, { n: 10, color: c, speed: 140, life: 0.4, size: 4, glow: e.k === 'fire' || e.k === 'shadow' }); if (e.k === 'acid') splat(e.x, e.y, 16, 'rgba(101,163,13,.45)', 5); break;
      }
      case 'spit': Z.play('spit', near(e.x, e.y) * 0.4, pan(e.x, e.y)); break;
      case 'down': bigMsg(`🆘 ${esc(nameOf(e.id))} est à terre !`, 2.5); sfx.play('bad'); break;
      case 'revived': { const p = S?.players.find(q => q.id === e.id); floats.add(p?.x || 0, (p?.y || 0) - 30, '✚ Relevé !', '#4ade80', 18); sfx.play('good'); break; }
      case 'souffle': floats.add(e.x, e.y - 30, '😮‍💨 Dernier souffle !', '#fde047', 18); sfx.play('magic'); break;
      case 'healed': floats.add(e.x, e.y - 30, '🩹 +Soin', '#4ade80', 16); sfx.play('pickup'); break;
      case 'dead': Z.groan('death', near(e.x, e.y) * 0.8, pan(e.x, e.y)); parts.burst(e.x, e.y, { n: 30, color: '#991b1b', speed: 200, life: 0.8, size: 4 }); splat(e.x, e.y, 40, 'rgba(120,10,10,.7)', 14); break;
      case 'wave': {
        const sub = e.mod ? `${e.mod.icon} ${esc(e.mod.name)} — ${esc(e.mod.desc)}` : '';
        bigMsg(e.boss ? `☠️ BOSS : ${esc(e.boss)}` : `🧟 Vague ${e.n}`, 3.5, sub);
        sfx.play(e.boss || e.mod ? 'bad' : 'countdown'); Z.play('horde', 1); if (e.boss) Z.groan('roar', 0.8); break;
      }
      case 'waveDone': bigMsg(`✔ Vague ${e.n} repoussée !`, 3); sfx.play('good'); break;
      case 'map': {
        ST.map = e.map; ST.mapKey = e.key; renderGround(); V3?.setMap(); zint = new Interp(110); parts.list.length = 0; effects = [];
        bigMsg(`📍 Chapitre ${e.chapter} : ${esc(e.name)}`, 5, 'Nouvelle zone ! +250 $ et 2 grenades pour tous'); sfx.play('level');
        break;
      }
      case 'airdrop': floats.add(e.x, e.y - 60, '🎁 Largage !', '#4ade80', 20); sfx.play('boost'); bigMsg('🎁 Largage en approche !', 2.5, 'Regardez la mini-carte (point vert)'); break;
      case 'crate': floats.add(e.x, e.y - 30, e.label, '#4ade80', 18); sfx.play('level'); if (e.by !== api.myId) api.toast?.(`🎁 ${e.name} : ${e.label}`); else bigMsg('🎁 ' + esc(e.label), 2.5); break;
      case 'upgraded': sfx.play('level'); floats.add(stage.cam.x, stage.cam.y - 40, `⬆ ${ST.weapons[e.item].name} niveau ${e.lvl} !`, '#fde047', 18); break;
      case 'pickup': { const [ic, col, label] = DROP[e.kind] || ['', '#fff', '']; floats.add(e.x, e.y - 20, label + ' ' + ic, col, 18); sfx.play('pickup'); if (e.kind === 'gel') parts.burst(stage.cam.x, stage.cam.y, { n: 40, color: ['#e0f2fe', '#7dd3fc'], speed: 600, life: 0.8, size: 5, glow: true }); break; }
      case 'nuke': { stage.shake(25); Z.play('boom', 1.3); const f = document.createElement('div'); f.style.cssText = 'position:absolute;inset:0;background:#fff;pointer-events:none;z-index:9;transition:opacity 1s'; sh.main.appendChild(f); requestAnimationFrame(() => { f.style.opacity = 0; }); setTimeout(() => f.remove(), 1100); break; }
      case 'bought': sfx.play('buy'); break;
      case 'reload': { const w = ST.weapons[me?.weapon]; Z.reload(w?.reload || 1.5, w?.melee); break; }
      case 'empty': Z.play('empty', 0.8); break;
      case 'throw': Z.gun('swish', 0.5); break;
      case 'place': sfx.play('place'); break;
      case 'roulette': bigMsg(`🎰 ${e.icon} ${e.w}`, 2.5, 'Arme surprise pour cette vague !'); break;
      case 'roar': Z.groan('roar', clamp(near(e.x, e.y) + 0.3, 0, 1), pan(e.x, e.y)); stage.shake(e.big ? 18 : 10); break;
      case 'scream': Z.groan('scream', near(e.x, e.y), pan(e.x, e.y)); addFx({ kind: 'scream', x: e.x, y: e.y, t: 0.6, max: 0.6 }); break;
      case 'zheal': addFx({ kind: 'heal', x: e.x, y: e.y, t: 0.5, max: 0.5 }); parts.burst(e.x, e.y, { n: 8, color: '#6ee7b7', speed: 90, life: 0.6, size: 4, grav: -50, glow: true }); break;
      case 'leap': Z.groan('snarl', near(e.x, e.y) * 0.6, pan(e.x, e.y)); break;
      case 'emerge': parts.burst(e.x, e.y, { n: 18, color: ['#6b4f2a', '#4a3520', '#a8a29e'], speed: 200, life: 0.6, size: 5, grav: 200 }); splat(e.x, e.y, 26, 'rgba(60,40,20,.6)', 8); Z.play('dirt', near(e.x, e.y), pan(e.x, e.y)); break;
      case 'tp': addFx({ kind: 'tp', x: e.x, y: e.y, x2: e.x2, y2: e.y2, t: 0.6, max: 0.6 }); sfx.play('magic', near(e.x2, e.y2)); for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]]) parts.burst(x, y, { n: 25, color: ['#a855f7', '#e9d5ff', '#4c1d95'], speed: 220, life: 0.6, size: 5, glow: true }); break;
      case 'summon': parts.burst(e.x, e.y, { n: 20, color: ['#c084fc', '#7e22ce'], speed: 150, life: 0.6, size: 4, glow: true }); break;
      case 'classPicked': if (e.id !== api.myId) api.toast?.(`${ST.classes[e.cls].icon} ${nameOf(e.id)} est ${ST.classes[e.cls].name}`); break;
      case 'strike': sfx.play('boost'); api.toast?.('📡 Frappe aérienne en approche !'); break;
      case 'healzone': parts.burst(e.x, e.y, { n: 50, color: ['#4ade80', '#bbf7d0', '#fff'], speed: 260, life: 0.7, size: 5, glow: true }); sfx.play('magic'); break;
      case 'sprint': parts.burst(e.x, e.y, { n: 16, color: '#fde047', speed: 160, life: 0.4, size: 4, glow: true }); sfx.play('jump'); break;
      case 'engine': sfx.play('boost'); break;
      case 'chest': floats.add(e.x, e.y - 30, e.label, '#fde047', 16); sfx.play('pickup'); if (e.by === api.myId) bigMsg('🎁 ' + esc(e.label), 2); break;
      case 'objective': bigMsg(`🎯 Objectif : ${esc(e.text)}`, 3); sfx.play('countdown'); break;
      case 'objectiveEnd': bigMsg(e.ok ? '✅ Objectif réussi !' : '❌ Objectif échoué', 2.5, esc(e.text)); sfx.play(e.ok ? 'win' : 'bad'); break;
      case 'end': break;
    }
  },
  unmount() { Z.stopAmbience(); stop?.(); input?.destroy(); stage?.destroy(); V3 = null; window.removeEventListener('keydown', ui.tabBlock); window.removeEventListener('kb-change', ui.kbc); S = null; ui = {}; ground = null; },
};
export default game;
// Zombie 3D : même client (HUD, boutique, sons…), mais la carte est rendue par une vue 3D
export function make3d(view) { return { ...game, mount(r, a) { V3 = view; game.mount(r, a); } }; }
// ce que la vue 3D lit de l'état du jeu
const ENV = { get S() { return S; }, get ST() { return ST; }, get me() { return me; }, get api() { return api; }, get ground() { return ground; }, get decals() { return decals; }, get input() { return input; }, get shopOpen() { return shopOpen; }, get picking() { return !!ui.pick?._open; }, get pred() { return pred; }, ZCOL, WLEN, WCOL, DROP, CARCOL };
export const _drawGun = drawGun; // utilisé par le test visuel des armes
