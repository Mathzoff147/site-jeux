// =====================================================================
//  TOWER DEFENSE — affichage (navigateur)
// =====================================================================
import { shell, endScreen, sfx, esc, css, Stage, Interp, Particles, Floaters, loop, D, hud, clamp, solPattern } from '../lib/kit.js';

css('td-css', `
.td-hud .tl { position:absolute; left:12px; top:62px; display:flex; gap:8px; flex-wrap:wrap; align-items:center; pointer-events:auto; }
.td-pill { background:rgba(0,0,0,.65); padding:7px 12px; border-radius:12px; font-weight:800; font-size:15px; }
.td-build { position:absolute; left:50%; bottom:10px; transform:translateX(-50%); display:flex; gap:6px; pointer-events:auto; background:rgba(8,12,20,.85); padding:8px; border-radius:16px; border:1px solid rgba(255,255,255,.1); max-width:calc(100vw - 20px); overflow-x:auto; }
.td-tb { width:84px; flex:none; border:2px solid transparent; background:rgba(255,255,255,.06); color:#fff; border-radius:12px; padding:6px 4px; cursor:pointer; font:inherit; text-align:center; transition: all .12s; }
.td-tb:hover { background:rgba(255,255,255,.12); } .td-tb.on { border-color:#facc15; background:rgba(250,204,21,.15); }
.td-tb.no { opacity:.4; } .td-tb .ic { font-size:24px; display:block; } .td-tb b { font-size:12px; display:block; } .td-tb small { color:#fde047; font-weight:800; }
.td-sel { position:absolute; right:12px; top:62px; width:250px; pointer-events:auto; }
.td-sel h3 { margin:0 0 6px; } .td-sel .row { display:flex; justify-content:space-between; font-size:14px; padding:2px 0; }
.td-sel .acts { display:flex; flex-direction:column; gap:6px; margin-top:10px; } .td-sel .seg { display:flex; gap:4px; flex-wrap:wrap; }
.td-sel .seg button { flex:1; padding:5px; font-size:12px; }
.td-banner { position:absolute; left:50%; top:30%; transform:translateX(-50%); font-family:'Figtree'; font-size:46px; font-weight:700; text-shadow:0 4px 14px #000; animation: tdin .5s; pointer-events:none; }
@keyframes tdin { from { transform:translateX(-50%) scale(1.5); opacity:0; } }
.td-team { position:absolute; left:12px; top:112px; display:flex; flex-direction:column; gap:4px; font-size:13px; }
.td-team div { background:rgba(0,0,0,.5); padding:3px 10px; border-radius:8px; }
`);

let heroMark = null;
let api, ST, S, sh, stage, stop, parts, floats, eint, ui = {}, bg, endShown = false, buildSel = null, selTower = null, mouse = { x: -1, y: -1, in: false }, zaps = [], frosts = [], banner = { t: 0, html: '' }, lastCur = 0;
const set = (k, html) => { const el = ui[k]; if (el._h !== html) { el._h = html; el.innerHTML = html; } };

// thèmes des cartes : texture du sol, du chemin, teinte et petits détails
const THEMES = {
  prairie: { g: 'herbe', p: 'sable', tint: null, deco: ['#fde047', '#f9a8d4', '#ffffff'], edge: 'rgba(60,45,20,.55)', bgc: '#0f1a0d' },
  desert: { g: 'sable', p: 'paves', tint: 'rgba(255,220,160,.12)', deco: ['#a3a3a3', '#4d7c0f', '#d6b27a'], edge: 'rgba(90,60,20,.55)', bgc: '#1f170d' },
  neige: { g: 'neige', p: 'paves', tint: 'rgba(200,220,255,.10)', deco: ['#ffffff', '#bae6fd', '#94a3b8'], edge: 'rgba(40,60,90,.5)', bgc: '#0e1520' },
  marais: { g: 'marais', p: 'sable', tint: 'rgba(30,60,40,.18)', deco: ['#65a30d', '#a3e635', '#3f6212'], edge: 'rgba(20,40,20,.6)', bgc: '#0c140f' },
  cimetiere: { g: 'cimetiere', p: 'paves', tint: 'rgba(20,10,40,.22)', deco: ['#a8a29e', '#78716c', '#c4b5fd'], edge: 'rgba(0,0,0,.6)', bgc: '#100d14' },
  volcan: { g: 'lave', p: 'donjon', tint: 'rgba(0,0,0,.25)', deco: ['#f97316', '#1c1917', '#fde047'], edge: 'rgba(0,0,0,.7)', bgc: '#1a0b08' },
};
let bgMap = null;
const pattern = (g, n, sc) => solPattern(g, n, sc, () => { bgMap = null; });

function renderBg(mapKey) {
  const { C, COLS, ROWS, W, H } = ST, M = ST.maps[mapKey] || { cells: ST.cells, pts: ST.path, theme: ST.theme }, th = THEMES[M.theme] || THEMES.prairie;
  bgMap = mapKey; bg = document.createElement('canvas'); bg.width = W; bg.height = H;
  const g = bg.getContext('2d'), cells = new Set(M.cells);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // sol texturé (couleur unie tant que l'image charge)
  g.fillStyle = pattern(g, th.g, 0.34) || '#4a7c3a'; g.fillRect(0, 0, W, H);
  if (th.tint) { g.fillStyle = th.tint; g.fillRect(0, 0, W, H); }
  // petits détails au sol (fleurs, cailloux, braises…) hors du chemin
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!cells.has(`${x},${y}`) && r() < 0.35) {
    const c = th.deco[Math.floor(r() * 3)]; g.fillStyle = c; g.globalAlpha = 0.85;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x * C + 8 + r() * (C - 16), y * C + 8 + r() * (C - 16), 2 + r() * 3, 1.5 + r() * 2, r() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  // chemin : ombre, texture, bordure
  const pathFill = pattern(g, th.p, 0.22) || '#a8946c';
  g.fillStyle = 'rgba(0,0,0,.35)'; for (const c of cells) { const [x, y] = c.split(',').map(Number); g.fillRect(x * C + 3, y * C + 5, C, C); }
  g.fillStyle = pathFill; for (const c of cells) { const [x, y] = c.split(',').map(Number); g.fillRect(x * C, y * C, C, C); }
  g.fillStyle = 'rgba(0,0,0,.08)'; for (const c of cells) { const [x, y] = c.split(',').map(Number); if ((x + y) % 2) g.fillRect(x * C, y * C, C, C); }
  g.strokeStyle = th.edge; g.lineWidth = 4;
  for (const c of cells) { const [x, y] = c.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(`${x + dx},${y + dy}`)) { g.beginPath(); if (dx) { const xx = (dx > 0 ? x + 1 : x) * C; g.moveTo(xx, y * C); g.lineTo(xx, y * C + C); } else { const yy = (dy > 0 ? y + 1 : y) * C; g.moveTo(x * C, yy); g.lineTo(x * C + C, yy); } g.stroke(); } }
  // vignette
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // château à la sortie
  const P = M.pts, b = P[P.length - 1], cb = { x: clamp(b.x, C * 0.7, W - C * 0.7), y: clamp(b.y, C * 0.7, H - C * 0.7) };
  castle(g, cb.x, cb.y);
  stage.bg = th.bgc;
}
function castle(g, x, y) {
  D.shadow(g, x + 4, y + 26, 38, 10, 0.45);
  const stone = '#9ca3af', dark = '#4b5563';
  for (const sx of [-24, 24]) { D.rrect(g, x + sx - 10, y - 30, 20, 52, 3, stone, dark, 2); for (let k = 0; k < 3; k++) g.fillRect(x + sx - 10 + k * 7, y - 36, 5, 6); g.fillStyle = '#7f1d1d'; g.beginPath(); g.moveTo(x + sx - 12, y - 36); g.lineTo(x + sx, y - 54); g.lineTo(x + sx + 12, y - 36); g.fill(); g.fillStyle = stone; }
  D.rrect(g, x - 16, y - 18, 32, 40, 2, '#d1d5db', dark, 2);
  g.fillStyle = '#3f1d0c'; g.beginPath(); g.moveTo(x - 7, y + 22); g.lineTo(x - 7, y + 6); g.arc(x, y + 6, 7, Math.PI, 0); g.lineTo(x + 7, y + 22); g.fill();
  g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x, y - 40); g.stroke(); g.fillStyle = '#2563eb'; g.fillRect(x, y - 40, 14, 9);
}
function portal(g, x, y, t) {
  g.save(); g.translate(x, y);
  const gr = g.createRadialGradient(0, 0, 4, 0, 0, 34); gr.addColorStop(0, 'rgba(216,180,254,.95)'); gr.addColorStop(0.5, 'rgba(147,51,234,.55)'); gr.addColorStop(1, 'rgba(88,28,135,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill();
  for (let k = 0; k < 3; k++) { g.rotate(t * (1.2 + k * 0.5)); g.strokeStyle = `rgba(233,213,255,${0.7 - k * 0.2})`; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 14 + k * 7, 0, 4); g.stroke(); }
  g.restore();
}

const BASE = [['#8b6a45', '#5b4026'], ['#9ca3af', '#4b5563'], ['#e5c26a', '#92400e']]; // bois, pierre, or
function drawTower(g, t, t0) {
  const T = ST.towers[t.type], [fill, rim] = BASE[t.level - 1] || BASE[0];
  D.shadow(g, t.x + 4, t.y + 10, 25, 11, 0.4);
  // socle octogonal selon le niveau
  g.fillStyle = fill; g.strokeStyle = rim; g.lineWidth = 3; g.beginPath();
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.39; g.lineTo(t.x + Math.cos(a) * 24, t.y + Math.sin(a) * 24); } g.closePath(); g.fill(); g.stroke();
  if (t.level === 3) { g.strokeStyle = `rgba(253,224,71,${0.35 + Math.sin(t0 * 3) * 0.2})`; g.lineWidth = 2; g.beginPath(); g.arc(t.x, t.y, 27, 0, 7); g.stroke(); }
  D.circle(g, t.x, t.y, 17, T.color, 'rgba(0,0,0,.45)', 2);
  D.circle(g, t.x - 4, t.y - 5, 8, 'rgba(255,255,255,.14)');
  g.save(); g.translate(t.x, t.y); g.rotate(t.a);
  switch (t.type) {
    case 'canon': D.rrect(g, 0, -6, 26, 12, 4, '#1f2937'); D.rrect(g, 20, -7, 7, 14, 2, '#374151'); D.circle(g, 0, 0, 10, '#475569', '#1f2937', 2); break;
    case 'mitrail': D.rrect(g, 0, -7, 24, 5, 2, '#1f2937'); D.rrect(g, 0, 2, 24, 5, 2, '#1f2937'); D.circle(g, 0, 0, 9, '#a16207', '#422006', 2); break;
    case 'mortier': D.circle(g, 0, 0, 13, '#1f2937'); D.circle(g, 4, 0, 8, '#000'); D.circle(g, 4, 0, 4, '#292524'); break;
    case 'sniper': D.rrect(g, 0, -3, 36, 6, 2, '#0f172a'); D.circle(g, 0, 0, 8, '#14532d'); D.rrect(g, 6, -7, 12, 4, 2, '#334155'); D.circle(g, 17, -5, 2, '#38bdf8'); break;
    case 'tesla': g.rotate(-t.a); D.rrect(g, -6, -16, 12, 18, 3, '#4c1d95'); D.circle(g, 0, -16, 8 + Math.sin(t0 * 8) * 1.5, '#c4b5fd', '#7c3aed', 2); for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(233,213,255,${Math.random()})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -16); g.lineTo((Math.random() - 0.5) * 24, -16 + (Math.random() - 0.5) * 24); g.stroke(); } break;
    case 'laser': D.rrect(g, 0, -4, 28, 8, 3, '#7f1d1d'); D.circle(g, 0, 0, 10, '#991b1b', '#450a0a', 2); D.circle(g, 24, 0, 3.5, '#fecaca'); break;
    case 'givre': g.rotate(t0 - t.a); for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.fillStyle = '#e0f2fe'; g.fillRect(0, -2, 14, 4); g.fillRect(9, -5, 2, 10); } D.circle(g, 0, 0, 5, '#7dd3fc'); break;
    case 'banque': g.rotate(-t.a); D.rrect(g, -12, -8, 24, 18, 3, '#ca8a04', '#713f12', 2); D.circle(g, 0, -10, 6 + Math.sin(t0 * 3), '#fde047', '#a16207', 2); D.text(g, '$', 0, 1, { size: 13, color: '#422006', stroke: false }); break;
    case 'flamme': D.rrect(g, 0, -6, 22, 12, 5, '#7c2d12'); D.circle(g, 0, 0, 10, '#c2410c', '#431407', 2); D.circle(g, 22, 0, 4 + Math.sin(t0 * 20) * 1.5, '#fde047'); break;
    case 'missile': D.rrect(g, -4, -11, 28, 9, 3, '#1f2937'); D.rrect(g, -4, 2, 28, 9, 3, '#1f2937'); D.circle(g, 24, -6.5, 3.5, '#ef4444'); D.circle(g, 24, 6.5, 3.5, '#ef4444'); break;
    case 'totem': g.rotate(-t.a); D.rrect(g, -9, -16, 18, 30, 5, '#92400e', '#451a03', 2); D.circle(g, -4, -8, 2.5, '#fde047'); D.circle(g, 4, -8, 2.5, '#fde047'); D.rrect(g, -5, 2, 10, 4, 2, '#451a03'); g.strokeStyle = `rgba(251,191,36,${0.4 + Math.sin(t0 * 3) * 0.3})`; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 26 + Math.sin(t0 * 3) * 3, 0, 7); g.stroke(); break;
  }
  g.restore();
  for (let k = 0; k < t.level; k++) D.circle(g, t.x - 10 + k * 10, t.y + 27, 3.5, '#facc15', '#000', 1);
  if (t.boost) D.text(g, '⬆', t.x + 19, t.y - 19, { size: 12, color: '#fbbf24' });
}

// ennemis : un dessin par type, tourné dans le sens de la marche
const face = {};
function legs(g, r, t, col, n = 2) { for (let k = 0; k < n; k++) { const a = Math.sin(t * 14 + k * Math.PI) * r * 0.35; g.fillStyle = col; g.fillRect(-r * 0.3 + k * r * 0.35 + a * 0.3, r * 0.35, r * 0.25, r * 0.55); } }
function eyes(g, x, y, s, c = '#fff', p = '#000') { D.circle(g, x - s * 1.3, y, s, c); D.circle(g, x + s * 1.3, y, s, c); if (p) { D.circle(g, x - s * 1.3 + s * 0.35, y, s * 0.5, p); D.circle(g, x + s * 1.3 + s * 0.35, y, s * 0.5, p); } }
function drawEnemy(g, e, t0) {
  const E = ST.enemies[e.t], r = E.r, f = face[e.id] ||= { x: e.x, d: 1 };
  if (Math.abs(e.x - f.x) > 0.5) f.d = e.x > f.x ? 1 : -1; f.x = e.x;
  const t = t0 + e.id * 0.37, fly = E.flying, bob = fly ? Math.sin(t * 4) * 3 - 10 : Math.abs(Math.sin(t * 7)) * -2;
  if (E.stealth) g.globalAlpha = 0.4 + Math.sin(t0 * 4 + e.id) * 0.15;
  D.shadow(g, e.x + 2, e.y + r * 0.8, r * (fly ? 0.7 : 1), r * 0.35, fly ? 0.2 : 0.35);
  if (E.boss) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(e.x, e.y, r * 0.5, e.x, e.y, r * 1.8); gr.addColorStop(0, E.color + '66'); gr.addColorStop(1, E.color + '00'); g.fillStyle = gr; g.beginPath(); g.arc(e.x, e.y, r * 1.8, 0, 7); g.fill(); g.restore(); }
  g.save(); g.translate(e.x, e.y + bob); g.scale(f.d, 1);
  const c = E.color, dk = 'rgba(0,0,0,.45)';
  switch (e.t) {
    case 'soldat': legs(g, r, t, '#44403c'); D.rrect(g, -r * 0.55, -r * 0.4, r * 1.1, r * 0.95, 4, c, dk, 1.5); D.circle(g, 0, -r * 0.65, r * 0.42, '#f1c27d', dk, 1.2); g.fillStyle = '#6b7280'; g.beginPath(); g.arc(0, -r * 0.72, r * 0.46, Math.PI, 0); g.fill(); g.strokeStyle = '#78350f'; g.lineWidth = 2; g.beginPath(); g.moveTo(r * 0.5, r * 0.4); g.lineTo(r * 0.9, -r * 1.2); g.stroke(); D.circle(g, r * 0.92, -r * 1.25, 2.5, '#d6d3d1'); break;
    case 'rapide': g.rotate(0.25); legs(g, r, t * 1.6, '#78350f'); D.rrect(g, -r * 0.5, -r * 0.45, r, r * 0.9, 5, c, dk, 1.5); D.circle(g, r * 0.15, -r * 0.7, r * 0.4, '#f1c27d', dk, 1.2); g.fillStyle = '#dc2626'; g.fillRect(-r * 1.1, -r * 0.45 + Math.sin(t * 20) * 2, r * 0.9, 3); eyes(g, r * 0.3, -r * 0.72, 1.4); break;
    case 'tank': D.rrect(g, -r * 1.05, r * 0.1, r * 2.1, r * 0.65, 5, '#1f2937'); for (let k = 0; k < 5; k++) D.circle(g, -r * 0.8 + k * r * 0.4, r * 0.43, r * 0.14, '#4b5563'); D.rrect(g, -r * 0.85, -r * 0.45, r * 1.7, r * 0.65, 4, c, dk, 1.5); D.circle(g, -r * 0.1, -r * 0.5, r * 0.45, '#404040', dk, 1.5); D.rrect(g, 0, -r * 0.62, r * 1.05, r * 0.22, 2, '#262626'); break;
    case 'regen': { const q = 1 + Math.sin(t * 6) * 0.08; g.scale(1 / q, q); g.fillStyle = 'rgba(34,197,94,.85)'; g.beginPath(); g.ellipse(0, 0, r, r * 0.8, 0, Math.PI, 0); g.quadraticCurveTo(r, r * 0.6, 0, r * 0.6); g.quadraticCurveTo(-r, r * 0.6, -r, 0); g.fill(); g.strokeStyle = '#14532d'; g.lineWidth = 1.5; g.stroke(); D.circle(g, -r * 0.35, -r * 0.35, r * 0.2, 'rgba(255,255,255,.5)'); eyes(g, r * 0.15, -r * 0.15, 2.2); D.text(g, '+', -r * 0.3, r * 0.2 - ((t * 20) % 12), { size: 10, color: '#bbf7d0', stroke: false }); break; }
    case 'bouclier': legs(g, r, t, '#334155'); D.rrect(g, -r * 0.55, -r * 0.45, r * 1.1, r, 4, '#94a3b8', dk, 1.5); D.circle(g, 0, -r * 0.7, r * 0.42, '#cbd5e1', dk, 1.2); g.fillStyle = '#0f172a'; g.fillRect(-r * 0.05, -r * 0.8, r * 0.35, r * 0.12); g.fillStyle = c; g.beginPath(); g.moveTo(r * 0.45, -r * 0.75); g.lineTo(r * 1.0, -r * 0.6); g.lineTo(r * 1.0, r * 0.1); g.lineTo(r * 0.72, r * 0.55); g.lineTo(r * 0.45, r * 0.1); g.closePath(); g.fill(); g.strokeStyle = '#1e3a8a'; g.lineWidth = 2; g.stroke(); break;
    case 'essaim': g.fillStyle = '#a16207'; g.beginPath(); g.ellipse(0, 0, r * 0.8, r, 0, 0, 7); g.fill(); g.strokeStyle = '#713f12'; g.lineWidth = 2; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(-r * 0.75, k * r * 0.4); g.lineTo(r * 0.75, k * r * 0.4); g.stroke(); } D.circle(g, 0, r * 0.2, r * 0.18, '#1c1917'); for (let k = 0; k < 4; k++) { const a = t * 3 + k * 1.57; D.circle(g, Math.cos(a) * r * 1.2, Math.sin(a) * r * 0.9, 3, c, '#000', 1); } break;
    case 'mini': D.circle(g, 0, 0, r * 0.8, c, dk, 1.2); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-r * 0.2, -r * 0.7, r * 0.6, r * 0.3 + Math.abs(Math.sin(t * 30)) * r * 0.3, -0.5, 0, 7); g.fill(); eyes(g, r * 0.3, -r * 0.1, 1.5); break;
    case 'furtif': legs(g, r, t, '#020617'); g.fillStyle = c; g.beginPath(); g.moveTo(-r * 0.6, r * 0.5); g.lineTo(0, -r * 1.2); g.lineTo(r * 0.6, r * 0.5); g.fill(); D.rrect(g, -r * 0.1, -r * 0.75, r * 0.6, r * 0.2, 2, '#1e293b'); D.circle(g, r * 0.12, -r * 0.65, 1.8, '#a78bfa'); D.circle(g, r * 0.38, -r * 0.65, 1.8, '#a78bfa'); g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r * 0.4, -r * 0.2); g.lineTo(-r * 0.9, -r * 1.0); g.stroke(); break;
    case 'volant': for (const sd of [-1, 1]) { const fl = Math.sin(t * 16) * 0.6; g.fillStyle = '#0c4a6e'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(sd * r * 1.2, -r * (1 + fl), sd * r * 1.8, -r * 0.1 * fl); g.quadraticCurveTo(sd * r * 1.1, r * 0.25, 0, r * 0.3); g.fill(); } D.circle(g, 0, 0, r * 0.6, c, dk, 1.5); for (const sd of [-1, 1]) { g.fillStyle = c; g.beginPath(); g.moveTo(sd * r * 0.2, -r * 0.45); g.lineTo(sd * r * 0.42, -r * 0.95); g.lineTo(sd * r * 0.5, -r * 0.35); g.fill(); } eyes(g, r * 0.1, -r * 0.1, 1.8, '#fde047', null); break;
    case 'soigneur': g.fillStyle = '#f8fafc'; g.beginPath(); g.moveTo(-r * 0.7, r * 0.8); g.lineTo(-r * 0.4, -r * 0.4); g.lineTo(r * 0.4, -r * 0.4); g.lineTo(r * 0.7, r * 0.8); g.fill(); g.strokeStyle = c; g.lineWidth = 2; g.stroke(); g.fillStyle = c; g.fillRect(-2, -r * 0.2, 4, r * 0.7); g.fillRect(-r * 0.3, 0, r * 0.6, 4); D.circle(g, 0, -r * 0.7, r * 0.38, '#f1c27d', dk, 1.2); g.strokeStyle = '#a16207'; g.lineWidth = 2; g.beginPath(); g.moveTo(r * 0.7, r * 0.8); g.lineTo(r * 0.8, -r * 1.1); g.stroke(); D.circle(g, r * 0.8, -r * 1.15, 3.5 + Math.sin(t * 5), '#6ee7b7'); break;
    case 'geant': legs(g, r, t * 0.6, '#57534e'); D.circle(g, 0, -r * 0.05, r * 0.82, '#a16207', dk, 2); D.rrect(g, -r * 0.8, r * 0.05, r * 1.6, r * 0.3, 3, '#713f12'); D.circle(g, r * 0.1, -r * 0.85, r * 0.38, '#84cc16', dk, 1.5); eyes(g, r * 0.25, -r * 0.9, 1.8); g.save(); g.translate(r * 0.75, 0); g.rotate(-0.9 + Math.sin(t * 3) * 0.3); D.rrect(g, -3, -r * 1.1, 7, r * 1.1, 3, '#78350f'); D.circle(g, 0, -r * 1.1, 6, '#78350f'); g.restore(); break;
    case 'boss': legs(g, r, t * 0.5, '#292524'); D.rrect(g, -r * 0.75, -r * 0.6, r * 1.5, r * 1.15, 8, c, '#450a0a', 2.5); D.rrect(g, -r * 0.95, -r * 0.65, r * 0.4, r * 0.35, 4, '#78716c'); D.rrect(g, r * 0.55, -r * 0.65, r * 0.4, r * 0.35, 4, '#78716c'); D.circle(g, 0, -r * 0.85, r * 0.42, '#a8a29e', '#292524', 2); g.fillStyle = '#facc15'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-r * 0.35 + k * r * 0.25, -r * 1.15); g.lineTo(-r * 0.24 + k * r * 0.25, -r * 1.45); g.lineTo(-r * 0.12 + k * r * 0.25, -r * 1.15); g.fill(); } eyes(g, r * 0.08, -r * 0.88, 2.6, '#ef4444', null); break;
    case 'dragon': { const fl = Math.sin(t * 6) * 0.5; for (const sd of [-1, 1]) { g.fillStyle = '#7f1d1d'; g.beginPath(); g.moveTo(-r * 0.1, -r * 0.2); g.quadraticCurveTo(sd * r * 0.6 - r * 0.3, -r * (1.6 + fl), -r * 0.3 + sd * r * 1.4, -r * (0.3 + fl * 0.5)); g.quadraticCurveTo(sd * r * 0.5, 0, -r * 0.1, r * 0.1); g.fill(); } g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, r * 0.85, r * 0.5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-r * 0.7, 0); g.quadraticCurveTo(-r * 1.4, r * 0.2, -r * 1.5, -r * 0.3); g.lineWidth = 6; g.strokeStyle = c; g.stroke(); g.beginPath(); g.moveTo(r * 0.6, -r * 0.1); g.quadraticCurveTo(r * 0.9, -r * 0.6, r * 1.15, -r * 0.55); g.stroke(); D.circle(g, r * 1.2, -r * 0.55, r * 0.3, c, '#450a0a', 1.5); eyes(g, r * 1.28, -r * 0.62, 1.6, '#fde047', null); break; }
    case 'necro': g.fillStyle = c; g.beginPath(); g.moveTo(-r * 0.8, r * 0.85); g.quadraticCurveTo(-r * 0.6, -r * 0.6, 0, -r * 0.7); g.quadraticCurveTo(r * 0.6, -r * 0.6, r * 0.8, r * 0.85); for (let k = 0; k < 4; k++) g.lineTo(r * 0.8 - (k + 1) * r * 0.4, r * (k % 2 ? 0.85 : 0.6)); g.fill(); D.circle(g, 0, -r * 0.65, r * 0.38, '#e7e5e4', '#1c1917', 1.5); eyes(g, r * 0.05, -r * 0.68, 2.4, '#1c1917', null); D.circle(g, r * 0.05 - 3, -r * 0.68, 1.2, '#a855f7'); D.circle(g, r * 0.05 + 3, -r * 0.68, 1.2, '#a855f7'); g.strokeStyle = '#44403c'; g.lineWidth = 3; g.beginPath(); g.moveTo(r * 0.8, r * 0.8); g.lineTo(r * 0.9, -r * 1.2); g.stroke(); D.circle(g, r * 0.9, -r * 1.3, r * 0.22 + Math.sin(t * 5) * 1.5, '#c084fc', '#581c87', 2); break;
    case 'colosse': legs(g, r, t * 0.4, '#3f3f46'); for (const [x, y, w, h] of [[-0.8, -0.7, 1.6, 1.3], [-1.15, -0.55, 0.45, 0.9], [0.7, -0.55, 0.45, 0.9]]) D.rrect(g, x * r, y * r, w * r, h * r, 6, c, '#18181b', 2.5); D.rrect(g, -r * 0.35, -r * 1.15, r * 0.7, r * 0.5, 5, '#52525b', '#18181b', 2); g.fillStyle = '#7dd3fc'; g.fillRect(-r * 0.2, -r * 0.98, r * 0.15, r * 0.1); g.fillRect(r * 0.08, -r * 0.98, r * 0.15, r * 0.1); g.strokeStyle = '#a1a1aa'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r * 0.4, -r * 0.3); g.lineTo(r * 0.1, r * 0.1); g.lineTo(-r * 0.1, r * 0.4); g.stroke(); break;
    default: D.circle(g, 0, 0, r, c, dk, 2); eyes(g, r * 0.2, -r * 0.15, r * 0.16);
  }
  g.restore();
  if (E.boss) D.text(g, E.name, e.x, e.y - r * 1.55 + bob, { size: 12, color: '#fca5a5' });
  if (e.bn) parts.burst(e.x + (Math.random() - 0.5) * r, e.y + bob, { n: 1, color: ['#f97316', '#fde047'], speed: 30, life: 0.35, size: 4, grav: -60, glow: true });
  if (e.sh) D.circle(g, e.x, e.y + bob, r + 5, 'rgba(96,165,250,.12)', 'rgba(96,165,250,.9)', 3);
  if (e.sl) D.circle(g, e.x, e.y + bob, r + 2, 'rgba(125,211,252,.28)');
  g.globalAlpha = 1;
  if (e.hp < 100) D.bar(g, e.x - r, e.y - r - 10 + bob, r * 2, 4, e.hp / 100, e.hp > 50 ? '#22c55e' : '#ef4444');
}

function frame(dt, now) {
  if (!S) return;
  const t0 = now / 1000, { W, H, C } = ST;
  // cadrage : toute la carte visible au-dessus de la barre de construction
  // libre : ~105 px de HUD en haut, ~125 px de barre en bas
  const zoom = Math.min(stage.w / (W + 20), (stage.h - 230) / (H + 10));
  stage.cam.zoom = zoom; stage.cam.x = W / 2; stage.cam.y = H / 2 + 10 / zoom;
  parts.update(dt); floats.update(dt);
  const g = stage.g;
  if (bgMap !== S.map) renderBg(S.map);
  g.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0); g.fillStyle = stage.bg; g.fillRect(0, 0, stage.w, stage.h);
  g.translate(stage.w / 2, stage.h / 2); g.scale(zoom, zoom); g.translate(-stage.cam.x, -stage.cam.y);
  g.drawImage(bg, 0, 0);
  // grille visible seulement pendant la construction
  if (buildSel) { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; for (let x = 0; x <= W; x += C) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y <= H; y += C) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
  { const a = (ST.maps[S.map] || { pts: ST.path }).pts[0]; portal(g, clamp(a.x, C / 2, W - C / 2), clamp(a.y, C / 2, H - C / 2), t0); }
  // survol
  const w = mouse.in ? stage.toWorld(mouse.x, mouse.y) : null;
  const cx = w ? Math.floor(w.x / C) : -1, cy = w ? Math.floor(w.y / C) : -1;
  const sel = S.towers.find(x => x.id === selTower);
  if (sel) { D.circle(g, sel.x, sel.y, sel.range, 'rgba(255,255,255,.08)', 'rgba(255,255,255,.5)', 2); }
  for (const f of frosts) { f.t -= dt; D.circle(g, f.x, f.y, f.r * (1 - f.t * 0.6), null, `rgba(186,230,253,${f.t})`, 3); } frosts = frosts.filter(f => f.t > 0);
  for (const t of S.towers) drawTower(g, t, t0);
  // héros
  for (const h of S.heroes || []) {
    const mine = h.owner === api.myId;
    if (mine) D.circle(g, h.x, h.y, h.r, 'rgba(255,255,255,.03)', 'rgba(255,255,255,.18)', 1);
    D.shadow(g, h.x + 2, h.y + 10, 16, 6);
    { // chevalier : cape aux couleurs du joueur, armure, épée tournée vers la cible
      const fx = Math.cos(h.a) < 0 ? -1 : 1, b = Math.sin(t0 * 6 + h.x) * 1.2; g.save(); g.translate(h.x, h.y + b); g.scale(fx, 1);
      g.fillStyle = h.color; g.beginPath(); g.moveTo(-6, -8); g.lineTo(-15, 14); g.lineTo(4, 14); g.fill();
      D.rrect(g, -8, -6, 16, 18, 5, '#cbd5e1', '#475569', 2); D.circle(g, 0, -12, 8, '#e2e8f0', '#475569', 2); g.fillStyle = '#1e293b'; g.fillRect(-1, -14, 8, 3);
      g.fillStyle = h.color; g.beginPath(); g.moveTo(-3, -20); g.quadraticCurveTo(2, -30, 8, -24); g.lineTo(2, -19); g.fill();
      g.restore(); g.save(); g.translate(h.x, h.y + b); g.rotate(h.a); D.rrect(g, 6, -2, 22, 4, 2, '#f1f5f9', '#64748b', 1); D.rrect(g, 4, -5, 4, 10, 1, '#a16207'); g.restore();
    }
    D.text(g, '👑', h.x, h.y - 24, { size: 14, stroke: false }); D.text(g, `${h.name} · ${h.lvl}`, h.x, h.y - 38, { size: 11, color: mine ? '#fde047' : '#fff' });
    D.bar(g, h.x - 16, h.y + 19, 32, 4, h.xp / h.next, '#a855f7');
  }
  if (heroMark && (heroMark.t -= dt) > 0) D.circle(g, heroMark.x, heroMark.y, 14 * (1 + (0.6 - heroMark.t)), null, `rgba(74,222,128,${heroMark.t})`, 3);
  const ens = eint.all();
  for (const e of ens) drawEnemy(g, e, t0);
  // rayons laser
  for (const t of S.towers) if (t.beam) { const e = ens.find(x => x.id === t.beam); if (e) { g.strokeStyle = 'rgba(254,202,202,.95)'; g.lineWidth = 4 + t.level; g.beginPath(); g.moveTo(t.x + Math.cos(t.a) * 22, t.y + Math.sin(t.a) * 22); g.lineTo(e.x, e.y); g.stroke(); g.strokeStyle = 'rgba(239,68,68,.5)'; g.lineWidth = 10 + t.level * 2; g.stroke(); parts.burst(e.x, e.y, { n: 1, color: '#fca5a5', speed: 60, life: 0.2, size: 3, glow: true }); } }
  for (const s of S.shots) {
    if (s[1] === 'missile') { D.circle(g, s[2], s[3], 5, '#ef4444', '#7f1d1d', 2); parts.burst(s[2], s[3], { n: 1, color: ['#fde047', '#9ca3af'], speed: 30, life: 0.3, size: 4, glow: true }); }
    else if (s[1] === 'shell') { const k = s[4], h = Math.sin(k * Math.PI) * 50; D.shadow(g, s[2], s[3], 6, 3); D.circle(g, s[2], s[3] - h, 7, '#1f2937', '#000', 1); }
    else if (s[1] === 'bullet') D.circle(g, s[2], s[3], 2.5, '#fde047');
    else if (s[1] === 'snipe') D.circle(g, s[2], s[3], 3, '#bbf7d0');
    else D.circle(g, s[2], s[3], 5, '#111827', '#64748b', 1.5);
  }
  for (const z of zaps) { z.t -= dt; g.strokeStyle = `rgba(196,181,253,${z.t * 4})`; g.lineWidth = 3; g.beginPath(); z.pts.forEach(([x, y], i) => { if (!i) g.moveTo(x, y); else { const [px, py] = z.pts[i - 1]; for (let k = 1; k <= 4; k++) g.lineTo(px + (x - px) * k / 4 + (k < 4 ? (Math.random() - 0.5) * 16 : 0), py + (y - py) * k / 4 + (k < 4 ? (Math.random() - 0.5) * 16 : 0)); } }); g.stroke(); }
  zaps = zaps.filter(z => z.t > 0);
  parts.draw(g); floats.draw(g);
  // fantôme de construction
  if (buildSel && cx >= 0 && cy >= 0 && cx < ST.COLS && cy < ST.ROWS) {
    const T = ST.towers[buildSel], ok = !ST.cells.includes(`${cx},${cy}`) && !S.towers.some(t => t.cx === cx && t.cy === cy) && myMoney() >= T.cost;
    D.circle(g, cx * C + C / 2, cy * C + C / 2, T.range, ok ? 'rgba(255,255,255,.08)' : 'rgba(239,68,68,.1)', ok ? 'rgba(255,255,255,.4)' : 'rgba(239,68,68,.5)', 2);
    D.rrect(g, cx * C + 4, cy * C + 4, C - 8, C - 8, 8, ok ? 'rgba(250,204,21,.35)' : 'rgba(239,68,68,.35)');
    D.text(g, T.icon, cx * C + C / 2, cy * C + C / 2, { size: 24, stroke: false });
  }
  // curseurs des coéquipiers
  for (const p of S.players) if (p.id !== api.myId && p.cur) { D.circle(g, p.cur[0], p.cur[1], 6, p.color, '#fff', 2); D.text(g, p.name, p.cur[0] + 10, p.cur[1] - 10, { size: 11, align: 'left', color: p.color }); }
  if (w && now - lastCur > 120) { lastCur = now; api.send({ type: 'cur', x: Math.round(w.x), y: Math.round(w.y) }); }
  renderHud();
}
const myMoney = () => S.players.find(p => p.id === api.myId)?.money ?? 0;

function renderHud() {
  const m = myMoney();
  set('tl', `<span class="td-pill">🌊 Vague ${S.wave}${S.goal ? ` / ${S.goal}` : ''}</span><span class="td-pill" style="color:${S.lives <= S.maxLives * 0.3 ? '#f87171' : '#fff'}">❤️ ${S.lives}</span><span class="td-pill" style="color:#fde047">💰 ${m} $</span>${(() => { const h = S.heroes?.find(h => h.owner === api.myId); return h ? `<span class="td-pill" title="Clic droit : déplacer · H : onde de choc">👑 Héros nv ${h.lvl} · <kbd>H</kbd> ${h.ab ? h.ab + ' s' : '<b style="color:#4ade80">prêt</b>'}</span>` : ''; })()}
    ${S.phase === 'build' ? `<span class="td-pill">⏳ ${S.timer}s</span><button class="gk-btn primary" data-go>▶ Lancer la vague</button>` : ''}
    <button class="gk-btn" data-speed>⏩ ×${S.speed}</button>${S.boss ? `<span class="td-pill" style="min-width:220px;background:linear-gradient(90deg,#991b1b ${S.boss.hp / S.boss.max * 100}%,rgba(0,0,0,.6) 0)">☠️ ${S.boss.name} · ${S.boss.hp}</span>` : ''}`);
  set('team', S.players.length > 1 ? S.players.map(p => `<div><span class="dot" style="background:${p.color}"></span> ${esc(p.name)} · ${p.money} $</div>`).join('') : '');
  set('build', Object.entries(ST.towers).map(([k, T]) => `<button class="td-tb ${buildSel === k ? 'on' : ''} ${m < T.cost ? 'no' : ''}" data-t="${k}" title="${esc(T.desc)}"><span class="ic">${T.icon}</span><b>${esc(T.name)}</b><small>${T.cost} $</small></button>`).join(''));
  const t = S.towers.find(x => x.id === selTower);
  ui.sel.style.display = t ? '' : 'none';
  if (t) {
    const T = ST.towers[t.type], owner = S.players.find(p => p.id === t.owner);
    set('sel', `<h3>${T.icon} ${esc(T.name)} <small>niv. ${t.level}</small></h3><small class="gk-muted">${esc(T.desc)}</small>
      ${!T.income ? `<div class="row"><span>Dégâts</span><b>${t.dmg}${T.beam ? '/s' : ''}</b></div><div class="row"><span>Portée</span><b>${Math.round(t.range)}</b></div><div class="row"><span>Éliminations</span><b>${t.kills}</b></div>` : `<div class="row"><span>Revenu / vague</span><b>${T.income * t.level} $</b></div>`}
      <div class="row"><span>Propriétaire</span><b style="color:${owner?.color}">${esc(owner?.name || '—')}</b></div>
      <div class="acts">${t.upCost ? `<button class="gk-btn primary" data-up ${m < t.upCost ? 'disabled' : ''}>⬆ Améliorer (${t.upCost} $)</button>` : '<span class="gk-muted">Niveau maximum</span>'}
      <button class="gk-btn danger" data-sell>Vendre (+${Math.round(t.spent * 0.7)} $)</button>
      ${!T.aura && !T.income ? `<div class="seg">${[['first', 'Premier'], ['last', 'Dernier'], ['strong', 'Fort'], ['close', 'Proche']].map(([k, l]) => `<button class="gk-btn ${t.target === k ? 'primary' : ''}" data-tg="${k}">${l}</button>`).join('')}</div>` : ''}</div>`);
    ui.sel.querySelector('[data-up]')?.addEventListener('click', () => api.send({ type: 'upgrade', id: t.id }));
    ui.sel.querySelector('[data-sell]')?.addEventListener('click', () => { api.send({ type: 'sell', id: t.id }); selTower = null; });
    ui.sel.querySelectorAll('[data-tg]').forEach(b => { b.onclick = () => api.send({ type: 'target', id: t.id, mode: b.dataset.tg }); });
  }
  if (banner.t > 0) { banner.t -= 1 / 60; set('banner', banner.html); } else set('banner', '');
}

export default {
  mount(r, a) {
    api = a; ST = a.static; endShown = false; buildSel = null; selTower = null;
    sh = shell(r, api, { title: 'Tower Defense', icon: '🏰', overlay: true });
    stage = new Stage(sh.main, { bg: '#0f1a0d' });
    parts = new Particles(); floats = new Floaters(); eint = new Interp(90);
    ui.hud = hud(sh.main, `<div class="tl"></div><div class="td-team"></div><div class="td-build"></div><div class="td-sel gk-panel" style="display:none"></div><div class="td-banner"></div>`);
    ui.hud.classList.add('td-hud');
    const q = s => ui.hud.querySelector(s);
    Object.assign(ui, { tl: q('.tl'), team: q('.td-team'), build: q('.td-build'), sel: q('.td-sel'), banner: q('.td-banner') });
    ui.hud.addEventListener('click', e => {
      if (e.target.closest('[data-go]')) api.send({ type: 'go' });
      if (e.target.closest('[data-speed]')) api.send({ type: 'speed' });
      const tb = e.target.closest('[data-t]'); if (tb) { buildSel = buildSel === tb.dataset.t ? null : tb.dataset.t; selTower = null; sfx.play('click'); }
    });
    const cv = stage.canvas;
    cv.addEventListener('mousemove', e => { const rc = cv.getBoundingClientRect(); mouse = { x: e.clientX - rc.left, y: e.clientY - rc.top, in: true }; });
    cv.addEventListener('mouseleave', () => { mouse.in = false; });
    cv.addEventListener('contextmenu', e => { e.preventDefault(); if (buildSel || selTower) { buildSel = null; selTower = null; return; } const rc = cv.getBoundingClientRect(), w = stage.toWorld(e.clientX - rc.left, e.clientY - rc.top); api.send({ type: 'hero', x: w.x, y: w.y }); heroMark = { x: w.x, y: w.y, t: 0.6 }; });
    cv.addEventListener('click', e => {
      sfx.init();
      const rc = cv.getBoundingClientRect(), w = stage.toWorld(e.clientX - rc.left, e.clientY - rc.top);
      const cx = Math.floor(w.x / ST.C), cy = Math.floor(w.y / ST.C);
      const t = S?.towers.find(x => x.cx === cx && x.cy === cy);
      if (t) { selTower = t.id; buildSel = null; return; }
      if (buildSel) { api.send({ type: 'build', tower: buildSel, cx, cy }); if (!e.shiftKey && myMoney() < ST.towers[buildSel].cost * 2) buildSel = null; return; }
      selTower = null;
    });
    window.addEventListener('keydown', ui.kd = e => {
      if (e.target.closest?.('input')) return;
      const keys = Object.keys(ST.towers), n = +e.key;
      if (n >= 1 && n <= keys.length) { buildSel = keys[n - 1]; selTower = null; }
      if (e.key === 'Escape') { buildSel = null; selTower = null; }
      if (e.code === 'Space') { e.preventDefault(); api.send({ type: 'go' }); }
      if (e.code === 'KeyH') api.send({ type: 'heroAb' });
      if ((e.key === 'u' || e.key === 'U') && selTower) api.send({ type: 'upgrade', id: selTower });
    });
    stop = loop(frame);
  },
  update(s) {
    S = s; eint.push(s.enemies);
    for (const id in face) if (!s.enemies.some(e => e.id === +id)) delete face[id];
    if (selTower && !s.towers.some(t => t.id === selTower)) selTower = null;
    if (s.over && !endShown) {
      endShown = true;
      endScreen(sh.main, api, { title: s.win ? '🏆 Le château est sauvé !' : `💥 Défaite à la vague ${s.wave}`, sub: `Carte ${ST.maps[s.map].name} · difficulté ${s.difficulty}`,
        rows: s.players.map(p => ({ name: p.name, color: p.color, value: `${s.towers.filter(t => t.owner === p.id).reduce((a, t) => a + t.kills, 0)} élim.`, me: p.id === api.myId })), valueLabel: 'Éliminations' });
    }
  },
  event(e) {
    const vol = 0.35;
    switch (e.type) {
      case 'fire': sfx.play(e.k === 'sniper' ? 'sniper' : e.k === 'mortier' ? 'shotgun' : e.k === 'mitrail' ? 'smg' : 'shot', vol * 0.6); if (e.a != null) parts.burst(e.x + Math.cos(e.a) * 24, e.y + Math.sin(e.a) * 24, { n: 3, color: '#fde68a', speed: 150, life: 0.08, size: 4, dir: e.a, spread: 0.6, glow: true }); break;
      case 'die': parts.burst(e.x, e.y, { n: e.t === 'boss' ? 60 : 12, color: [ST.enemies[e.t].color, '#fff'], speed: 160, life: 0.5, size: 3 }); floats.add(e.x, e.y - 10, `+${ST.enemies[e.t].reward}`, '#fde047', 12); if (Math.random() < 0.3) sfx.play('pop', 0.3); break;
      case 'boom': parts.burst(e.x, e.y, { n: 18, color: ['#fde047', '#f97316', '#78716c'], speed: e.r * 3, life: 0.5, size: 6, glow: true }); sfx.play('boom', 0.35); stage.shake(3); break;
      case 'heroShot': { const a = Math.atan2(e.y2 - e.y, e.x2 - e.x); parts.burst(e.x2, e.y2, { n: 4, color: ['#fde68a', '#fff'], speed: 120, life: 0.2, size: 3, glow: true }); zaps.push({ pts: [[e.x, e.y], [e.x2, e.y2]], t: 0.08 }); break; }
      case 'heroLvl': floats.add(e.x, e.y - 40, `${e.name} niveau ${e.lvl} !`, '#fde047', 16); sfx.play('level'); break;
      case 'heroWave': parts.burst(e.x, e.y, { n: 50, color: ['#fde68a', '#fbbf24', '#fff'], speed: 340, life: 0.5, size: 5, glow: true }); sfx.play('boom', 0.5); stage.shake(5); break;
      case 'zap': zaps.push({ pts: e.pts, t: 0.25 }); sfx.play('laser', 0.3); break;
      case 'flame': parts.burst(e.x + Math.cos(e.a) * 20, e.y + Math.sin(e.a) * 20, { n: 6, color: ['#fde047', '#f97316', '#ef4444'], speed: e.r * 3.2, life: 0.3, size: 7, dir: e.a, spread: 0.9, drag: 3, glow: true }); break;
      case 'heal': parts.burst(e.x, e.y, { n: 10, color: '#6ee7b7', speed: 90, life: 0.5, size: 3, grav: -40, glow: true }); break;
      case 'summon': parts.burst(e.x, e.y, { n: 24, color: ['#c084fc', '#581c87'], speed: 160, life: 0.6, size: 4, glow: true }); sfx.play('magic', 0.4); break;
      case 'frost': frosts.push({ x: e.x, y: e.y, r: e.r, t: 0.6 }); break;
      case 'leak': sfx.play('bad', 0.6); stage.shake(6); break;
      case 'built': sfx.play('place'); parts.burst(e.x, e.y, { n: 14, color: '#d6d3d1', speed: 120, life: 0.4, size: 4 }); break;
      case 'upgraded': sfx.play('level'); parts.burst(e.x, e.y, { n: 20, color: '#facc15', speed: 140, life: 0.6, size: 3, glow: true }); break;
      case 'sold': sfx.play('coin'); break;
      case 'wave': banner = { t: 2.5, html: e.boss ? `👑 Vague ${e.n} — ${e.boss.toUpperCase()} !` : `🌊 Vague ${e.n}` }; sfx.play(e.boss ? 'bad' : 'countdown'); break;
      case 'waveDone': banner = { t: 2.5, html: `✔ Vague ${e.n} terminée · +${e.bonus} $` }; sfx.play('good'); break;
      case 'gift': api.toast(`🎁 ${e.from} vous donne ${e.n} $`); break;
    }
  },
  unmount() { stop?.(); stage?.destroy(); window.removeEventListener('keydown', ui.kd); S = null; ui = {}; },
};
