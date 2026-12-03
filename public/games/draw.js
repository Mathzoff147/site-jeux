// =====================================================================
//  DRAW & GUESS — affichage (navigateur)
// =====================================================================
import { shell, endScreen, sfx, esc, css, avatar } from '../lib/kit.js';

const PALETTE = ['#111827', '#ffffff', '#9ca3af', '#ef4444', '#f97316', '#facc15', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899', '#92400e', '#fecaca', '#bbf7d0', '#bfdbfe', '#fde68a'];
const SIZES = [3, 7, 14, 28];
const W = 1000, H = 750;

css('draw-css', `
.dg { position:absolute; inset:0; display:grid; grid-template-columns: 220px 1fr 320px; gap:12px; padding:12px; background: radial-gradient(circle at 50% 0%, #4a1942, #0f0a1a 65%); }
.dg-col { background:rgba(10,8,20,.7); border:1px solid rgba(255,255,255,.08); border-radius:16px; padding:12px; display:flex; flex-direction:column; gap:8px; min-height:0; }
.dg-col h4 { margin:0; font-size:12px; text-transform:uppercase; letter-spacing:.08em; color:#f9a8d4; }
.dg-pl { display:flex; align-items:center; gap:8px; padding:8px; border-radius:10px; background:rgba(255,255,255,.04); }
.dg-pl.drawing { background:rgba(236,72,153,.2); } .dg-pl.found { background:rgba(34,197,94,.18); }
.dg-pl .nm { flex:1; min-width:0; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dg-pl .sc { font-weight:800; } .dg-pl .g { color:#4ade80; font-size:12px; font-weight:700; }
.dg-center { display:flex; flex-direction:column; gap:10px; min-height:0; min-width:0; }
.dg-word { display:flex; align-items:center; justify-content:center; gap:14px; background:rgba(10,8,20,.7); border-radius:14px; padding:10px; min-height:58px; }
.dg-word .w { font-family:'Figtree', sans-serif; font-size:26px; font-weight:700; letter-spacing:.12em; }
.dg-word .t { font-family:'Figtree', sans-serif; font-size:20px; font-weight:600; background:#262421; color:#efe9de; padding:4px 12px; border-radius:8px; letter-spacing:.08em; min-width:70px; text-align:center; }
.dg-word .t.low { background:#dc2626; animation: dgp .6s infinite; } @keyframes dgp { 50% { transform:scale(1.1); } }
.dg-canvaswrap { flex:1; min-height:0; display:grid; place-items:center; position:relative; }
.dg-canvaswrap > canvas { grid-area:1/1; } .dg-preview { pointer-events:none; max-width:100%; max-height:100%; aspect-ratio:4/3; border-radius:14px; }
.dg-canvas { background:#fff; border-radius:14px; box-shadow:0 20px 50px #000a; max-width:100%; max-height:100%; aspect-ratio: 4/3; touch-action:none; cursor:crosshair; }
.dg-tools { display:flex; align-items:center; gap:10px; flex-wrap:wrap; justify-content:center; background:rgba(10,8,20,.7); border-radius:14px; padding:8px; }
.dg-pal { display:grid; grid-template-columns:repeat(8, 24px); gap:4px; }
.dg-pal button { width:24px; height:24px; border-radius:6px; border:2px solid rgba(255,255,255,.2); cursor:pointer; }
.dg-pal button.on { border-color:#fff; transform:scale(1.15); box-shadow:0 0 0 2px #e0a84a; }
.dg-sz button { width:36px; height:36px; border-radius:10px; border:0; background:rgba(255,255,255,.08); cursor:pointer; display:inline-grid; place-items:center; }
.dg-sz button.on { background:#e0a84a; } .dg-sz i { background:#fff; border-radius:50%; display:block; }
.dg-tool { border:0; border-radius:10px; padding:8px 12px; background:rgba(255,255,255,.08); color:#fff; font-weight:600; cursor:pointer; }
.dg-tool.on { background:#e0a84a; color:#1a1408; }
.dg-overlay { position:absolute; inset:0; display:grid; place-items:center; background:rgba(15,10,26,.82); border-radius:14px; text-align:center; z-index:3; }
.dg-overlay h2 { margin:0 0 14px; } .dg-choices { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; }
.dg-choices button { font-size:20px; padding:14px 22px; border-radius:14px; border:0; background:#262421; border:1px solid rgba(239,233,222,.14); color:#efe9de; font-weight:500; cursor:pointer; transition: transform .1s; }
.dg-choices button:hover { transform:scale(1.06); }
.dg-msgs { flex:1; overflow:auto; display:flex; flex-direction:column; gap:4px; font-size:14px; }
.dg-msgs .sys { color:#a5b4fc; font-style:italic; } .dg-msgs .ok { color:#4ade80; font-weight:700; } .dg-msgs .reveal { color:#facc15; font-weight:700; }
.dg-msgs .round { text-align:center; color:#f9a8d4; font-weight:700; margin:6px 0; } .dg-msgs .secret { color:#86efac; }
.dg-tel { display:flex; gap:8px; justify-content:center; align-items:center; background:rgba(10,8,20,.7); border-radius:14px; padding:10px; flex-wrap:wrap; }
.dg-tel input { flex:1; min-width:200px; max-width:520px; padding:12px 14px; font-size:16px; }
.dg-album { width:min(640px,94%); max-height:96%; overflow:auto; display:flex; flex-direction:column; gap:10px; padding:10px; text-align:left; }
.dg-album .e { display:flex; gap:10px; align-items:flex-start; animation: dgin .4s; } @keyframes dgin { from { opacity:0; transform:translateY(12px); } }
.dg-album .e .who { font-size:12px; color:#f9a8d4; font-weight:700; min-width:80px; padding-top:6px; }
.dg-album .bub { background:#fff; color:#111; border-radius:16px; padding:10px 14px; font-size:20px; font-weight:700; }
.dg-album img { width:100%; max-width:420px; border-radius:12px; background:#fff; }
.dg-guess { display:flex; gap:6px; } .dg-guess input { padding:10px 12px; }
@media (max-width:1000px) { .dg { grid-template-columns:1fr; grid-template-rows:auto 1fr auto; overflow:auto; } .dg-col.players { display:none; } .dg-col.chat { min-height:260px; } .dg-center { min-height:70vh; } }
`);

const SHAPES = ['line', 'rect', 'rectf', 'circle', 'circlef'];
let telP = null, telAlbum = null, telStepSeen = -1;
let api, S, sh, ui = {}, g, endShown = false, tool = 'pen', color = '#111827', size = 7, drawing = null, last = new Map(), lastMsg = 0, sendTimer, synced = false;

// --- dessin sur le canvas ---
function seg(st, from) {
  g.strokeStyle = st.c; g.fillStyle = st.c; g.lineWidth = st.w; g.lineCap = 'round'; g.lineJoin = 'round';
  const p = st.p;
  if (st.fill) return flood(p[0], p[1], st.c);
  if (st.shape) return shape(g, st);
  if (p.length === 2 && from == null) { g.beginPath(); g.arc(p[0], p[1], st.w / 2, 0, 7); g.fill(); return; }
  g.beginPath();
  if (from) g.moveTo(from[0], from[1]); else g.moveTo(p[0], p[1]);
  for (let i = from ? 0 : 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
}
function shape(c, st) {
  const [x1, y1, x2, y2] = st.p; c.strokeStyle = c.fillStyle = st.c; c.lineWidth = st.w; c.lineCap = 'round'; c.beginPath();
  if (st.shape === 'line') { c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); return; }
  if (st.shape.startsWith('rect')) c.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
  else c.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) / 2 + 0.1, Math.abs(y2 - y1) / 2 + 0.1, 0, 0, 7);
  if (st.shape.endsWith('f')) c.fill(); else c.stroke();
}
function addStroke(st) { const prev = st.id != null ? last.get(st.id) : null; seg(st, prev); const n = st.p.length; if (st.id != null && n >= 2) last.set(st.id, [st.p[n - 2], st.p[n - 1]]); }
function redraw(strokes) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); last.clear(); for (const st of strokes) { seg(st, null); } }
function flood(x, y, hex) {
  x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return;
  const img = g.getImageData(0, 0, W, H), d = img.data;
  const c = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const i0 = (y * W + x) * 4, t = [d[i0], d[i0 + 1], d[i0 + 2]];
  if (Math.abs(t[0] - c[0]) + Math.abs(t[1] - c[1]) + Math.abs(t[2] - c[2]) < 10) return;
  const same = i => Math.abs(d[i] - t[0]) + Math.abs(d[i + 1] - t[1]) + Math.abs(d[i + 2] - t[2]) < 90;
  const stack = [x, y];
  while (stack.length) {
    const yy = stack.pop(), xx0 = stack.pop();
    let xx = xx0; while (xx >= 0 && same((yy * W + xx) * 4)) xx--;
    xx++; let up = false, dn = false;
    while (xx < W && same((yy * W + xx) * 4)) {
      const i = (yy * W + xx) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      if (yy > 0) { const s2 = same(((yy - 1) * W + xx) * 4); if (s2 && !up) { stack.push(xx, yy - 1); up = true; } else if (!s2) up = false; }
      if (yy < H - 1) { const s2 = same(((yy + 1) * W + xx) * 4); if (s2 && !dn) { stack.push(xx, yy + 1); dn = true; } else if (!s2) dn = false; }
      xx++;
    }
  }
  g.putImageData(img, 0, 0);
}

const isTel = () => S?.mode === 'telephone';
const isDrawer = () => isTel() ? (S.phase === 'tel' && S.tel?.kind === 'draw' && S.tel.me && !S.tel.done.includes(api.myId)) : S?.drawer === api.myId && S?.phase === 'draw';
function strokesImg(strokes) { const c = document.createElement('canvas'); c.width = W; c.height = H; const old = g; g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); last.clear(); for (const st of strokes || []) seg(st, null); const url = c.toDataURL('image/jpeg', 0.7); g = old; last.clear(); return url; }
function renderTel() {
  const T = S.tel; if (!T) { ui.word.innerHTML = '<span>Préparation du téléphone…</span>'; return; }
  sh.bar.textContent = S.phase === 'album' ? '📞 Les albums' : `📞 Étape ${T.step + 1} / ${T.steps}`;
  ui.players.innerHTML = S.players.map(p => `<div class="dg-pl ${T.done.includes(p.id) ? 'found' : ''}">${avatar(p.name, p.color, 28)}<span class="nm">${esc(p.name)}${p.id === api.myId ? ' (vous)' : ''}</span>${S.phase === 'tel' ? (T.done.includes(p.id) ? '✅' : T.ids.includes(p.id) ? '⏳' : '👁') : ''}</div>`).join('');
  const t = Math.ceil(S.left / 1000), done = T.done.includes(api.myId);
  let word = '';
  if (S.phase === 'tel') {
    if (!T.me) word = '<span>👁 Vous regardez : vous jouerez à la prochaine partie</span>';
    else if (T.kind === 'draw') word = done ? '<span>✅ Dessin envoyé ! On attend les autres…</span>' : `<span>✏️ Dessinez : <b style="color:#facc15">${esc(telP?.prev?.text || '…')}</b></span>`;
    else word = done ? '<span>✅ Envoyé ! On attend les autres…</span>' : T.step === 0 ? '<span>✍️ Écrivez une phrase ou une expression amusante</span>' : '<span>🔍 Décrivez ce dessin en une phrase</span>';
  } else word = '<span>📖 Découvrons comment les messages ont été déformés…</span>';
  ui.word.innerHTML = `${word}${S.phase !== 'over' ? `<span class="t ${t <= 10 ? 'low' : ''}">${t}</span>` : ''}`;
  ui.tools.style.display = isDrawer() ? '' : 'none';
  ui.canvas.style.cursor = isDrawer() ? (tool === 'fill' ? 'cell' : 'crosshair') : 'default';
  const telKey = `${S.phase}|${T.step}|${T.kind}|${done}|${T.me}`;
  if (ui.tel.dataset.k !== telKey) {
    ui.tel.dataset.k = telKey;
    if (S.phase === 'tel' && T.me && !done && T.kind === 'text') { ui.tel.style.display = ''; ui.tel.innerHTML = `<input maxlength="120" placeholder="${T.step === 0 ? 'Ex. : un pingouin qui fait du ski' : 'Ce dessin représente…'}" autocomplete="off"><button class="gk-btn primary">Envoyer ➤</button>`; const i = ui.tel.querySelector('input'); const go = () => { api.send({ type: 'telText', text: i.value }); sfx.play('pickup'); }; ui.tel.querySelector('button').onclick = go; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); }; setTimeout(() => i.focus(), 50); }
    else if (S.phase === 'tel' && T.me && !done && T.kind === 'draw') { ui.tel.style.display = ''; ui.tel.innerHTML = '<button class="gk-btn primary">✅ J’ai fini mon dessin</button>'; ui.tel.querySelector('button').onclick = () => { api.send({ type: 'telDone' }); sfx.play('pickup'); }; }
    else { ui.tel.style.display = 'none'; ui.tel.innerHTML = ''; }
  }
  let ov = '';
  if (S.phase === 'tel' && T.step === 0 && !done && T.me) ov = '';
  if ((S.phase === 'album' || S.phase === 'over') && telAlbum) ov = `<div class="dg-album"><h2 style="margin:0">📖 Album de ${esc(telAlbum.owner || '')} (${telAlbum.c + 1}/${telAlbum.n})</h2>${telAlbum.entries.map(e => `<div class="e"><span class="who">${esc(e.name)}</span>${e.kind === 'text' ? `<span class="bub">${esc(e.text)}</span>` : `<img src="${e.img}">`}</div>`).join('')}${S.phase === 'album' ? '<button class="gk-btn primary" data-next style="align-self:center">Suivant ▶</button>' : ''}</div>`;
  if (ui.ov.dataset.k !== ov) { ui.ov.dataset.k = ov; ui.ov.innerHTML = ov; ui.ov.style.display = ov ? '' : 'none'; ui.ov.querySelector('[data-next]')?.addEventListener('click', () => api.send({ type: 'telNext' })); const al = ui.ov.querySelector('.dg-album'); if (al) al.scrollTop = al.scrollHeight; }
  const lastN = S.msgs.length ? S.msgs[S.msgs.length - 1].n : 0;
  if (lastN !== lastMsg) { lastMsg = lastN; ui.msgs.innerHTML = S.msgs.map(m => m.kind === 'chat' ? `<div class="chat"><b style="color:${m.color}">${esc(m.name)}</b> ${esc(m.text)}</div>` : `<div class="${m.kind}">${esc(m.text)}</div>`).join(''); ui.msgs.scrollTop = ui.msgs.scrollHeight; }
  ui.input.placeholder = 'Discussion…';
  if (S.phase === 'over' && !endShown) { endShown = true; setTimeout(() => endScreen(sh.main, api, { title: '📞 Fin du téléphone arabe !', sub: 'Que de déformations…', rows: S.players.map(p => ({ name: p.name, color: p.color, value: '🎨', me: p.id === api.myId })), valueLabel: '' }), 4000); }
}
function canvasPt(e) { const r = ui.canvas.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * W), Math.round((e.clientY - r.top) / r.height * H)]; }
function flush() {
  if (!drawing || drawing.buf.length === 0) return;
  api.send({ type: 'stroke', id: drawing.id, c: drawing.c, w: drawing.w, p: drawing.buf });
  drawing.buf = [];
}
function bindCanvas() {
  ui.canvas.addEventListener('pointerdown', e => {
    if (!isDrawer()) return;
    sfx.init();
    const p = canvasPt(e);
    if (tool === 'fill') { const st = { c: color, w: 1, p, fill: true }; addStroke(st); api.send({ type: 'stroke', ...st }); return; }
    if (SHAPES.includes(tool)) {
      ui.canvas.setPointerCapture(e.pointerId);
      const pv = ui.preview, pg = pv.getContext('2d');
      const st = { c: color, w: size, shape: tool, p: [...p, ...p] };
      const move = ev => { st.p = [...p, ...canvasPt(ev)]; pg.clearRect(0, 0, W, H); shape(pg, st); };
      const up = () => { ui.canvas.removeEventListener('pointermove', move); ui.canvas.removeEventListener('pointerup', up); pg.clearRect(0, 0, W, H); if (st.p[0] !== st.p[2] || st.p[1] !== st.p[3]) { addStroke(st); api.send({ type: 'stroke', ...st }); } };
      ui.canvas.addEventListener('pointermove', move); ui.canvas.addEventListener('pointerup', up);
      return;
    }
    ui.canvas.setPointerCapture(e.pointerId);
    drawing = { id: Math.random().toString(36).slice(2, 9), c: tool === 'eraser' ? '#ffffff' : color, w: tool === 'eraser' ? size * 2 : size, buf: [...p] };
    addStroke({ id: drawing.id, c: drawing.c, w: drawing.w, p });
    clearInterval(sendTimer); sendTimer = setInterval(flush, 60);
  });
  ui.canvas.addEventListener('pointermove', e => {
    if (!drawing) return;
    const p = canvasPt(e), lp = last.get(drawing.id);
    if (lp && Math.hypot(p[0] - lp[0], p[1] - lp[1]) < 2) return;
    addStroke({ id: drawing.id, c: drawing.c, w: drawing.w, p });
    drawing.buf.push(...p);
  });
  const end = () => { if (!drawing) return; flush(); clearInterval(sendTimer); drawing = null; };
  ui.canvas.addEventListener('pointerup', end); ui.canvas.addEventListener('pointercancel', end);
}

function renderTools() {
  ui.tools.innerHTML = `<div class="dg-pal">${PALETTE.map(c => `<button data-c="${c}" style="background:${c}" class="${c === color && tool !== 'eraser' ? 'on' : ''}"></button>`).join('')}</div>
    <div class="dg-sz">${SIZES.map(s => `<button data-s="${s}" class="${s === size ? 'on' : ''}"><i style="width:${Math.min(26, s)}px;height:${Math.min(26, s)}px"></i></button>`).join(' ')}</div>
    <button class="dg-tool ${tool === 'pen' ? 'on' : ''}" data-t="pen">✏️ Crayon</button><button class="dg-tool ${tool === 'fill' ? 'on' : ''}" data-t="fill">🪣 Remplir</button>
    ${[['line', '╱ Ligne'], ['rect', '▭ Rect.'], ['rectf', '▬ Rect. plein'], ['circle', '◯ Cercle'], ['circlef', '⬤ Disque']].map(([t, l]) => `<button class="dg-tool ${tool === t ? 'on' : ''}" data-t="${t}">${l}</button>`).join('')}
    <button class="dg-tool ${tool === 'eraser' ? 'on' : ''}" data-t="eraser">🧽 Gomme</button><button class="dg-tool" data-a="undo">↶ Annuler</button><button class="dg-tool" data-a="clear">🗑️ Effacer</button>`;
  ui.tools.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { color = b.dataset.c; if (tool === 'eraser') tool = 'pen'; renderTools(); }; });
  ui.tools.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => { size = +b.dataset.s; renderTools(); }; });
  ui.tools.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { tool = b.dataset.t; renderTools(); }; });
  ui.tools.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { if (b.dataset.a === 'clear' && !confirm('Tout effacer ?')) return; api.send({ type: b.dataset.a }); }; });
}

function render() {
  if (isTel()) return renderTel();
  const drawer = S.players.find(p => p.id === S.drawer);
  sh.bar.textContent = `Manche ${S.round} / ${S.rounds}`;
  ui.players.innerHTML = S.players.slice().sort((a, b) => b.score - a.score).map((p, i) => `
    <div class="dg-pl ${p.id === S.drawer ? 'drawing' : ''} ${p.found ? 'found' : ''}"><b>#${i + 1}</b>${avatar(p.name, p.color, 28)}<span class="nm">${esc(p.name)}${p.id === api.myId ? ' (vous)' : ''}</span>
    ${p.id === S.drawer ? '✏️' : p.found ? '✅' : ''}${p.gained && (S.phase === 'reveal' || p.found) ? `<span class="g">+${p.gained}</span>` : ''}<span class="sc">${p.score}</span></div>`).join('');
  // mot / indice
  const t = Math.ceil(S.left / 1000);
  let word = '';
  if (S.phase === 'draw') word = S.word ? `<span class="w">${esc(S.word)}</span>` : `<span class="w">${esc(S.hint)}</span><small class="gk-muted">${S.wordLen} lettres</small>`;
  else if (S.phase === 'choose') word = `<span>${drawer?.id === api.myId ? 'Choisissez un mot…' : `${esc(drawer?.name || '')} choisit un mot…`}</span>`;
  else if (S.phase === 'reveal') word = `<span>Le mot était <b style="color:#facc15">${esc(S.lastWord)}</b></span>`;
  ui.word.innerHTML = `${word}${S.phase !== 'over' ? `<span class="t ${S.phase === 'draw' && t <= 10 ? 'low' : ''}">${t}</span>` : ''}`;
  ui.tools.style.display = isDrawer() ? '' : 'none';
  ui.canvas.style.cursor = isDrawer() ? (tool === 'fill' ? 'cell' : 'crosshair') : 'default';
  // superposition
  let ov = '';
  if (S.phase === 'choose' && S.choices) ov = `<div><h2>Choisissez le mot à dessiner</h2><div class="dg-choices">${S.choices.map(w => `<button data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div></div>`;
  else if (S.phase === 'choose') ov = `<div><h2>${avatar(drawer?.name, drawer?.color, 40)}</h2><h2>${esc(drawer?.name || '')} choisit un mot…</h2></div>`;
  else if (S.phase === 'reveal') ov = `<div><h2>Le mot était</h2><h1 style="font-size:46px;color:#facc15;margin:0">${esc(S.lastWord)}</h1></div>`;
  if (ui.ov.dataset.k !== ov) { ui.ov.dataset.k = ov; ui.ov.innerHTML = ov; ui.ov.style.display = ov ? '' : 'none'; ui.ov.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => api.send({ type: 'choose', word: b.dataset.w }); }); }
  // messages
  const lastN = S.msgs.length ? S.msgs[S.msgs.length - 1].n : 0;
  if (lastN !== lastMsg) {
    lastMsg = lastN;
    ui.msgs.innerHTML = S.msgs.map(m => m.kind === 'chat' || m.kind === 'secret' ? `<div class="${m.kind}"><b style="color:${m.color}">${esc(m.name)}</b> ${esc(m.text)}</div>` : `<div class="${m.kind}">${esc(m.text)}</div>`).join('');
    ui.msgs.scrollTop = ui.msgs.scrollHeight;
  }
  const me = S.players.find(p => p.id === api.myId);
  ui.input.placeholder = isDrawer() ? 'Discutez avec ceux qui ont trouvé…' : me?.found ? 'Bravo ! Discutez avec ceux qui ont trouvé…' : S.phase === 'draw' ? 'Tapez votre proposition…' : 'Message…';
  if (S.phase === 'over' && !endShown) {
    endShown = true;
    const rows = S.players.slice().sort((a, b) => b.score - a.score).map(p => ({ name: p.name, color: p.color, value: `${p.score} pts`, me: p.id === api.myId }));
    endScreen(sh.main, api, { title: `🎨 ${esc(rows[0]?.name)} gagne !`, sub: 'Quel talent artistique…', rows, valueLabel: 'Points' });
  }
}

export default {
  mount(r, a) {
    api = a; endShown = false; lastMsg = 0; synced = false; last.clear(); telP = null; telAlbum = null; telStepSeen = -1;
    sh = shell(r, api, { title: 'Draw & Guess', icon: '🎨' });
    const el = document.createElement('div'); el.className = 'dg';
    el.innerHTML = `<div class="dg-col players"><h4>Joueurs</h4><div class="dg-players" style="display:flex;flex-direction:column;gap:6px;overflow:auto"></div></div>
      <div class="dg-center"><div class="dg-word"></div><div class="dg-canvaswrap"><canvas class="dg-canvas" width="${W}" height="${H}"></canvas><canvas class="dg-preview" width="${W}" height="${H}"></canvas><div class="dg-overlay" style="display:none"></div></div><div class="dg-tools"></div></div>
      <div class="dg-col chat"><h4>Propositions</h4><div class="dg-msgs"></div><form class="dg-guess"><input maxlength="80" autocomplete="off"><button class="gk-btn primary">➤</button></form></div>`;
    sh.main.appendChild(el);
    const telEl = document.createElement('div'); telEl.className = 'dg-tel'; telEl.style.display = 'none'; el.querySelector('.dg-center').appendChild(telEl);
    const q = s => el.querySelector(s);
    ui = { tel: telEl, players: q('.dg-players'), word: q('.dg-word'), canvas: q('.dg-canvas'), preview: q('.dg-preview'), ov: q('.dg-overlay'), tools: q('.dg-tools'), msgs: q('.dg-msgs'), input: q('.dg-guess input') };
    // la zone de dessin garde ses proportions dans l'espace disponible
    const wrap = q('.dg-canvaswrap');
    ui.ro = new ResizeObserver(() => { const r2 = wrap.getBoundingClientRect(); const k = Math.min(r2.width / W, r2.height / H); ui.canvas.style.width = `${W * k}px`; ui.canvas.style.height = `${H * k}px`; });
    ui.ro.observe(wrap);
    g = ui.canvas.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    q('.dg-guess').onsubmit = e => { e.preventDefault(); if (ui.input.value.trim()) api.send({ type: 'guess', text: ui.input.value }); ui.input.value = ''; };
    renderTools(); bindCanvas();
  },
  update(s) {
    const prev = S; S = s;
    if (s.mode === 'telephone') { if (s.phase === 'tel' && s.tel && telStepSeen !== s.tel.step && !telP) api.send({ type: 'sync' }); render(); return; }
    if (s.strokes) { redraw(s.strokes); synced = true; }
    if (prev && prev.drawer !== s.drawer) { redraw([]); sfx.play('tick'); }
    if (prev && prev.phase !== s.phase && s.phase === 'reveal') sfx.play('good');
    render();
  },
  event(e) {
    if (e.type === 'telPrompt') { telP = e; telStepSeen = e.step; if (e.kind === 'draw') redraw(e.mine || []); else redraw(e.prev?.kind === 'draw' ? e.prev.strokes : []); sfx.play('tick'); if (S) render(); return; }
    if (e.type === 'telAlbum') { telAlbum = { ...e, entries: e.entries.map(x => x.kind === 'draw' ? { ...x, img: x.img || strokesImg(x.strokes) } : x) }; sfx.play(e.entries.length === 1 ? 'tick' : 'pickup'); if (S) render(); return; }
    if (e.type === 'telDone') { if (e.id === api.myId) sfx.play('good'); return; }
    if (e.type === 'stroke' && !(isDrawer())) addStroke(e.s);
    if (e.type === 'clear') redraw([]);
    if (e.type === 'redraw') redraw(e.strokes);
    if (e.type === 'found') sfx.play(e.id === api.myId ? 'win' : 'coin');
    if (e.type === 'close') api.toast(`« ${e.text} » : vous y êtes presque !`);
  },
  unmount() { ui.ro?.disconnect(); clearInterval(sendTimer); S = null; },
};
