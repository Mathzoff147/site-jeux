// =====================================================================
//  MINE D'OR — jeu incrémental (navigateur)
// =====================================================================
import { shell, sfx, esc, css } from '../lib/kit.js';

css('mine-css', `
.mn { position:absolute; inset:0; overflow:auto; background:linear-gradient(#0c4a6e 0, #38bdf8 70px, #65a30d 72px, #3f2a14 120px, #1c1208 100%); color:#fef3c7; }
.mn-top { position:sticky; top:0; z-index:5; display:flex; flex-wrap:wrap; gap:8px; align-items:center; padding:10px 14px; background:rgba(28,18,8,.92); backdrop-filter:blur(6px); border-bottom:2px solid #a16207; }
.mn-cash { font-size:26px; font-weight:900; color:#fde047; text-shadow:0 2px 0 #713f12; } .mn-inc { color:#bef264; font-weight:700; }
.mn-pill { background:#ffffff14; border-radius:999px; padding:5px 12px; font-weight:700; font-size:14px; }
.mn-buy { display:flex; gap:3px; } .mn-buy button.on, .mn-tabs button.on, .mn-mtabs button.on { background:#ca8a04; color:#111; border-color:#fde047; }
.mn-tabs, .mn-mtabs { display:flex; gap:6px; flex-wrap:wrap; padding:8px 14px; background:rgba(28,18,8,.8); } .mn-tabs .gk-btn, .mn-mtabs .gk-btn { color:#fef3c7; }
.mn-wrap { display:grid; grid-template-columns:minmax(0,1fr) 290px; gap:14px; padding:10px 14px 30px; max-width:1280px; margin:0 auto; }
.mn-col { display:flex; flex-direction:column; gap:8px; }
.mn-row { display:grid; grid-template-columns:110px minmax(0,1fr) auto; gap:10px; align-items:center; background:linear-gradient(90deg,#44260f,#2a1708); border:2px solid #78350f; border-radius:14px; padding:8px 10px; box-shadow:inset 0 2px 10px #0006; position:relative; }
.mn-row.surface { background:linear-gradient(90deg,#365314,#1a2e05); border-color:#65a30d; } .mn-row.elev { background:linear-gradient(90deg,#334155,#1e293b); border-color:#64748b; }
.mn-ic { position:relative; height:64px; border-radius:10px; background:#00000055; overflow:hidden; display:grid; place-items:center; font-size:30px; }
.mn-ic .worker { position:absolute; bottom:6px; left:6px; font-size:26px; }
.mn-ic.on .worker { animation: mnwalk 2.4s ease-in-out infinite; } @keyframes mnwalk { 0%,100% { left:6px; transform:scaleX(1); } 45% { left:62px; transform:scaleX(1); } 50% { left:62px; transform:scaleX(-1); } 95% { left:6px; transform:scaleX(-1); } }
.mn-ic.fast .worker { animation-duration:.9s; }
.mn-ic .pick { position:absolute; right:4px; top:4px; font-size:16px; } .mn-ic.on .pick { animation: mnpick .5s infinite alternate; } @keyframes mnpick { to { transform:rotate(-40deg); } }
.mn-ic.lift .worker { left:36px; } .mn-ic.lift.on .worker { animation: mnlift 2s ease-in-out infinite; } @keyframes mnlift { 0%,100% { bottom:4px; } 50% { bottom:30px; } }
.mn-info b { font-size:16px; } .mn-info small { display:block; opacity:.85; font-size:12px; } .mn-bar { height:6px; border-radius:3px; background:#0007; margin-top:4px; overflow:hidden; } .mn-bar b { display:block; height:100%; background:linear-gradient(90deg,#facc15,#f97316); }
.mn-acts { display:flex; gap:5px; flex-wrap:wrap; justify-content:flex-end; align-items:center; }
.mn-up { background:linear-gradient(#facc15,#ca8a04); color:#1c1208; border:0; border-radius:10px; padding:7px 10px; font-weight:900; cursor:pointer; min-width:110px; } .mn-up:disabled { filter:grayscale(1) brightness(.7); cursor:default; } .mn-up small { display:block; font-weight:700; font-size:11px; }
.mn-mgr { border:0; border-radius:10px; padding:6px 10px; font-weight:800; cursor:pointer; background:#7c3aed; color:#fff; font-size:12px; } .mn-mgr.boost { background:#16a34a; } .mn-mgr:disabled { opacity:.5; }
.mn-mgrtag { display:inline-block; border-radius:999px; padding:0 8px; font-size:11px; font-weight:800; color:#111; margin-left:4px; }
.mn-work { border:0; border-radius:50%; width:44px; height:44px; font-size:20px; cursor:pointer; background:#f97316; color:#fff; animation: mnpulse 1s infinite; } .mn-work.busy { animation:none; background:#57534e; font-size:13px; font-weight:800; } @keyframes mnpulse { 50% { box-shadow:0 0 0 8px #f9731633; } }
.mn-dep { position:absolute; right:8px; top:-9px; background:#1c1208; border:1px solid #a16207; border-radius:999px; padding:0 8px; font-size:11px; font-weight:800; }
.mn-box { background:rgba(28,18,8,.88); border:2px solid #78350f; border-radius:14px; padding:12px; } .mn-box h3 { margin:0 0 8px; font-size:15px; color:#fde68a; }
.mn-tap { width:100%; padding:16px; font-size:20px; font-weight:900; border:0; border-radius:14px; cursor:pointer; background:radial-gradient(circle at 40% 30%, #fde047, #b45309); color:#1c1208; box-shadow:0 6px 0 #713f12; } .mn-tap:active { transform:translateY(4px); box-shadow:0 2px 0 #713f12; }
.mn-pop { position:absolute; inset:0; z-index:20; display:grid; place-items:center; background:#000a; } .mn-pop > div { background:#2a1708; border:3px solid #ca8a04; border-radius:18px; padding:24px; text-align:center; max-width:440px; }
.mn-float { position:fixed; pointer-events:none; font-weight:900; color:#fde047; text-shadow:0 2px 4px #000; animation: mnf 1s forwards; z-index:30; } @keyframes mnf { to { transform:translateY(-60px); opacity:0; } }
.mn-filon { position:absolute; z-index:15; font-size:46px; cursor:pointer; animation: mnfil 1s infinite alternate; filter:drop-shadow(0 0 14px #fde047); border:0; background:none; } @keyframes mnfil { to { transform:scale(1.2) rotate(10deg); } }
.mn-filon small { display:block; font-size:12px; font-weight:900; color:#fde047; text-shadow:0 1px 2px #000; }
.mn-rush { background:linear-gradient(90deg,#dc2626,#f97316); padding:6px 14px; text-align:center; font-weight:900; animation: mnpulse 1s infinite; }
.mn-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:10px; }
.mn-card { background:rgba(28,18,8,.9); border:2px solid #78350f; border-radius:14px; padding:12px; display:flex; flex-direction:column; gap:6px; } .mn-card .ic { font-size:34px; } .mn-card.off { opacity:.45; } .mn-card small { opacity:.85; }
.mn-pips { letter-spacing:2px; color:#fde047; }
@media (max-width:900px) { .mn-wrap { grid-template-columns:1fr; } .mn-row { grid-template-columns:70px minmax(0,1fr); } .mn-acts { grid-column:1/-1; justify-content:flex-start; } }
`);

const SUF = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'ag', 'ah', 'ai', 'aj'];
const fmt = x => { if (!isFinite(x)) return '∞'; if (x < 1000) return x < 10 && x % 1 ? x.toFixed(1) : Math.floor(x).toString(); let k = 0; while (x >= 1000 && k < SUF.length - 1) { x /= 1000; k++; } return (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : Math.floor(x)) + SUF[k]; };
const dur = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}` : s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : `${s} s`;

let api, S, sh, root, mode = 1, view = 'mine', lastHtml = '', board = null;
const costFor = o => mode === 1 ? o.cost : mode === 10 ? o.cost10 : mode === 50 ? o.cost50 : o.cost;
function float(x, y, txt) { const d = document.createElement('div'); d.className = 'mn-float'; d.textContent = txt; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1000); }

function station(k, st, icon, title, info, upType, upExtra = '') {
  const can = S.cash >= costFor(st), g = st.mgr;
  return `<div class="mn-ic ${st.working ? 'on' : ''} ${st.boost || S.rush ? 'fast' : ''} ${k === 'elev' ? 'lift' : ''}"><span class="worker">${icon}</span>${k.startsWith('s') ? '<span class="pick">⛏️</span>' : ''}</div>
    <div class="mn-info"><b>${title}</b> <span class="mn-pill" style="padding:1px 8px;font-size:12px">Niv. ${st.l}</span>${g ? `<span class="mn-mgrtag" style="background:${g.color}">👔 ${esc(g.name)} · ${g.rn} +${Math.round(g.bonus * 100)} %</span>` : ''}${st.boost ? ` <span style="color:#4ade80">⚡×${g?.boostX || 2} ${st.boost}s</span>` : ''}${info}<div class="mn-bar"><b style="width:${(st.l % 25) / 25 * 100}%"></b></div><small>Palier ×2 au niveau ${Math.ceil((st.l + 1) / 25) * 25}</small></div>
    <div class="mn-acts">
      ${g ? `<button class="mn-mgr boost" data-boost="${k}" ${st.cd ? 'disabled' : ''} title="Boost ×${g.boostX}">${st.cd ? `⏳ ${dur(st.cd)}` : `⚡ ×${g.boostX}`}</button><button class="mn-mgr" data-reroll="${k}" title="Recruter un autre manager (au moins Rare) pour 15 💎">🎲</button>` : `<button class="mn-work ${st.working ? 'busy' : ''}" data-work="${k}" title="Faire travailler ce poste (12 s)">${st.working ? st.workLeft : '▶'}</button><button class="mn-mgr" data-hire="${k}" ${S.cash < st.hire ? 'disabled' : ''} title="Recruter un manager (rareté au hasard)">👔 Manager<br><small>${fmt(st.hire)} 💰</small></button>`}
      <button class="mn-up" data-up="${upType}" ${upExtra} ${can || mode === 'max' ? '' : 'disabled'}>⬆️ ${mode === 'max' ? 'Max' : '×' + mode}<small>${mode === 'max' ? 'le plus possible' : fmt(costFor(st)) + ' 💰'}</small></button></div>`;
}
function pageMine() {
  const m = S.mine, bott = m.prod <= m.elevRate && m.prod <= m.wareRate ? 'prod' : m.elevRate <= m.wareRate ? 'elev' : 'ware';
  const warn = k => bott === k && m.inc > 0 ? ' <span style="color:#fca5a5;font-weight:800">⚠ goulot</span>' : '';
  const rows = [];
  rows.push(`<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="gk-btn" data-workall>▶ Tout faire travailler</button><button class="gk-btn" data-boostall>⚡ Tous les boosts</button></div>`);
  rows.push(`<div class="mn-row surface"><span class="mn-dep">📦 Surface : ${fmt(m.surf)}</span>${station('ware', m.ware, '🚚', '🏭 Entrepôt', `<small>Vend jusqu’à <b>${fmt(m.wareRate)}</b>/s${warn('ware')}</small>`, 'upWare')}</div>`);
  rows.push(`<div class="mn-row elev">${station('elev', m.elev, '🛗', '⛓️ Ascenseur', `<small>Remonte jusqu’à <b>${fmt(m.elevRate)}</b>/s${warn('elev')}</small>`, 'upElev')}</div>`);
  m.shafts.forEach((sf, i) => rows.push(`<div class="mn-row"><span class="mn-dep">📦 ${fmt(sf.dep)}</span>${station('s' + i, sf, '👷', `Puits ${i + 1}`, `<small>Produit <b>${fmt(sf.prod)}</b>/s · +${fmt(sf.next)}/s au niveau suivant${i === 0 ? warn('prod') : ''}</small>`, 'upShaft', `data-i="${i}"`)}</div>`));
  if (m.newShaft) rows.push(`<div class="mn-row" style="grid-template-columns:1fr auto"><div><b>🕳️ Creuser le puits ${m.shafts.length + 1}</b><small style="display:block;opacity:.8">Plus profond = beaucoup plus productif</small></div><button class="mn-up" data-newshaft ${S.cash < m.newShaft ? 'disabled' : ''}>⛏️ Creuser<small>${fmt(m.newShaft)} 💰</small></button></div>`);
  const prestOk = m.earned >= m.need;
  const side = `<div class="mn-box"><button class="mn-tap" data-tap>⛏️ Coup de pioche !</button></div>
    <div class="mn-box"><h3>${m.icon} ${esc(m.name)}</h3><div>Revenu : <b>${fmt(m.inc)}</b>/s</div><div>Bonus de prestige : <b>×${m.mul}</b> · revenu global ×${S.incomeMul.toFixed(2)}</div><div style="margin-top:6px">Gains de cette mine : ${fmt(m.earned)} / ${fmt(m.need)}</div><div class="mn-bar"><b style="width:${Math.min(100, m.earned / m.need * 100)}%"></b></div>
      <button class="gk-btn ${prestOk ? 'primary' : ''}" data-prestige ${prestOk ? '' : 'disabled'} style="margin-top:8px;width:100%">⭐ Prestige ×${m.mul + 0.5} · +${10 + 5 * m.prestige} 💎 +${m.nugPrestige} 🔶</button></div>
    <div class="mn-box"><h3>💎 Boutique de gemmes</h3><button class="gk-btn" data-gemspeed style="width:100%;margin-bottom:6px">⚡ Revenu ×2 pendant 1 h · 20 💎</button><button class="gk-btn" data-gemcash style="width:100%;margin-bottom:6px">💰 Encaisser 2 h de revenu · 30 💎</button><button class="gk-btn" data-gemnug style="width:100%">🔶 5 pépites · 25 💎</button></div>
    <div class="mn-box"><h3>👥 Dans ce salon</h3>${S.room.map((b, i) => `<div>${i + 1}. <b style="color:${b.color}">${esc(b.name)}</b> — ${fmt(b.total)} <small style="opacity:.7">(${fmt(b.inc)}/s)</small></div>`).join('')}</div>`;
  return `<div class="mn-wrap"><div class="mn-col">${rows.join('')}</div><div class="mn-col">${side}</div></div>`;
}
function pageLab() {
  return `<div style="padding:10px 14px;max-width:1280px;margin:0 auto"><div class="mn-box" style="margin-bottom:10px"><h3>🧪 Laboratoire — 🔶 ${S.nug} pépites</h3><small>Les pépites s’obtiennent par le prestige, les expéditions, les filons d’or et les missions. Les recherches sont permanentes.</small></div>
    <div class="mn-grid">${Object.entries(S.lab).map(([k, R]) => `<div class="mn-card"><div class="ic">${R.icon}</div><b>${esc(R.name)}</b><small>${esc(R.desc)}</small><div class="mn-pips">${'●'.repeat(Math.min(R.lvl, 25))}${'○'.repeat(Math.max(0, Math.min(R.max, 25) - R.lvl))}</div><small>Niveau ${R.lvl} / ${R.max}</small>
      ${R.cost != null ? `<button class="gk-btn ${S.nug >= R.cost ? 'primary' : ''}" data-research="${k}" ${S.nug >= R.cost ? '' : 'disabled'}>Rechercher · ${R.cost} 🔶</button>` : '<b style="color:#4ade80">✅ Maximum</b>'}</div>`).join('')}</div></div>`;
}
function pageExp() {
  const owned = S.mines.filter(x => x.owned).length, busy = S.exps.length;
  return `<div style="padding:10px 14px;max-width:1280px;margin:0 auto"><div class="mn-box" style="margin-bottom:10px"><h3>🧗 Expéditions (${busy}/${S.slots} équipes)</h3><small>Envoyez vos explorateurs dans les profondeurs : ils rapportent des pépites 🔶, des gemmes 💎 et parfois une relique.</small></div>
    ${S.exps.length ? `<div class="mn-grid" style="margin-bottom:10px">${S.exps.map(e => `<div class="mn-card"><div class="ic">${e.info.icon}</div><b>${esc(e.info.name)}</b>${e.done ? `<button class="gk-btn primary" data-expclaim="${e.start}">🎁 Ouvrir le butin</button>` : `<small>Retour dans ${dur(e.left)}</small><div class="mn-bar"><b style="width:${100 - e.left / (e.info.secs) * 100}%"></b></div><button class="gk-btn" data-exprush="${e.start}">⚡ Rappeler · ${Math.max(1, Math.ceil(e.left / 600))} 💎</button>`}</div>`).join('')}</div>` : ''}
    <div class="mn-grid">${S.expList.map(E => `<div class="mn-card ${owned < E.needMines ? 'off' : ''}"><div class="ic">${E.icon}</div><b>${esc(E.name)}</b><small>Durée : ${dur(E.secs)} · 🔶 ${E.nug[0]}–${E.nug[1]} · 💎 ${E.gems[0]}–${E.gems[1]} · relique ${Math.round(E.relic * 100)} %</small>${owned < E.needMines ? `<small>🔒 ${E.needMines} mines requises</small>` : `<button class="gk-btn primary" data-exp="${E.id}" ${busy >= S.slots ? 'disabled' : ''}>🧗 Envoyer</button>`}</div>`).join('')}</div>
    <div class="mn-box" style="margin:12px 0 10px"><h3>🏺 Reliques (${S.relics.filter(r => r.lvl).length}/${S.relics.length})</h3><small>Chaque relique trouvée en double monte d’un niveau (5 maximum).</small></div>
    <div class="mn-grid">${S.relics.map(r => `<div class="mn-card ${r.lvl ? '' : 'off'}" style="border-color:${{ c: '#a8a29e', r: '#60a5fa', e: '#c084fc', l: '#fb923c' }[r.r]}"><div class="ic">${r.lvl ? r.icon : '❔'}</div><b>${r.lvl ? esc(r.name) : '???'}</b><small>${esc(r.desc)}</small><div class="mn-pips">${'★'.repeat(r.lvl)}${'☆'.repeat(5 - r.lvl)}</div></div>`).join('')}</div></div>`;
}
function pageGoals() {
  return `<div class="mn-wrap"><div class="mn-col"><div class="mn-box"><h3>📜 Missions du jour</h3>${S.missions.map(q => `<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><div style="flex:1"><b>${esc(q.txt)}</b><div class="mn-bar"><b style="width:${q.prog / q.need * 100}%"></b></div><small>${Math.floor(q.prog)} / ${q.need} · ${q.rw.gems ? `+${q.rw.gems} 💎 ` : ''}${q.rw.nug ? `+${q.rw.nug} 🔶` : ''}</small></div>${q.claimed ? '✅' : q.done ? `<button class="gk-btn primary" data-mission="${q.k}">Récupérer</button>` : ''}</div>`).join('')}<small>Nouvelles missions chaque jour.</small></div>
    <div class="mn-box"><h3>🎖️ Succès (${S.ach.filter(a => a.done).length}/${S.ach.length})</h3><div class="mn-grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">${S.ach.map(a => `<div style="opacity:${a.done ? 1 : 0.5}">${a.done ? '✅' : '⬜'} ${esc(a.name)} <small>+${a.gems} 💎</small></div>`).join('')}</div></div></div>
    <div class="mn-col"><div class="mn-box"><h3>🌍 Classement de tout le site</h3>${board ? board.map((b, i) => `<div>${['🥇', '🥈', '🥉'][i] || i + 1 + '.'} <b>${esc(b.name)}</b> — ${fmt(b.total)} <small>(${b.mines} mines)</small></div>`).join('') || '<small>Personne pour le moment.</small>' : '<small>Chargement…</small>'}<button class="gk-btn" data-board style="margin-top:8px">🔄 Actualiser</button></div>
    <div class="mn-box"><h3>📊 Statistiques</h3><div>Total gagné : <b>${fmt(S.total)}</b></div><div>Revenu : ${fmt(S.totalInc)}/s</div><div>Gains hors ligne : ${S.offlineH} h max</div><div>Mines : ${S.mines.filter(x => x.owned).length} / ${S.mines.length}</div></div></div></div>`;
}
function draw() {
  if (!S || !S.mine || !root) return;
  const body = { mine: pageMine, lab: pageLab, exp: pageExp, goals: pageGoals }[view]();
  let pop = '';
  if (S.offline) pop = `<div class="mn-pop"><div><h2 style="margin:0">⛏️ Bon retour, patron !</h2><p>Pendant votre absence (${dur(S.offline.secs)}), vos managers ont rapporté :</p><div class="mn-cash" style="font-size:40px">+${fmt(S.offline.cash)} 💰</div><p style="opacity:.8;font-size:13px">Seuls les postes avec un manager travaillent hors ligne (${Math.round(S.offline.max / 3600)} h maximum, améliorable au laboratoire).</p><button class="gk-btn primary" data-seen>Récupérer</button></div></div>`;
  const filon = S.filon ? `<button class="mn-filon" data-filon style="left:${S.filon.x}%;top:${S.filon.y}%">${S.filon.rush ? '🌟' : '💰'}<small>${S.filon.rush ? 'RUÉE !' : 'Filon !'} ${S.filon.left}s</small></button>` : '';
  const html = `<div class="mn"><div class="mn-top"><span class="mn-cash">💰 ${fmt(S.cash)}</span><span class="mn-inc">+${fmt(S.totalInc)}/s</span><span class="mn-pill">💎 ${S.gems}</span><span class="mn-pill">🔶 ${S.nug}</span>${S.speed ? `<span class="mn-pill" style="background:#16a34a">⚡ ×2 : ${dur(S.speed)}</span>` : ''}
    ${S.daily ? '<button class="gk-btn primary" data-daily>🎁 Bonus du jour</button>' : ''}${S.guest ? '<span class="mn-pill" style="background:#7f1d1d">⚠️ Invité : non sauvegardé</span>' : ''}
    ${view === 'mine' ? `<span style="margin-left:auto">Achat :</span><div class="mn-buy">${[1, 10, 50, 'max'].map(k => `<button class="gk-btn ${mode === k ? 'on' : ''}" data-mode="${k}">${k === 'max' ? 'Max' : '×' + k}</button>`).join('')}</div>` : ''}</div>
    ${S.rush ? `<div class="mn-rush">🌟 RUÉE VERS L’OR : revenu ×3 pendant encore ${S.rush} s !</div>` : ''}
    <div class="mn-mtabs">${[['mine', '⛏️ Mine'], ['lab', '🧪 Laboratoire'], ['exp', `🧗 Expéditions${S.exps.some(e => e.done) ? ' 🎁' : ''}`], ['goals', `📜 Missions${S.missions.some(q => q.done && !q.claimed) ? ' 🎁' : ''}`]].map(([k, l]) => `<button class="gk-btn ${view === k ? 'on' : ''}" data-view="${k}">${l}</button>`).join('')}</div>
    ${view === 'mine' ? `<div class="mn-tabs">${S.mines.map(d => d.owned ? `<button class="gk-btn ${S.active === d.id ? 'on' : ''}" data-mine="${d.id}">${d.icon} ${esc(d.name)}${d.prestige ? ` ⭐${d.prestige}` : ''}</button>` : `<button class="gk-btn" data-unlock="${d.id}" ${S.cash < d.unlock ? 'disabled' : ''} style="opacity:.75">🔒 ${d.icon} ${esc(d.name)} · ${fmt(d.unlock)} 💰</button>`).join('')}</div>` : ''}
    ${body}${filon}${pop}</div>`;
  if (html === lastHtml) return; lastHtml = html;
  const sc = root.querySelector('.mn')?.scrollTop || 0;
  root.innerHTML = html; root.querySelector('.mn').scrollTop = sc;
  const on = (sel, f) => root.querySelectorAll(sel).forEach(b => { b.onclick = e => f(b, e); });
  const n = mode;
  on('[data-view]', b => { view = b.dataset.view; if (view === 'goals') api.send({ type: 'board' }); sfx.play('click'); draw(); });
  on('[data-mode]', b => { mode = b.dataset.mode === 'max' ? 'max' : +b.dataset.mode; draw(); });
  on('[data-mine]', b => { api.send({ type: 'select', mine: b.dataset.mine }); sfx.play('click'); });
  on('[data-unlock]', b => { if (confirm('Débloquer cette mine ?')) api.send({ type: 'unlockMine', mine: b.dataset.unlock }); });
  on('[data-up]', b => { api.send({ type: b.dataset.up, i: b.dataset.i != null ? +b.dataset.i : undefined, n }); sfx.play('buy', 0.6); });
  on('[data-work]', b => { api.send({ type: 'work', k: b.dataset.work }); sfx.play('click'); });
  on('[data-workall]', () => { api.send({ type: 'workAll' }); sfx.play('click'); }); on('[data-boostall]', () => api.send({ type: 'boostAll' }));
  on('[data-hire]', b => api.send({ type: 'hire', k: b.dataset.hire })); on('[data-boost]', b => api.send({ type: 'boost', k: b.dataset.boost }));
  on('[data-reroll]', b => { if (confirm('Recruter un nouveau manager (au moins Rare) pour 15 💎 ?')) api.send({ type: 'reroll', k: b.dataset.reroll }); });
  on('[data-newshaft]', () => api.send({ type: 'newShaft' }));
  on('[data-prestige]', () => { if (confirm('Prestige : cette mine repart du niveau 1 (managers compris) mais produira plus pour toujours, et vous gagnez des gemmes et des pépites. Continuer ?')) api.send({ type: 'prestige' }); });
  on('[data-tap]', (b, e) => { api.send({ type: 'tap' }); sfx.play('coin', 0.4); float(e.clientX - 20, e.clientY - 30, '⛏️'); });
  on('[data-gemspeed]', () => api.send({ type: 'gemSpeed' })); on('[data-gemcash]', () => api.send({ type: 'gemCash' })); on('[data-gemnug]', () => api.send({ type: 'gemNug' }));
  on('[data-daily]', () => api.send({ type: 'daily' })); on('[data-seen]', () => { api.send({ type: 'seenOffline' }); sfx.play('win'); });
  on('[data-filon]', (b, e) => { api.send({ type: 'filon' }); float(e.clientX - 20, e.clientY - 30, '✨'); });
  on('[data-research]', b => api.send({ type: 'research', k: b.dataset.research }));
  on('[data-exp]', b => api.send({ type: 'expedition', e: b.dataset.exp })); on('[data-expclaim]', b => api.send({ type: 'expClaim', start: +b.dataset.expclaim })); on('[data-exprush]', b => api.send({ type: 'expRush', start: +b.dataset.exprush }));
  on('[data-mission]', b => api.send({ type: 'claimMission', k: b.dataset.mission })); on('[data-board]', () => api.send({ type: 'board' }));
}

export default {
  mount(r, a) {
    api = a; lastHtml = ''; mode = 1; view = 'mine'; board = null;
    sh = shell(r, api, { title: 'Mine d’Or', icon: '⛏️' });
    root = document.createElement('div'); root.style.cssText = 'position:absolute;inset:0'; sh.main.appendChild(root);
  },
  update(s) { S = s; if (!s.mine) return; sh.bar.textContent = `${s.mine.icon} ${s.mine.name}`; draw(); },
  event(e) {
    const R = ['Commun', 'Rare', 'Épique', 'Légendaire'];
    if (e.type === 'ach') { api.toast(`🎖️ Succès : ${e.name} (+${e.gems} 💎)`); sfx.play('win'); }
    if (e.type === 'up') sfx.play('level', 0.4);
    if (e.type === 'hired') { api.toast(`👔 ${e.name}, manager ${R[e.r]}, rejoint votre équipe !`); sfx.play(e.r >= 2 ? 'win' : 'good'); }
    if (e.type === 'boosted') sfx.play('magic');
    if (e.type === 'newMine') { api.toast(`🎉 Nouvelle mine : ${e.name}`); sfx.play('win'); }
    if (e.type === 'prestige') { api.toast(`⭐ Prestige ${e.n} ! +${e.gems} 💎, +${e.nug} 🔶`); sfx.play('win'); }
    if (e.type === 'cash') api.toast(`💰 +${fmt(e.n)}`);
    if (e.type === 'daily') { api.toast('🎁 +10 💎, +2 🔶'); sfx.play('coin'); }
    if (e.type === 'filon') sfx.play('pop');
    if (e.type === 'filonGot') { api.toast(`💰 Filon d’or : +${fmt(e.cash)}${e.nug ? `, +${e.nug} 🔶` : ''}`); sfx.play('coin'); }
    if (e.type === 'rush') { api.toast('🌟 RUÉE VERS L’OR : revenu ×3 pendant 60 s !'); sfx.play('win'); }
    if (e.type === 'researched') { api.toast(`🧪 Recherche terminée : ${e.name}`); sfx.play('magic'); }
    if (e.type === 'expDone') { api.toast(`🧗 Vos explorateurs sont revenus de : ${e.name} !`); sfx.play('good'); }
    if (e.type === 'expLoot') { api.toast(`🎁 Butin : +${e.nug} 🔶, +${e.gems} 💎${e.relic ? ` · relique ${e.relic.icon} ${e.relic.name} (niv. ${e.relic.lvl})` : ''}`); sfx.play(e.relic ? 'win' : 'coin'); }
    if (e.type === 'mission') { api.toast(`📜 Mission réussie : ${e.txt}`); sfx.play('win'); }
    if (e.type === 'board') { board = e.list; lastHtml = ''; draw(); }
  },
  unmount() { S = null; root = null; },
};
