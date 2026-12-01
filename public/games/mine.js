// =====================================================================
//  MINE D'OR — jeu incrémental (navigateur)
// =====================================================================
import { shell, sfx, esc, css } from '../lib/kit.js';

css('mine-css', `
.mn { position:absolute; inset:0; overflow:auto; background:linear-gradient(#0c4a6e 0, #38bdf8 90px, #65a30d 92px, #3f2a14 140px, #1c1208 100%); color:#fef3c7; font-family:Inter,system-ui; }
.mn-top { position:sticky; top:0; z-index:5; display:flex; flex-wrap:wrap; gap:8px; align-items:center; padding:10px 14px; background:rgba(28,18,8,.88); backdrop-filter:blur(6px); border-bottom:2px solid #a16207; }
.mn-cash { font-size:26px; font-weight:900; color:#fde047; text-shadow:0 2px 0 #713f12; } .mn-inc { color:#bef264; font-weight:700; }
.mn-pill { background:#ffffff14; border-radius:999px; padding:5px 12px; font-weight:700; font-size:14px; }
.mn-buy { display:flex; gap:3px; } .mn-buy button.on, .mn-tabs button.on { background:#ca8a04; color:#111; border-color:#fde047; }
.mn-tabs { display:flex; gap:6px; flex-wrap:wrap; padding:8px 14px; background:rgba(28,18,8,.75); } .mn-tabs .gk-btn { color:#fef3c7; }
.mn-wrap { display:grid; grid-template-columns:minmax(0,1fr) 280px; gap:14px; padding:6px 14px 30px; max-width:1250px; margin:0 auto; }
.mn-col { display:flex; flex-direction:column; gap:8px; }
.mn-row { display:grid; grid-template-columns:110px minmax(0,1fr) auto; gap:10px; align-items:center; background:linear-gradient(90deg,#44260f,#2a1708); border:2px solid #78350f; border-radius:14px; padding:8px 10px; box-shadow:inset 0 2px 10px #0006; position:relative; }
.mn-row.surface { background:linear-gradient(90deg,#365314,#1a2e05); border-color:#65a30d; }
.mn-row.elev { background:linear-gradient(90deg,#334155,#1e293b); border-color:#64748b; }
.mn-ic { position:relative; height:64px; border-radius:10px; background:#00000055; overflow:hidden; display:grid; place-items:center; font-size:30px; }
.mn-ic .worker { position:absolute; bottom:6px; left:6px; font-size:26px; }
.mn-ic.on .worker { animation: mnwalk 2.4s ease-in-out infinite; } @keyframes mnwalk { 0%,100% { left:6px; transform:scaleX(1); } 45% { left:62px; transform:scaleX(1); } 50% { left:62px; transform:scaleX(-1); } 95% { left:6px; transform:scaleX(-1); } }
.mn-ic .pick { position:absolute; right:4px; top:4px; font-size:16px; } .mn-ic.on .pick { animation: mnpick .5s infinite alternate; } @keyframes mnpick { to { transform:rotate(-40deg); } }
.mn-ic.lift .worker { left:36px; } .mn-ic.lift.on .worker { animation: mnlift 2s ease-in-out infinite; } @keyframes mnlift { 0%,100% { bottom:4px; } 50% { bottom:30px; } }
.mn-info b { font-size:16px; } .mn-info small { display:block; opacity:.85; font-size:12px; } .mn-bar { height:6px; border-radius:3px; background:#0007; margin-top:4px; overflow:hidden; } .mn-bar b { display:block; height:100%; background:linear-gradient(90deg,#facc15,#f97316); }
.mn-acts { display:flex; gap:5px; flex-wrap:wrap; justify-content:flex-end; }
.mn-up { background:linear-gradient(#facc15,#ca8a04); color:#1c1208; border:0; border-radius:10px; padding:7px 10px; font-weight:900; cursor:pointer; min-width:110px; } .mn-up:disabled { filter:grayscale(1) brightness(.7); cursor:default; } .mn-up small { display:block; font-weight:700; font-size:11px; }
.mn-mgr { border:0; border-radius:10px; padding:7px 10px; font-weight:800; cursor:pointer; background:#7c3aed; color:#fff; } .mn-mgr.boost { background:#16a34a; } .mn-mgr:disabled { opacity:.5; }
.mn-work { border:0; border-radius:50%; width:44px; height:44px; font-size:20px; cursor:pointer; background:#f97316; color:#fff; animation: mnpulse 1s infinite; } .mn-work.busy { animation:none; background:#57534e; font-size:13px; font-weight:800; } @keyframes mnpulse { 50% { box-shadow:0 0 0 8px #f9731633; } }
.mn-dep { position:absolute; right:8px; top:-9px; background:#1c1208; border:1px solid #a16207; border-radius:999px; padding:0 8px; font-size:11px; font-weight:800; }
.mn-box { background:rgba(28,18,8,.85); border:2px solid #78350f; border-radius:14px; padding:12px; } .mn-box h3 { margin:0 0 8px; font-size:15px; color:#fde68a; }
.mn-tap { width:100%; padding:16px; font-size:20px; font-weight:900; border:0; border-radius:14px; cursor:pointer; background:radial-gradient(circle at 40% 30%, #fde047, #b45309); color:#1c1208; box-shadow:0 6px 0 #713f12; } .mn-tap:active { transform:translateY(4px); box-shadow:0 2px 0 #713f12; }
.mn-pop { position:absolute; inset:0; z-index:20; display:grid; place-items:center; background:#000a; } .mn-pop > div { background:#2a1708; border:3px solid #ca8a04; border-radius:18px; padding:24px; text-align:center; max-width:420px; }
.mn-float { position:fixed; pointer-events:none; font-weight:900; color:#fde047; text-shadow:0 2px 4px #000; animation: mnf 1s forwards; z-index:30; } @keyframes mnf { to { transform:translateY(-60px); opacity:0; } }
.mn-lock { opacity:.6; }
@media (max-width:900px) { .mn-wrap { grid-template-columns:1fr; } .mn-row { grid-template-columns:70px minmax(0,1fr); } .mn-acts { grid-column:1/-1; justify-content:flex-start; } }
`);

const SUF = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'ag', 'ah'];
export const fmt = x => { if (!isFinite(x)) return '∞'; if (x < 1000) return x < 10 && x % 1 ? x.toFixed(1) : Math.floor(x).toString(); let k = 0; while (x >= 1000 && k < SUF.length - 1) { x /= 1000; k++; } return (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : Math.floor(x)) + SUF[k]; };
const dur = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min` : s >= 60 ? `${Math.floor(s / 60)} min` : `${s} s`;

let api, S, sh, root, mode = 1, lastHtml = '', fxT = 0;
const costFor = o => mode === 1 ? o.cost : mode === 10 ? o.cost10 : mode === 50 ? o.cost50 : o.cost;
function float(x, y, txt) { const d = document.createElement('div'); d.className = 'mn-float'; d.textContent = txt; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1000); }

function station(k, st, icon, title, info, upType, upExtra = '') {
  const can = S.cash >= costFor(st);
  return `<div class="mn-ic ${st.working ? 'on' : ''} ${k === 'elev' ? 'lift' : ''}"><span class="worker">${icon}</span>${k.startsWith('s') ? '<span class="pick">⛏️</span>' : ''}</div>
    <div class="mn-info"><b>${title}</b> <span class="mn-pill" style="padding:1px 8px;font-size:12px">Niv. ${st.l}</span>${st.mgr ? ' 👔' : ''}${st.boost ? ` <span style="color:#4ade80">⚡×2 ${st.boost}s</span>` : ''}${info}<div class="mn-bar"><b style="width:${(st.l % 25) / 25 * 100}%"></b></div><small>Prochain palier ×2 au niveau ${Math.ceil((st.l + 1) / 25) * 25}</small></div>
    <div class="mn-acts">
      ${st.mgr ? `<button class="mn-mgr boost" data-boost="${k}" ${st.cd ? 'disabled' : ''} title="Le manager double la cadence pendant 60 s">${st.cd ? `⏳ ${st.cd}s` : '⚡ Boost'}</button>` : `<button class="mn-work ${st.working ? 'busy' : ''}" data-work="${k}" title="Faire travailler ce poste (12 s)">${st.working ? st.workLeft : '▶'}</button><button class="mn-mgr" data-hire="${k}" ${S.cash < st.hire ? 'disabled' : ''} title="Le manager fait travailler ce poste en permanence, même hors ligne">👔 Manager<br><small>${fmt(st.hire)} 💰</small></button>`}
      <button class="mn-up" data-up="${upType}" ${upExtra} ${can || mode === 'max' ? '' : 'disabled'}>⬆️ ${mode === 'max' ? 'Max' : '×' + mode}<small>${mode === 'max' ? 'le plus possible' : fmt(costFor(st)) + ' 💰'}</small></button></div>`;
}
// rendu complet (séparé pour la lisibilité)
function draw() {
  if (!S || !S.mine || !root) return;
  const m = S.mine, bott = m.inc === m.prod ? 'prod' : m.inc === m.elevRate ? 'elev' : 'ware';
  const warn = k => bott === k && m.inc > 0 ? ' <span style="color:#fca5a5;font-weight:800">⚠ goulot</span>' : '';
  const rows = [];
  rows.push(`<div class="mn-row surface"><span class="mn-dep">📦 Surface : ${fmt(m.surf)}</span>${station('ware', m.ware, '🚚', '🏭 Entrepôt', `<small>Vend jusqu’à <b>${fmt(m.wareRate)}</b>/s${warn('ware')}</small>`, 'upWare')}</div>`);
  rows.push(`<div class="mn-row elev">${station('elev', m.elev, '🛗', '⛓️ Ascenseur', `<small>Remonte jusqu’à <b>${fmt(m.elevRate)}</b>/s${warn('elev')}</small>`, 'upElev')}</div>`);
  m.shafts.forEach((sf, i) => rows.push(`<div class="mn-row"><span class="mn-dep">📦 ${fmt(sf.dep)}</span>${station('s' + i, sf, '👷', `Puits ${i + 1}`, `<small>Produit <b>${fmt(sf.prod)}</b>/s · niveau suivant +${fmt(sf.next)}/s${i === 0 ? warn('prod') : ''}</small>`, 'upShaft', `data-i="${i}"`)}</div>`));
  if (m.newShaft) rows.push(`<div class="mn-row" style="opacity:.9;grid-template-columns:1fr auto"><div><b>🕳️ Creuser le puits ${m.shafts.length + 1}</b><small style="display:block;opacity:.8">Plus profond = beaucoup plus productif</small></div><button class="mn-up" data-newshaft ${S.cash < m.newShaft ? 'disabled' : ''}>⛏️ Creuser<small>${fmt(m.newShaft)} 💰</small></button></div>`);
  const prestOk = m.earned >= m.need;
  const side = `<div class="mn-box"><button class="mn-tap" data-tap>⛏️ Coup de pioche !</button><small style="display:block;margin-top:6px;opacity:.8">Chaque coup rapporte un quart de seconde de revenu de cette mine.</small></div>
    <div class="mn-box"><h3>${m.icon} ${esc(m.name)}</h3><div>Revenu : <b>${fmt(m.inc)}</b>/s</div><div>Bonus de prestige : <b>×${m.mul}</b></div><div style="margin-top:6px">Gains de cette mine : ${fmt(m.earned)} / ${fmt(m.need)}</div><div class="mn-bar"><b style="width:${Math.min(100, m.earned / m.need * 100)}%"></b></div>
      <button class="gk-btn ${prestOk ? 'primary' : ''}" data-prestige ${prestOk ? '' : 'disabled'} style="margin-top:8px;width:100%">⭐ Prestige : repartir de zéro avec ×${m.mul + 0.5} (+${10 + 5 * m.prestige} 💎)</button></div>
    <div class="mn-box"><h3>💎 Boutique de gemmes</h3><button class="gk-btn" data-gemspeed style="width:100%;margin-bottom:6px">⚡ Revenu ×2 pendant 1 h · 20 💎</button><button class="gk-btn" data-gemcash style="width:100%">💰 Encaisser 2 h de revenu · 30 💎</button></div>
    <div class="mn-box"><h3>🏆 Classement du salon</h3>${S.board.map((b, i) => `<div>${i + 1}. <b style="color:${b.color}">${esc(b.name)}</b> — ${fmt(b.total)} <small style="opacity:.7">(${fmt(b.inc)}/s)</small></div>`).join('')}</div>
    <div class="mn-box"><h3>🎖️ Succès (${S.ach.filter(a => a.done).length}/${S.ach.length})</h3>${S.ach.map(a => `<div style="opacity:${a.done ? 1 : 0.55}">${a.done ? '✅' : '⬜'} ${esc(a.name)} <small>+${a.gems} 💎</small></div>`).join('')}</div>`;
  let pop = '';
  if (S.offline) pop = `<div class="mn-pop"><div><h2 style="margin:0">⛏️ Bon retour, patron !</h2><p>Pendant votre absence (${dur(S.offline.secs)}), vos managers ont rapporté :</p><div class="mn-cash" style="font-size:40px">+${fmt(S.offline.cash)} 💰</div><p style="opacity:.8;font-size:13px">Seuls les postes avec un manager travaillent hors ligne (8 h maximum).</p><button class="gk-btn primary" data-seen>Récupérer</button></div></div>`;
  const html = `<div class="mn"><div class="mn-top"><span class="mn-cash">💰 ${fmt(S.cash)}</span><span class="mn-inc">+${fmt(S.totalInc)}/s</span><span class="mn-pill">💎 ${S.gems}</span>${S.speed ? `<span class="mn-pill" style="background:#16a34a">⚡ ×2 : ${dur(S.speed)}</span>` : ''}
    ${S.daily ? '<button class="gk-btn primary" data-daily>🎁 +10 💎 du jour</button>' : ''}${S.guest ? '<span class="mn-pill" style="background:#7f1d1d">⚠️ Invité : progression non sauvegardée</span>' : ''}
    <span style="margin-left:auto">Achat :</span><div class="mn-buy">${[1, 10, 50, 'max'].map(k => `<button class="gk-btn ${mode === k ? 'on' : ''}" data-mode="${k}">${k === 'max' ? 'Max' : '×' + k}</button>`).join('')}</div></div>
    <div class="mn-tabs">${S.mines.map(d => d.owned ? `<button class="gk-btn ${S.active === d.id ? 'on' : ''}" data-mine="${d.id}">${d.icon} ${esc(d.name)}${d.prestige ? ` ⭐${d.prestige}` : ''}</button>` : `<button class="gk-btn mn-lock" data-unlock="${d.id}" ${S.cash < d.unlock ? 'disabled' : ''}>🔒 ${d.icon} ${esc(d.name)} · ${fmt(d.unlock)} 💰</button>`).join('')}</div>
    <div class="mn-wrap"><div class="mn-col">${rows.join('')}</div><div class="mn-col">${side}</div></div>${pop}</div>`;
  if (html === lastHtml) return; lastHtml = html;
  const sc = root.querySelector('.mn')?.scrollTop || 0;
  root.innerHTML = html; root.querySelector('.mn').scrollTop = sc;
  const on = (sel, f) => root.querySelectorAll(sel).forEach(b => { b.onclick = e => f(b, e); });
  const n = mode;
  on('[data-mode]', b => { mode = b.dataset.mode === 'max' ? 'max' : +b.dataset.mode; draw(); });
  on('[data-mine]', b => { api.send({ type: 'select', mine: b.dataset.mine }); sfx.play('click'); });
  on('[data-unlock]', b => { if (confirm('Débloquer cette mine ?')) api.send({ type: 'unlockMine', mine: b.dataset.unlock }); });
  on('[data-up]', b => { const t = b.dataset.up; api.send({ type: t, i: b.dataset.i != null ? +b.dataset.i : undefined, n }); sfx.play('buy', 0.6); });
  on('[data-work]', b => { api.send({ type: 'work', k: b.dataset.work }); sfx.play('click'); });
  on('[data-hire]', b => { api.send({ type: 'hire', k: b.dataset.hire }); });
  on('[data-boost]', b => { api.send({ type: 'boost', k: b.dataset.boost }); });
  on('[data-newshaft]', () => { api.send({ type: 'newShaft' }); });
  on('[data-prestige]', () => { if (confirm('Prestige : cette mine repart du niveau 1 (managers compris) mais produira plus pour toujours. Continuer ?')) api.send({ type: 'prestige' }); });
  on('[data-tap]', (b, e) => { api.send({ type: 'tap' }); sfx.play('coin', 0.4); float(e.clientX - 20, e.clientY - 30, '+' + fmt(Math.max(1, S.mine.inc * 0.25))); });
  on('[data-gemspeed]', () => api.send({ type: 'gemSpeed' })); on('[data-gemcash]', () => api.send({ type: 'gemCash' }));
  on('[data-daily]', () => api.send({ type: 'daily' })); on('[data-seen]', () => { api.send({ type: 'seenOffline' }); sfx.play('win'); });
}

export default {
  mount(r, a) {
    api = a; lastHtml = ''; mode = 1;
    sh = shell(r, api, { title: 'Mine d’Or', icon: '⛏️' });
    root = document.createElement('div'); root.style.cssText = 'position:absolute;inset:0'; sh.main.appendChild(root);
  },
  update(s) {
    S = s; if (!s.mine) return;
    const m = s.mine;
    sh.bar.textContent = `${m.icon} ${m.name}`;
    draw();
  },
  event(e) {
    if (e.type === 'ach') { api.toast(`🎖️ Succès : ${e.name} (+${e.gems} 💎)`); sfx.play('win'); }
    if (e.type === 'up') sfx.play('level', 0.4);
    if (e.type === 'hired') { api.toast('👔 Manager embauché : ce poste tourne tout seul !'); sfx.play('good'); }
    if (e.type === 'boosted') sfx.play('magic');
    if (e.type === 'newMine') { api.toast(`🎉 Nouvelle mine : ${e.name}`); sfx.play('win'); }
    if (e.type === 'prestige') { api.toast(`⭐ Prestige ${e.n} ! +${e.gems} 💎`); sfx.play('win'); }
    if (e.type === 'cash') api.toast(`💰 +${fmt(e.n)}`);
    if (e.type === 'daily') { api.toast('🎁 +10 💎'); sfx.play('coin'); }
  },
  unmount() { S = null; root = null; },
};
