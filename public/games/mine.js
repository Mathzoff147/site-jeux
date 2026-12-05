// =====================================================================
//  MINE D'OR — jeu incrémental (navigateur)
//  Scène animée en canvas : ciel jour/nuit en temps réel, 6 régions
//  (vallée, désert, neige, volcan, cristal, lune), chevalement, ascenseur,
//  camions, mineurs qui creusent, managers, créatures, filons, particules.
// =====================================================================
import { shell, sfx, esc, css, loop, clamp, solPattern } from '../lib/kit.js';

css('mine-css', `
.mn { position:absolute; inset:0; display:flex; flex-direction:column; background:#120c07; color:#fef3c7; font-variant-numeric:tabular-nums; }
.mn-top { display:flex; flex-wrap:wrap; gap:8px; align-items:center; padding:8px 14px; background:linear-gradient(#2a1a0c,#1a1008); border-bottom:2px solid #a16207; box-shadow:0 4px 14px #0008; z-index:6; }
.mn-cash { font-size:26px; font-weight:900; color:#fde047; text-shadow:0 2px 0 #713f12, 0 0 18px #facc1555; min-width:120px; }
.mn-inc { color:#bef264; font-weight:800; }
.mn-pill { background:#ffffff14; border:1px solid #ffffff1a; border-radius:999px; padding:4px 11px; font-weight:800; font-size:14px; white-space:nowrap; }
.mn-pill.hot { background:linear-gradient(90deg,#b45309,#facc15); color:#1c1208; cursor:pointer; animation:mnpulse 1s infinite; border:0; }
.mn-pill.crea { background:linear-gradient(90deg,#7f1d1d,#dc2626); color:#fff; cursor:pointer; animation:mnpulse 1s infinite; border:0; }
.mn-nav { display:flex; gap:6px; padding:7px 12px; background:#1a1008; overflow-x:auto; scrollbar-width:none; z-index:5; border-bottom:1px solid #78350f; }
.mn-nav button { flex:none; background:#ffffff10; color:#fde68a; border:1px solid #ffffff18; border-radius:12px; padding:7px 13px; font-weight:800; cursor:pointer; font-size:14px; }
.mn-nav button.on { background:linear-gradient(#facc15,#ca8a04); color:#1c1208; border-color:#fde047; box-shadow:0 0 14px #facc1555; }
.mn-nav .dot { display:inline-block; width:8px; height:8px; border-radius:50%; background:#ef4444; margin-left:5px; vertical-align:middle; box-shadow:0 0 8px #ef4444; }
.mn-scroll { flex:1; overflow:auto; position:relative; overscroll-behavior:contain; }
.mn-buy { display:flex; gap:3px; margin-left:auto; } .mn-buy button { background:#ffffff12; color:#fde68a; border:1px solid #ffffff20; border-radius:9px; padding:5px 9px; font-weight:900; cursor:pointer; }
.mn-buy button.on { background:#ca8a04; color:#111; border-color:#fde047; }
.mn-wrap { display:grid; grid-template-columns:minmax(0,1fr) 300px; gap:12px; padding:10px 12px 90px; max-width:1500px; margin:0 auto; }
.mn-left { min-width:0; }
.mn-chips { display:flex; gap:6px; overflow-x:auto; padding-bottom:8px; scrollbar-width:thin; }
.mn-chip { flex:none; display:flex; gap:7px; align-items:center; background:#2a1a0c; border:2px solid #78350f; border-radius:12px; padding:5px 10px; cursor:pointer; color:#fef3c7; font-weight:800; font-size:13px; }
.mn-chip small { display:block; font-weight:700; opacity:.75; font-size:11px; } .mn-chip .ic { font-size:20px; }
.mn-chip.on { border-color:#fde047; background:linear-gradient(#5b3a12,#2a1a0c); box-shadow:0 0 12px #facc1544; }
.mn-chip.lock { opacity:.85; border-style:dashed; } .mn-chip:disabled { opacity:.45; cursor:default; }
.mn-scene { position:relative; border-radius:18px; overflow:hidden; border:3px solid #78350f; box-shadow:0 10px 30px #000a, inset 0 0 0 1px #fde04722; background:#1c130c; }
.mn-scene canvas { position:absolute; left:0; top:0; display:block; cursor:pointer; touch-action:manipulation; }
.mn-ctl { position:absolute; inset:0; pointer-events:none; }
.mn-p { position:absolute; pointer-events:auto; background:linear-gradient(160deg,rgba(43,27,12,.9),rgba(20,12,6,.88)); border:1px solid rgba(253,224,71,.28); border-radius:14px; padding:7px 9px 8px; box-shadow:0 8px 22px #000a; backdrop-filter:blur(3px); }
.mn-p.wide { right:10px; transform:translateY(-50%); }
.mn-ph { display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:14px; } .mn-ph b { color:#fde68a; }
.mn-lv { background:#facc15; color:#1c1208; border-radius:999px; padding:0 7px; font-size:11px; font-weight:900; }
.mn-tag { border-radius:999px; padding:0 7px; font-size:11px; font-weight:900; color:#111; background:var(--c); box-shadow:0 0 10px var(--c); }
.mn-pi { font-size:12px; opacity:.92; margin:2px 0 5px; } .mn-pi b { color:#fef08a; }
.mn-warn { color:#fca5a5; font-weight:900; } .mn-bst { color:#4ade80; font-weight:900; }
.mn-pb { display:flex; gap:5px; align-items:stretch; }
.mn-b { border:0; border-radius:10px; padding:5px 9px; font-weight:900; cursor:pointer; font-size:13px; color:#fff; line-height:1.1; transition:transform .08s, filter .15s; }
.mn-b:not(:disabled):hover { filter:brightness(1.15); } .mn-b:not(:disabled):active { transform:scale(.94); }
.mn-b small { display:block; font-size:10.5px; font-weight:800; opacity:.95; }
.mn-b:disabled { filter:grayscale(.85) brightness(.65); cursor:default; }
.mn-b.up { flex:1; min-width:96px; background:linear-gradient(#fde047,#ca8a04); color:#1c1208; box-shadow:0 3px 0 #713f12; }
.mn-b.mg { background:linear-gradient(#8b5cf6,#6d28d9); box-shadow:0 3px 0 #3b0764; }
.mn-b.bo { background:linear-gradient(#22c55e,#15803d); box-shadow:0 3px 0 #14532d; }
.mn-b.wk { background:radial-gradient(circle at 40% 35%,#fdba74,#ea580c); min-width:40px; font-size:16px; box-shadow:0 3px 0 #7c2d12; animation:mnpulse 1.1s infinite; }
.mn-b.wk.busy { animation:none; background:#57534e; font-size:13px; box-shadow:0 3px 0 #292524; }
.mn-b.gh { background:#ffffff16; border:1px solid #ffffff24; }
.mn-tier { height:4px; border-radius:2px; background:#0007; margin-top:6px; overflow:hidden; } .mn-tier i { display:block; height:100%; background:linear-gradient(90deg,#facc15,#f97316); }
@keyframes mnpulse { 50% { box-shadow:0 0 0 7px #f9731633; } }
.mn-side { display:flex; flex-direction:column; gap:10px; }
.mn-c { background:linear-gradient(170deg,#2c1c0d,#1a1008); border:2px solid #78350f; border-radius:16px; padding:12px; box-shadow:0 6px 18px #0007; }
.mn-c h4 { margin:0 0 8px; font-size:15px; color:#fde68a; }
.mn-c small, .mn-mut { opacity:.8; font-size:12px; }
.mn-bar { height:8px; border-radius:4px; background:#0008; overflow:hidden; margin:4px 0; } .mn-bar i { display:block; height:100%; background:linear-gradient(90deg,#facc15,#f97316); border-radius:4px; transition:width .4s; }
.mn-bar.g i { background:linear-gradient(90deg,#4ade80,#16a34a); } .mn-bar.p i { background:linear-gradient(90deg,#c084fc,#7c3aed); } .mn-bar.r i { background:linear-gradient(90deg,#fca5a5,#dc2626); }
.mn-mhead { display:flex; gap:10px; align-items:center; margin-bottom:8px; } .mn-mhead .ic { font-size:34px; filter:drop-shadow(0 0 10px var(--g)); }
.mn-mhead b { font-size:17px; display:block; }
.mn-flow { display:grid; grid-template-columns:auto 1fr auto; gap:2px 8px; align-items:center; font-size:12px; }
.mn-btn { width:100%; border:0; border-radius:12px; padding:9px; font-weight:900; cursor:pointer; background:#ffffff14; color:#fef3c7; border:1px solid #ffffff22; margin-top:6px; font-size:14px; }
.mn-btn.pri { background:linear-gradient(#fde047,#ca8a04); color:#1c1208; border:0; box-shadow:0 4px 0 #713f12; }
.mn-btn.pur { background:linear-gradient(#a78bfa,#6d28d9); color:#fff; border:0; box-shadow:0 4px 0 #3b0764; }
.mn-btn:disabled { filter:grayscale(.8) brightness(.6); cursor:default; }
.mn-btn:not(:disabled):active { transform:translateY(2px); }
.mn-row2 { display:flex; gap:6px; align-items:center; } .mn-row2 > * { flex:1; }
.mn-fab { position:absolute; left:20px; bottom:18px; z-index:8; width:84px; height:84px; border-radius:50%; border:4px solid #fde047; cursor:pointer; font-size:38px;
  background:radial-gradient(circle at 35% 30%,#fef08a,#eab308 45%,#92400e); box-shadow:0 8px 0 #713f12, 0 0 30px #facc1588; transition:transform .06s; }
.mn-fab:active { transform:translateY(6px) scale(.96); box-shadow:0 2px 0 #713f12, 0 0 40px #facc15; }
.mn-fab span { display:inline-block; } .mn-fab.hit span { animation:mnswing .18s; } @keyframes mnswing { 50% { transform:rotate(-45deg) scale(1.15); } }
.mn-hint { display:flex; gap:10px; align-items:center; background:linear-gradient(90deg,#1d4ed8,#7c3aed); color:#fff; border-radius:14px; padding:9px 12px; margin-bottom:8px; font-weight:700; font-size:14px; box-shadow:0 6px 18px #0007; animation:mnhint 1.6s ease-in-out infinite; }
.mn-hint button { background:#ffffff26; border:0; color:#fff; border-radius:8px; padding:4px 9px; cursor:pointer; font-weight:800; }
@keyframes mnhint { 50% { transform:translateY(-2px); } }
.mn-page { padding:12px 14px 90px; max-width:1300px; margin:0 auto; display:flex; flex-direction:column; gap:12px; }
.mn-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:10px; }
.mn-k { background:linear-gradient(170deg,#2c1c0d,#1a1008); border:2px solid #78350f; border-radius:16px; padding:12px; display:flex; flex-direction:column; gap:5px; position:relative; overflow:hidden; }
.mn-k .ic { font-size:36px; line-height:1.1; } .mn-k.off { opacity:.5; filter:grayscale(.6); }
.mn-k.glow { border-color:#fde047; box-shadow:0 0 18px #facc1544; }
.mn-pips { letter-spacing:1px; color:#fde047; font-size:12px; word-break:break-all; }
.mn-hero { border-radius:18px; padding:16px; background:linear-gradient(120deg,#78350f,#1c1208 70%); border:2px solid #a16207; display:flex; gap:14px; align-items:center; flex-wrap:wrap; }
.mn-hero .big { font-size:46px; } .mn-hero h3 { margin:0; font-size:20px; color:#fde68a; }
.mn-region { border-radius:20px; padding:14px; border:2px solid #ffffff22; position:relative; overflow:hidden; box-shadow:0 8px 24px #0009; }
.mn-region h3 { margin:0 0 10px; font-size:18px; text-shadow:0 2px 6px #000; }
.mn-region .nodes { display:flex; gap:14px; flex-wrap:wrap; align-items:center; position:relative; }
.mn-node { width:128px; text-align:center; background:#0008; border:2px solid #ffffff30; border-radius:16px; padding:9px 6px; cursor:pointer; color:#fff; position:relative; transition:transform .15s; }
.mn-node:hover { transform:translateY(-3px); } .mn-node .ic { font-size:34px; display:block; } .mn-node b { font-size:13px; display:block; } .mn-node small { font-size:11px; opacity:.85; display:block; }
.mn-node.own { border-color:#fde047; box-shadow:0 0 16px #facc1566; } .mn-node.cur { background:#facc1533; }
.mn-node.lock { opacity:.55; filter:grayscale(.7); cursor:default; } .mn-node.next { border-style:dashed; border-color:#fdba74; }
.mn-link { width:22px; height:3px; background:repeating-linear-gradient(90deg,#fde047 0 6px,transparent 6px 10px); opacity:.7; }
.mn-chestbox { display:flex; flex-direction:column; align-items:center; gap:6px; text-align:center; }
.mn-chest { --c1:#b45309; --c2:#78350f; --c3:#fbbf24; width:92px; height:72px; position:relative; margin:6px auto 2px; }
.mn-chest .base { position:absolute; bottom:0; left:0; right:0; height:46px; border-radius:6px 6px 10px 10px; background:linear-gradient(var(--c1),var(--c2)); border:4px solid var(--c3); box-shadow:inset 0 -8px 0 #0003; }
.mn-chest .lid { position:absolute; top:4px; left:0; right:0; height:30px; border-radius:40px 40px 6px 6px; background:linear-gradient(var(--c1),var(--c2)); border:4px solid var(--c3); transform-origin:10% 100%; z-index:2; }
.mn-chest .lock { position:absolute; left:50%; top:24px; width:16px; height:18px; margin-left:-8px; border-radius:4px; background:var(--c3); z-index:3; box-shadow:0 0 8px var(--c3); }
.mn-chest.s { --c1:#94a3b8; --c2:#475569; --c3:#f1f5f9; } .mn-chest.d { --c1:#67e8f9; --c2:#0e7490; --c3:#ecfeff; } .mn-chest.d .base, .mn-chest.d .lid { box-shadow:0 0 26px #67e8f9cc; } .mn-chest.m { --c1:#e11d48; --c2:#4c0519; --c3:#fde047; } .mn-chest.m .base, .mn-chest.m .lid { box-shadow:0 0 30px #f43f5ecc, 0 0 60px #a855f788; } .mn-chest.g { --c1:#facc15; --c2:#a16207; --c3:#fff7ae; } .mn-chest.g .base, .mn-chest.g .lid { box-shadow:0 0 22px #facc15aa; }
.mn-chest.idle { animation:mnbob 2.2s ease-in-out infinite; } @keyframes mnbob { 50% { transform:translateY(-4px) rotate(-2deg); } }
.mn-modal { position:absolute; inset:0; z-index:30; display:grid; place-items:center; background:radial-gradient(circle,#000a,#000d); animation:mnfade .25s; }
@keyframes mnfade { from { opacity:0; } }
.mn-modal > div { background:linear-gradient(170deg,#3a2410,#1a1008); border:3px solid #ca8a04; border-radius:22px; padding:22px; text-align:center; max-width:min(480px,92vw); position:relative; box-shadow:0 20px 60px #000; }
.mn-open .mn-chest { transform:scale(1.6); margin:86px auto 36px; animation:mnshake .9s; }
.mn-open .mn-chest .lid { animation:mnlid .5s .9s forwards; }
.mn-open .rays { position:absolute; left:50%; top:90px; width:320px; height:320px; margin:-160px 0 0 -160px; background:repeating-conic-gradient(#fde04755 0 10deg, transparent 10deg 30deg); border-radius:50%; opacity:0; animation:mnrays 4s .9s linear infinite, mnfade2 .4s .9s forwards; pointer-events:none; -webkit-mask:radial-gradient(circle,#000 30%,transparent 70%); mask:radial-gradient(circle,#000 30%,transparent 70%); }
@keyframes mnshake { 0%,100% { transform:scale(1.6) rotate(0); } 20% { transform:scale(1.6) rotate(-6deg); } 40% { transform:scale(1.65) rotate(6deg); } 60% { transform:scale(1.7) rotate(-8deg); } 80% { transform:scale(1.75) rotate(8deg); } }
@keyframes mnlid { to { transform:rotate(-70deg) translate(-6px,-8px); } } @keyframes mnrays { to { transform:rotate(360deg); } } @keyframes mnfade2 { to { opacity:1; } }
.mn-loot { display:flex; gap:8px; flex-wrap:wrap; justify-content:center; margin:8px 0 14px; position:relative; }
.mn-loot > div { background:#0008; border:2px solid #fde04788; border-radius:12px; padding:8px 10px; min-width:76px; opacity:0; animation:mnpop .45s forwards; }
.mn-loot > div b { display:block; font-size:26px; } .mn-loot > div.rel { border-color:#c084fc; box-shadow:0 0 14px #c084fc88; }
@keyframes mnpop { from { opacity:0; transform:scale(.3) translateY(20px); } 70% { transform:scale(1.12); } to { opacity:1; transform:none; } }
.mn-banner { position:absolute; left:50%; top:34%; z-index:25; transform:translate(-50%,-50%); pointer-events:none; text-align:center; font-weight:900; font-size:clamp(26px,5vw,48px); color:#fde047;
  text-shadow:0 4px 0 #713f12, 0 0 30px #facc15, 0 0 60px #f97316; animation:mnban 2.4s forwards; white-space:nowrap; }
.mn-banner small { display:block; font-size:.42em; color:#fff; text-shadow:0 2px 6px #000; }
@keyframes mnban { 0% { opacity:0; transform:translate(-50%,-50%) scale(.3); } 12% { opacity:1; transform:translate(-50%,-50%) scale(1.15); } 22% { transform:translate(-50%,-50%) scale(1); } 80% { opacity:1; } 100% { opacity:0; transform:translate(-50%,-80%) scale(1); } }
.mn-coin { position:absolute; top:-40px; font-size:28px; z-index:31; pointer-events:none; animation:mnrain linear forwards; }
@keyframes mnrain { to { transform:translateY(110vh) rotate(720deg); } }
.mn-days { display:grid; grid-template-columns:repeat(7,1fr); gap:6px; }
.mn-day { background:#0006; border:2px solid #78350f; border-radius:12px; padding:6px 2px; text-align:center; font-size:11px; } .mn-day b { display:block; font-size:20px; }
.mn-day.done { border-color:#16a34a; background:#14532d88; } .mn-day.today { border-color:#fde047; box-shadow:0 0 14px #facc1577; animation:mnbob 2s infinite; }
.mn-lb { display:flex; gap:8px; align-items:center; padding:5px 8px; border-radius:10px; } .mn-lb:nth-child(odd) { background:#ffffff08; } .mn-lb.me { background:#facc1530; outline:1px solid #fde04788; }
.mn-lb .r { width:30px; text-align:center; font-weight:900; } .mn-lb .n { flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.mn-hat canvas { width:84px; height:84px; display:block; margin:0 auto; }
.mn-two { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
@media (max-width:1100px) { .mn-wrap { grid-template-columns:1fr; } .mn-two { grid-template-columns:1fr; } }
@media (max-width:640px) { .mn-cash { font-size:21px; min-width:0; } .mn-fab { width:66px; height:66px; font-size:28px; left:8px; bottom:12px; } .mn-top { padding:6px 10px; gap:6px; } .mn-buy { margin-left:0; } }
`);

// ------------------------------------------------------------ outils
const SUF = ['', 'K', 'M', 'B', 'T']; for (let a = 0; a < 26; a++) for (let b = 0; b < 26; b++) SUF.push(String.fromCharCode(97 + a, 97 + b));
const fmt = x => { if (!isFinite(x)) return '∞'; if (x < 0) return '-' + fmt(-x); if (x < 1000) return x < 10 && x % 1 ? x.toFixed(1) : Math.floor(x).toString(); let k = 0; while (x >= 1000 && k < SUF.length - 1) { x /= 1000; k++; } return (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : Math.floor(x)) + SUF[k]; };
const dur = s => { s = Math.max(0, Math.round(s)); return s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}` : s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : `${s} s`; };
const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const hex = c => { c = c.replace('#', ''); if (c.length === 3) c = [...c].map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
const mixc = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const shade = (c, k) => `rgb(${hex(c).map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)).join(',')})`;
const rgba = (c, a) => `rgba(${hex(c).join(',')},${a})`;
function rng(seed) { let s = (seed >>> 0) % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
const hstr = str => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const LS = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* */ } } };
const RC = ['#d6d3d1', '#60a5fa', '#c084fc', '#fb923c', '#f43f5e'];

// Mise à jour du DOM sans tout recréer (garde survol, clics et canvas)
function morph(el, html) { const t = document.createElement('div'); t.innerHTML = html; morphKids(el, t); }
function morphKids(a, b) {
  const ac = [...a.childNodes], bc = [...b.childNodes];
  for (let i = 0; i < bc.length; i++) {
    const x = ac[i], y = bc[i];
    if (!x) { a.appendChild(y.cloneNode(true)); continue; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && x.dataset.key !== y.dataset.key)) { a.replaceChild(y.cloneNode(true), x); continue; }
    if (x.nodeType === 3) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    if (x.nodeType !== 1) continue;
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    if (x.tagName === 'CANVAS' || x.tagName === 'INPUT') continue;
    morphKids(x, y);
  }
  for (let i = ac.length - 1; i >= bc.length; i--) a.removeChild(ac[i]);
}

// ------------------------------------------------------------ palettes des régions
const BIO = {
  prairie: { sky: ['#3d9bf0', '#cdeeff'], far: '#7fa3c7', hill: '#4f9a3c', hill2: '#3c7d2f', ground: '#5fae3f', rock: ['#6b4f35', '#3f2c1d'], fog: '#cdeeff' },
  desert: { sky: ['#4ba6ef', '#fde7b0'], far: '#d9a066', hill: '#e3b26b', hill2: '#c98f4a', ground: '#eccb84', rock: ['#a0673a', '#5a3519'], fog: '#fde7b0' },
  neige: { sky: ['#5fb4f5', '#eef8ff'], far: '#9fb6cf', hill: '#e8f1f8', hill2: '#c3d5e4', ground: '#f6f9fc', rock: ['#5f6b7a', '#2f3742'], fog: '#eef8ff' },
  volcan: { sky: ['#5b1a0e', '#f59e0b'], far: '#3b1f1a', hill: '#4a2a22', hill2: '#2e1b16', ground: '#3d2c26', rock: ['#4a2320', '#200d0b'], fog: '#f97316' },
  cristal: { sky: ['#2e2a7a', '#b49cfb'], far: '#4c1d95', hill: '#5b4b9a', hill2: '#43357d', ground: '#7a6cc4', rock: ['#3b3260', '#1a1433'], fog: '#c4b5fd' },
  lune: { sky: ['#02030a', '#0d1022'], far: '#4b4b57', hill: '#8a8a95', hill2: '#6d6d78', ground: '#a3a3ad', rock: ['#5a5a66', '#2a2a33'], fog: '#1e1b4b' },
  ocean: { sky: ['#06324a', '#0e7490'], far: '#155e75', hill: '#0f766e', hill2: '#115e59', ground: '#d6c08e', rock: ['#2c4a52', '#13262b'], fog: '#67e8f9' },
  celeste: { sky: ['#7c9cf0', '#fde2f3'], far: '#c7d2fe', hill: '#f5f3ff', hill2: '#e0e7ff', ground: '#fef3c7', rock: ['#8b85a8', '#4b4669'], fog: '#fde2f3' },
  enfer: { sky: ['#2a0505', '#b91c1c'], far: '#450a0a', hill: '#3f0d0d', hill2: '#260808', ground: '#1c0a0a', rock: ['#3b0d0d', '#120303'], fog: '#ef4444' },
  neant: { sky: ['#000000', '#0b0420'], far: '#1e1b4b', hill: '#312e81', hill2: '#1e1b4b', ground: '#4c1d95', rock: ['#1e1b4b', '#05030f'], fog: '#a78bfa' },
};
const NIGHT = ['#050816', '#1b2547'];

// ------------------------------------------------------------ état
let api, S, ST, sh, root, parts = {}, mode = 1, view = 'mine', board = null, stopLoop = null, skyMode = 'auto';
let canvas, g, sceneEl, scrollEl, L = null, lastUpd = 0, fabEl, cashEl, dpr = 1;
const P = [], F = []; // particules, textes flottants
const minerState = new Map(), TEX = new Map();
let offSeen = false, hitPos = {}, creaFlash = 0, creaShake = 0, shakeT = 0, flashRow = {}, tapPending = 0;

const mInfo = id => ST.mines.find(x => x.id === id) || {};
const costFor = o => mode === 'max' ? { n: o.costMax.n, c: o.costMax.c } : { n: mode, c: mode === 1 ? o.cost : mode === 10 ? o.cost10 : o.cost50 };

// ------------------------------------------------------------ mise en page de la scène
function layout() {
  const W = sceneEl.clientWidth || 800, wide = W >= 700, m = S.mine;
  const CTLW = wide ? clamp(W * 0.4, 290, 350) : 0, SW = wide ? W - CTLW - 10 : W;
  const EX0 = 12, EX1 = 70, rows = []; let y = 0;
  const add = (k, h, sc, extra = {}) => { rows.push({ k, y, h, sc, ...extra }); y += h; };
  add('ware', wide ? 230 : 330, wide ? 230 : 214);
  add('elev', wide ? 112 : 214, wide ? 112 : 112);
  m.shafts.forEach((_, i) => add('s' + i, wide ? 116 : 222, wide ? 116 : 120, { i }));
  if (m.newShaft) add('new', wide ? 104 : 176, wide ? 104 : 92);
  add('bed', 84, 84);
  const sh0 = rows.find(r => r.k === 's0'), last = rows.filter(r => r.i != null).pop();
  return { W, SW, wide, CTLW, EX0, EX1, rows, H: y, gy: rows[0].y + rows[0].sc * 0.72, top: rows[0].sc * 0.72 - 6, bottom: last ? last.y + last.sc - 14 : sh0?.y, faceX: SW - 26, byK: Object.fromEntries(rows.map(r => [r.k, r])) };
}

// ------------------------------------------------------------ textures de roche (mises en cache)
const SOLB = { prairie: 'herbe', desert: 'sable', neige: 'neige', volcan: 'lave', enfer: 'lave', ocean: 'sable', celeste: 'herbe' };
// texture photo posée sur la couleur du biome (oy : décalage vertical pour que les rangées se raccordent)
function texOver(x, n, sc, a, oy, rx, ry, rw, rh, op = 'overlay') {
  const p = solPattern(x, n, sc, () => TEX.clear()); if (!p) return;
  p.setTransform(new DOMMatrix().translate(0, oy).scale(sc));
  x.save(); x.globalAlpha = a; x.globalCompositeOperation = op; x.fillStyle = p; x.fillRect(rx, ry, rw, rh); x.restore();
}
// grappe de cristaux à facettes (dir 1 : pousse vers le haut, -1 : pend du plafond)
function crystals(x, cx, cy, s, ore, glow, r, dir) {
  const n = 3 + Math.floor(r() * 3);
  for (let k = 0; k < n; k++) {
    const a = (r() - 0.5) * 1.1, h = s * (0.6 + r() * 0.8), w = s * (0.22 + r() * 0.12), bx = cx + (k - n / 2) * w * 1.1;
    x.save(); x.translate(bx, cy); x.rotate(a); x.scale(1, -dir);
    x.fillStyle = ore; x.beginPath(); x.moveTo(-w, 0); x.lineTo(-w, h * 0.7); x.lineTo(0, h); x.lineTo(w, h * 0.7); x.lineTo(w, 0); x.closePath(); x.fill();
    x.fillStyle = rgba(glow, 0.75); x.beginPath(); x.moveTo(-w, 0); x.lineTo(-w, h * 0.7); x.lineTo(0, h); x.lineTo(-w * 0.1, 0); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1; x.stroke();
    x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(-w * 0.6, h * 0.25, w * 0.25, h * 0.35);
    x.restore();
  }
  x.save(); x.globalCompositeOperation = 'lighter'; const g1 = x.createRadialGradient(cx, cy - dir * s * 0.4, 1, cx, cy - dir * s * 0.4, s * 1.4); g1.addColorStop(0, rgba(glow, 0.35)); g1.addColorStop(1, rgba(glow, 0)); x.fillStyle = g1; x.fillRect(cx - s * 1.5, cy - s * 1.9, s * 3, s * 3.8); x.restore();
}
function rockTex(row) {
  const m = S.mine, key = `${m.id}|${row.k}|${L.W}|${row.h}|${row.sc}|${L.SW}|${dpr}`;
  if (TEX.has(key)) return TEX.get(key);
  if (TEX.size > 80) TEX.clear();
  const c = document.createElement('canvas'); c.width = Math.ceil(L.W * dpr); c.height = Math.ceil(row.h * dpr);
  const x = c.getContext('2d'); x.scale(dpr, dpr);
  const B = BIO[m.biome], r = rng(hstr(key)), depth = row.i != null ? row.i : row.k === 'bed' ? 22 : -1, dk = clamp(0.05 + depth * 0.03, 0, 0.55);
  const top = shade(B.rock[0], -dk), bot = shade(B.rock[1], -dk);
  let gr = x.createLinearGradient(0, 0, 0, row.h); gr.addColorStop(0, top); gr.addColorStop(1, bot); x.fillStyle = gr; x.fillRect(0, 0, L.W, row.h);
  texOver(x, 'donjon', 0.45, 0.45, -row.y, 0, 0, L.W, row.h);
  if (row.k === 'bed' && (m.biome === 'volcan' || m.biome === 'enfer')) texOver(x, 'lave', 0.35, 0.5, -row.y, 0, row.h * 0.4, L.W, row.h * 0.6, 'source-over');
  // limite de strate (couche géologique)
  { x.beginPath(); x.moveTo(0, 0); for (let xx = 0; xx <= L.W; xx += 24) x.lineTo(xx, 3 + Math.sin(xx / 80 + row.y) * 2.5 + r() * 1.5); x.lineTo(L.W, 0); x.closePath(); x.fillStyle = 'rgba(0,0,0,.28)'; x.fill();
    x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 1.5; x.beginPath(); for (let xx = 0; xx <= L.W; xx += 24) x.lineTo(xx, 6 + Math.sin(xx / 80 + row.y) * 2.5); x.stroke(); }
  // blocs et strates
  for (let k = 0; k < L.W * row.h / 900; k++) {
    const bx = r() * L.W, by = r() * row.h, s = 6 + r() * 26; x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)';
    x.beginPath(); for (let a = 0; a < 7; a++) { const an = a / 7 * TAU, rr = s * (0.6 + r() * 0.5); x.lineTo(bx + Math.cos(an) * rr, by + Math.sin(an) * rr * 0.6); } x.fill();
  }
  x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 2;
  for (let k = 0; k < 3; k++) { x.beginPath(); const yy = r() * row.h; for (let xx = 0; xx <= L.W; xx += 20) x.lineTo(xx, yy + Math.sin(xx / 60 + k) * 6 + r() * 3); x.stroke(); }
  // éclats de minerai dans la roche
  const ore = (ox, oy, s) => { x.fillStyle = m.ore; x.beginPath(); for (let a = 0; a < 5; a++) { const an = a / 5 * TAU + r(), rr = s * (0.5 + r() * 0.6); x.lineTo(ox + Math.cos(an) * rr, oy + Math.sin(an) * rr); } x.fill(); x.fillStyle = rgba(m.glow, 0.8); x.fillRect(ox - s * 0.3, oy - s * 0.3, s * 0.35, s * 0.35); };
  for (let k = 0; k < L.W * row.h / 2600; k++) ore(r() * L.W, r() * row.h, 2 + r() * 4);
  if (row.k === 'bed') {
    gr = x.createLinearGradient(0, 0, 0, row.h); gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, m.biome === 'volcan' ? 'rgba(249,115,22,.55)' : m.biome === 'cristal' ? 'rgba(167,139,250,.45)' : m.biome === 'lune' ? 'rgba(56,189,248,.35)' : m.biome === 'enfer' ? 'rgba(220,38,38,.6)' : m.biome === 'neant' ? 'rgba(139,92,246,.5)' : 'rgba(0,0,0,.6)');
    x.fillStyle = gr; x.fillRect(0, 0, L.W, row.h);
  }
  // tunnel creusé
  if (row.i != null || row.k === 'elev' || row.k === 'new') {
    const t0 = 16, t1 = row.sc - 12, x0 = L.EX1, x1 = row.k === 'new' ? L.EX1 + 70 : row.k === 'elev' ? Math.min(L.SW - 20, L.EX1 + 250) : L.faceX;
    const path = () => {
      x.beginPath(); x.moveTo(x0, t1);
      for (let xx = x0; xx <= x1; xx += 14) x.lineTo(xx, t0 + r() * 7 + (xx === x0 ? 0 : 0));
      for (let yy = t0; yy <= t1; yy += 9) x.lineTo(x1 + r() * 10 - 3, yy); x.lineTo(x0, t1); x.closePath();
    };
    if (row.k === 'new') { x.setLineDash([8, 7]); x.strokeStyle = 'rgba(253,224,71,.5)'; x.lineWidth = 2; x.strokeRect(x0 + 4, t0 + 4, Math.max(80, L.SW - x0 - 40), t1 - t0 - 8); x.setLineDash([]); }
    else {
      path(); x.save(); x.clip();
      gr = x.createLinearGradient(0, t0, 0, t1); gr.addColorStop(0, '#120b06'); gr.addColorStop(0.75, '#2a1d12'); gr.addColorStop(1, '#3a2817'); x.fillStyle = gr; x.fillRect(x0, t0 - 10, x1 - x0 + 20, t1 - t0 + 20);
      texOver(x, 'donjon', 0.25, 0.22, -row.y, x0, t0 - 10, x1 - x0 + 20, t1 - t0 + 20, 'soft-light');
      x.fillStyle = 'rgba(255,255,255,.03)'; for (let k = 0; k < 40; k++) x.fillRect(x0 + r() * (x1 - x0), t0 + r() * (t1 - t0), 2 + r() * 6, 2);
      // sol de gravier
      x.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < (x1 - x0) / 5; k++) { x.beginPath(); x.ellipse(x0 + r() * (x1 - x0), t1 - 2 - r() * 6, 1.5 + r() * 2.5, 1 + r() * 1.5, 0, 0, TAU); x.fill(); }
      // ombre intérieure
      gr = x.createLinearGradient(0, t0, 0, t0 + 18); gr.addColorStop(0, 'rgba(0,0,0,.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(x0, t0, x1 - x0 + 12, 18);
      x.restore();
      x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 3; path(); x.stroke();
      if (row.i != null) {
        // rails
        x.fillStyle = '#4b3422'; for (let xx = x0 + 6; xx < x1 - 10; xx += 12) x.fillRect(xx, t1 - 5, 7, 4);
        x.strokeStyle = '#9ca3af'; x.lineWidth = 2; x.beginPath(); x.moveTo(x0, t1 - 6); x.lineTo(x1 - 8, t1 - 6); x.stroke();
        // étais en bois
        for (let xx = x0 + 70; xx < x1 - 40; xx += 120) {
          x.fillStyle = '#7c4a21'; x.fillRect(xx, t0 + 4, 7, t1 - t0 - 4); x.fillRect(xx + 50, t0 + 4, 7, t1 - t0 - 4);
          x.fillStyle = '#92582a'; x.fillRect(xx - 4, t0 + 2, 65, 8); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(xx - 4, t0 + 8, 65, 2);
        }
        // cristaux au plafond et au pied des parois
        for (let k = 0; k < 2; k++) crystals(x, x0 + 40 + r() * (x1 - x0 - 120), t0 + 5, 10 + r() * 6, m.ore, m.glow, r, -1);
        crystals(x, x1 - 22, t1 - 2, 11, m.ore, m.glow, r, 1);
        // front de taille : veines de minerai
        for (let k = 0; k < 9; k++) ore(x1 - 8 + r() * 14, t0 + 8 + r() * (t1 - t0 - 14), 3 + r() * 4);
      }
    }
  }
  TEX.set(key, c); return c;
}

// ------------------------------------------------------------ ciel
function skyState() {
  let t; if (skyMode === 'jour') t = 0.52; else if (skyMode === 'nuit') t = 0.02; else { const d = new Date(); t = (d.getHours() + d.getMinutes() / 60) / 24; }
  const e = Math.sin((t - 0.25) * TAU), day = clamp((e + 0.12) / 0.45, 0, 1), dusk = clamp(1 - Math.abs(e) / 0.28, 0, 1);
  return { t, e, day, dusk };
}

// ------------------------------------------------------------ éléments dessinés
function drawHat(x, hx, hy, r, k) {
  const t = performance.now() / 1000; x.save(); x.translate(hx, hy);
  const dome = (col) => { x.fillStyle = col; x.beginPath(); x.arc(0, -r * 0.15, r * 1.12, Math.PI, 0); x.fill(); x.fillRect(-r * 1.45, -r * 0.3, r * 2.9, r * 0.38); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(-r * 0.35, -r * 0.65, r * 0.32, 0, TAU); x.fill(); x.fillStyle = '#fef08a'; x.beginPath(); x.arc(r * 0.75, -r * 0.55, r * 0.3, 0, TAU); x.fill(); };
  switch (k) {
    case 'rouge': dome('#dc2626'); break; case 'bleu': dome('#2563eb'); break; case 'vert': dome('#16a34a'); break; case 'dore': dome('#facc15'); x.strokeStyle = '#fff7ae'; x.lineWidth = 1; x.stroke(); break;
    case 'fete': { x.fillStyle = '#ec4899'; x.beginPath(); x.moveTo(-r * 0.9, -r * 0.4); x.lineTo(r * 0.9, -r * 0.4); x.lineTo(0, -r * 2.6); x.fill(); x.strokeStyle = '#fde047'; x.lineWidth = r * 0.25; x.beginPath(); x.moveTo(-r * 0.5, -r * 1.1); x.lineTo(r * 0.55, -r * 1.25); x.moveTo(-r * 0.2, -r * 1.8); x.lineTo(r * 0.3, -r * 1.9); x.stroke(); x.fillStyle = '#fde047'; x.beginPath(); x.arc(0, -r * 2.65, r * 0.35, 0, TAU); x.fill(); break; }
    case 'cowboy': x.fillStyle = '#92400e'; x.beginPath(); x.ellipse(0, -r * 0.45, r * 2, r * 0.45, 0, 0, TAU); x.fill(); x.fillStyle = '#a16207'; x.beginPath(); x.roundRect(-r * 0.95, -r * 1.7, r * 1.9, r * 1.3, r * 0.5); x.fill(); x.fillStyle = '#451a03'; x.fillRect(-r * 0.95, -r * 0.75, r * 1.9, r * 0.25); break;
    case 'pirate': x.fillStyle = '#111827'; x.beginPath(); x.moveTo(-r * 1.8, -r * 0.4); x.quadraticCurveTo(0, -r * 2.6, r * 1.8, -r * 0.4); x.quadraticCurveTo(0, -r * 0.9, -r * 1.8, -r * 0.4); x.fill(); x.fillStyle = '#f9fafb'; x.beginPath(); x.arc(0, -r * 1.15, r * 0.3, 0, TAU); x.fill(); break;
    case 'viking': x.fillStyle = '#9ca3af'; x.beginPath(); x.arc(0, -r * 0.2, r * 1.1, Math.PI, 0); x.fill(); x.fillStyle = '#6b7280'; x.fillRect(-r * 1.15, -r * 0.35, r * 2.3, r * 0.3); x.strokeStyle = '#f5f5f4'; x.lineWidth = r * 0.45; x.lineCap = 'round';
      x.beginPath(); x.moveTo(-r * 0.9, -r * 0.7); x.quadraticCurveTo(-r * 2, -r * 1, -r * 1.7, -r * 2.2); x.moveTo(r * 0.9, -r * 0.7); x.quadraticCurveTo(r * 2, -r * 1, r * 1.7, -r * 2.2); x.stroke(); break;
    case 'sorcier': x.fillStyle = '#4c1d95'; x.beginPath(); x.ellipse(0, -r * 0.45, r * 1.9, r * 0.4, 0, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-r * 0.95, -r * 0.5); x.lineTo(r * 0.95, -r * 0.5); x.quadraticCurveTo(r * 0.3, -r * 2, r * 1.3, -r * 3.1); x.quadraticCurveTo(-r * 0.4, -r * 2.2, -r * 0.95, -r * 0.5); x.fill(); x.fillStyle = '#fde047'; x.font = `${r * 0.9}px sans-serif`; x.fillText('✦', -r * 0.3, -r * 1.2); break;
    case 'chef': x.fillStyle = '#fff'; for (const [a, b, c] of [[-0.6, -1.5, 0.75], [0.6, -1.5, 0.75], [0, -1.9, 0.85]]) { x.beginPath(); x.arc(a * r, b * r, c * r, 0, TAU); x.fill(); } x.fillRect(-r, -r * 1.2, r * 2, r * 0.9); x.fillStyle = '#e5e7eb'; x.fillRect(-r, -r * 0.5, r * 2, r * 0.2); break;
    case 'lapin': dome('#facc15'); x.fillStyle = '#f9fafb'; for (const s of [-1, 1]) { x.save(); x.rotate(s * 0.25); x.beginPath(); x.ellipse(s * r * 0.5, -r * 2.2, r * 0.42, r * 1.25, 0, 0, TAU); x.fill(); x.fillStyle = '#f9a8d4'; x.beginPath(); x.ellipse(s * r * 0.5, -r * 2.2, r * 0.2, r * 0.9, 0, 0, TAU); x.fill(); x.fillStyle = '#f9fafb'; x.restore(); } break;
    case 'couronne': x.fillStyle = '#facc15'; x.beginPath(); x.moveTo(-r, -r * 0.3); x.lineTo(-r, -r * 1.5); x.lineTo(-r * 0.5, -r * 0.9); x.lineTo(0, -r * 1.8); x.lineTo(r * 0.5, -r * 0.9); x.lineTo(r, -r * 1.5); x.lineTo(r, -r * 0.3); x.fill();
      x.fillStyle = '#e11d48'; x.beginPath(); x.arc(0, -r * 0.65, r * 0.22, 0, TAU); x.fill(); x.fillStyle = '#2563eb'; x.beginPath(); x.arc(-r * 0.6, -r * 0.6, r * 0.16, 0, TAU); x.arc(r * 0.6, -r * 0.6, r * 0.16, 0, TAU); x.fill(); break;
    case 'plongeur': x.fillStyle = '#b45309'; x.beginPath(); x.arc(0, r * 0.1, r * 1.5, 0, TAU); x.fill(); x.fillStyle = '#7dd3fc'; x.beginPath(); x.arc(r * 0.35, 0, r * 0.75, 0, TAU); x.fill(); x.strokeStyle = '#78350f'; x.lineWidth = r * 0.25; x.stroke(); x.fillStyle = '#fcd34d'; for (const a of [0, 2.1, 4.2]) { x.beginPath(); x.arc(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3, r * 0.2, 0, TAU); x.fill(); } break;
    case 'ange': x.strokeStyle = '#fde047'; x.lineWidth = r * 0.35; x.beginPath(); x.ellipse(0, -r * 1.7, r * 1.05, r * 0.35, 0, 0, TAU); x.stroke(); x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(254,240,138,.5)'; x.lineWidth = r * 0.8; x.stroke(); x.restore(); break;
    case 'robot': x.fillStyle = '#94a3b8'; x.beginPath(); x.roundRect(-r * 1.15, -r * 1.3, r * 2.3, r * 2.2, r * 0.35); x.fill(); x.fillStyle = '#0f172a'; x.fillRect(-r * 0.8, -r * 0.6, r * 1.6, r * 0.55); x.fillStyle = '#22d3ee'; x.fillRect(-r * 0.6, -r * 0.5, r * 0.4, r * 0.35); x.fillRect(r * 0.2, -r * 0.5, r * 0.4, r * 0.35); x.strokeStyle = '#64748b'; x.lineWidth = r * 0.2; x.beginPath(); x.moveTo(0, -r * 1.3); x.lineTo(0, -r * 2); x.stroke(); x.fillStyle = '#ef4444'; x.beginPath(); x.arc(0, -r * 2.1, r * 0.25, 0, TAU); x.fill(); break;
    case 'citrouille': x.fillStyle = '#ea580c'; for (const o of [-0.6, 0, 0.6]) { x.beginPath(); x.ellipse(o * r, -r * 0.2, r * 0.75, r * 1.15, 0, 0, TAU); x.fill(); } x.fillStyle = '#15803d'; x.fillRect(-r * 0.15, -r * 1.6, r * 0.3, r * 0.5); x.fillStyle = '#fde047'; x.beginPath(); x.moveTo(-r * 0.6, -r * 0.5); x.lineTo(-r * 0.3, -r * 0.9); x.lineTo(0, -r * 0.5); x.moveTo(r * 0.1, -r * 0.5); x.lineTo(r * 0.4, -r * 0.9); x.lineTo(r * 0.7, -r * 0.5); x.fill(); break;
    case 'astronaute': x.strokeStyle = 'rgba(224,242,254,.9)'; x.lineWidth = r * 0.25; x.fillStyle = 'rgba(186,230,253,.25)'; x.beginPath(); x.arc(0, r * 0.1, r * 1.45, 0, TAU); x.fill(); x.stroke(); x.strokeStyle = '#e5e7eb'; x.beginPath(); x.moveTo(r * 0.6, -r * 1.2); x.lineTo(r * 1, -r * 2.1); x.stroke(); x.fillStyle = '#ef4444'; x.beginPath(); x.arc(r * 1, -r * 2.2, r * 0.25, 0, TAU); x.fill(); break;
    case 'diable': dome('#991b1b'); x.fillStyle = '#dc2626'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * r * 0.5, -r * 0.9); x.quadraticCurveTo(s * r * 1.3, -r * 1.4, s * r * 1.1, -r * 2.3); x.quadraticCurveTo(s * r * 0.8, -r * 1.5, s * r * 0.15, -r * 1.1); x.fill(); } break;
    case 'ninja': x.fillStyle = '#111827'; x.beginPath(); x.arc(0, -r * 0.15, r * 1.15, Math.PI, 0); x.fill(); x.fillStyle = '#dc2626'; x.fillRect(-r * 1.2, -r * 0.65, r * 2.4, r * 0.4); x.beginPath(); x.moveTo(-r * 1.1, -r * 0.5); x.lineTo(-r * 2, -r * 0.1 + Math.sin(t * 6) * r * 0.2); x.lineTo(-r * 1.9, -r * 0.5); x.fill(); break;
    case 'pharaon': x.fillStyle = '#1d4ed8'; x.beginPath(); x.moveTo(-r * 1.4, r * 0.6); x.lineTo(-r * 1.1, -r * 1.3); x.lineTo(r * 1.1, -r * 1.3); x.lineTo(r * 1.4, r * 0.6); x.fill(); x.fillStyle = '#facc15'; for (let k = 0; k < 4; k++) x.fillRect(-r * 1.3 + k * 0.05 * r, -r * 1 + k * r * 0.45, r * 2.6 - k * 0.1 * r, r * 0.16); x.beginPath(); x.arc(0, -r * 1.45, r * 0.3, 0, TAU); x.fill(); break;
    case 'champignon': x.fillStyle = '#dc2626'; x.beginPath(); x.ellipse(0, -r * 0.6, r * 1.8, r * 1.2, 0, Math.PI, 0); x.fill(); x.fillStyle = '#fff'; for (const [a, b, c] of [[-0.9, -1.1, 0.3], [0.3, -1.5, 0.35], [1, -0.9, 0.25]]) { x.beginPath(); x.arc(a * r, b * r, c * r, 0, TAU); x.fill(); } break;
    case 'alien': dome('#4ade80'); x.strokeStyle = '#16a34a'; x.lineWidth = r * 0.2; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * r * 0.4, -r * 1.1); x.lineTo(s * r * 0.9, -r * 2.3); x.stroke(); x.fillStyle = '#a3e635'; x.beginPath(); x.arc(s * r * 0.9, -r * 2.4, r * 0.32, 0, TAU); x.fill(); } break;
    case 'samourai': x.fillStyle = '#7f1d1d'; x.beginPath(); x.arc(0, -r * 0.15, r * 1.2, Math.PI, 0); x.fill(); x.fillStyle = '#292524'; x.beginPath(); x.moveTo(-r * 1.8, r * 0.1); x.lineTo(-r * 1.2, -r * 0.4); x.lineTo(r * 1.2, -r * 0.4); x.lineTo(r * 1.8, r * 0.1); x.fill(); x.fillStyle = '#facc15'; x.beginPath(); x.moveTo(0, -r * 1); x.quadraticCurveTo(-r * 1.4, -r * 1.6, -r * 1.3, -r * 2.4); x.quadraticCurveTo(-r * 0.6, -r * 1.6, 0, -r * 1.4); x.quadraticCurveTo(r * 0.6, -r * 1.6, r * 1.3, -r * 2.4); x.quadraticCurveTo(r * 1.4, -r * 1.6, 0, -r * 1); x.fill(); break;
    case 'licorne': dome('#f5d0fe'); x.fillStyle = '#fde047'; x.beginPath(); x.moveTo(-r * 0.3, -r * 1.1); x.lineTo(0, -r * 3); x.lineTo(r * 0.3, -r * 1.1); x.fill(); x.strokeStyle = '#f472b6'; x.lineWidth = r * 0.1; for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(-r * 0.3 + k * 0.05 * r, -r * (1.1 + k * 0.45)); x.lineTo(r * 0.3 - k * 0.05 * r, -r * (1.3 + k * 0.45)); x.stroke(); } break;
    case 'cosmos': { const cg = x.createLinearGradient(-r, -r * 1.3, r, r * 0.3); cg.addColorStop(0, '#312e81'); cg.addColorStop(0.5, '#7c3aed'); cg.addColorStop(1, '#0ea5e9'); x.fillStyle = cg; x.beginPath(); x.arc(0, -r * 0.15, r * 1.2, Math.PI, 0); x.fill(); x.fillRect(-r * 1.45, -r * 0.3, r * 2.9, r * 0.38); x.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { x.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + k); x.fillRect(-r * 0.9 + k * r * 0.33, -r * (0.5 + (k % 3) * 0.25), r * 0.12, r * 0.12); } x.globalAlpha = 1; break; }
    default: dome('#facc15');
  }
  x.restore();
}
function drawMiner(x, px, py, o) {
  const s = o.scale || 1; x.save(); x.translate(px, py); x.scale((o.dir || 1) * s, s);
  x.lineCap = 'round';
  if (o.sit) {
    x.strokeStyle = '#1e3a8a'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(-2, -7); x.lineTo(6, -6); x.lineTo(7, 0); x.moveTo(2, -7); x.lineTo(9, -6); x.lineTo(10, 0); x.stroke();
    x.fillStyle = '#1d4ed8'; x.beginPath(); x.roundRect(-5, -18, 10, 12, 3); x.fill();
    x.fillStyle = '#f2c79b'; x.beginPath(); x.arc(0, -23, 5, 0, TAU); x.fill(); drawHat(x, 0, -24, 5, o.hat);
    x.restore(); return;
  }
  const w = o.walk != null ? Math.sin(o.walk) * 4 : 0;
  x.strokeStyle = '#1e3a8a'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(-2, -9); x.lineTo(-2 - w, 0); x.moveTo(2, -9); x.lineTo(2 + w, 0); x.stroke();
  x.fillStyle = '#292524'; x.fillRect(-4 - w, -1.5, 5, 2.5); x.fillRect(w, -1.5, 5, 2.5);
  if (o.carry) { x.fillStyle = '#8b6b3e'; x.beginPath(); x.arc(-7, -17, 6.5, 0, TAU); x.fill(); x.fillStyle = o.ore; x.beginPath(); x.arc(-7, -21, 3.2, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(-8, -22, 1.5, 1.5); }
  x.fillStyle = '#2563eb'; x.beginPath(); x.roundRect(-5, -20, 10, 12, 3); x.fill(); x.fillStyle = '#1d4ed8'; x.fillRect(-5, -14, 10, 2);
  x.fillStyle = '#f97316'; x.fillRect(-4, -20, 2, 5); x.fillRect(2, -20, 2, 5);
  x.fillStyle = '#f2c79b'; x.beginPath(); x.arc(0, -25, 5, 0, TAU); x.fill(); x.fillStyle = '#1c1917'; x.fillRect(2, -26, 1.4, 1.6);
  drawHat(x, 0, -26, 5, o.hat);
  x.save(); x.translate(1, -16); x.rotate(o.swing ?? (o.carry ? -0.5 : 0.7));
  x.strokeStyle = '#f2c79b'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(7, 0); x.stroke();
  x.strokeStyle = '#78350f'; x.lineWidth = 2; x.beginPath(); x.moveTo(4, 0); x.lineTo(16, 0); x.stroke();
  x.strokeStyle = '#a8a29e'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(14, -6); x.quadraticCurveTo(18, 0, 14, 6); x.stroke();
  x.restore();
  x.restore();
  if (o.lamp) { // faisceau de la lampe frontale
    x.save(); x.globalCompositeOperation = 'lighter'; const d = o.dir || 1, lx = px + 4 * d * s, ly = py - 30 * s;
    const gr = x.createLinearGradient(lx, ly, lx + 60 * d, ly); gr.addColorStop(0, 'rgba(254,240,138,.28)'); gr.addColorStop(1, 'rgba(254,240,138,0)');
    x.fillStyle = gr; x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx + 60 * d, ly - 14); x.lineTo(lx + 60 * d, ly + 22); x.closePath(); x.fill(); x.restore();
  }
}
function drawManager(x, px, py, mg, t, boosted) {
  if (!mg) return;
  const col = RC[mg.r] || '#fff';
  x.save(); x.translate(px, py);
  const glow = x.createRadialGradient(0, -2, 2, 0, -2, 22); glow.addColorStop(0, rgba(col, boosted ? 0.7 : 0.4)); glow.addColorStop(1, rgba(col, 0)); x.fillStyle = glow; x.beginPath(); x.ellipse(0, -2, 22, 7, 0, 0, TAU); x.fill();
  if (boosted) { x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = rgba(col, 0.6 + 0.3 * Math.sin(t * 10)); x.lineWidth = 2; x.beginPath(); x.arc(0, -16, 18 + Math.sin(t * 8) * 2, 0, TAU); x.stroke(); x.restore(); }
  x.strokeStyle = '#111827'; x.lineWidth = 3.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(-2, -9); x.lineTo(-2, 0); x.moveTo(2, -9); x.lineTo(2, 0); x.stroke();
  x.fillStyle = '#1f2937'; x.beginPath(); x.roundRect(-6, -21, 12, 13, 3); x.fill();
  x.fillStyle = '#f9fafb'; x.beginPath(); x.moveTo(-2, -21); x.lineTo(2, -21); x.lineTo(0, -16); x.fill(); x.fillStyle = col; x.fillRect(-1, -19, 2, 7);
  x.fillStyle = '#d6b48a'; x.fillRect(5, -17, 6, 8); x.fillStyle = '#fff'; x.fillRect(6, -16, 4, 6);
  x.fillStyle = '#f2c79b'; x.beginPath(); x.arc(0, -26, 5, 0, TAU); x.fill();
  if (mg.r >= 4) { drawHat(x, 0, -27, 5, 'couronne'); } else { x.fillStyle = '#111827'; x.beginPath(); x.ellipse(0, -29, 7, 1.8, 0, 0, TAU); x.fill(); x.beginPath(); x.roundRect(-4.5, -35, 9, 6, 3); x.fill(); x.fillStyle = col; x.fillRect(-4.5, -31, 9, 1.6); }
  if (boosted) { x.fillStyle = '#fde047'; x.font = '12px sans-serif'; x.textAlign = 'center'; x.fillText('⚡', -12 + Math.sin(t * 6) * 2, -32); x.fillText('⚡', 12 - Math.sin(t * 6) * 2, -30); }
  x.restore();
}
function drawTruck(x, px, py, dir, loaded, t, ore, moving) {
  x.save(); x.translate(px, py); x.scale(dir, 1);
  x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(0, 1, 26, 3, 0, 0, TAU); x.fill();
  x.fillStyle = '#b91c1c'; x.beginPath(); x.roundRect(-24, -16, 30, 11, 2); x.fill();
  if (loaded) { x.fillStyle = ore; x.beginPath(); x.moveTo(-23, -16); x.quadraticCurveTo(-9, -27, 5, -16); x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(-12, -21, 2, 2); x.fillRect(-6, -19, 2, 2); }
  x.fillStyle = '#facc15'; x.beginPath(); x.roundRect(6, -20, 16, 15, [4, 6, 2, 2]); x.fill();
  x.fillStyle = '#7dd3fc'; x.fillRect(12, -18, 8, 6); x.fillStyle = '#334155'; x.fillRect(-24, -6, 46, 3);
  for (const wx of [-15, 14]) { x.fillStyle = '#111'; x.beginPath(); x.arc(wx, -2, 5, 0, TAU); x.fill(); x.strokeStyle = '#9ca3af'; x.lineWidth = 1.5; x.beginPath(); const a = moving ? t * 12 : 0; x.moveTo(wx + Math.cos(a) * 3.5, -2 + Math.sin(a) * 3.5); x.lineTo(wx - Math.cos(a) * 3.5, -2 - Math.sin(a) * 3.5); x.stroke(); }
  x.restore();
}
function drawCreature(x, c, px, py, t, fl) {
  const W = fl ? '#ffffff' : null; x.save(); x.translate(px, py);
  if (c.kind === 'chauve') {
    const f = Math.sin(t * 16) * 0.8; x.fillStyle = W || '#3b0764';
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * 18, -14 - f * 10, s * 34, -4 - f * 14); x.quadraticCurveTo(s * 26, 0, s * 24, 6); x.quadraticCurveTo(s * 16, 2, s * 12, 8); x.quadraticCurveTo(s * 6, 2, 0, 4); x.fill(); }
    x.fillStyle = W || '#4c1d95'; x.beginPath(); x.ellipse(0, 0, 9, 11, 0, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-6, -8); x.lineTo(-4, -16); x.lineTo(-1, -9); x.moveTo(6, -8); x.lineTo(4, -16); x.lineTo(1, -9); x.fill();
    x.fillStyle = '#f87171'; x.beginPath(); x.arc(-3.5, -3, 2, 0, TAU); x.arc(3.5, -3, 2, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.fillRect(-3, 3, 1.5, 3); x.fillRect(1.5, 3, 1.5, 3);
  } else if (c.kind === 'taupe') {
    const b = Math.abs(Math.sin(t * 10)) * 2; x.translate(0, -b);
    x.strokeStyle = W || '#fda4af'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-18, -6); x.quadraticCurveTo(-32, -12, -36, -2); x.stroke();
    x.fillStyle = W || '#57534e'; x.beginPath(); x.ellipse(0, -10, 20, 12, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(18, -12, 10, 8, -0.2, 0, TAU); x.fill();
    x.fillStyle = W || '#fda4af'; x.beginPath(); x.arc(27, -12, 3, 0, TAU); x.arc(13, -20, 4, 0, TAU); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(20, -15, 2, 0, TAU); x.fill();
    x.fillStyle = W || '#facc15'; x.beginPath(); x.ellipse(-4, -22, 7, 5, 0.3, 0, TAU); x.fill(); // sac volé
  } else if (c.kind === 'spectre') {
    const fl2 = Math.sin(t * 3) * 4; x.translate(0, fl2); x.globalAlpha = 0.82;
    x.fillStyle = W || 'rgba(186,230,253,.85)'; x.beginPath(); x.moveTo(-16, 10); x.quadraticCurveTo(-18, -24, 0, -26); x.quadraticCurveTo(18, -24, 16, 10);
    for (let k = 0; k < 4; k++) x.quadraticCurveTo(12 - k * 8, 18 + (k % 2 ? -4 : 4) + Math.sin(t * 6 + k) * 2, 8 - k * 8, 10); x.fill();
    x.globalAlpha = 1; x.fillStyle = '#0c4a6e'; x.beginPath(); x.ellipse(-6, -10, 3.2, 4.6, 0, 0, TAU); x.ellipse(6, -10, 3.2, 4.6, 0, 0, TAU); x.fill();
    x.fillStyle = '#facc15'; x.beginPath(); x.arc(0, -25, 9, Math.PI, 0); x.fill(); x.fillStyle = '#fef08a'; x.beginPath(); x.arc(5, -28, 2.4, 0, TAU); x.fill();
  } else if (c.kind === 'golem') {
    const b = Math.sin(t * 3) * 2, rk = W || '#78716c', rk2 = W || '#57534e';
    x.translate(0, b);
    for (const s of [-1, 1]) { x.fillStyle = rk2; x.beginPath(); x.roundRect(s * 22 - 7, -38 + Math.sin(t * 3 + s) * 3, 14, 30, 6); x.fill(); }
    x.fillStyle = rk2; x.beginPath(); x.roundRect(-14, -12, 11, 12, 3); x.roundRect(3, -12, 11, 12, 3); x.fill();
    x.fillStyle = rk; x.beginPath(); x.moveTo(-18, -12); x.lineTo(-20, -40); x.lineTo(-8, -50); x.lineTo(10, -48); x.lineTo(20, -36); x.lineTo(17, -12); x.closePath(); x.fill();
    x.fillStyle = W || '#a8a29e'; x.beginPath(); x.roundRect(-10, -66, 20, 17, 5); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-10, -30); x.lineTo(0, -24); x.lineTo(8, -34); x.stroke();
    x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = S.mine.glow; x.shadowColor = S.mine.glow; x.shadowBlur = 10; x.fillRect(-6, -60, 4, 3); x.fillRect(2, -60, 4, 3); x.beginPath(); x.arc(0, -32, 4, 0, TAU); x.fill(); x.restore();
  } else if (c.kind === 'araignee') {
    const b = Math.sin(t * 9) * 2; x.translate(0, -b); x.strokeStyle = W || '#7c3aed'; x.lineWidth = 2.5;
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const ph = Math.sin(t * 12 + k * 1.3) * 4; x.beginPath(); x.moveTo(s * 6, -12); x.quadraticCurveTo(s * (18 + k * 3), -28 + k * 4 + ph, s * (24 + k * 4), -2 + ph * 0.3); x.stroke(); }
    x.fillStyle = W || '#4c1d95'; x.beginPath(); x.ellipse(-8, -14, 14, 11, 0, 0, TAU); x.fill(); x.fillStyle = W || '#6d28d9'; x.beginPath(); x.ellipse(8, -14, 8, 7, 0, 0, TAU); x.fill();
    x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(196,181,253,.8)'; for (const [cx2, cy2] of [[-12, -20], [-4, -22], [-10, -10]]) { x.beginPath(); x.moveTo(cx2, cy2 - 5); x.lineTo(cx2 + 3, cy2); x.lineTo(cx2, cy2 + 5); x.lineTo(cx2 - 3, cy2); x.fill(); } x.restore();
    x.fillStyle = '#ef4444'; for (const [ex, ey] of [[11, -17], [14, -15], [11, -13]]) { x.beginPath(); x.arc(ex, ey, 1.6, 0, TAU); x.fill(); }
  } else if (c.kind === 'ver') {
    x.fillStyle = W || '#a16207'; for (let k = 6; k >= 0; k--) { const sx2 = -36 + k * 10, sy2 = -10 - Math.abs(Math.sin(t * 4 - k * 0.6)) * 10 - (k > 4 ? (k - 4) * 8 : 0); x.beginPath(); x.ellipse(sx2, sy2, 11 - k * 0.3, 10, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1.5; x.stroke(); }
    const hx = 26, hy = -34 - Math.abs(Math.sin(t * 4 - 3.6)) * 10; x.fillStyle = W || '#ca8a04'; x.beginPath(); x.arc(hx, hy, 12, 0, TAU); x.fill(); x.fillStyle = '#450a0a'; x.beginPath(); x.arc(hx + 4, hy, 7, 0, TAU); x.fill();
    x.fillStyle = '#fef3c7'; for (let k = 0; k < 8; k++) { const an = k / 8 * TAU; x.beginPath(); x.moveTo(hx + 4 + Math.cos(an) * 7, hy + Math.sin(an) * 7); x.lineTo(hx + 4 + Math.cos(an) * 3, hy + Math.sin(an) * 3); x.lineTo(hx + 4 + Math.cos(an + 0.3) * 7, hy + Math.sin(an + 0.3) * 7); x.fill(); }
  } else if (c.kind === 'elem') {
    const fl = Math.sin(t * 5); x.save(); x.globalCompositeOperation = 'lighter';
    const gg = x.createRadialGradient(0, -30, 4, 0, -30, 46); gg.addColorStop(0, 'rgba(253,224,71,.9)'); gg.addColorStop(0.5, 'rgba(249,115,22,.55)'); gg.addColorStop(1, 'rgba(220,38,38,0)'); x.fillStyle = W || gg; x.beginPath(); x.arc(0, -30, 46, 0, TAU); x.fill(); x.restore();
    x.fillStyle = W || '#292524'; x.beginPath(); x.moveTo(-16, 0); x.lineTo(-20, -30); x.lineTo(-10, -52 + fl * 3); x.lineTo(10, -54 - fl * 3); x.lineTo(20, -30); x.lineTo(16, 0); x.closePath(); x.fill();
    x.strokeStyle = '#f97316'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-12, -6); x.lineTo(-6, -24); x.lineTo(4, -18); x.lineTo(10, -40); x.moveTo(-8, -40); x.lineTo(0, -30); x.stroke();
    for (const s of [-1, 1]) { x.fillStyle = W || '#1c1917'; x.beginPath(); x.ellipse(s * 26, -30 + Math.sin(t * 4 + s) * 4, 8, 12, s * 0.4, 0, TAU); x.fill(); }
    x.fillStyle = '#fde047'; x.fillRect(-7, -44, 4, 4); x.fillRect(3, -44, 4, 4);
    if (Math.random() < 0.4) P.push({ x: px + (Math.random() - 0.5) * 30, y: py - 50, vx: (Math.random() - 0.5) * 30, vy: -50 - Math.random() * 40, life: 0.8, max: 0.8, c: Math.random() < 0.5 ? '#f97316' : '#fde047', s: 3, glow: 1, gr: -10 });
  } else if (c.kind === 'kraken') {
    x.strokeStyle = W || '#be185d'; x.lineCap = 'round';
    for (let k = 0; k < 6; k++) { const sx2 = -30 + k * 12, ph = t * 3 + k; x.lineWidth = 7 - Math.abs(k - 2.5); x.beginPath(); x.moveTo(sx2 * 0.5, -24); x.bezierCurveTo(sx2, -6, sx2 + Math.sin(ph) * 16, 2, sx2 + Math.sin(ph + 1) * 22, -10 + Math.cos(ph) * 8); x.stroke(); }
    x.fillStyle = W || '#db2777'; x.beginPath(); x.ellipse(0, -44, 24, 28, 0, 0, TAU); x.fill(); x.fillStyle = W || '#f9a8d4'; for (const [sx2, sy2] of [[-10, -56], [6, -62], [12, -46]]) { x.beginPath(); x.arc(sx2, sy2, 3, 0, TAU); x.fill(); }
    x.fillStyle = '#fef3c7'; x.beginPath(); x.ellipse(-9, -36, 6, 7, 0, 0, TAU); x.ellipse(9, -36, 6, 7, 0, 0, TAU); x.fill(); x.fillStyle = '#111'; x.fillRect(-10, -40, 2.5, 8); x.fillRect(8, -40, 2.5, 8);
  } else if (c.kind === 'liche') {
    const fl = Math.sin(t * 2) * 4; x.translate(0, fl);
    x.fillStyle = W || '#1e1b4b'; x.beginPath(); x.moveTo(-22, 0); x.quadraticCurveTo(-18, -40, 0, -52); x.quadraticCurveTo(18, -40, 22, 0); for (let k = 0; k < 5; k++) x.lineTo(22 - (k + 0.5) * 8.8, (k % 2 ? -6 : 4)); x.closePath(); x.fill();
    x.fillStyle = W || '#e7e5e4'; x.beginPath(); x.arc(0, -56, 11, 0, TAU); x.fill(); x.fillRect(-6, -48, 12, 6);
    x.fillStyle = '#22d3ee'; x.shadowColor = '#22d3ee'; x.shadowBlur = 12; x.beginPath(); x.arc(-4, -57, 2.6, 0, TAU); x.arc(4, -57, 2.6, 0, TAU); x.fill(); x.shadowBlur = 0;
    x.fillStyle = '#facc15'; x.beginPath(); x.moveTo(-11, -64); x.lineTo(-8, -74); x.lineTo(-3, -66); x.lineTo(0, -76); x.lineTo(3, -66); x.lineTo(8, -74); x.lineTo(11, -64); x.fill();
    x.strokeStyle = '#78716c'; x.lineWidth = 3; x.beginPath(); x.moveTo(26, 6); x.lineTo(26, -60); x.stroke();
    x.save(); x.globalCompositeOperation = 'lighter'; const og = x.createRadialGradient(26, -66, 0, 26, -66, 14); og.addColorStop(0, 'rgba(103,232,249,1)'); og.addColorStop(1, 'rgba(103,232,249,0)'); x.fillStyle = og; x.beginPath(); x.arc(26, -66, 14, 0, TAU); x.fill(); x.restore();
  } else {
    const f = Math.sin(t * 6); x.fillStyle = W || '#b91c1c';
    for (const s of [-1]) { x.beginPath(); x.moveTo(-4, -30); x.quadraticCurveTo(-10 * s, -64 - f * 10, -36, -60 - f * 12); x.lineTo(-26, -40); x.lineTo(-18, -44); x.lineTo(-10, -30); x.fill(); }
    x.strokeStyle = W || '#991b1b'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(-20, -18); x.quadraticCurveTo(-40, -10, -46, -26 + f * 4); x.stroke();
    x.fillStyle = W || '#dc2626'; x.beginPath(); x.ellipse(0, -22, 24, 14, 0, 0, TAU); x.fill(); x.fillStyle = W || '#fca5a5'; x.beginPath(); x.ellipse(2, -16, 15, 6, 0, 0, TAU); x.fill();
    x.strokeStyle = W || '#dc2626'; x.lineWidth = 9; x.beginPath(); x.moveTo(16, -28); x.quadraticCurveTo(26, -44, 34, -46); x.stroke();
    x.fillStyle = W || '#dc2626'; x.beginPath(); x.ellipse(40, -46, 12, 8, 0.2, 0, TAU); x.fill(); x.fillStyle = W || '#fde68a'; x.beginPath(); x.moveTo(34, -53); x.lineTo(30, -62); x.lineTo(38, -54); x.fill();
    x.fillStyle = '#fde047'; x.beginPath(); x.arc(42, -49, 2.4, 0, TAU); x.fill();
    x.fillStyle = W || '#7f1d1d'; for (const lx of [-12, 10]) x.fillRect(lx, -12, 6, 12);
    if (Math.sin(t * 1.3) > 0.6) for (let k = 0; k < 2; k++) P.push({ x: px + 52, y: py - 44, vx: 90 + Math.random() * 80, vy: (Math.random() - 0.5) * 40, life: 0.5, max: 0.5, c: Math.random() < 0.5 ? '#f97316' : '#fde047', s: 4, glow: 1, gr: -20 });
  }
  x.restore();
}

// ------------------------------------------------------------ dessin de la scène
function drawSurface(x, row, t, sk) {
  const m = S.mine, B = BIO[m.biome], W = L.W, y0 = row.y, gy = L.gy, space2 = m.biome === 'neant', hell = m.biome === 'enfer', lune = m.biome === 'lune' || space2, volc = m.biome === 'volcan' || hell, sea = m.biome === 'ocean', sky2 = m.biome === 'celeste';
  const day = lune ? 0 : sea ? 0.85 : sky2 ? Math.max(0.75, sk.day) : sk.day, r = rng(hstr(m.id + 'sky'));
  let top = lune ? B.sky[0] : mixc(NIGHT[0], B.sky[0], day), bot = lune ? B.sky[1] : mixc(NIGHT[1], B.sky[1], day);
  const gr = x.createLinearGradient(0, y0, 0, gy); gr.addColorStop(0, top); gr.addColorStop(1, bot); x.fillStyle = gr; x.fillRect(0, y0, W, gy - y0);
  if (!lune && sk.dusk > 0.05) { const g2 = x.createLinearGradient(0, y0, 0, gy); g2.addColorStop(0, 'rgba(251,146,60,0)'); g2.addColorStop(1, `rgba(251,146,60,${0.5 * sk.dusk})`); x.fillStyle = g2; x.fillRect(0, y0, W, gy - y0); }
  if (sea) { // sous la mer : rayons de lumière, bulles, poissons
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 6; k++) { const bx = (k * 173 + Math.sin(t * 0.3 + k) * 40) % W; const g5 = x.createLinearGradient(0, y0, 0, gy); g5.addColorStop(0, 'rgba(165,243,252,.22)'); g5.addColorStop(1, 'rgba(165,243,252,0)'); x.fillStyle = g5; x.beginPath(); x.moveTo(bx - 20, y0); x.lineTo(bx + 20, y0); x.lineTo(bx + 90, gy); x.lineTo(bx + 30, gy); x.fill(); }
    x.restore();
    x.fillStyle = 'rgba(224,242,254,.55)'; for (let k = 0; k < 40; k++) { const bx = (k * 61.7) % W + Math.sin(t * 2 + k) * 6, by = gy - ((t * (20 + k % 9 * 6) + k * 37) % (gy - y0)); x.beginPath(); x.arc(bx, by, 1.5 + k % 3, 0, TAU); x.fill(); }
    for (let k = 0; k < 5; k++) { const fx = ((t * (25 + k * 9) + k * 300) % (W + 80)) - 40, fy = y0 + 30 + k * 22 + Math.sin(t * 2 + k) * 6, dir = k % 2 ? -1 : 1, px2 = dir > 0 ? fx : W - fx;
      x.save(); x.translate(px2, fy); x.scale(dir, 1); x.fillStyle = ['#fb923c', '#facc15', '#38bdf8', '#f472b6', '#a3e635'][k]; x.beginPath(); x.ellipse(0, 0, 9, 5, 0, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-8, 0); x.lineTo(-15, -5); x.lineTo(-15, 5); x.fill(); x.fillStyle = '#0f172a'; x.beginPath(); x.arc(5, -1, 1.2, 0, TAU); x.fill(); x.restore(); }
  }
  if (sky2) { // royaume céleste : arc-en-ciel et îles flottantes
    x.save(); x.globalAlpha = 0.35; ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'].forEach((c, k) => { x.strokeStyle = c; x.lineWidth = 5; x.beginPath(); x.arc(L.SW * 0.62, gy + 30, 150 - k * 5, Math.PI, TAU); x.stroke(); }); x.restore();
    for (let k = 0; k < 3; k++) { const ix = L.SW * (0.25 + k * 0.28), iy = y0 + 40 + k * 18 + Math.sin(t * 0.8 + k) * 5;
      x.fillStyle = '#a8a29e'; x.beginPath(); x.moveTo(ix - 30, iy); x.lineTo(ix + 30, iy); x.lineTo(ix + 6, iy + 26); x.lineTo(ix - 8, iy + 20); x.fill(); x.fillStyle = '#86efac'; x.fillRect(ix - 30, iy - 4, 60, 5); x.fillStyle = '#fde68a'; x.fillRect(ix - 3, iy - 16, 6, 12); }
  }
  // étoiles
  const night = 1 - day;
  if (night > 0.05) for (let k = 0; k < 70; k++) { const sx = r() * W, sy = y0 + r() * (gy - y0) * 0.8, a = night * (0.4 + 0.6 * Math.abs(Math.sin(t * (0.5 + r()) + k))); x.fillStyle = `rgba(255,255,255,${a})`; x.fillRect(sx, sy, r() < 0.15 ? 2 : 1.2, r() < 0.15 ? 2 : 1.2); }
  // aurore
  if ((m.biome === 'cristal' || m.biome === 'neige') && night > 0.3 || m.biome === 'cristal') {
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { x.beginPath(); for (let xx = 0; xx <= W; xx += 16) x.lineTo(xx, y0 + 26 + k * 14 + Math.sin(xx / 90 + t * 0.6 + k) * 12); for (let xx = W; xx >= 0; xx -= 16) x.lineTo(xx, y0 + 50 + k * 14 + Math.sin(xx / 70 + t * 0.5 + k) * 10); x.fillStyle = `rgba(${k === 1 ? '167,139,250' : '52,211,153'},${0.12 * (m.biome === 'cristal' ? 1 : night)})`; x.fill(); }
    x.restore();
  }
  // soleil / lune / terre
  const a = (sk.t - 0.25) * TAU, cx = L.SW * 0.55, rx = L.SW * 0.45, ry = (gy - y0) * 0.85;
  if (!lune && !sea && sk.e > -0.15) { const sx = cx - Math.cos(a) * rx, sy = gy - Math.sin(a) * ry; const g3 = x.createRadialGradient(sx, sy, 4, sx, sy, 60); g3.addColorStop(0, 'rgba(255,247,174,.9)'); g3.addColorStop(1, 'rgba(255,247,174,0)'); x.fillStyle = g3; x.beginPath(); x.arc(sx, sy, 60, 0, TAU); x.fill(); x.fillStyle = volc ? '#fdba74' : '#fff7ae'; x.beginPath(); x.arc(sx, sy, 15, 0, TAU); x.fill(); }
  if (!lune && !sea && !sky2 && sk.e < 0.15) { const mx = cx + Math.cos(a) * rx, my = gy + Math.sin(a) * ry; x.fillStyle = '#e5e7eb'; x.beginPath(); x.arc(mx, my, 12, 0, TAU); x.fill(); x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.arc(mx - 3, my - 2, 3, 0, TAU); x.arc(mx + 4, my + 3, 2, 0, TAU); x.fill(); }
  if (space2) { // néant : galaxie spirale et trou noir
    const gx = L.SW * 0.3, gyy = y0 + (gy - y0) * 0.35; x.save(); x.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 260; k++) { const arm = k % 2, d = (k / 260) * 70, an = d / 14 + arm * Math.PI + t * 0.05; x.fillStyle = `rgba(${arm ? '196,181,253' : '125,211,252'},${0.5 - d / 180})`; x.fillRect(gx + Math.cos(an) * d * 1.6, gyy + Math.sin(an) * d * 0.6, 1.6, 1.6); }
    const bh = x.createRadialGradient(gx, gyy, 0, gx, gyy, 26); bh.addColorStop(0, 'rgba(255,255,255,.9)'); bh.addColorStop(1, 'rgba(167,139,250,0)'); x.fillStyle = bh; x.beginPath(); x.arc(gx, gyy, 26, 0, TAU); x.fill();
    const hx = L.SW * 0.78, hy = y0 + 52; for (let k = 0; k < 3; k++) { x.strokeStyle = `rgba(251,146,60,${0.55 - k * 0.15})`; x.lineWidth = 4 - k; x.beginPath(); x.ellipse(hx, hy, 46 + k * 9, 10 + k * 3, -0.25, 0, TAU); x.stroke(); }
    x.restore(); x.fillStyle = '#000'; x.beginPath(); x.arc(hx, hy, 18, 0, TAU); x.fill(); x.strokeStyle = 'rgba(254,215,170,.9)'; x.lineWidth = 2; x.beginPath(); x.arc(hx, hy, 19, 0, TAU); x.stroke();
  }
  if (hell) { // enfer : lueur de lave au sol et braises qui montent
    const lg = x.createLinearGradient(0, gy - 60, 0, gy); lg.addColorStop(0, 'rgba(239,68,68,0)'); lg.addColorStop(1, `rgba(249,115,22,${0.35 + 0.1 * Math.sin(t * 2)})`); x.fillStyle = lg; x.fillRect(0, gy - 60, W, 60);
    if (Math.random() < 0.5) P.push({ x: Math.random() * W, y: gy, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 50, life: 2.2, max: 2.2, c: Math.random() < 0.5 ? '#f97316' : '#fde047', s: 2, glow: 1, gr: -5 });
  }
  if (lune && !space2) { const ex = L.SW * 0.78, ey = y0 + 46; x.fillStyle = '#1d4ed8'; x.beginPath(); x.arc(ex, ey, 24, 0, TAU); x.fill(); x.fillStyle = '#16a34a'; x.beginPath(); x.ellipse(ex - 6, ey - 4, 9, 6, 0.6, 0, TAU); x.ellipse(ex + 9, ey + 8, 6, 4, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(ex + 2, ey - 14, 10, 3, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(ex + 10, ey, 24, -1.4, 1.4); x.fill(); }
  // nuages
  if (!lune && !sea) for (let k = 0; k < (sky2 ? 8 : 4); k++) { const cxx = ((k * 337 + t * (7 + k * 3)) % (W + 200)) - 100, cy = y0 + 22 + k * 15; x.fillStyle = volc ? `rgba(60,40,40,${0.6})` : `rgba(255,255,255,${0.35 + 0.5 * day})`; x.beginPath(); x.ellipse(cxx, cy, 30, 10, 0, 0, TAU); x.ellipse(cxx + 18, cy - 6, 20, 11, 0, 0, TAU); x.ellipse(cxx - 18, cy - 3, 16, 8, 0, 0, TAU); x.fill(); }
  // montagnes lointaines et collines
  const ridge = (base, amp, col, seed, step) => { const rr = rng(seed); x.fillStyle = col; x.beginPath(); x.moveTo(0, gy); let yy = base; for (let xx = 0; xx <= W + step; xx += step) { yy = clamp(yy + (rr() - 0.5) * amp, base - amp * 1.3, base + amp * 0.6); x.lineTo(xx, yy); } x.lineTo(W, gy); x.fill(); };
  ridge(gy - (gy - y0) * 0.42, 26, mixc(B.far, NIGHT[0], night * 0.6), hstr(m.id + 'f'), 34);
  if (volc) { const vx = L.SW * 0.7, vt = gy - (gy - y0) * 0.62; x.fillStyle = mixc('#3b1f1a', '#000', night * 0.4); x.beginPath(); x.moveTo(vx - 90, gy); x.lineTo(vx - 18, vt); x.lineTo(vx + 18, vt); x.lineTo(vx + 90, gy); x.fill(); x.fillStyle = '#f97316'; x.beginPath(); x.moveTo(vx - 18, vt); x.lineTo(vx + 18, vt); x.lineTo(vx + 8, vt + 24); x.lineTo(vx - 4, vt + 40); x.lineTo(vx - 10, vt + 14); x.fill();
    if (Math.random() < 0.25) P.push({ x: vx + (Math.random() - 0.5) * 16, y: vt, vx: 4 + (Math.random() - 0.5) * 14, vy: -22 - Math.random() * 20, life: 3, max: 3, c: 'rgba(87,83,78,.75)', s: 6 + Math.random() * 5, gr: -2, smoke: 1 });
    if (Math.random() < 0.15) P.push({ x: vx + (Math.random() - 0.5) * 10, y: vt, vx: (Math.random() - 0.5) * 60, vy: -70 - Math.random() * 50, life: 1.2, max: 1.2, c: Math.random() < 0.5 ? '#f97316' : '#fde047', s: 2.2, gr: 120, glow: 1 }); }
  ridge(gy - (gy - y0) * 0.2, 14, mixc(B.hill2, NIGHT[0], night * 0.55), hstr(m.id + 'h'), 28);
  // décor
  const rd = rng(hstr(m.id + 'deco'));
  for (let k = 0; k < Math.floor(W / 70); k++) {
    const dx = rd() * W, sc = 0.7 + rd() * 0.6; if (dx > L.EX0 - 20 && dx < L.EX1 + 60) continue; const dy = gy + 2;
    x.save(); x.translate(dx, dy); x.scale(sc, sc); const nd = night * 0.5;
    if (m.biome === 'prairie') { x.fillStyle = '#5b3a1a'; x.fillRect(-2, -16, 4, 16); x.fillStyle = mixc('#2f7d32', NIGHT[0], nd); x.beginPath(); x.arc(0, -22, 11, 0, TAU); x.arc(-7, -16, 8, 0, TAU); x.arc(7, -16, 8, 0, TAU); x.fill(); }
    else if (m.biome === 'desert') { x.fillStyle = mixc('#4d7c0f', NIGHT[0], nd); x.beginPath(); x.roundRect(-3, -26, 6, 26, 3); x.roundRect(-11, -18, 5, 10, 2.5); x.roundRect(6, -22, 5, 12, 2.5); x.fill(); x.fillRect(-9, -11, 7, 3); x.fillRect(2, -13, 7, 3); }
    else if (m.biome === 'neige') { x.fillStyle = mixc('#14532d', NIGHT[0], nd); for (let j = 0; j < 3; j++) { x.beginPath(); x.moveTo(-12 + j * 2.5, -6 - j * 9); x.lineTo(12 - j * 2.5, -6 - j * 9); x.lineTo(0, -22 - j * 9); x.fill(); } x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-4, -36); x.lineTo(4, -36); x.lineTo(0, -40); x.fill(); x.fillStyle = '#5b3a1a'; x.fillRect(-2, -6, 4, 6); }
    else if (m.biome === 'volcan') { x.fillStyle = '#292524'; x.beginPath(); x.moveTo(-10, 0); x.lineTo(-6, -12); x.lineTo(4, -14); x.lineTo(10, 0); x.fill(); x.strokeStyle = 'rgba(249,115,22,.8)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-4, -2); x.lineTo(-1, -9); x.lineTo(3, -5); x.stroke(); }
    else if (m.biome === 'cristal') { x.save(); x.globalCompositeOperation = 'lighter'; for (const [ox, h, ang] of [[0, 30, 0], [-7, 18, -0.3], [7, 20, 0.35]]) { x.save(); x.rotate(ang); x.fillStyle = `rgba(196,181,253,${0.55 + 0.25 * Math.sin(t * 2 + dx)})`; x.beginPath(); x.moveTo(ox - 4, 0); x.lineTo(ox, -h); x.lineTo(ox + 4, 0); x.fill(); x.restore(); } x.restore(); }
    else if (m.biome === 'ocean') { const sw = Math.sin(t * 1.6 + dx) * 4; x.strokeStyle = '#15803d'; x.lineWidth = 3; x.lineCap = 'round'; for (const o of [-5, 0, 5]) { x.beginPath(); x.moveTo(o, 0); x.quadraticCurveTo(o + sw, -14, o - sw * 0.5, -26 - Math.abs(o)); x.stroke(); } x.fillStyle = '#fb7185'; x.beginPath(); x.arc(10, -4, 4, 0, TAU); x.arc(14, -8, 3, 0, TAU); x.fill(); }
    else if (m.biome === 'enfer') { const fl = Math.sin(t * 8 + dx) * 2; x.fillStyle = '#1c1917'; x.beginPath(); x.moveTo(-8, 0); x.lineTo(-5, -26); x.lineTo(5, -26); x.lineTo(8, 0); x.fill(); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(249,115,22,.85)'; x.beginPath(); x.moveTo(-6, -26); x.quadraticCurveTo(-4, -40 - fl, 0, -46 - fl * 2); x.quadraticCurveTo(4, -40 + fl, 6, -26); x.fill(); x.fillStyle = 'rgba(253,224,71,.9)'; x.beginPath(); x.ellipse(0, -31, 3, 6, 0, 0, TAU); x.fill(); x.restore(); }
    else if (m.biome === 'neant') { x.save(); x.translate(0, -18 + Math.sin(t * 1.5 + dx) * 5); x.rotate(t * 0.4 + dx); x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(167,139,250,${0.6 + 0.3 * Math.sin(t * 3 + dx)})`; x.beginPath(); x.moveTo(0, -10); x.lineTo(6, 0); x.lineTo(0, 10); x.lineTo(-6, 0); x.fill(); x.restore(); }
    else if (m.biome === 'celeste') { x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(0, -6, 14, 7, 0, 0, TAU); x.ellipse(9, -10, 9, 6, 0, 0, TAU); x.ellipse(-9, -9, 8, 5, 0, 0, TAU); x.fill(); if (rd() < 0.3) { x.fillStyle = '#fbbf24'; x.fillRect(-2, -34, 4, 26); x.fillRect(-5, -36, 10, 3); } }
    else { x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(0, -2, 14, 4, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse(0, -3, 14, 4, 0, Math.PI, TAU); x.stroke(); }
    x.restore();
  }
  // sol
  x.fillStyle = mixc(B.hill, NIGHT[0], night * 0.5); x.fillRect(0, gy - 4, W, 8);
  const g4 = x.createLinearGradient(0, gy, 0, y0 + row.h); g4.addColorStop(0, mixc(B.ground, NIGHT[0], night * 0.5)); g4.addColorStop(0.08, mixc(B.ground, NIGHT[0], night * 0.5)); g4.addColorStop(0.1, shade(B.rock[0], -0.05)); g4.addColorStop(1, shade(B.rock[1], 0)); x.fillStyle = g4; x.fillRect(0, gy, W, y0 + row.h - gy);
  { const gh = (y0 + row.h - gy) * 0.09; texOver(x, 'donjon', 0.35, 0.55, 0, 0, gy + gh, W, y0 + row.h - gy - gh); if (SOLB[m.biome]) texOver(x, SOLB[m.biome], 0.25, 0.6, 0, 0, gy - 4, W, gh + 4); if (night > 0.05) { x.fillStyle = `rgba(5,8,22,${night * 0.45})`; x.fillRect(0, gy - 4, W, gh + 4); } }
  // neige qui tombe
  if (m.biome === 'neige') { x.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 50; k++) { const fx = (k * 97.3 + Math.sin(t + k) * 10 + t * 12) % W, fy = y0 + ((k * 53.1 + t * (18 + k % 7 * 3)) % (gy - y0)); x.fillRect(fx, fy, 2, 2); } }
  // route
  const bx = clamp(L.SW * 0.34, L.EX1 + 70, L.SW - 160), bw = clamp(L.SW * 0.22, 100, 150), roadY = gy + 14;
  x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(bx, roadY - 6, L.SW - bx, 14); x.strokeStyle = 'rgba(253,224,71,.4)'; x.setLineDash([10, 10]); x.lineWidth = 1.5; x.beginPath(); x.moveTo(bx, roadY + 1); x.lineTo(L.SW, roadY + 1); x.stroke(); x.setLineDash([]);
  // entrepôt
  const bh = 64, by = gy - bh, wr = m.ware;
  x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(bx + 6, gy - 2, bw, 6);
  x.fillStyle = mixc('#a0522d', NIGHT[0], night * 0.45); x.fillRect(bx, by, bw, bh);
  x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; for (let yy = by + 8; yy < gy; yy += 8) { x.beginPath(); x.moveTo(bx, yy); x.lineTo(bx + bw, yy); x.stroke(); }
  x.fillStyle = mixc('#7f1d1d', NIGHT[0], night * 0.45); x.beginPath(); x.moveTo(bx - 10, by + 2); x.lineTo(bx + bw / 2, by - 30); x.lineTo(bx + bw + 10, by + 2); x.fill();
  x.fillStyle = '#3f1d0c'; x.beginPath(); x.roundRect(bx + bw / 2 - 18, gy - 36, 36, 36, [6, 6, 0, 0]); x.fill(); x.strokeStyle = '#92400e'; x.lineWidth = 2; x.beginPath(); x.moveTo(bx + bw / 2 - 16, gy - 34); x.lineTo(bx + bw / 2 + 16, gy - 2); x.moveTo(bx + bw / 2 + 16, gy - 34); x.lineTo(bx + bw / 2 - 16, gy - 2); x.stroke();
  const win = night > 0.3 ? `rgba(253,230,138,${0.6 + 0.3 * night})` : '#bae6fd';
  for (const wx of [bx + 10, bx + bw - 28]) { x.fillStyle = win; x.fillRect(wx, by + 14, 18, 14); x.strokeStyle = '#3f1d0c'; x.lineWidth = 2; x.strokeRect(wx, by + 14, 18, 14); }
  if (night > 0.3) { x.save(); x.globalCompositeOperation = 'lighter'; for (const wx of [bx + 19, bx + bw - 19]) { const g5 = x.createRadialGradient(wx, by + 21, 2, wx, by + 21, 34); g5.addColorStop(0, 'rgba(253,230,138,.35)'); g5.addColorStop(1, 'rgba(253,230,138,0)'); x.fillStyle = g5; x.fillRect(wx - 34, by - 13, 68, 68); } x.restore(); }
  x.fillStyle = '#facc15'; x.beginPath(); x.roundRect(bx + bw / 2 - 40, by - 50, 80, 18, 5); x.fill(); x.fillStyle = '#1c1208'; x.font = '900 11px Figtree, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ENTREPÔT', bx + bw / 2, by - 41);
  // cheminée
  x.fillStyle = '#57534e'; x.fillRect(bx + bw - 26, by - 24, 10, 22);
  if (wr.working && Math.random() < 0.2) P.push({ x: bx + bw - 21, y: by - 26, vx: 6 + Math.random() * 8, vy: -18 - Math.random() * 10, life: 2.2, max: 2.2, c: 'rgba(214,211,209,.6)', s: 5 + Math.random() * 4, gr: -3, smoke: 1 });
  drawManager(x, bx - 14, gy, wr.mgr, t, wr.boost > 0);
  // camions
  const nT = clamp(1 + Math.floor(wr.l / 40), 1, 4), spd = wr.working ? (wr.boost ? wr.mgr.boostX : 1) * (S.rush ? 1.6 : 1) * (S.speed ? 1.3 : 1) * (S.frenzy ? 1.8 : 1) : 0, T = 9, x0 = bx + bw + 10, x1 = L.SW + 40;
  for (let k = 0; k < nT; k++) {
    if (!spd) { if (k === 0) drawTruck(x, x0 + 20, roadY + 4, 1, false, t, m.ore, false); continue; }
    const p = ((t * spd / T) + k / nT) % 1, out = p < 0.5, u = out ? p / 0.5 : (p - 0.5) / 0.5, px = out ? lerp(x0, x1, ease(u)) : lerp(x1, x0, ease(u));
    drawTruck(x, px, roadY + (out ? 6 : -2), out ? 1 : -1, out, t, m.ore, true);
    const key = 'tr' + k, prev = minerState.get(key); if (prev != null && prev < 0.5 && p >= 0.5 && m.inc > 0) F.push({ x: L.SW - 40, y: roadY - 28, text: '+' + fmt(m.inc * T / nT / spd), c: '#fde047', life: 1.4, s: 15 }); minerState.set(key, p);
  }
  // tas de minerai en surface
  const pileS = clamp(Math.log10(1 + m.surf) * 4, 0, 26); if (pileS > 1) { x.fillStyle = m.ore; x.beginPath(); x.moveTo(L.EX1 + 6, gy); x.quadraticCurveTo(L.EX1 + 6 + pileS, gy - pileS * 1.4, L.EX1 + 6 + pileS * 2.2, gy); x.fill(); x.fillStyle = rgba(m.glow, 0.6); x.fillRect(L.EX1 + 6 + pileS * 0.8, gy - pileS * 0.7, 2, 2); }
  // chevalement (tour d'extraction)
  const cx2 = (L.EX0 + L.EX1) / 2, topY = gy - 92; x.strokeStyle = mixc('#57534e', NIGHT[0], night * 0.4); x.lineWidth = 4; x.beginPath(); x.moveTo(L.EX0, gy); x.lineTo(cx2 - 5, topY); x.moveTo(L.EX1, gy); x.lineTo(cx2 + 5, topY); x.moveTo(L.EX1 + 46, gy); x.lineTo(cx2 + 4, topY + 6); x.stroke();
  x.lineWidth = 2; x.beginPath(); for (let k = 1; k < 5; k++) { const yy = gy - k * 18, f = k * 18 / 92, xa = lerp(L.EX0, cx2 - 5, f), xb = lerp(L.EX1, cx2 + 5, f); x.moveTo(xa, yy); x.lineTo(xb, yy); x.moveTo(xa, yy); x.lineTo(lerp(L.EX1, cx2 + 5, (k + 1) * 18 / 92), yy - 18); } x.stroke();
  const ang = S.mine.elev.working ? t * 4 * (S.mine.elev.boost ? S.mine.elev.mgr.boostX : 1) : 0;
  x.fillStyle = '#292524'; x.beginPath(); x.arc(cx2, topY - 4, 15, 0, TAU); x.fill(); x.strokeStyle = '#d6d3d1'; x.lineWidth = 2.5; x.beginPath(); x.arc(cx2, topY - 4, 13, 0, TAU); x.stroke();
  x.lineWidth = 1.5; x.beginPath(); for (let k = 0; k < 4; k++) { const aa = ang + k * Math.PI / 4; x.moveTo(cx2 + Math.cos(aa) * 13, topY - 4 + Math.sin(aa) * 13); x.lineTo(cx2 - Math.cos(aa) * 13, topY - 4 - Math.sin(aa) * 13); } x.stroke();
  x.fillStyle = '#ef4444'; x.beginPath(); x.arc(cx2, topY - 22, 2.5 + Math.sin(t * 4), 0, TAU); x.fill();
  // assombrissement de nuit
  if (night > 0.02 && !lune) { x.fillStyle = `rgba(5,8,30,${night * 0.25})`; x.fillRect(0, y0, W, row.h); }
  // ruée : chariot doré en surface
  const f = S.filon; if (f && f.rush) {
    const px = ((t * 50) % (L.SW + 80)) - 40, py = gy - 6; x.save(); x.translate(px, py);
    x.fillStyle = '#ca8a04'; x.beginPath(); x.moveTo(-18, -18); x.lineTo(18, -18); x.lineTo(14, 0); x.lineTo(-14, 0); x.fill(); x.fillStyle = '#fde047'; x.beginPath(); x.arc(-8, -20, 6, 0, TAU); x.arc(2, -23, 7, 0, TAU); x.arc(11, -19, 5, 0, TAU); x.fill();
    x.fillStyle = '#111'; x.beginPath(); x.arc(-9, 1, 4, 0, TAU); x.arc(9, 1, 4, 0, TAU); x.fill(); x.restore();
    glowStar(x, px, py - 22, 40, t); label(x, px, py - 50, `🌟 RUÉE ! ${f.left}s`);
    hitPos.filon = { x: px, y: py - 14, r: 34 };
    if (Math.random() < 0.4) P.push({ x: px + (Math.random() - 0.5) * 30, y: py - 20, vx: (Math.random() - 0.5) * 30, vy: -30, life: 0.8, max: 0.8, c: '#fde047', s: 3, glow: 1 });
  }
}
function glowStar(x, px, py, r, t) {
  x.save(); x.globalCompositeOperation = 'lighter'; x.translate(px, py); x.rotate(t * 0.8);
  const g1 = x.createRadialGradient(0, 0, 2, 0, 0, r); g1.addColorStop(0, 'rgba(253,224,71,.8)'); g1.addColorStop(1, 'rgba(253,224,71,0)'); x.fillStyle = g1;
  for (let k = 0; k < 8; k++) { x.rotate(TAU / 8); x.beginPath(); x.moveTo(0, -3); x.lineTo(r * (k % 2 ? 0.7 : 1.1), 0); x.lineTo(0, 3); x.fill(); }
  x.restore();
}
function label(x, px, py, text) {
  x.font = '900 12px Figtree, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(text).width + 14;
  x.fillStyle = 'rgba(28,18,8,.85)'; x.beginPath(); x.roundRect(px - w / 2, py - 10, w, 20, 10); x.fill(); x.strokeStyle = '#fde047'; x.lineWidth = 1.5; x.stroke(); x.fillStyle = '#fde047'; x.fillText(text, px, py + 0.5);
}
function lantern(x, lx, ly, t, seed) {
  const fl = 0.85 + 0.15 * Math.sin(t * 9 + seed * 3.7) * Math.sin(t * 5.3 + seed);
  x.strokeStyle = '#292524'; x.lineWidth = 1; x.beginPath(); x.moveTo(lx, ly - 10); x.lineTo(lx, ly - 4); x.stroke();
  x.fillStyle = '#44403c'; x.fillRect(lx - 3.5, ly - 4, 7, 9); x.fillStyle = `rgba(253,224,71,${fl})`; x.fillRect(lx - 2, ly - 2, 4, 5);
  x.save(); x.globalCompositeOperation = 'lighter'; const g1 = x.createRadialGradient(lx, ly, 1, lx, ly, 60 * fl); g1.addColorStop(0, `rgba(253,200,90,${0.32 * fl})`); g1.addColorStop(1, 'rgba(253,200,90,0)'); x.fillStyle = g1; x.fillRect(lx - 60, ly - 60, 120, 120); x.restore();
}
function drawElevRoom(x, row, t) {
  const e = S.mine.elev, cy = row.y + row.sc / 2 + 6, dx = L.EX1 + 70, on = e.working, sp = on ? (e.boost ? e.mgr.boostX : 1) : 0;
  lantern(x, L.EX1 + 30, row.y + 26, t, 99);
  x.save(); x.translate(dx, cy); x.rotate(t * 2 * sp);
  x.fillStyle = '#44403c'; x.beginPath(); x.arc(0, 0, 26, 0, TAU); x.fill(); x.fillStyle = '#78716c'; x.beginPath(); x.arc(0, 0, 21, 0, TAU); x.fill();
  x.strokeStyle = '#292524'; x.lineWidth = 3; for (let k = 0; k < 6; k++) { x.rotate(TAU / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(21, 0); x.stroke(); }
  x.fillStyle = '#a8a29e'; x.beginPath(); x.arc(0, 0, 6, 0, TAU); x.fill(); x.restore();
  x.save(); x.translate(dx + 38, cy + 12); x.rotate(-t * 4 * sp); x.fillStyle = '#57534e'; x.beginPath(); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, rr = k % 2 ? 11 : 14; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.fill(); x.fillStyle = '#a8a29e'; x.beginPath(); x.arc(0, 0, 4, 0, TAU); x.fill(); x.restore();
  x.strokeStyle = '#d6d3d1'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(dx - 20, cy - 16); x.lineTo(L.EX1 - 6, row.y + 4); x.stroke();
  // pupitre avec voyants
  const px = dx + 70; x.fillStyle = '#334155'; x.beginPath(); x.roundRect(px, cy - 20, 34, 30, 4); x.fill();
  for (let k = 0; k < 3; k++) { x.fillStyle = on && Math.sin(t * 6 + k * 2) > 0 ? ['#22c55e', '#facc15', '#ef4444'][k] : '#1e293b'; x.beginPath(); x.arc(px + 8 + k * 9, cy - 12, 3, 0, TAU); x.fill(); }
  x.fillStyle = '#0f172a'; x.fillRect(px + 5, cy - 4, 24, 9); x.fillStyle = '#4ade80'; x.fillRect(px + 6, cy - 3, on ? 22 * (0.5 + 0.5 * Math.sin(t * 3)) : 2, 7);
  drawManager(x, px + 52, row.y + row.sc - 14, e.mgr, t, e.boost > 0);
  if (!on) zz(x, dx + 10, cy - 34, t);
}
function zz(x, px, py, t) { x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '900 12px Figtree, sans-serif'; x.textAlign = 'center'; for (let k = 0; k < 3; k++) { const p = (t * 0.6 + k / 3) % 1; x.globalAlpha = 1 - p; x.fillText('z', px + p * 12, py - p * 18); } x.globalAlpha = 1; }
function drawShaft(x, row, t) {
  const m = S.mine, sf = m.shafts[row.i], floor = row.y + row.sc - 14, crateX = L.EX1 + 12;
  // lanternes
  for (let lx = L.EX1 + 98, k = 0; lx < L.faceX - 40; lx += 120, k++) {
    lantern(x, lx, row.y + 30, t, row.i * 7 + k);
    x.fillStyle = 'rgba(253,230,170,.55)'; for (let j = 0; j < 6; j++) { const ph = j * 1.7 + k * 2.3 + row.i, dx = Math.sin(t * 0.4 + ph) * 34, dy = ((t * 6 + j * 13) % 60) - 10; x.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t + ph)); x.fillRect(lx + dx, row.y + 30 + dy, 1.6, 1.6); }
    x.globalAlpha = 1;
  }
  // caisse et minerai déposé
  x.fillStyle = '#92582a'; x.fillRect(crateX, floor - 16, 26, 16); x.strokeStyle = '#5b3a1a'; x.lineWidth = 2; x.strokeRect(crateX, floor - 16, 26, 16); x.beginPath(); x.moveTo(crateX, floor - 16); x.lineTo(crateX + 26, floor); x.stroke();
  const pile = clamp(Math.log10(1 + sf.dep) * 2.6, 0, 16); if (pile > 0.5) { x.fillStyle = m.ore; x.beginPath(); x.moveTo(crateX - 2, floor - 16); x.quadraticCurveTo(crateX + 13, floor - 16 - pile * 1.6, crateX + 28, floor - 16); x.fill(); x.fillStyle = rgba(m.glow, 0.7); x.fillRect(crateX + 10, floor - 18 - pile * 0.5, 2, 2); }
  // mineurs
  const n = clamp(1 + Math.floor(sf.l / 25), 1, 5), spd = sf.working ? (sf.boost ? sf.mgr.boostX : 1) * (S.rush ? 1.5 : 1) * (S.speed ? 1.3 : 1) * (S.frenzy ? 1.8 : 1) : 0, T = 5.5;
  const blocked = S.crea && S.crea.mine === m.id && S.crea.i === row.i;
  for (let j = 0; j < n; j++) {
    const xa = crateX + 36, xb = L.faceX - 16 - j * 11;
    if (!spd) { drawMiner(x, xa + j * 24, floor, { sit: true, hat: S.hat }); if (j === 0) zz(x, xa + 4, floor - 34, t); continue; }
    const p = ((t * spd * (blocked ? 0.5 : 1) / T) + j / n) % 1; let px, o;
    if (p < 0.28) { px = lerp(xa, xb, p / 0.28); o = { dir: 1, walk: t * 14 * spd }; }
    else if (p < 0.72) {
      px = xb; const sw = (p - 0.28) / 0.44 * 4, fr = sw % 1; o = { dir: 1, swing: fr < 0.62 ? lerp(0.5, -2.1, fr / 0.62) : lerp(-2.1, 0.5, (fr - 0.62) / 0.38) };
      const key = `${m.id}-${row.i}-${j}`, last = minerState.get(key), idx = Math.floor(sw);
      if (last !== idx) { minerState.set(key, idx); if (last != null && P.length < 500) chips(L.faceX - 4, floor - 18 + Math.random() * 8, m.ore, m.glow, 4); }
    } else { px = lerp(xb, xa, (p - 0.72) / 0.28); o = { dir: -1, walk: t * 14 * spd, carry: true, ore: m.ore }; }
    drawMiner(x, px, floor, { ...o, hat: S.hat, lamp: true });
  }
  // wagonnet : fait l'aller-retour entre la caisse et le front de taille
  { const span = L.faceX - crateX - 110; let cxw = crateX + 60, full = 0.3;
    if (spd) { const p2 = ((t * spd) / 7 + row.i * 0.37) % 1; cxw = crateX + 40 + span * (p2 < 0.5 ? ease(p2 * 2) : 1 - ease((p2 - 0.5) * 2)); full = p2 < 0.5 ? 0.2 : 1; }
    const wy = floor - 6; x.fillStyle = '#57534e'; x.beginPath(); x.moveTo(cxw - 15, wy - 13); x.lineTo(cxw + 15, wy - 13); x.lineTo(cxw + 12, wy - 2); x.lineTo(cxw - 12, wy - 2); x.closePath(); x.fill();
    x.strokeStyle = '#292524'; x.lineWidth = 1.5; x.stroke(); x.fillStyle = '#a8a29e'; x.fillRect(cxw - 15, wy - 14, 30, 2.5);
    if (full > 0.5) { x.fillStyle = m.ore; x.beginPath(); x.moveTo(cxw - 13, wy - 13); x.quadraticCurveTo(cxw, wy - 24, cxw + 13, wy - 13); x.fill(); x.fillStyle = rgba(m.glow, 0.8); x.fillRect(cxw - 3, wy - 19, 2, 2); }
    for (const o of [-8, 8]) { x.fillStyle = '#1c1917'; x.beginPath(); x.arc(cxw + o, wy, 3.2, 0, TAU); x.fill(); x.strokeStyle = '#78716c'; x.lineWidth = 1; x.beginPath(); const a = spd ? t * 9 : 0; x.moveTo(cxw + o - Math.cos(a) * 2.5, wy - Math.sin(a) * 2.5); x.lineTo(cxw + o + Math.cos(a) * 2.5, wy + Math.sin(a) * 2.5); x.stroke(); } }
  drawManager(x, crateX + 6, floor, sf.mgr, t, sf.boost > 0);
  // filon d'or
  const f = S.filon;
  if (f && !f.rush && f.mine === m.id && f.i === row.i) {
    const fx = L.EX1 + 120 + (L.faceX - L.EX1 - 170) * f.y, fy = row.y + row.sc * 0.42; glowStar(x, fx, fy, 46, t);
    x.fillStyle = '#facc15'; for (const [ox, oy, r] of [[-8, 2, 7], [4, -4, 9], [10, 6, 6], [-2, 8, 5]]) { x.beginPath(); x.arc(fx + ox, fy + oy, r, 0, TAU); x.fill(); }
    x.fillStyle = '#fff7ae'; x.fillRect(fx + 2, fy - 8, 3, 3); x.fillRect(fx - 9, fy - 1, 2, 2);
    label(x, fx, fy - 34, `💰 FILON ! ${f.left}s`); hitPos.filon = { x: fx, y: fy, r: 32 };
    if (Math.random() < 0.3) P.push({ x: fx + (Math.random() - 0.5) * 30, y: fy + (Math.random() - 0.5) * 20, vx: 0, vy: -20, life: 0.8, max: 0.8, c: '#fef08a', s: 2.5, glow: 1 });
  }
  // créature
  const c = S.crea;
  if (c && c.mine === m.id && c.i === row.i) {
    const mid = (L.EX1 + L.faceX) / 2, range = (L.faceX - L.EX1) * 0.25; let cx = mid + Math.sin(t * 0.7) * range, cy = floor;
    const flying = c.kind === 'chauve' || c.kind === 'spectre'; if (flying) cy = row.y + row.sc * 0.45 + Math.sin(t * 3) * 10; if (c.kind === 'dragon') cx = mid + Math.sin(t * 0.35) * range * 0.6;
    if (creaShake > 0) cx += (Math.random() - 0.5) * 8;
    drawCreature(x, c, cx, cy, t, creaFlash > 0);
    const hy = flying ? cy - 40 : cy - ({ golem: 80, dragon: 74, elem: 70, kraken: 82, liche: 92, ver: 60 }[c.kind] || 40);
    x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.roundRect(cx - 32, hy, 64, 8, 4); x.fill(); x.fillStyle = '#ef4444'; x.beginPath(); x.roundRect(cx - 32, hy, 64 * c.hp / c.max, 8, 4); x.fill();
    x.fillStyle = '#fff'; x.font = '900 10px Figtree, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.fillText(`${c.name} · ${c.left}s`, cx, hy - 2);
    hitPos.crea = { x: cx, y: flying ? cy - 6 : cy - ({ kraken: 40, liche: 44, elem: 30 }[c.kind] || 26), r: { dragon: 46, kraken: 48, liche: 44, elem: 42 }[c.kind] || 36 };
  }
  if (flashRow[row.k] > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(253,224,71,${flashRow[row.k] * 0.35})`; x.fillRect(L.EX1, row.y + 14, L.faceX - L.EX1, row.sc - 26); x.restore(); }
}
function chips(px, py, ore, glow, n) {
  for (let k = 0; k < n; k++) P.push({ x: px, y: py, vx: -40 - Math.random() * 90, vy: -50 - Math.random() * 70, life: 0.7, max: 0.7, c: Math.random() < 0.4 ? glow : ore, s: 2 + Math.random() * 2.5, gr: 260, rock: 1 });
  P.push({ x: px, y: py, vx: -20, vy: -30, life: 0.25, max: 0.25, c: '#fef9c3', s: 5, glow: 1 });
}
function drawColumn(x, t) {
  const top = L.gy, bot = L.rows.filter(r => r.i != null).pop(); if (!bot) return; const y1 = bot.y + bot.sc - 4;
  const g1 = x.createLinearGradient(L.EX0, 0, L.EX1, 0); g1.addColorStop(0, '#0c0806'); g1.addColorStop(0.5, '#1f1610'); g1.addColorStop(1, '#0c0806'); x.fillStyle = g1; x.fillRect(L.EX0, top, L.EX1 - L.EX0, y1 - top);
  x.strokeStyle = '#6b7280'; x.lineWidth = 3; x.beginPath(); x.moveTo(L.EX0 + 2, top); x.lineTo(L.EX0 + 2, y1); x.moveTo(L.EX1 - 2, top); x.lineTo(L.EX1 - 2, y1); x.stroke();
  x.strokeStyle = 'rgba(120,113,108,.5)'; x.lineWidth = 2; x.beginPath(); for (let yy = top + 20; yy < y1; yy += 38) { x.moveTo(L.EX0, yy); x.lineTo(L.EX1, yy); } x.stroke();
  // cabine
  const e = S.mine.elev, n = S.mine.shafts.length, ytop = top - 2, ybot = bot.y + bot.sc - 16; let cy = ytop, load = 0;
  if (e.working) {
    const T = (2.4 + 0.5 * n) / ((e.boost ? e.mgr.boostX : 1) * (S.rush ? 1.5 : 1)), p = (t / T) % 1;
    if (p < 0.42) cy = lerp(ytop, ybot, ease(p / 0.42)); else if (p < 0.5) { cy = ybot; load = (p - 0.42) / 0.08; } else if (p < 0.92) { cy = lerp(ybot, ytop, ease((p - 0.5) / 0.42)); load = 1; } else { cy = ytop; load = 1 - (p - 0.92) / 0.08; }
    const prev = minerState.get('cab'); if (prev != null && prev < 0.92 && p >= 0.92) for (let k = 0; k < 6; k++) P.push({ x: L.EX1 + 4, y: L.gy - 6, vx: 30 + Math.random() * 40, vy: -60 - Math.random() * 40, life: 0.6, max: 0.6, c: S.mine.ore, s: 3, gr: 300, rock: 1 }); minerState.set('cab', p);
  }
  const cx0 = L.EX0 + 8, cw = L.EX1 - L.EX0 - 16;
  x.strokeStyle = '#d6d3d1'; x.lineWidth = 1.5; x.beginPath(); x.moveTo((L.EX0 + L.EX1) / 2, L.gy - 100); x.lineTo((L.EX0 + L.EX1) / 2, cy - 30); x.stroke();
  x.fillStyle = '#facc15'; x.beginPath(); x.roundRect(cx0, cy - 30, cw, 30, 4); x.fill(); x.fillStyle = '#1c1917'; x.fillRect(cx0 + 4, cy - 26, cw - 8, 18);
  if (load > 0) { x.fillStyle = S.mine.ore; x.beginPath(); x.moveTo(cx0 + 4, cy - 8); x.quadraticCurveTo(cx0 + cw / 2, cy - 8 - 18 * load, cx0 + cw - 4, cy - 8); x.fill(); }
  x.strokeStyle = '#a16207'; x.lineWidth = 2; x.beginPath(); for (let k = 1; k < 4; k++) { x.moveTo(cx0 + 4 + k * (cw - 8) / 4, cy - 26); x.lineTo(cx0 + 4 + k * (cw - 8) / 4, cy - 8); } x.stroke();
  x.fillStyle = e.working ? '#22c55e' : '#ef4444'; x.beginPath(); x.arc(cx0 + cw / 2, cy - 33, 2.5, 0, TAU); x.fill();
}

let lastT = 0;
function frame(dt, now) {
  if (!S || !S.mine) return;
  const t = now / 1000; lastT = t;
  // compteur d'argent fluide
  if (cashEl) cashEl.textContent = '💰 ' + fmt(S.cash + Math.min(2, (now - lastUpd) / 1000) * (S.totalInc || 0));
  if (!canvas) return;
  creaFlash = Math.max(0, creaFlash - dt); creaShake = Math.max(0, creaShake - dt); shakeT = Math.max(0, shakeT - dt);
  for (const k in flashRow) flashRow[k] = Math.max(0, flashRow[k] - dt * 1.5);
  // particules
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.life -= dt; if (p.life <= 0) { P.splice(i, 1); continue; } p.vy += (p.gr || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.smoke) p.s += dt * 6; }
  for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; f.life -= dt; f.y -= 34 * dt; if (f.life <= 0) F.splice(i, 1); }
  if (view !== 'mine' || !sceneEl || !sceneEl.isConnected) return;
  const sr = scrollEl.getBoundingClientRect(), r = sceneEl.getBoundingClientRect();
  const top = Math.max(0, sr.top - r.top), bot = Math.min(r.height, sr.bottom - r.top), vh = Math.floor(bot - top);
  if (vh <= 0) return;
  const W = sceneEl.clientWidth || L.W; dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas._w !== W || canvas._h !== vh || canvas._d !== dpr) { canvas._w = W; canvas._h = vh; canvas._d = dpr; canvas.width = Math.ceil(W * dpr); canvas.height = Math.ceil(vh * dpr); canvas.style.width = W + 'px'; canvas.style.height = vh + 'px'; }
  canvas.style.top = top + 'px';
  if (L.W !== W) { render(); if (!L || L.W !== W) return; }
  const x = g; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, vh);
  const sx = shakeT > 0 ? (Math.random() - 0.5) * 6 * shakeT : 0;
  x.translate(sx, -top); hitPos = {};
  const sk = skyState(), y0 = top, y1 = top + vh;
  for (const row of L.rows) {
    if (row.y > y1 || row.y + row.h < y0) continue;
    if (row.k === 'ware') drawSurface(x, row, t, sk);
    else x.drawImage(rockTex(row), 0, row.y, L.W, row.h);
  }
  drawColumn(x, t);
  for (const row of L.rows) {
    if (row.y > y1 + 60 || row.y + row.h < y0 - 60) continue;
    if (row.k === 'elev') drawElevRoom(x, row, t);
    else if (row.i != null) drawShaft(x, row, t);
    else if (row.k === 'new') { x.fillStyle = 'rgba(253,224,71,.75)'; x.font = '900 13px Figtree, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(`🕳️ Puits ${S.mine.shafts.length + 1} à creuser`, L.EX1 + 20, row.y + row.sc / 2); }
  }
  // ruée : paillettes dorées
  if (S.rush && Math.random() < 0.6) P.push({ x: Math.random() * L.SW, y: y1, vx: 0, vy: -60 - Math.random() * 60, life: 2, max: 2, c: '#fde047', s: 2.5, glow: 1 });
  x.save();
  for (const p of P) {
    if (p.y < y0 - 20 || p.y > y1 + 20) continue; const a = clamp(p.life / p.max, 0, 1);
    if (p.glow) { x.globalCompositeOperation = 'lighter'; x.fillStyle = p.c; x.globalAlpha = a; x.beginPath(); x.arc(p.x, p.y, p.s * (0.5 + a), 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over'; }
    else if (p.smoke) { x.globalAlpha = a * 0.6; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.s, 0, TAU); x.fill(); }
    else { x.globalAlpha = a; x.fillStyle = p.c; x.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
  }
  x.globalAlpha = 1; x.restore();
  for (const f of F) { x.globalAlpha = clamp(f.life, 0, 1); x.font = `900 ${f.s}px Figtree, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 3.5; x.strokeStyle = 'rgba(0,0,0,.75)'; x.strokeText(f.text, f.x, f.y); x.fillStyle = f.c; x.fillText(f.text, f.x, f.y); }
  x.globalAlpha = 1;
  if (S.rush) { x.fillStyle = `rgba(250,204,21,${0.06 + 0.04 * Math.sin(t * 6)})`; x.fillRect(0, y0, W, vh); }
}

function onCanvasDown(e) {
  if (!S || !L) return; const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top + parseFloat(canvas.style.top || 0);
  const inside = h => h && Math.hypot(px - h.x, py - h.y) < h.r;
  if (inside(hitPos.crea)) { api.send({ type: 'hit' }); creaFlash = 0.08; creaShake = 0.15; sfx.play('hit', 0.5); F.push({ x: px, y: py - 10, text: '-' + S.dmg, c: '#f87171', life: 0.8, s: 18 }); for (let k = 0; k < 6; k++) P.push({ x: px, y: py, vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200, life: 0.35, max: 0.35, c: '#fff', s: 3, glow: 1 }); return; }
  if (inside(hitPos.filon)) { api.send({ type: 'filon' }); sfx.play('coin'); for (let k = 0; k < 24; k++) P.push({ x: px, y: py, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 260, life: 1, max: 1, c: '#fde047', s: 3, gr: 300, glow: 1 }); shakeT = 0.4; return; }
  const row = L.rows.find(rw => py >= rw.y && py < rw.y + rw.sc);
  if (row && (row.i != null || row.k === 'elev' || row.k === 'ware') && px < L.SW) doTap(px, py, e.clientX, e.clientY);
}
function tapValue() { return Math.max(1, S.mine.inc * 0.25 * Math.pow(2, S.lab.tap.lvl)); }
function doTap(px, py) {
  if (tapPending > 18) return; tapPending++; api.send({ type: 'tap' }); sfx.play('coin', 0.25, 0.9 + Math.random() * 0.3);
  if (px != null && view === 'mine') { chips(px, py, S.mine.ore, S.mine.glow, 6); F.push({ x: px, y: py - 16, text: '+' + fmt(tapValue()), c: '#fde047', life: 0.9, s: 15 }); }
}

// ------------------------------------------------------------ panneaux de commandes de la scène
function panel(key, st, title, info, upType, iAttr, row) {
  const g2 = st.mgr, cf = costFor(st), can = cf.n > 0 && S.cash >= cf.c;
  const pos = L.wide ? `top:${row.y + row.sc / 2}px;width:${L.CTLW - 20}px` : `top:${row.y + row.sc + 6}px;left:${L.EX1 + 4}px;right:8px`;
  return `<div class="mn-p ${L.wide ? 'wide' : ''}" data-key="${key}" style="${pos}">
    <div class="mn-ph"><b>${title}</b><span class="mn-lv">Niv. ${st.l}</span>${g2 ? `<span class="mn-tag" style="--c:${g2.color}">👔 ${esc(g2.name)} · ${g2.rn}</span>` : ''}</div>
    <div class="mn-pi">${info}${st.boost ? ` <span class="mn-bst">⚡×${g2.boostX} ${st.boost}s</span>` : ''}</div>
    <div class="mn-pb">${g2
      ? `<button class="mn-b bo" data-act="boost" data-k="${key}" ${st.cd ? 'disabled' : ''} title="Boost ×${g2.boostX}">${st.cd ? '⏳<small>' + dur(st.cd) + '</small>' : '⚡<small>×' + g2.boostX + '</small>'}</button>${(S.items.scroll || 0) > 0 && g2.r < 4 ? `<button class="mn-b mg" data-act="promote" data-k="${key}" title="Promouvoir ce manager (parchemin)">📜<small>Promo</small></button>` : ''}${(S.items.contract || 0) > 0 && g2.r < 4 ? `<button class="mn-b mg" data-act="contract" data-k="${key}" title="Contrat de légende : au moins Légendaire">📃<small>Légende</small></button>` : ''}<button class="mn-b mg" data-act="reroll" data-k="${key}" title="Recruter un autre manager (au moins Rare) pour 15 💎">🎲<small>15💎</small></button>`
      : `<button class="mn-b wk ${st.working ? 'busy' : ''}" data-act="work" data-k="${key}" title="Faire travailler ce poste 12 s">${st.working ? st.workLeft + 's' : '▶'}</button><button class="mn-b mg" data-act="hire" data-k="${key}" ${S.cash < st.hire ? 'disabled' : ''} title="Recruter un manager : il travaille tout seul, même hors ligne">👔<small>${fmt(st.hire)}</small></button>`}
      <button class="mn-b up" data-act="${upType}" ${iAttr} ${can ? '' : 'disabled'}>⬆️ ${mode === 'max' ? `Max ×${cf.n}` : '×' + mode}<small>${cf.n ? fmt(cf.c) + ' 💰' : 'pas assez'}</small></button></div>
    <div class="mn-tier" title="Production ×2 au niveau ${Math.ceil((st.l + 1) / 25) * 25}"><i style="width:${(st.l % 25) / 25 * 100}%"></i></div></div>`;
}
function ctlHtml() {
  const m = S.mine, bott = m.prod <= m.elevRate && m.prod <= m.wareRate ? 'prod' : m.elevRate <= m.wareRate ? 'elev' : 'ware';
  const warn = k => bott === k && m.inc > 0 ? ' <span class="mn-warn">⚠ goulot</span>' : '', out = [];
  out.push(panel('ware', m.ware, '🏭 Entrepôt', `Vend <b>${fmt(m.wareRate)}</b>/s · stock ${fmt(m.surf)}${warn('ware')}`, 'upWare', '', L.byK.ware));
  out.push(panel('elev', m.elev, '⛓️ Ascenseur', `Remonte <b>${fmt(m.elevRate)}</b>/s${warn('elev')}`, 'upElev', '', L.byK.elev));
  m.shafts.forEach((sf, i) => out.push(panel('s' + i, sf, `⛏️ Puits ${i + 1}`, `<b>${fmt(sf.prod)}</b>/s · réserve ${fmt(sf.dep)}${i === 0 ? warn('prod') : ''}`, 'upShaft', `data-i="${i}"`, L.byK['s' + i])));
  if (m.newShaft) { const row = L.byK.new; const pos = L.wide ? `top:${row.y + row.sc / 2}px;width:${L.CTLW - 20}px` : `top:${row.y + row.sc + 4}px;left:${L.EX1 + 4}px;right:8px`;
    out.push(`<div class="mn-p ${L.wide ? 'wide' : ''}" data-key="new" style="${pos}"><div class="mn-ph"><b>🕳️ Creuser le puits ${m.shafts.length + 1}</b></div><div class="mn-pi">Plus profond = bien plus productif (×3,2)</div><div class="mn-pb"><button class="mn-b up" data-act="newShaft" ${S.cash < m.newShaft ? 'disabled' : ''}>⛏️ Creuser<small>${fmt(m.newShaft)} 💰</small></button></div></div>`); }
  return out.join('');
}
function applyLayout() { if (!sceneEl) return; sceneEl.style.height = L.H + 'px'; }

// ------------------------------------------------------------ pages
function hint() {
  if (LS.get('mn-tut', '') === 'off') return '';
  const m = S.mine, s0 = m.shafts[0]; let h = '';
  if (S.total < 300 && !s0.working && !s0.mgr) h = '👆 Cliquez sur ▶ à côté du <b>Puits 1</b>, de l’<b>Ascenseur</b> et de l’<b>Entrepôt</b> pour lancer le travail (ou « Tout faire travailler »).';
  else if (!s0.mgr && S.cash >= s0.hire) h = '👔 Embauchez un <b>manager</b> : son poste travaillera tout seul, même quand vous êtes déconnecté !';
  else if (m.shafts.length === 1 && m.newShaft && S.cash >= m.newShaft) h = '🕳️ Vous pouvez <b>creuser un 2e puits</b> tout en bas : il produit 3× plus !';
  else if (S.total < 5e4 && !m.ware.mgr) h = '💡 Améliorez le poste marqué <b>⚠ goulot</b> : c’est lui qui limite votre revenu. Cliquez aussi sur la roche pour miner !';
  return h ? `<div class="mn-hint"><span style="flex:1">${h}</span><button data-act="tutOff">OK, compris</button></div>` : '';
}
function sideHtml() {
  const m = S.mine, mi = mInfo(m.id), prestOk = m.earned >= m.need, mx = Math.max(m.prod, m.elevRate, m.wareRate, 1);
  const fl = (l, v, c) => `<span>${l}</span><div class="mn-bar ${c}" style="margin:0"><i style="width:${v / mx * 100}%"></i></div><b>${fmt(v)}</b>`;
  return `<div class="mn-c"><div class="mn-mhead" style="--g:${mi.glow}"><span class="ic">${mi.icon}</span><div><b>${esc(mi.name)}</b><small>${ST.biomes[mi.biome]} · ${'⭐'.repeat(Math.min(5, m.prestige)) || 'aucun prestige'}${m.prestige > 5 ? ' ×' + m.prestige : ''}</small></div></div>
      <div style="font-size:20px;font-weight:900;color:#bef264">+${fmt(m.inc)}/s</div>
      <div class="mn-flow" style="margin:6px 0">${fl('⛏️ Puits', m.prod, '')}${fl('⛓️ Ascenseur', m.elevRate, 'p')}${fl('🏭 Entrepôt', m.wareRate, 'g')}</div>
      <small>Bonus de prestige ×${m.mul} · revenu global ×${S.incomeMul.toFixed(2)}</small>
      <div style="margin-top:8px;font-size:13px">⭐ Prestige : ${fmt(m.earned)} / ${fmt(m.need)}</div><div class="mn-bar"><i style="width:${Math.min(100, m.earned / m.need * 100)}%"></i></div>
      <button class="mn-btn ${prestOk ? 'pri' : ''}" data-act="prestige" ${prestOk ? '' : 'disabled'}>⭐ Prestige → ×${m.mul + 0.5} · +${10 + 5 * m.prestige} 💎 +${m.nugPrestige} 🔶</button></div>
    <div class="mn-c"><h4>⚡ Actions</h4><div class="mn-row2"><button class="mn-btn" data-act="workAll" style="margin:0">▶ Tout lancer</button><button class="mn-btn" data-act="boostAll" style="margin:0">⚡ Tous les boosts</button></div>
      ${['warp1', 'warp4', 'warp12', 'frenzy', 'dyn'].map(k => (S.items[k] || 0) > 0 ? `<button class="mn-btn pur" data-act="useItem" data-k="${k}">${ST.items[k].icon} ${esc(ST.items[k].name)} ×${S.items[k]}<br><small>${k === 'dyn' ? '+10 niveaux au puits le plus profond' : k === 'frenzy' ? 'Revenu ×5 pendant 5 min' : '+' + fmt(S[k]) + ' 💰'}</small></button>` : '').join('')}
      ${chestCount() > 0 ? `<button class="mn-btn pri" data-act="view" data-k="shop">🎁 ${chestCount()} coffre(s) à ouvrir</button>` : ''}</div>
    <div class="mn-c"><h4>👥 Dans ce salon</h4>${S.room.map((b, i) => `<div class="mn-lb"><span class="r">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="n" style="color:${b.color}">${b.mine || ''} ${esc(b.name)}</span><small>${fmt(b.inc)}/s</small></div>`).join('')}</div>
    <div class="mn-c"><h4>🌓 Ciel</h4><div class="mn-row2">${[['auto', '🕰️ Heure réelle'], ['jour', '☀️ Jour'], ['nuit', '🌙 Nuit']].map(([k, l]) => `<button class="mn-btn ${skyMode === k ? 'pri' : ''}" data-act="sky" data-k="${k}" style="margin:0;font-size:12px">${l}</button>`).join('')}</div></div>`;
}
function chipsHtml() {
  const owned = S.mines.filter(x => x.owned), next = S.mines.find(x => !x.owned);
  return owned.map(d => { const mi = mInfo(d.id); return `<button class="mn-chip ${S.active === d.id ? 'on' : ''}" data-act="select" data-k="${d.id}"><span class="ic">${mi.icon}</span><span>${esc(mi.name)}${d.prestige ? ` ⭐${d.prestige}` : ''}<small>+${fmt(d.inc)}/s</small></span></button>`; }).join('')
    + (next ? (() => { const mi = mInfo(next.id); return `<button class="mn-chip lock" data-act="unlock" data-k="${next.id}" ${S.cash < mi.unlock ? 'disabled' : ''}><span class="ic">🔒</span><span>${mi.icon} ${esc(mi.name)}<small>${fmt(mi.unlock)} 💰</small></span></button>`; })() : '')
    + `<button class="mn-chip" data-act="view" data-k="map"><span class="ic">🗺️</span><span>Carte<small>${owned.length}/${ST.mines.length} mines</small></span></button>`;
}
function pageMap() {
  const regions = Object.keys(ST.biomes), grads = { ocean: 'linear-gradient(160deg,#0e7490,#082f49)', celeste: 'linear-gradient(160deg,#a5b4fc,#4c1d95)', prairie: 'linear-gradient(160deg,#2f7d32,#1e3a1a)', desert: 'linear-gradient(160deg,#d97706,#5a3519)', neige: 'linear-gradient(160deg,#7dd3fc,#334155)', volcan: 'linear-gradient(160deg,#b91c1c,#1c0a08)', cristal: 'linear-gradient(160deg,#7c3aed,#1e1b4b)', lune: 'linear-gradient(160deg,#334155,#020617)', enfer: 'linear-gradient(160deg,#991b1b,#0c0202)', neant: 'linear-gradient(160deg,#312e81,#000)' };
  const firstLocked = S.mines.findIndex(x => !x.owned);
  return `<div class="mn-page"><div class="mn-hero"><span class="big">🗺️</span><div><h3>Carte du monde souterrain</h3><small>${S.mines.filter(x => x.owned).length} / ${ST.mines.length} mines · ${Object.keys(ST.biomes).length} régions. Chaque nouvelle mine rapporte ×30 et débloque un nouveau décor.</small></div></div>
    ${regions.map(b => `<div class="mn-region" style="background:${grads[b]}"><h3>${{ prairie: '🌳', desert: '🏜️', neige: '🏔️', volcan: '🌋', cristal: '💠', lune: '🌙', ocean: '🌊', celeste: '☁️', enfer: '😈', neant: '🌌' }[b]} ${ST.biomes[b]}</h3><div class="nodes">${ST.mines.map((mi, idx) => mi.biome !== b ? '' : (() => {
      const d = S.mines[idx], cur = S.active === mi.id;
      if (d.owned) return `<button class="mn-node own ${cur ? 'cur' : ''}" data-act="select" data-k="${mi.id}" data-go="1"><span class="ic">${mi.icon}</span><b>${esc(mi.name)}</b><small>+${fmt(d.inc)}/s${d.prestige ? ' · ⭐' + d.prestige : ''}</small><small>${d.shafts} puits</small></button>`;
      if (idx === firstLocked) return `<button class="mn-node next" data-act="unlock" data-k="${mi.id}" ${S.cash < mi.unlock ? 'disabled' : ''}><span class="ic">${mi.icon}</span><b>${esc(mi.name)}</b><small>🔓 ${fmt(mi.unlock)} 💰</small><small>${S.cash >= mi.unlock ? 'Cliquez pour acheter !' : Math.floor(S.cash / mi.unlock * 100) + ' %'}</small></button>`;
      return `<div class="mn-node lock"><span class="ic">🔒</span><b>${esc(mi.name)}</b><small>${fmt(mi.unlock)} 💰</small></div>`;
    })()).filter(Boolean).join('<span class="mn-link"></span>')}</div></div>`).join('')}</div>`;
}
function pageLab() {
  return `<div class="mn-page"><div class="mn-hero"><span class="big">🧪</span><div><h3>Laboratoire — 🔶 ${S.nug} pépites</h3><small>Les pépites viennent du prestige, des expéditions, des filons, des créatures, des coffres et des commandes. Les recherches sont permanentes.</small></div></div>
    <div class="mn-grid">${Object.entries(ST.research).map(([k, R]) => { const l = S.lab[k]; return `<div class="mn-k ${l.lvl >= R.max ? 'glow' : ''}"><div class="ic">${R.icon}</div><b>${esc(R.name)}</b><small>${esc(R.desc)}</small><div class="mn-bar p"><i style="width:${l.lvl / R.max * 100}%"></i></div><small>Niveau ${l.lvl} / ${R.max}</small>
      ${l.cost != null ? `<button class="mn-btn ${S.nug >= l.cost ? 'pri' : ''}" data-act="research" data-k="${k}" ${S.nug >= l.cost ? '' : 'disabled'}>Rechercher · ${l.cost} 🔶</button>` : '<b style="color:#4ade80">✅ Maximum</b>'}</div>`; }).join('')}</div></div>`;
}
function pageExp() {
  const owned = S.mines.filter(x => x.owned).length, busy = S.exps.length, own = S.relics, RCol = { c: '#a8a29e', r: '#60a5fa', e: '#c084fc', l: '#fb923c' };
  return `<div class="mn-page"><div class="mn-hero"><span class="big">🧗</span><div><h3>Expéditions (${busy}/${S.slots} équipes)</h3><small>Vos explorateurs rapportent pépites 🔶, gemmes 💎, coffres et reliques.</small></div></div>
    ${S.exps.length ? `<div class="mn-grid">${S.exps.map(e => { const E = ST.exped.find(x => x.id === e.id); return `<div class="mn-k glow"><div class="ic">${E.icon}</div><b>${esc(E.name)}</b>${e.done ? `<button class="mn-btn pri" data-act="expClaim" data-k="${e.start}">🎁 Ouvrir le butin</button>` : `<small>Retour dans ${dur(e.left)}</small><div class="mn-bar g"><i style="width:${100 - e.left / e.total * 100}%"></i></div><button class="mn-btn" data-act="expRush" data-k="${e.start}">⚡ Rappeler · ${Math.max(1, Math.ceil(e.left / 600))} 💎</button>`}</div>`; }).join('')}</div>` : ''}
    <div class="mn-grid">${ST.exped.map(E => `<div class="mn-k ${owned < E.needMines ? 'off' : ''}"><div class="ic">${E.icon}</div><b>${esc(E.name)}</b><small>⏱️ ${dur(E.secs * S.expMul)} · 🔶 ${E.nug[0]}–${E.nug[1]} · 💎 ${E.gems[0]}–${E.gems[1]}</small><small>🏺 relique ${Math.round(E.relic * 100)} % · 🎁 coffre ${Math.round(E.chest * 100)} %</small>${owned < E.needMines ? `<small>🔒 ${E.needMines} mines requises</small>` : `<button class="mn-btn pri" data-act="expedition" data-k="${E.id}" ${busy >= S.slots ? 'disabled' : ''}>🧗 Envoyer</button>`}</div>`).join('')}</div>
    <div class="mn-hero" style="background:linear-gradient(120deg,#4c1d95,#1c1208 70%)"><span class="big">🏺</span><div><h3>Reliques (${Object.keys(own).length}/${ST.relics.length})</h3><small>Une relique trouvée en double monte d’un niveau (5 maximum).</small></div></div>
    <div class="mn-grid">${ST.relics.map(r => { const lv = own[r.id] || 0; return `<div class="mn-k ${lv ? '' : 'off'}" style="border-color:${RCol[r.r]};${lv ? `box-shadow:0 0 16px ${RCol[r.r]}55` : ''}"><div class="ic">${lv ? r.icon : '❔'}</div><b>${lv ? esc(r.name) : '???'}</b><small>${esc(r.desc)}</small><div class="mn-pips">${'★'.repeat(lv)}${'☆'.repeat(5 - lv)}</div></div>`; }).join('')}</div></div>`;
}
const CHEST_TXT = { b: 'Gemmes, pépites, distorsion 1 h, dynamite…', s: 'Distorsion garantie, parchemin, relique possible', g: 'Distorsion 4 h, parchemin et relique garantis', d: '2 reliques rares, potion de frénésie, contrat possible', m: '3 reliques de haut rang, distorsion 12 h, contrat de légende' };
const chestCount = () => Object.values(S.chests).reduce((a, b) => a + (b || 0), 0);
function chestHtml(k, cls = 'idle') { return `<div class="mn-chest ${k} ${cls}"><div class="lid"></div><div class="base"></div><div class="lock"></div></div>`; }
function pageShop() {
  const H = ST.hats;
  return `<div class="mn-page"><div class="mn-hero"><span class="big">💎</span><div><h3>Coffres et boutique — 💎 ${S.gems}</h3><small>Les gemmes s’obtiennent avec les succès, missions, commandes, créatures, expéditions, prestige et le bonus du jour.</small></div></div>
    <div class="mn-grid">${Object.keys(ST.chests).map(k => { const C = ST.chests[k]; return `<div class="mn-k mn-chestbox ${S.chests[k] ? 'glow' : ''}">${chestHtml(k)}<b>${C.name}</b><small>${CHEST_TXT[k]}</small>
      <button class="mn-btn pri" data-act="openChest" data-k="${k}" ${S.chests[k] ? '' : 'disabled'}>🎁 Ouvrir (${S.chests[k] || 0})</button><button class="mn-btn" data-act="buyChest" data-k="${k}" ${S.gems >= C.cost ? '' : 'disabled'}>Acheter · ${C.cost} 💎</button></div>`; }).join('')}</div>
    <div class="mn-two"><div class="mn-c"><h4>🎒 Inventaire</h4>${Object.entries(ST.items).map(([k, I]) => `<div class="mn-lb"><span class="r" style="font-size:22px">${I.icon}</span><span class="n"><b>${esc(I.name)}</b> ×${S.items[k] || 0}<br><small>${esc(I.desc)}</small></span>${k !== 'scroll' && k !== 'contract' ? `<button class="mn-b up" style="flex:none" data-act="useItem" data-k="${k}" ${(S.items[k] || 0) > 0 ? '' : 'disabled'}>Utiliser</button>` : '<small>Sur un manager</small>'}</div>`).join('')}</div>
      <div class="mn-c"><h4>🛒 Offres</h4>
        <button class="mn-btn" data-act="gemSpeed">⚡ Revenu ×2 pendant 1 h · 20 💎</button>
        <button class="mn-btn" data-act="gemWarp">⏱️ Distorsion temporelle 1 h (+${fmt(S.warp1)}) · 30 💎</button>
        <button class="mn-btn" data-act="gemNug">🔶 5 pépites · 25 💎</button>
        <button class="mn-btn" data-act="gemScroll">📜 Parchemin de promotion · 60 💎</button></div></div>
    <div class="mn-c"><h4>⛑️ Casques de vos mineurs</h4><div class="mn-grid" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))">${Object.entries(H).map(([k, h]) => { const own = S.myHats.includes(k), on = S.hat === k; return `<div class="mn-k mn-hat ${on ? 'glow' : ''}" style="align-items:center;text-align:center"><canvas width="168" height="168" data-hat="${k}"></canvas><b style="font-size:13px">${esc(h.name)}</b>${on ? '<small>✅ Porté</small>' : own ? `<button class="mn-btn" data-act="wearHat" data-k="${k}">Porter</button>` : `<button class="mn-btn pri" data-act="buyHat" data-k="${k}" ${S.gems >= h.cost ? '' : 'disabled'}>${h.cost} 💎</button>`}</div>`; }).join('')}</div></div></div>`;
}
function drawHatPreviews() {
  root.querySelectorAll('canvas[data-hat]').forEach(c => {
    if (c._drawn === c.dataset.hat) return; c._drawn = c.dataset.hat; const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 168, 168);
    const gr = x.createRadialGradient(84, 90, 10, 84, 90, 80); gr.addColorStop(0, '#78350f'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 168, 168);
    drawMiner(x, 70, 164, { scale: 3.9, hat: c.dataset.hat, dir: 1 });
  });
}
function orderTxt(o) {
  if (o.kind === 'earn') return `Gagnez <b>${fmt(o.need)} 💰</b> dans ${o.mineIcon} ${esc(o.mineName)}`;
  if (o.kind === 'levels') return `Achetez <b>${o.need} niveaux</b> dans ${o.mineIcon} ${esc(o.mineName)}`;
  if (o.kind === 'taps') return `Donnez <b>${o.need} coups de pioche</b>`;
  return `Chassez <b>${o.need} créature${o.need > 1 ? 's' : ''}</b> des profondeurs`;
}
const rwTxt = r => [r.gems ? `+${r.gems} 💎` : '', r.nug ? `+${r.nug} 🔶` : '', r.chest ? `${{ b: '🟫', s: '⬜', g: '🟨' }[r.chest]} coffre` : ''].filter(Boolean).join(' ');
function pageGoals() {
  const cur = S.daily ? S.streak % 7 : Math.max(0, S.streak - 1) % 7;
  return `<div class="mn-page"><div class="mn-c"><h4>🎁 Bonus du jour — série de ${S.streak} jour${S.streak > 1 ? 's' : ''}</h4><div class="mn-days">${ST.streak.map((r, i) => { const done = i < cur || (!S.daily && i === cur); const tod = S.daily && i === cur; return `<div class="mn-day ${done ? 'done' : ''} ${tod ? 'today' : ''}"><small>Jour ${i + 1}</small><b>${r.chest ? { b: '🟫', s: '⬜', g: '🟨' }[r.chest] : '💎'}</b>${rwTxt(r)}</div>`; }).join('')}</div>
      ${S.daily ? '<button class="mn-btn pri" data-act="daily">🎁 Récupérer le bonus du jour</button>' : '<small>Revenez demain pour continuer la série (elle repart à zéro si vous sautez un jour).</small>'}</div>
    <div class="mn-c"><h4>📦 Commandes du royaume</h4><div class="mn-grid">${S.orders.map((o, i) => o.wait != null ? `<div class="mn-k off"><div class="ic">🚚</div><b>Nouvelle commande</b><small>dans ${dur(o.wait)}</small></div>` : `<div class="mn-k ${o.done ? 'glow' : ''}"><div class="ic">${{ earn: '💰', levels: '⬆️', taps: '⛏️', crea: '🗡️' }[o.kind]}</div><span>${orderTxt(o)}</span><div class="mn-bar g"><i style="width:${o.prog / o.need * 100}%"></i></div><small>${o.kind === 'earn' ? fmt(o.prog) : Math.floor(o.prog)} / ${o.kind === 'earn' ? fmt(o.need) : o.need} · ⏱️ ${dur(o.left)}</small><small>Récompense : ${rwTxt(o.rw)}</small>
      ${o.done ? `<button class="mn-btn pri" data-act="claimOrder" data-k="${i}">📦 Livrer</button>` : `<button class="mn-btn" data-act="skipOrder" data-k="${i}">🔄 Changer · 3 💎</button>`}</div>`).join('')}</div></div>
    <div class="mn-c"><h4>📜 Missions du jour</h4>${S.missions.map(q => `<div class="mn-lb"><span class="r">${q.claimed ? '✅' : q.done ? '🎁' : '⬜'}</span><span class="n"><b>${esc(q.txt)}</b><div class="mn-bar"><i style="width:${q.prog / q.need * 100}%"></i></div><small>${Math.floor(q.prog)} / ${q.need} · ${rwTxt(q.rw)}</small></span>${q.done && !q.claimed ? `<button class="mn-b up" style="flex:none" data-act="claimMission" data-k="${q.k}">Récupérer</button>` : ''}</div>`).join('')}</div></div>`;
}
function pageRank() {
  const W = S.week, st = S.stats;
  const wk = W ? `<div class="mn-c"><h4>🏆 Tournoi de la semaine (${W.wk})</h4><div style="font-size:15px">Vos points : <b style="color:#fde047">${W.myP}</b>${W.myRank ? ` · rang <b>${W.myRank}</b>` : ''}</div>
      <small>Points : 1 par niveau acheté, 5 par manager, 10 par puits/filon/coffre, 15 par expédition/recherche/mission, 20 par créature, 25 par commande, 60 par prestige, 100 par nouvelle mine.</small>
      <div style="margin:8px 0">${W.top.length ? W.top.map((r, i) => `<div class="mn-lb"><span class="r">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="n">${esc(r.name)}</span><b>${r.p}</b></div>`).join('') : '<small>Personne n’a encore de points cette semaine : soyez le premier !</small>'}</div>
      <small>Récompenses chaque lundi : 1er 🟨 + 100 💎 · 2e-3e 🟨 + 40 💎 · 4e-10e ⬜ + 20 💎 · participants 🟫 + 5 💎</small>
      ${W.prev ? `<div style="margin-top:8px" class="mn-k ${W.prev.myRank && !W.prev.claimed ? 'glow' : ''}"><b>Semaine ${W.prev.wk}</b><small>Podium : ${W.prev.top.slice(0, 3).map((r, i) => `${['🥇', '🥈', '🥉'][i]} ${esc(r.name)} (${r.p})`).join(' · ')}</small>${W.prev.myRank ? (W.prev.claimed ? '<small>✅ Récompense récupérée</small>' : `<button class="mn-btn pri" data-act="weekClaim">🏆 Récupérer ma récompense (${W.prev.myRank}e)</button>`) : '<small>Vous n’y avez pas participé.</small>'}</div>` : ''}</div>`
    : `<div class="mn-c"><h4>🏆 Tournoi de la semaine</h4><small>${S.guest ? 'Créez un compte pour participer au tournoi.' : 'Chargement…'}</small></div>`;
  return `<div class="mn-page"><div class="mn-two">${wk}
    <div class="mn-c"><h4>🌍 Les plus riches du site</h4>${board ? board.map((b, i) => `<div class="mn-lb"><span class="r">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="n">${esc(b.name)} <small>(${b.mines} mines)</small></span><b>${fmt(b.total)}</b></div>`).join('') || '<small>Personne pour le moment.</small>' : '<small>Chargement…</small>'}<button class="mn-btn" data-act="board">🔄 Actualiser</button></div></div>
    <div class="mn-c"><h4>🎖️ Succès (${S.ach.length}/${ST.ach.length})</h4><div class="mn-grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${ST.ach.map(a => { const d = S.ach.includes(a.id); return `<div class="mn-lb" style="opacity:${d ? 1 : 0.55}"><span class="r">${d ? '🏅' : '🔒'}</span><span class="n"><b>${esc(a.name)}</b><br><small>${esc(a.desc)} · +${a.gems} 💎</small></span></div>`; }).join('')}</div></div>
    <div class="mn-c"><h4>📊 Statistiques</h4><div class="mn-grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">${[
      ['💰', 'Total gagné', fmt(S.total)], ['📈', 'Revenu', fmt(S.totalInc) + '/s'], ['🗺️', 'Mines', S.mines.filter(x => x.owned).length + ' / ' + ST.mines.length], ['🕳️', 'Puits creusés', st.shafts], ['👔', 'Managers', st.mgrs], ['⭐', 'Prestiges', st.prestiges],
      ['⛏️', 'Coups de pioche', st.clicks], ['🗡️', 'Créatures vaincues', st.crea || 0], ['📦', 'Commandes livrées', st.orders || 0], ['🎁', 'Coffres ouverts', st.chests || 0], ['✨', 'Filons attrapés', st.filons || 0], ['🧪', 'Recherches', st.research], ['🌙', 'Gains hors ligne', S.offlineH + ' h max']].map(([i, l, v]) => `<div class="mn-lb"><span class="r">${i}</span><span class="n">${l}</span><b>${v}</b></div>`).join('')}</div></div></div>`;
}

// ------------------------------------------------------------ rendu
function topHtml() {
  const f = S.filon, c = S.crea;
  return `<span class="mn-cash">💰 ${fmt(S.cash)}</span><span class="mn-inc">+${fmt(S.totalInc)}/s</span><span class="mn-pill">💎 ${S.gems}</span><span class="mn-pill">🔶 ${S.nug}</span>
    ${S.speed ? `<span class="mn-pill" style="background:#15803d">⚡ ×2 · ${dur(S.speed)}</span>` : ''}${S.rush ? `<span class="mn-pill hot">🌟 Ruée ×3 · ${S.rush}s</span>` : ''}${S.frenzy ? `<span class="mn-pill hot" style="background:#7e22ce">🧪 Frénésie ×5 · ${dur(S.frenzy)}</span>` : ''}
    ${f ? `<button class="mn-pill hot" data-act="filon">${f.rush ? '🌟 Ruée vers l’or' : '✨ Filon d’or'} ! ${f.left}s</button>` : ''}
    ${c ? `<button class="mn-pill crea" data-act="goCrea">${c.icon} ${esc(c.name)} ! ${c.left}s</button>` : ''}
    ${S.daily ? '<button class="mn-pill hot" data-act="view" data-k="goals">🎁 Bonus du jour</button>' : ''}${S.guest ? '<span class="mn-pill" style="background:#7f1d1d">⚠️ Invité : non sauvegardé</span>' : ''}
    ${view === 'mine' ? `<div class="mn-buy">${[1, 10, 50, 'max'].map(k => `<button class="${mode === k ? 'on' : ''}" data-act="mode" data-k="${k}">${k === 'max' ? 'Max' : '×' + k}</button>`).join('')}</div>` : ''}`;
}
function navHtml() {
  const dot = b => b ? '<span class="dot"></span>' : '';
  const chests = chestCount(), labOk = Object.values(S.lab).some(l => l.cost != null && S.nug >= l.cost);
  return [['mine', '⛏️ Mine', 0], ['map', '🗺️ Carte', S.mines.some((d, i) => !d.owned && S.cash >= ST.mines[i].unlock && (i === 0 || S.mines[i - 1].owned))], ['lab', '🧪 Labo', labOk], ['exp', '🧗 Expéditions', S.exps.some(e => e.done)],
    ['shop', '🎁 Coffres', chests > 0], ['goals', '📦 Commandes', S.daily || S.orders.some(o => o.done) || S.missions.some(q => q.done && !q.claimed)], ['rank', '🏆 Tournoi', S.week?.prev?.myRank && !S.week.prev.claimed]]
    .map(([k, l, d]) => `<button class="${view === k ? 'on' : ''}" data-act="view" data-k="${k}">${l}${dot(d)}</button>`).join('');
}
function render() {
  if (!S || !S.mine || !root) return;
  morph(parts.top, topHtml()); cashEl = parts.top.querySelector('.mn-cash');
  morph(parts.nav, navHtml());
  if (view === 'mine') {
    if (!parts.body.querySelector('.mn-scene')) {
      parts.body.innerHTML = `<div class="mn-wrap"><div class="mn-left"><div data-p="hint"></div><div class="mn-chips" data-p="chips"></div><div class="mn-scene"><canvas></canvas><div class="mn-ctl"></div></div></div><div class="mn-side"></div></div>`;
      sceneEl = parts.body.querySelector('.mn-scene'); canvas = sceneEl.querySelector('canvas'); g = canvas.getContext('2d'); canvas._w = 0;
      canvas.addEventListener('pointerdown', onCanvasDown);
    }
    L = layout(); applyLayout();
    morph(parts.body.querySelector('[data-p="hint"]'), hint());
    morph(parts.body.querySelector('[data-p="chips"]'), chipsHtml());
    morph(sceneEl.querySelector('.mn-ctl'), ctlHtml());
    morph(parts.body.querySelector('.mn-side'), sideHtml());
    fabEl.style.display = '';
  } else {
    sceneEl = null; canvas = null;
    morph(parts.body, { map: pageMap, lab: pageLab, exp: pageExp, shop: pageShop, goals: pageGoals, rank: pageRank }[view]());
    if (view === 'shop') drawHatPreviews();
    fabEl.style.display = 'none';
  }
  // fenêtre des gains hors ligne
  if (S.offline && !offSeen && !parts.fx.querySelector('[data-off]')) {
    const d = document.createElement('div'); d.className = 'mn-modal'; d.dataset.off = 1;
    d.innerHTML = `<div><div style="font-size:54px">⛏️</div><h2 style="margin:4px 0;color:#fde68a">Bon retour, patron !</h2><p>Pendant votre absence (${dur(S.offline.secs)}), vos managers ont rapporté :</p><div class="mn-cash" style="font-size:42px">+${fmt(S.offline.cash)} 💰</div><p class="mn-mut">Seuls les postes avec un manager travaillent hors ligne (${Math.round(S.offline.max / 3600)} h maximum, améliorable au laboratoire).</p><button class="mn-btn pri" data-act="seenOffline">Récupérer</button></div>`;
    parts.fx.appendChild(d); coinRain(30);
  }
}
function coinRain(n) {
  for (let k = 0; k < n; k++) { const c = document.createElement('div'); c.className = 'mn-coin'; c.textContent = Math.random() < 0.15 ? '💎' : '💰'; c.style.left = Math.random() * 100 + '%'; c.style.animationDuration = 1.6 + Math.random() * 1.6 + 's'; c.style.animationDelay = Math.random() * 0.8 + 's'; parts.fx.appendChild(c); setTimeout(() => c.remove(), 4200); }
}
function banner(text, sub = '', color) {
  const d = document.createElement('div'); d.className = 'mn-banner'; if (color) d.style.color = color; d.innerHTML = esc(text) + (sub ? `<small>${esc(sub)}</small>` : ''); parts.fx.appendChild(d); setTimeout(() => d.remove(), 2500);
}
function showChest(e) {
  const d = document.createElement('div'); d.className = 'mn-modal mn-open';
  const names = { gems: ['💎', 'gemmes'], nug: ['🔶', 'pépites'], warp1: ['⏱️', 'distorsion 1 h'], warp4: ['⌛', 'distorsion 4 h'], scroll: ['📜', 'parchemin'], dyn: ['🧨', 'dynamite'], warp12: ['🌀', 'distorsion 12 h'], frenzy: ['🧪', 'potion de frénésie'], contract: ['📃', 'contrat de légende'] };
  const loot = e.loot.map((l, i) => l.k === 'relic' ? `<div class="rel" style="animation-delay:${1.3 + i * 0.25}s"><b>${l.r.icon}</b>${esc(l.r.name)}<br><small>niv. ${l.r.lvl}</small></div>` : `<div style="animation-delay:${1.3 + i * 0.25}s"><b>${names[l.k][0]}</b>+${l.n} ${names[l.k][1]}</div>`).join('');
  d.innerHTML = `<div><div class="rays"></div><h2 style="margin:0;color:#fde68a;position:relative">${esc(e.name)}</h2>${chestHtml(e.k, '')}<div class="mn-loot">${loot}</div><button class="mn-btn pri" data-act="closeModal" style="position:relative">Super !</button></div>`;
  parts.fx.appendChild(d); sfx.play('magic'); setTimeout(() => { sfx.play('win'); coinRain(e.k === 'g' ? 26 : 12); }, 950);
}

// ------------------------------------------------------------ clics
function onClick(e) {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const A = b.dataset.act, k = b.dataset.k, s = o => api.send(o);
  switch (A) {
    case 'view': view = k; if (k === 'rank') s({ type: 'board' }); sfx.play('click'); parts.scroll.scrollTop = 0; render(); return;
    case 'mode': mode = k === 'max' ? 'max' : +k; render(); return;
    case 'select': s({ type: 'select', mine: k }); sfx.play('click'); if (b.dataset.go) { view = 'mine'; render(); } return;
    case 'unlock': if (confirm('Acheter cette nouvelle mine ?')) s({ type: 'unlockMine', mine: k }); return;
    case 'work': s({ type: 'work', k }); sfx.play('click'); return;
    case 'workAll': s({ type: 'workAll' }); sfx.play('click'); return;
    case 'boostAll': s({ type: 'boostAll' }); return;
    case 'hire': s({ type: 'hire', k }); return;
    case 'boost': s({ type: 'boost', k }); return;
    case 'promote': if (confirm('Utiliser un parchemin pour promouvoir ce manager ?')) s({ type: 'promote', k }); return;
    case 'contract': if (confirm('Utiliser un contrat de légende sur ce manager ?')) s({ type: 'contract', k }); return;
    case 'reroll': if (confirm('Recruter un nouveau manager (au moins Rare) pour 15 💎 ?')) s({ type: 'reroll', k }); return;
    case 'upShaft': s({ type: 'upShaft', i: +b.dataset.i, n: mode }); sfx.play('buy', 0.5); return;
    case 'upElev': case 'upWare': s({ type: A, n: mode }); sfx.play('buy', 0.5); return;
    case 'newShaft': s({ type: 'newShaft' }); return;
    case 'prestige': if (confirm('Prestige : cette mine repart du niveau 1 (managers compris) mais produira plus pour toujours, et vous gagnez des gemmes et des pépites. Continuer ?')) s({ type: 'prestige' }); return;
    case 'filon': s({ type: 'filon' }); sfx.play('coin'); return;
    case 'goCrea': if (S.crea.mine !== S.active) s({ type: 'select', mine: S.crea.mine }); view = 'mine'; render(); setTimeout(() => { const r = L?.byK['s' + S.crea?.i]; if (r) parts.scroll.scrollTo({ top: sceneEl.offsetTop + r.y - 80, behavior: 'smooth' }); }, 250); return;
    case 'research': s({ type: 'research', k }); return;
    case 'expedition': s({ type: 'expedition', e: k }); return;
    case 'expClaim': s({ type: 'expClaim', start: +k }); return;
    case 'expRush': s({ type: 'expRush', start: +k }); return;
    case 'openChest': s({ type: 'openChest', k }); return;
    case 'buyChest': s({ type: 'buyChest', k }); sfx.play('buy'); return;
    case 'useItem': s({ type: 'useItem', k }); return;
    case 'buyHat': s({ type: 'buyHat', k }); return;
    case 'wearHat': s({ type: 'wearHat', k }); sfx.play('click'); return;
    case 'claimOrder': s({ type: 'claimOrder', i: +k }); return;
    case 'skipOrder': s({ type: 'skipOrder', i: +k }); return;
    case 'claimMission': s({ type: 'claimMission', k }); return;
    case 'gemSpeed': case 'gemNug': case 'gemScroll': case 'gemWarp': s({ type: A }); sfx.play('buy'); return;
    case 'daily': s({ type: 'daily' }); return;
    case 'weekClaim': s({ type: 'weekClaim' }); return;
    case 'board': s({ type: 'board' }); return;
    case 'sky': skyMode = k; LS.set('mn-sky', k); render(); return;
    case 'tutOff': LS.set('mn-tut', 'off'); render(); return;
    case 'seenOffline': offSeen = true; s({ type: 'seenOffline' }); sfx.play('win'); b.closest('.mn-modal')?.remove(); return;
    case 'closeModal': b.closest('.mn-modal')?.remove(); return;
  }
}

function rowCenter(k) { const r = L?.byK[k]; return r ? { x: L.wide ? L.SW * 0.55 : L.W / 2, y: r.y + r.sc / 2 } : null; }
export default {
  mount(r, a) {
    api = a; ST = a.static || {}; offSeen = false; mode = 1; view = 'mine'; board = null; L = null; P.length = 0; F.length = 0; minerState.clear(); TEX.clear(); skyMode = LS.get('mn-sky', 'auto');
    sh = shell(r, api, { title: 'Mine d’Or', icon: '⛏️' });
    root = document.createElement('div'); root.className = 'mn'; sh.main.appendChild(root);
    root.innerHTML = `<div class="mn-top"></div><div class="mn-nav"></div><div class="mn-scroll"><div class="mn-body"></div></div><div class="mn-fx"></div><button class="mn-fab" title="Coup de pioche ! (cliquez aussi sur la roche)"><span>⛏️</span></button>`;
    parts = { top: root.querySelector('.mn-top'), nav: root.querySelector('.mn-nav'), scroll: root.querySelector('.mn-scroll'), body: root.querySelector('.mn-body'), fx: root.querySelector('.mn-fx') };
    scrollEl = parts.scroll; fabEl = root.querySelector('.mn-fab');
    fabEl.addEventListener('click', () => { fabEl.classList.remove('hit'); void fabEl.offsetWidth; fabEl.classList.add('hit'); const c = rowCenter('s0'); const sr = scrollEl.getBoundingClientRect(), r2 = sceneEl?.getBoundingClientRect(); let px = null, py = null; if (c && r2) { const vis = L.rows.find(rw => rw.i != null && rw.y + r2.top > sr.top && rw.y + rw.sc + r2.top < sr.bottom); const rr = vis || L.byK.s0; px = L.faceX - 30 - Math.random() * 60; py = rr.y + rr.sc - 30; } doTap(px, py); });
    root.addEventListener('click', onClick);
    stopLoop = loop(frame);
  },
  update(s) {
    S = s; lastUpd = performance.now(); tapPending = 0; if (!s.mine) return;
    sh.bar.textContent = `${mInfo(s.mine.id).icon || '⛏️'} ${mInfo(s.mine.id).name || ''}`;
    render();
  },
  event(e) {
    const R = ['Commun', 'Rare', 'Épique', 'Légendaire', 'Mythique'];
    switch (e.type) {
      case 'ach': api.toast(`🎖️ Succès : ${e.name} (+${e.gems} 💎)`); sfx.play('win'); break;
      case 'up': { sfx.play('level', 0.35); const c = rowCenter(e.k); if (c) { flashRow[e.k] = 1; for (let k = 0; k < 14; k++) P.push({ x: c.x + (Math.random() - 0.5) * 160, y: c.y + (Math.random() - 0.5) * 40, vx: 0, vy: -50 - Math.random() * 40, life: 0.9, max: 0.9, c: '#fde047', s: 2.5, glow: 1 }); if (e.tier) F.push({ x: c.x, y: c.y - 20, text: 'PRODUCTION ×2 !', c: '#4ade80', life: 1.8, s: 20 }); } if (e.tier) sfx.play('win'); break; }
      case 'newShaft': banner('🕳️ Nouveau puits !', `Puits ${e.i + 1} creusé`); sfx.play('boom'); shakeT = 0.6; break;
      case 'hired': { api.toast(`👔 ${e.name}, manager ${R[e.r]}, ${e.promo ? 'a été promu' : 'rejoint votre équipe'} !`); sfx.play(e.r >= 2 ? 'win' : 'good'); if (e.r >= 3 || e.promo) banner(`${e.promo ? '📜 Promotion' : '👔 Manager'} ${R[e.r]} !`, e.name, RC[e.r]); const c = rowCenter(e.k); if (c) for (let k = 0; k < 30; k++) P.push({ x: L.EX1 + 20, y: c.y + 20, vx: (Math.random() - 0.5) * 200, vy: -Math.random() * 220, life: 1.1, max: 1.1, c: RC[e.r], s: 3, gr: 220, glow: 1 }); break; }
      case 'boosted': sfx.play('magic'); break;
      case 'newMine': banner('🎉 Nouvelle mine !', e.name); sfx.play('win'); coinRain(20); view = 'mine'; L = null; render(); break;
      case 'prestige': banner(`⭐ Prestige ${e.n} !`, `+${e.gems} 💎 · +${e.nug} 🔶${e.chest ? ' · coffre d’argent' : ''}`); sfx.play('win'); coinRain(24); break;
      case 'daily': { banner(`🎁 Jour ${e.day} !`, rwTxt(e.rw)); sfx.play('coin'); break; }
      case 'filon': sfx.play('pop'); break;
      case 'filonGot': api.toast(`💰 Filon d’or : +${fmt(e.cash)}${e.nug ? `, +${e.nug} 🔶` : ''}`); sfx.play('coin'); F.push({ x: L ? L.SW / 2 : 200, y: (L?.gy || 100) + 40, text: '+' + fmt(e.cash), c: '#fde047', life: 1.6, s: 24 }); break;
      case 'rush': banner('🌟 RUÉE VERS L’OR !', 'Revenu ×3 pendant 60 s'); sfx.play('win'); break;
      case 'crea': api.toast(`⚠️ ${e.name} bloque un puits ! Cliquez dessus pour la chasser.`); sfx.play('zombie', 0.5); break;
      case 'creaGone': api.toast(`💨 ${e.name} s’est enfui(e)…`); break;
      case 'creaDead': banner(`🗡️ ${e.name} vaincu !`, `+${e.gems} 💎 · +${e.nug} 🔶 · +${fmt(e.cash)} 💰${e.chest ? ' · coffre !' : ''}`); sfx.play('win'); shakeT = 0.5; coinRain(10); break;
      case 'tapCrit': F.push({ x: L ? L.SW / 2 : 200, y: (L?.gy || 100) + 50, text: 'CRITIQUE ×10 · +' + fmt(e.cash), c: '#fb923c', life: 1.4, s: 22 }); shakeT = 0.3; sfx.play('boom', 0.4); break;
      case 'tapGem': F.push({ x: L ? L.SW / 2 : 200, y: (L?.gy || 100) + 60, text: '+1 💎 trouvé !', c: '#7dd3fc', life: 1.5, s: 18 }); sfx.play('pickup'); break;
      case 'researched': api.toast(`🧪 Recherche terminée : ${e.name}`); sfx.play('magic'); break;
      case 'expStart': sfx.play('go'); break;
      case 'expDone': api.toast(`🧗 Vos explorateurs sont revenus de : ${e.name} !`); sfx.play('good'); break;
      case 'expLoot': api.toast(`🎁 Butin : +${e.nug} 🔶, +${e.gems} 💎${e.relic ? ` · relique ${e.relic.icon} ${e.relic.name} (niv. ${e.relic.lvl})` : ''}${e.chest ? ' · un coffre !' : ''}`); sfx.play(e.relic ? 'win' : 'coin'); if (e.relic) banner(`${e.relic.icon} ${e.relic.name}`, `Relique niveau ${e.relic.lvl}`, '#d8b4fe'); break;
      case 'chestLoot': showChest(e); break;
      case 'warp': banner('⏱️ Distorsion temporelle !', `+${fmt(e.cash)} 💰`); sfx.play('magic'); coinRain(18); break;
      case 'dyn': banner('🧨 BOUM !', `+10 niveaux au puits ${e.i + 1}`); sfx.play('boom'); shakeT = 0.9; { const c = rowCenter('s' + e.i); if (c) for (let k = 0; k < 50; k++) P.push({ x: c.x, y: c.y, vx: (Math.random() - 0.5) * 420, vy: (Math.random() - 0.5) * 300, life: 0.9, max: 0.9, c: Math.random() < 0.5 ? '#f97316' : '#fde047', s: 4, glow: 1 }); } break;
      case 'hat': api.toast(`⛑️ Nouveau couvre-chef : ${e.name} !`); sfx.play('win'); break;
      case 'order': banner('📦 Commande livrée !', rwTxt(e.rw)); sfx.play('coin'); break;
      case 'mission': api.toast(`📜 Mission réussie : ${e.txt}`); sfx.play('win'); break;
      case 'weekRw': banner(`🏆 ${e.rank}e du tournoi !`, rwTxt(e.rw)); sfx.play('win'); coinRain(30); break;
      case 'board': board = e.list; render(); break;
    }
  },
  unmount() { stopLoop?.(); stopLoop = null; S = null; root = null; canvas = null; sceneEl = null; },
};
