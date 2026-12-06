// =====================================================================
//  ÉCHECS — affichage (navigateur)
//  Plateau avec glisser-déposer et animation, flèches au clic droit,
//  pendules, pièces capturées, bots avec bulles, revue de partie
//  (barre d'évaluation, courbe, classement des coups), Elo par cadence.
// =====================================================================
import { shell, endScreen, chatBox, sfx, esc, css, avatar } from '../lib/kit.js';

const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
const VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
const MATE = 100000;
// classement des coups de la revue : couleur, symbole, libellé
const CL = {
  brillant: ['#26c2a3', '!!', 'Brillant'], meilleur: ['#81b64c', '★', 'Meilleur'], excellent: ['#81b64c', '👍', 'Excellent'], bon: ['#95af8a', '✓', 'Bon'],
  livre: ['#a88865', '📖', 'Théorie'], imprecision: ['#f7c631', '?!', 'Imprécision'], erreur: ['#ffa459', '?', 'Erreur'], gaffe: ['#fa412d', '??', 'Gaffe'],
};
const QUIPS = { cap: ['Merci pour la pièce !', 'Miam.', 'Je prends !', 'Tu l’avais oubliée ?'], chk: ['Échec !', 'Attention à ton roi.', 'Gare au roi !'], lost: ['Aïe…', 'Bien vu.', 'Hmm, pas mal.'] };

css('chess-css', `
.ch { position:absolute; inset:0; display:grid; grid-template-columns: 1fr 380px; background:#1e1c1a; color:#efe9de; }
.ch-left { display:flex; align-items:center; justify-content:center; gap:10px; padding:12px; min-height:0; min-width:0; --bs: min(calc(100vh - 190px), calc(100vw - 470px), 760px); }
.ch-col { display:flex; flex-direction:column; gap:8px; width:var(--bs); }
.ch-evb { width:22px; height:var(--bs); border-radius:4px; overflow:hidden; background:#403d39; position:relative; flex:none; align-self:center; margin-top:2px; }
.ch-evb b { position:absolute; left:0; right:0; bottom:0; background:#f2f0ec; transition:height .45s cubic-bezier(.22,1,.36,1); }
.ch-evb span { position:absolute; left:0; right:0; font-size:10px; font-weight:800; text-align:center; z-index:1; }
.ch-evb.off { visibility:hidden; }
.ch-player { display:flex; align-items:center; gap:10px; height:44px; }
.ch-av { width:40px; height:40px; border-radius:6px; display:grid; place-items:center; font-size:24px; background:#3a3733; flex:none; overflow:hidden; }
.ch-av .avatar { width:40px !important; height:40px !important; border-radius:6px !important; font-size:18px !important; }
.ch-who { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
.ch-who .nm { font-weight:700; font-size:15px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .ch-who .nm small { color:#a7a29b; font-weight:600; }
.ch-who .cap { font-size:15px; line-height:1; color:#bdb7ae; display:flex; align-items:center; gap:1px; height:16px; } .ch-who .cap i { font-style:normal; margin-right:-4px; } .ch-who .cap em { font-style:normal; font-size:12px; margin-left:8px; color:#a7a29b; font-weight:700; }
.ch-who .think { color:#81b64c; font-size:12px; font-weight:700; }
.ch-clock { font-variant-numeric: tabular-nums; font-size:24px; font-weight:800; padding:4px 12px; border-radius:6px; background:#2b2926; color:#8f8a83; min-width:116px; text-align:right; display:flex; align-items:center; gap:8px; justify-content:flex-end; }
.ch-clock.run { background:#f2f0ec; color:#1e1c1a; } .ch-clock.run::before { content:'⏱'; font-size:14px; } .ch-clock.low.run { background:#e03d2f; color:#fff; }
.ch-board { width:var(--bs); height:var(--bs); position:relative; border-radius:4px; overflow:hidden; user-select:none; touch-action:none; box-shadow:0 10px 40px #0009; }
.ch-grid { position:absolute; inset:0; display:grid; grid-template:repeat(8,1fr)/repeat(8,1fr); }
.ch-sq { position:relative; }
.ch-sq.l { background:var(--l); } .ch-sq.d { background:var(--d); }
.th-vert { --l:#ebecd0; --d:#739552; } .th-bois { --l:#f0d9b5; --d:#b58863; } .th-bleu { --l:#dee3e6; --d:#8ca2ad; } .th-marbre { --l:#e8e4dc; --d:#a39b8f; }
.ch-sq .hl { position:absolute; inset:0; background:rgba(255,255,51,.5); pointer-events:none; }
.ch-sq .mk { position:absolute; inset:0; background:rgba(235,97,80,.8); pointer-events:none; }
.ch-sq .hint { position:absolute; inset:0; background:rgba(66,175,255,.45); pointer-events:none; animation:chh 1s infinite alternate; } @keyframes chh { to { opacity:.5; } }
.ch-sq.check .chk { position:absolute; inset:0; background: radial-gradient(circle, #ff0000 0%, #e7000088 35%, transparent 72%); pointer-events:none; }
.ch-sq.hill::after { content:'⛰'; position:absolute; right:3px; top:1px; font-size:.8em; opacity:.6; pointer-events:none; }
.ch-sq .dot { position:absolute; left:50%; top:50%; width:32%; height:32%; transform:translate(-50%,-50%); border-radius:50%; background:rgba(0,0,0,.14); pointer-events:none; z-index:2; }
.ch-sq .ring { position:absolute; inset:0; border-radius:50%; border: calc(var(--bs) / 8 * .09) solid rgba(0,0,0,.14); pointer-events:none; z-index:2; }
.ch-sq.over { box-shadow: inset 0 0 0 calc(var(--bs) / 8 * .05) rgba(255,255,255,.75); }
.ch-sq .crd { position:absolute; font-size: calc(var(--bs) / 8 * .19); font-weight:700; pointer-events:none; z-index:1; }
.ch-sq .crd.f { right:4%; bottom:1%; } .ch-sq .crd.r { left:4%; top:2%; }
.ch-sq.l .crd { color:var(--d); } .ch-sq.d .crd { color:var(--l); }
.ch-pc { position:absolute; inset:0; display:grid; place-items:center; font-family:'DejaVu Sans','Segoe UI Symbol','Noto Sans Symbols2','Arial Unicode MS',serif; font-size: calc(var(--bs) / 8 * .8); line-height:1; cursor:grab; z-index:3; padding-bottom:4%; }
.ch-pc.w { color:#fff; -webkit-text-stroke: calc(var(--bs) / 8 * .022) #2a2723; filter: drop-shadow(0 2px 1px rgba(0,0,0,.35)); }
.ch-pc.b { color:#2a2723; -webkit-text-stroke: calc(var(--bs) / 8 * .01) #000; filter: drop-shadow(0 2px 1px rgba(0,0,0,.3)); }
.ch-pc.anim { transition: transform .16s cubic-bezier(.22,1,.36,1); }
.ch-pc.ghost { opacity:.35; }
.ch-drag { position:fixed; pointer-events:none; z-index:200; transform:translate(-50%,-50%) scale(1.08); display:grid; place-items:center; font-family:'DejaVu Sans','Segoe UI Symbol','Noto Sans Symbols2',serif; line-height:1; }
.ch-badge { position:absolute; right:-6%; top:-6%; width:38%; height:38%; border-radius:50%; display:grid; place-items:center; font-size: calc(var(--bs) / 8 * .2); font-weight:900; color:#fff; z-index:5; box-shadow:0 2px 4px #0006; pointer-events:none; }
.ch-svg { position:absolute; inset:0; pointer-events:none; z-index:4; }
.ch-side { background:#262421; display:flex; flex-direction:column; min-height:0; }
.ch-head { padding:12px 14px; border-bottom:1px solid #3a3733; display:flex; align-items:center; gap:10px; font-weight:800; }
.ch-head small { display:block; color:#a7a29b; font-weight:600; }
.ch-botc { margin:12px 14px 0; display:flex; gap:10px; align-items:flex-start; }
.ch-botc .ch-av { width:52px; height:52px; font-size:32px; } .ch-botc .bi { flex:1; display:flex; flex-direction:column; gap:6px; min-width:0; } .ch-botc .bi > b { font-size:15px; } .ch-botc .bi > b small { color:#a7a29b; } .ch-botc .bi > span { color:#a7a29b; font-size:12px; }
.ch-bub { position:relative; background:#f2f0ec; color:#1e1c1a; border-radius:10px; padding:8px 12px; font-size:13px; font-weight:600; flex:1; animation: chpop .25s; }
.ch-bub::before { content:''; position:absolute; left:-7px; top:16px; border:7px solid transparent; border-left:0; border-right-color:#f2f0ec; } @keyframes chpop { from { transform:scale(.9); opacity:0; } }
.ch-status { padding:8px 14px; font-weight:700; font-size:14px; text-align:center; }
.ch-scroll { flex:1; overflow:auto; min-height:120px; }
.ch-moves { font-size:14px; }
.ch-moves .row { display:grid; grid-template-columns: 44px 1fr 1fr; align-items:center; padding:1px 8px; } .ch-moves .row:nth-child(odd) { background:#2a2825; }
.ch-moves .n { color:#8f8a83; font-weight:600; }
.ch-moves .m { padding:3px 6px; border-radius:3px; cursor:pointer; font-weight:700; display:flex; align-items:center; gap:5px; width:max-content; }
.ch-moves .m:hover { background:#3a3733; } .ch-moves .m.cur { background:#4b4844; }
.ch-moves .m i { font-style:normal; font-size:10px; width:16px; height:16px; border-radius:50%; display:inline-grid; place-items:center; color:#fff; font-weight:900; }
.ch-nav { display:flex; gap:4px; padding:8px 10px; border-top:1px solid #3a3733; }
.ch .ch-nav button { flex:1; height:38px; border:0; border-radius:5px; background:#3a3733 !important; color:#efe9de !important; font-size:16px; cursor:pointer; box-shadow:none !important; } .ch .ch-nav button:hover { background:#4b4844 !important; }
.ch .ch-acts .gk-btn { background:#3a3733; color:#efe9de; border:0; height:38px; } .ch .ch-acts .gk-btn:hover { background:#4b4844; }
.ch-acts { display:flex; gap:6px; flex-wrap:wrap; padding:0 10px 10px; } .ch-acts .gk-btn { flex:1; }
.ch-card { margin:0 10px 10px; background:#1e1c1a; border-radius:8px; padding:10px 12px; font-size:13px; }
.ch-card h5 { margin:0 0 6px; font-size:13px; }
.ch-acc { display:grid; grid-template-columns:1fr 1fr; gap:8px; text-align:center; margin-bottom:8px; }
.ch-acc div { border-radius:6px; padding:6px; } .ch-acc b { display:block; font-size:24px; } .ch-acc .w { background:#f2f0ec; color:#1e1c1a; } .ch-acc .b { background:#403d39; }
.ch-cls { display:grid; grid-template-columns: 20px 1fr 30px 30px; gap:3px 8px; align-items:center; }
.ch-cls i { font-style:normal; width:18px; height:18px; border-radius:50%; display:inline-grid; place-items:center; color:#fff; font-size:10px; font-weight:900; } .ch-cls span { text-align:center; font-weight:800; }
.ch-graph { width:100%; height:64px; display:block; border-radius:4px; cursor:pointer; margin-top:8px; }
.ch-elo { display:flex; align-items:center; gap:10px; } .ch-elo b { font-size:22px; } .ch-elo .up { color:#81b64c; font-weight:800; } .ch-elo .dn { color:#fa412d; font-weight:800; }
.ch-spark { width:100%; height:44px; display:block; margin-top:6px; }
.ch-promo { position:absolute; inset:0; background:rgba(0,0,0,.55); display:grid; place-items:center; z-index:20; }
.ch-promo .box { background:#f2f0ec; padding:10px; border-radius:8px; display:flex; gap:6px; }
.ch-promo button { width:76px; height:76px; font-size:60px; border-radius:6px; border:0; background:#e3e0da; cursor:pointer; font-family:'DejaVu Sans','Segoe UI Symbol',serif; } .ch-promo button:hover { background:#81b64c; }
.ch-side .gk-chat { padding:0 10px 10px; } .ch-side .gk-chat-log { max-height:110px; }
/* téléphone / tablette : plateau pleine largeur en haut, panneau en dessous, la page défile */
@media (max-width:900px) {
  .ch { display:flex; flex-direction:column; overflow-y:auto; overflow-x:hidden; }
  .ch-left { flex:none; align-items:flex-start; padding:6px 6px 8px; gap:4px; --bs: min(calc(100vw - 12px), calc(100svh - 150px), 640px); }
  .ch-left:has(.ch-evb:not(.off)) { --bs: min(calc(100vw - 30px), calc(100svh - 150px), 640px); }
  .ch-evb { width:14px; } .ch-evb.off { display:none; } .ch-evb span { font-size:8px; }
  .ch-col { gap:4px; }
  .ch-player { height:36px; gap:8px; } .ch-av, .ch-av .avatar { width:32px !important; height:32px !important; font-size:20px; }
  .ch-who .nm { font-size:14px; } .ch-who .cap { font-size:13px; height:14px; }
  .ch-clock { font-size:18px; min-width:78px; padding:3px 8px; }
  .ch-board { border-radius:2px; box-shadow:none; }
  .ch-side { flex:none; min-height:0; }
  .ch-head { padding:8px 12px; font-size:14px; }
  .ch-botc { margin:8px 12px 0; } .ch-botc .ch-av { width:40px !important; height:40px !important; font-size:24px; } .ch-botc .bi > span { display:none; }
  .ch-scroll { flex:none; max-height:150px; min-height:44px; }
  .ch-moves .row { grid-template-columns: 36px 1fr 1fr; }
  .ch-nav button { height:44px; }
  .ch-promo button { width:62px; height:62px; font-size:48px; }
}
`);

let api, S, sh, ui = {}, sel = null, userFlip = false, endShown = false, drag = null, replay = null, marks = new Set(), arrows = new Set(), rdown = null;
let lastKey = '', lastAnim = '', bubble = '', bubbleT = null;
const fmt = ms => { if (ms < 10000) return (Math.max(0, ms) / 1000).toFixed(1); const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const colorOf = p => p === '.' ? null : (p === p.toUpperCase() ? 'w' : 'b');
const glyph = p => GLYPH[p.toUpperCase()] + '︎'; // ︎ : forcer le dessin « texte » (pas l'emoji ♟)
const flipped = () => (S.me === 'b') !== userFlip;
const live = () => replay == null;
const ply = () => replay ?? (S.hist?.length || 1) - 1; // position affichée
const evalTxt = v => Math.abs(v) > MATE - 1000 ? `M${Math.ceil((MATE - Math.abs(v)) / 2)}` : (Math.abs(v / 100)).toFixed(1);
const evalFrac = v => Math.abs(v) > MATE - 1000 ? (v > 0 ? 1 : 0) : 1 / (1 + Math.exp(-v / 260));
const rv = n => S.analysis?.list?.find(x => x.i === n); // classement du coup n (0 = premier coup des Blancs)

function say(text, ms = 5000) {
  bubble = text; clearTimeout(bubbleT); renderSide();
  if (ms) bubbleT = setTimeout(() => { bubble = ''; renderSide(); }, ms);
}

// ------------------------------------------------------------ plateau
function sqXY(i) { const f = flipped(), r = Math.floor(i / 8), c = i % 8; return f ? [7 - c, 7 - r] : [c, r]; }
function render() {
  if (!S) return;
  const b = live() ? S.board : S.hist[ply()];
  const last = live() ? S.last : ply() > 0 ? diffMove(S.hist[ply() - 1], S.hist[ply()]) : null;
  const targets = live() && sel != null ? S.legal.filter(m => m[0] === sel).map(m => m[1]) : [];
  const rev = !live() && ply() > 0 ? rv(ply() - 1) : live() && S.phase === 'over' && S.moves.length ? rv(S.moves.length - 1) : null;
  let html = '';
  for (let k = 0; k < 64; k++) {
    const f = flipped(), i = f ? 63 - k : k, r = Math.floor(i / 8), c = i % 8, p = b[i];
    const light = (r + c) % 2 === 0, isLast = last && (last.from === i || last.to === i);
    const showR = f ? c === 7 : c === 0, showF = f ? r === 0 : r === 7;
    html += `<div class="ch-sq ${light ? 'l' : 'd'} ${live() && S.check === i ? 'check' : ''} ${S.variant === 'hill' && [27, 28, 35, 36].includes(i) ? 'hill' : ''}" data-i="${i}">`
      + (isLast || sel === i ? '<i class="hl"></i>' : '') + (marks.has(i) ? '<i class="mk"></i>' : '') + (live() && S.hint && (S.hint.from === i || S.hint.to === i) ? '<i class="hint"></i>' : '') + (live() && S.check === i ? '<i class="chk"></i>' : '')
      + (showR ? `<span class="crd r">${8 - r}</span>` : '') + (showF ? `<span class="crd f">${'abcdefgh'[c]}</span>` : '')
      + (p !== '.' ? `<span class="ch-pc ${colorOf(p)}" data-i="${i}">${glyph(p)}</span>` : '')
      + (targets.includes(i) ? (p !== '.' ? '<i class="ring"></i>' : '<i class="dot"></i>') : '')
      + (rev && last && last.to === i && CL[rev.cls] ? `<i class="ch-badge" style="background:${CL[rev.cls][0]}">${CL[rev.cls][1]}</i>` : '') + '</div>';
  }
  ui.grid.innerHTML = html;
  // animation du dernier coup (glissement depuis la case de départ)
  const ak = live() ? `${S.moves.length}|${S.last?.from}|${S.last?.to}` : '';
  if (last && ak && ak !== lastAnim && !ui.justDropped) {
    const el = ui.grid.querySelector(`.ch-pc[data-i="${last.to}"]`), [x0, y0] = sqXY(last.from), [x1, y1] = sqXY(last.to);
    if (el && lastAnim) { el.style.transform = `translate(${(x0 - x1) * 100}%, ${(y0 - y1) * 100}%)`; el.getBoundingClientRect(); el.classList.add('anim'); el.style.transform = ''; }
  }
  lastAnim = ak; ui.justDropped = false;
  drawArrows(rev);
  renderPlayers(b); renderEval(); renderSide();
}
// coup joué entre deux positions (pour surligner pendant la revue)
function diffMove(a, b) {
  let from = null, to = null;
  for (let i = 0; i < 64; i++) if (a[i] !== b[i]) { if (b[i] === '.') { if (from == null || 'Kk'.includes(a[i])) from = i; } else if (to == null || 'Kk'.includes(b[i])) to = i; }
  return from != null && to != null ? { from, to } : null;
}
function drawArrows(rev) {
  const list = [...arrows].map(k => k.split('-').map(Number).concat('rgba(255,170,0,.8)'));
  if (rev?.bm && CL[rev.cls] && !['meilleur', 'brillant', 'livre'].includes(rev.cls) && !live()) list.push([...rev.bm, 'rgba(129,182,76,.85)']);
  const c = ([x, y]) => [x * 12.5 + 6.25, y * 12.5 + 6.25];
  ui.svg.innerHTML = list.map(([a, b, col]) => {
    const [x0, y0] = c(sqXY(a)), [x1, y1] = c(sqXY(b)), L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, px = -uy, py = ux;
    const sx = x0 + ux * 4, sy = y0 + uy * 4, ex = x1 - ux * 4.4, ey = y1 - uy * 4.4, w = 1.35, hw = 3.4;
    return `<polygon fill="${col}" points="${sx + px * w},${sy + py * w} ${ex + px * w},${ey + py * w} ${ex + px * hw},${ey + py * hw} ${x1 - ux * 1.2},${y1 - uy * 1.2} ${ex - px * hw},${ey - py * hw} ${ex - px * w},${ey - py * w} ${sx - px * w},${sy - py * w}"/>`;
  }).join('');
}
function capsHtml(side, b) { // pièces prises par "side" + avantage matériel
  const pcs = S.captured[side].map(c => c.toUpperCase()).sort((x, y) => 'PNBRQ'.indexOf(x) - 'PNBRQ'.indexOf(y));
  const mat = b.split('').reduce((a, p) => a + (p === '.' ? 0 : (colorOf(p) === side ? 1 : -1) * VAL[p.toUpperCase()]), 0);
  return pcs.map(p => `<i>${GLYPH[p]}︎</i>`).join('') + (mat > 0 ? `<em>+${mat}</em>` : '');
}
function renderPlayers(b) {
  const bottom = flipped() ? 'b' : 'w', top = bottom === 'w' ? 'b' : 'w';
  for (const [el, side] of [[ui.top, top], [ui.bottom, bottom]]) {
    const p = side === 'w' ? S.white : S.black, elo = S.elo?.[side], isBot = p.id === 'ai', t = S.clock ? S.clock[side] : null, run = S.turn === side && S.phase === 'play';
    el.innerHTML = `<span class="ch-av">${isBot ? (S.bot?.emoji || '🤖') : avatar(p.name, p.color, 40)}</span>
      <span class="ch-who"><span class="nm">${esc(isBot && S.bot ? S.bot.name : p.name)} ${elo ? `<small>(${elo})</small>` : ''}</span><span class="cap">${isBot && S.thinking && run ? '<span class="think">réfléchit…</span>' : capsHtml(side, b)}</span></span>
      ${t != null ? `<span class="ch-clock ${run ? 'run' : ''} ${t < 20000 ? 'low' : ''}" data-side="${side}">${fmt(t)}</span>` : ''}`;
  }
}
function renderEval() {
  const A = S.analysis, ok = A?.done && A.evals && !S.puz;
  ui.evb.classList.toggle('off', !ok);
  if (!ok) return;
  const v = A.evals[Math.min(ply(), A.evals.length - 1)] ?? 0, fr = evalFrac(v), f = flipped();
  ui.evb.style.transform = f ? 'rotate(180deg)' : '';
  ui.evbFill.style.height = `${fr * 100}%`;
  ui.evbTxt.textContent = evalTxt(v);
  ui.evbTxt.style.cssText = `${v >= 0 ? 'bottom:4px;color:#403d39' : 'top:4px;color:#f2f0ec'};${f ? 'transform:rotate(180deg)' : ''}`;
}

// ------------------------------------------------------------ panneau de droite
function renderSide() {
  if (!S) return;
  const B = S.bot;
  ui.head.innerHTML = S.puz ? `🧩 <div>${S.daily ? 'Puzzle du jour' : `Puzzle ${Math.min(S.puz.i, S.puz.total)} / ${S.puz.total}`}<small>Mat en ${S.puz.n} · ✅ ${S.puz.solved} · ❌ ${S.puz.failed}${S.puz.streak > 1 ? ` · 🔥 ${S.puz.streak}` : ''}</small></div>`
    : `${B ? B.emoji : '♞'} <div>${B ? `Partie contre ${esc(B.name)}` : `${esc(S.white.name)} – ${esc(S.black.name)}`}<small>${esc(S.catName || '')}${S.clock ? '' : ' · sans pendule'}${S.variant !== 'classique' ? ` · ${esc(S.variantName)}` : ''}${S.me ? '' : ' · 👁 spectateur'}</small></div>`;
  ui.bot.innerHTML = B && !S.puz ? `<span class="ch-av">${B.emoji}</span><div class="bi"><b>${esc(B.name)} <small>(${B.elo})</small></b>${bubble ? `<div class="ch-bub">${esc(bubble)}</div>` : `<span>${esc(B.desc)}</span>`}</div>` : '';
  // statut
  let st = '';
  if (S.puz?.state) st = S.puz.state === 'ok' ? '<span style="color:#81b64c">✅ Bravo, mat trouvé !</span>' : '<span style="color:#fa412d">❌ Raté… puzzle suivant</span>';
  else if (S.puz && S.me === S.turn) st = `<span style="color:#f7c631">Trouvez le mat en ${S.puz.left} coup${S.puz.left > 1 ? 's' : ''} !</span>`;
  else if (S.phase === 'over') st = `${S.result} · ${esc(S.reason)}`;
  else if (S.drawOffer && S.drawOffer !== S.me && S.me) st = '<span style="color:#f7c631">Votre adversaire propose la nulle</span>';
  else st = S.me === S.turn ? '<span style="color:#81b64c">À vous de jouer</span>' : `Trait aux ${S.turn === 'w' ? 'Blancs' : 'Noirs'}`;
  ui.status.innerHTML = st;
  renderMoves();
  // actions
  let acts = '';
  if (S.puz && S.phase === 'play') acts += `<button class="gk-btn" data-a="skipPuzzle">⏭ Passer</button>`;
  if (S.me && S.phase === 'play' && !S.puz) {
    if (S.hints && S.turn === S.me) acts += `<button class="gk-btn" data-a="hint">💡 Indice</button>`;
    if (!S.ai) acts += S.drawOffer && S.drawOffer !== S.me ? `<button class="gk-btn ok" data-a="acceptDraw">✔ Accepter la nulle</button><button class="gk-btn" data-a="declineDraw">Refuser</button>`
      : `<button class="gk-btn" data-a="offerDraw" ${S.drawOffer === S.me ? 'disabled' : ''}>½ ${S.drawOffer === S.me ? 'Nulle proposée' : 'Nulle'}</button>`;
    acts += `<button class="gk-btn" data-a="resign">🏳 Abandonner</button>`;
  }
  ui.acts.innerHTML = acts;
  ui.acts.querySelectorAll('[data-a]').forEach(bt => { bt.onclick = () => { if (bt.dataset.a === 'resign' && !confirm('Abandonner la partie ?')) return; api.send({ type: bt.dataset.a }); }; });
  // cartes : revue, Elo, puzzle du jour, spectateurs
  let cards = '';
  const A = S.analysis;
  if (A && !S.puz) {
    if (!A.done) cards += `<div class="ch-card"><h5>📊 Revue de la partie</h5>Le moteur analyse chaque coup…</div>`;
    else if (A.sum) {
      const rows = Object.keys(CL).map(k => `<i style="background:${CL[k][0]}">${CL[k][1]}</i><span style="text-align:left">${CL[k][2]}</span><span style="color:${CL[k][0]}">${A.sum.w.n[k]}</span><span style="color:${CL[k][0]}">${A.sum.b.n[k]}</span>`).join('');
      cards += `<div class="ch-card"><h5>📊 Revue de la partie</h5>
        <div class="ch-acc"><div class="w"><small>Précision Blancs</small><b>${A.sum.w.acc}</b></div><div class="b"><small>Précision Noirs</small><b>${A.sum.b.acc}</b></div></div>
        <div class="ch-cls"><span></span><span></span><span>♔</span><span>♚</span>${rows}</div>
        <svg class="ch-graph" viewBox="0 0 100 40" preserveAspectRatio="none">${graph(A.evals)}</svg></div>`;
    }
  }
  const M = S.myStats;
  if (M && !S.puz) {
    const d = S.deltas?.[api.myId];
    cards += `<div class="ch-card"><h5>🏅 Elo ${esc(S.catName || '')}</h5><div class="ch-elo"><b>${M.elo}</b>${d != null ? `<span class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : ''}${d}</span>` : ''}<small class="gk-muted">record ${M.peak} · ${M.w}V ${M.d}N ${M.l}D${M.games < 10 ? ' · provisoire' : ''}</small></div>
      ${M.hist?.length > 1 ? `<svg class="ch-spark" viewBox="0 0 100 30" preserveAspectRatio="none">${spark(M.hist)}</svg>` : ''}
      <small class="gk-muted">${Object.entries(M.all || {}).map(([k, v]) => `${{ bullet: '🚀', blitz: '⚡', rapide: '⏱' }[k]} ${v.elo}${v.games ? '' : '?'}`).join(' · ')}${M.botRec ? ` · contre ${esc(S.bot?.name || '')} : ${M.botRec.w}V ${M.botRec.d}N ${M.botRec.l}D` : ''}</small></div>`;
  }
  if (S.daily) cards += `<div class="ch-card">📅 <b>Puzzle du jour</b> · résolu par ${S.daily.count} joueur(s)${M ? ` · 🔥 série : ${M.streak} jour(s)` : ''}${S.daily.board.length ? `<br><small>${S.daily.board.slice(0, 5).map((x, i) => `${i + 1}. ${esc(x.name)} (${(x.ms / 1000).toFixed(1)} s)`).join(' · ')}</small>` : ''}</div>`;
  if (S.spectators.length) cards += `<div class="ch-card">👁 ${esc(S.spectators.join(', '))}</div>`;
  ui.cards.innerHTML = cards;
  ui.cards.querySelector('.ch-graph')?.addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); go(Math.round((e.clientX - r.left) / r.width * (A.evals.length - 1))); });
}
function graph(ev) { // courbe d'évaluation (blanc = avantage aux Blancs)
  const n = Math.max(1, ev.length - 1), y = v => 40 - evalFrac(v) * 40, pts = ev.map((v, i) => `${(i / n * 100).toFixed(2)},${y(v).toFixed(2)}`).join(' ');
  const cur = ply() / n * 100;
  return `<rect width="100" height="40" fill="#403d39"/><polygon fill="#f2f0ec" points="0,40 ${pts} 100,40"/><line x1="0" x2="100" y1="20" y2="20" stroke="#8f8a83" stroke-width=".3"/>`
    + (S.analysis.list || []).filter(x => ['gaffe', 'erreur', 'brillant'].includes(x.cls)).map(x => `<circle cx="${((x.i + 1) / n * 100).toFixed(2)}" cy="${y(ev[x.i + 1]).toFixed(2)}" r="1.4" fill="${CL[x.cls][0]}"/>`).join('')
    + `<line x1="${cur}" x2="${cur}" y1="0" y2="40" stroke="#81b64c" stroke-width=".6"/>`;
}
function spark(h) {
  const lo = Math.min(...h) - 10, hi = Math.max(...h) + 10, n = h.length - 1;
  return `<polyline fill="none" stroke="#81b64c" stroke-width="1.5" vector-effect="non-scaling-stroke" points="${h.map((v, i) => `${i / n * 100},${30 - (v - lo) / (hi - lo) * 30}`).join(' ')}"/>`;
}
function renderMoves() {
  const key = `${S.moves.length}|${S.analysis?.done}|${ply()}`;
  if (key === lastKey) return; lastKey = key;
  const cur = ply() - 1, cell = n => {
    if (S.moves[n] == null) return '<span></span>';
    const r = rv(n), c = r && CL[r.cls] && !['excellent', 'bon', 'meilleur'].includes(r.cls) ? `<i style="background:${CL[r.cls][0]}" title="${CL[r.cls][2]}${r.best ? ' · meilleur : ' + esc(r.best) : ''}">${CL[r.cls][1]}</i>` : '';
    return `<span class="m ${n === cur ? 'cur' : ''}" data-r="${n + 1}">${c}${esc(S.moves[n])}</span>`;
  };
  let h = '';
  for (let n = 0; n < S.moves.length; n += 2) h += `<div class="row"><span class="n">${n / 2 + 1}.</span>${cell(n)}${cell(n + 1)}</div>`;
  ui.moves.innerHTML = h || '<div class="gk-muted" style="padding:10px 14px">Aucun coup joué</div>';
  ui.moves.querySelector('.m.cur')?.scrollIntoView({ block: 'nearest' });
}
function go(i) {
  if (!S?.hist) return;
  const max = S.hist.length - 1; i = Math.max(0, Math.min(max, i));
  replay = i === max ? null : i; sel = null; sfx.play('place'); render();
}

// ------------------------------------------------------------ jouer
function tryMove(from, to) {
  const ms = S.legal.filter(m => m[0] === from && m[1] === to);
  if (!ms.length) return false;
  if (ms.some(m => m[2])) { promo(from, to); return true; }
  api.send({ type: 'move', from, to });
  return true;
}
function promo(from, to) {
  const el = document.createElement('div'); el.className = 'ch-promo';
  el.innerHTML = `<div class="box">${'QNRB'.split('').map(p => `<button data-p="${p}" class="ch-pc ${S.me}" style="position:static">${GLYPH[p]}︎</button>`).join('')}</div>`;
  el.querySelectorAll('button').forEach(b => { b.onclick = () => { api.send({ type: 'move', from, to, promo: b.dataset.p }); el.remove(); }; });
  el.onclick = e => { if (e.target === el) el.remove(); };
  ui.board.appendChild(el);
}
function squareAt(x, y) { const r = ui.board.getBoundingClientRect(); if (x < r.left || y < r.top || x >= r.right || y >= r.bottom) return null; const c = Math.floor((x - r.left) / r.width * 8), rr = Math.floor((y - r.top) / r.height * 8); return flipped() ? (7 - rr) * 8 + (7 - c) : rr * 8 + c; }
const mine = i => live() && S.phase === 'play' && S.turn === S.me && colorOf(S.board[i]) === S.me;

function bindBoard() {
  ui.board.addEventListener('contextmenu', e => e.preventDefault());
  ui.board.addEventListener('pointerdown', e => {
    if (!S) return;
    const i = squareAt(e.clientX, e.clientY); if (i == null) return;
    if (e.button === 2) { rdown = i; return; }
    if (e.button !== 0) return;
    if (marks.size || arrows.size) { marks.clear(); arrows.clear(); }
    if (!live()) { go(S.hist.length - 1); return; }
    if (sel != null && sel !== i && tryMove(sel, i)) { sel = null; ui.justDropped = true; render(); return; }
    if (mine(i)) {
      const again = sel === i; sel = i; render(); sfx.play('click');
      const pc = ui.grid.querySelector(`.ch-pc[data-i="${i}"]`), sz = ui.board.clientWidth / 8;
      if (pc) { const g = document.createElement('div'); g.className = `ch-drag ch-pc ${S.me}`; g.textContent = glyph(S.board[i]); g.style.cssText = `width:${sz}px;height:${sz}px;font-size:${sz * 0.8}px;left:${e.clientX}px;top:${e.clientY}px`; document.body.appendChild(g); pc.classList.add('ghost'); drag = { g, from: i, again }; }
    } else { sel = null; render(); }
  });
  window.addEventListener('pointermove', ui.pm = e => {
    if (!drag) return; drag.g.style.left = e.clientX + 'px'; drag.g.style.top = e.clientY + 'px';
    const i = squareAt(e.clientX, e.clientY); ui.grid.querySelectorAll('.over').forEach(x => x.classList.remove('over')); if (i != null) ui.grid.querySelector(`.ch-sq[data-i="${i}"]`)?.classList.add('over');
  });
  window.addEventListener('pointerup', ui.pu = e => {
    if (e.button === 2 && rdown != null) { // clic droit : case rouge ou flèche
      const to = squareAt(e.clientX, e.clientY), from = rdown; rdown = null; if (to == null) return;
      if (to === from) marks.has(to) ? marks.delete(to) : marks.add(to); else { const k = `${from}-${to}`; arrows.has(k) ? arrows.delete(k) : arrows.add(k); }
      render(); return;
    }
    if (!drag) return;
    const to = squareAt(e.clientX, e.clientY), { from, again } = drag;
    drag.g.remove(); drag = null;
    if (to != null && to !== from && tryMove(from, to)) { sel = null; ui.justDropped = true; }
    else if (to === from && again) sel = null; // second clic sur la même pièce : désélection
    render();
  });
  window.addEventListener('keydown', ui.kd = e => {
    if (!S || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    if (e.key === 'ArrowLeft') go(ply() - 1); else if (e.key === 'ArrowRight') go(ply() + 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(1e9); else if (e.key === 'f') { userFlip = !userFlip; render(); } else return;
    e.preventDefault();
  });
}

export default {
  mount(r, a) {
    api = a; endShown = false; sel = null; replay = null; userFlip = false; marks.clear(); arrows.clear(); lastKey = ''; lastAnim = ''; bubble = ''; S = null;
    sh = shell(r, api, { title: 'Échecs', icon: '♞' });
    const el = document.createElement('div'); el.className = 'ch th-' + (a.settings?.board || 'vert');
    el.innerHTML = `<div class="ch-left"><div class="ch-evb off"><b></b><span></span></div><div class="ch-col"><div class="ch-player top"></div><div class="ch-board"><div class="ch-grid"></div><svg class="ch-svg" viewBox="0 0 100 100"></svg></div><div class="ch-player bottom"></div></div></div>
      <aside class="ch-side"><div class="ch-head"></div><div class="ch-botc"></div><div class="ch-status"></div><div class="ch-scroll"><div class="ch-moves"></div></div>
      <div class="ch-nav"><button data-n="first" title="Début">⏮</button><button data-n="prev" title="Coup précédent (←)">◀</button><button data-n="next" title="Coup suivant (→)">▶</button><button data-n="last" title="Position actuelle">⏭</button><button data-n="flip" title="Retourner le plateau (F)">⟲</button></div>
      <div class="ch-acts"></div><div class="ch-cards"></div></aside>`;
    sh.main.appendChild(el);
    const q = s => el.querySelector(s);
    ui = { board: q('.ch-board'), grid: q('.ch-grid'), svg: q('.ch-svg'), top: q('.ch-player.top'), bottom: q('.ch-player.bottom'), evb: q('.ch-evb'), evbFill: q('.ch-evb b'), evbTxt: q('.ch-evb span'),
      head: q('.ch-head'), bot: q('.ch-botc'), status: q('.ch-status'), moves: q('.ch-moves'), acts: q('.ch-acts'), cards: q('.ch-cards') };
    q('.ch-side').appendChild(chatBox(api).el);
    q('.ch-nav').onclick = e => { const n = e.target.closest('[data-n]')?.dataset.n; if (!n || !S) return; if (n === 'flip') { userFlip = !userFlip; render(); } else go(n === 'first' ? 0 : n === 'prev' ? ply() - 1 : n === 'next' ? ply() + 1 : 1e9); };
    ui.moves.onclick = e => { const m = e.target.closest('[data-r]'); if (m) go(+m.dataset.r); };
    bindBoard();
    ui.clockTimer = setInterval(() => { // pendule fluide entre deux mises à jour du serveur
      if (!S?.clock || S.phase !== 'play') return;
      const c = ui.board.parentElement.parentElement.querySelector(`.ch-clock[data-side="${S.turn}"]`);
      if (c && S.moves.length) { S.clock[S.turn] = Math.max(0, S.clock[S.turn] - 100); c.textContent = fmt(S.clock[S.turn]); c.classList.toggle('low', S.clock[S.turn] < 20000); }
    }, 100);
  },
  update(s) {
    const first = !S, moved = S && s.moves.length !== S.moves.length;
    const changed = first || moved || S.board !== s.board || S.phase !== s.phase || S.drawOffer !== s.drawOffer || S.thinking !== s.thinking || S.spectators.length !== s.spectators.length
      || JSON.stringify([S.hint, S.puz, S.deltas, S.daily, S.myStats, S.analysis?.done]) !== JSON.stringify([s.hint, s.puz, s.deltas, s.daily, s.myStats, s.analysis?.done]);
    S = s;
    if (first && s.bot && !s.puz) say(s.bot.hi, 6000);
    if (moved) { replay = null; sel = sel != null && colorOf(S.board[sel]) === S.me ? sel : null; }
    if (changed && !drag) render();
    else if (!drag) { for (const side of ['w', 'b']) { const c = ui.board.parentElement.parentElement.querySelector(`.ch-clock[data-side="${side}"]`); if (c && s.clock) c.textContent = fmt(s.clock[side]); } }
    if (s.phase === 'over' && !endShown) {
      endShown = true;
      const winner = s.result === '1-0' ? 'w' : s.result === '0-1' ? 'b' : null, mineWin = winner && winner === s.me, d = s.deltas?.[api.myId];
      if (s.bot && !s.puz) say(winner ? (winner === s.me ? s.bot.lose : s.bot.win) : 'Match nul, bien joué.', 0);
      const wn = winner ? (winner === 'w' ? s.white : s.black) : null;
      setTimeout(() => endScreen(sh.main, api, {
        title: !winner ? '🤝 Partie nulle' : s.me ? (mineWin ? '🏆 Victoire !' : '😔 Défaite') : `🏆 ${esc(wn.id === 'ai' && s.bot ? s.bot.name : wn.name)} gagne !`,
        sub: `${esc(s.reason)} · ${s.result} · ${Math.ceil(s.moves.length / 2)} coups${d != null ? ` · Elo ${esc(s.catName || '')} : <b>${s.myStats?.elo}</b> (${d >= 0 ? '+' : ''}${d})` : ''}${s.puz ? '' : '<br><small>« Voir le plateau » pour la revue de partie</small>'}`,
      }), 900);
    }
  },
  event(e) {
    if (e.type !== 'moved') return;
    sfx.play(e.check ? 'bad' : e.cap ? 'break' : e.castle ? 'card' : 'place');
    if (S?.bot && !S.puz && Math.random() < 0.45) { const botMoved = (S.turn === 'w' ? S.black : S.white).id === 'ai'; if (botMoved && (e.check || e.cap)) setTimeout(() => say(QUIPS[e.check ? 'chk' : 'cap'][Math.floor(Math.random() * 3)], 3500), 50); else if (!botMoved && e.cap) setTimeout(() => say(QUIPS.lost[Math.floor(Math.random() * 3)], 3000), 50); }
  },
  unmount() { clearInterval(ui.clockTimer); clearTimeout(bubbleT); window.removeEventListener('pointermove', ui.pm); window.removeEventListener('pointerup', ui.pu); window.removeEventListener('keydown', ui.kd); drag?.g.remove(); drag = null; S = null; },
};
