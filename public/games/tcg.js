// =====================================================================
//  ARCANES — jeu de cartes à collectionner (navigateur)
// =====================================================================
import { shell, sfx, esc, css } from '../lib/kit.js';

css('tcg-css', `
.tc { position:absolute; inset:0; overflow:auto; background:radial-gradient(circle at 50% 0%, #3b1d6e, #0c0718 70%); color:#f5f3ff; }
.tc-top { display:flex; gap:8px; flex-wrap:wrap; align-items:center; padding:10px 14px; position:sticky; top:0; z-index:5; background:rgba(12,7,24,.9); backdrop-filter:blur(6px); border-bottom:1px solid #ffffff14; }
.tc-top .res { background:#ffffff12; border-radius:999px; padding:5px 12px; font-weight:700; font-size:14px; }
.tc-tabs { display:flex; gap:6px; flex-wrap:wrap; padding:8px 14px; } .tc-tabs button.on { background:#7c3aed; border-color:#c4b5fd; }
.tc-page { padding:6px 16px 30px; max-width:1250px; margin:0 auto; }
.tc-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:12px; }
.card { position:relative; width:100%; aspect-ratio:5/7; border-radius:14px; padding:8px; background:linear-gradient(160deg,var(--fc) 0%, #1e1433 55%); border:3px solid var(--rc); box-shadow:0 8px 20px #0008; display:flex; flex-direction:column; gap:3px; cursor:pointer; user-select:none; transition:transform .12s; font-size:12px; overflow:hidden; }
.card:hover { transform:translateY(-4px); } .card.off { filter:grayscale(1) brightness(.45); } .card.sel { outline:3px solid #facc15; }
.card.gold { border-color:#fde047; box-shadow:0 0 18px #fde04799, 0 8px 20px #0008; } .card.gold::before { content:''; position:absolute; inset:0; background:linear-gradient(115deg, transparent 30%, #fff6 45%, transparent 60%); background-size:250% 100%; animation: tcshine 2.4s infinite linear; pointer-events:none; } @keyframes tcshine { from { background-position:150% 0; } to { background-position:-100% 0; } }
.card .cost { position:absolute; left:-2px; top:-2px; width:32px; height:32px; border-radius:50%; background:radial-gradient(circle at 35% 30%, #93c5fd, #1d4ed8); display:grid; place-items:center; font-weight:900; font-size:18px; border:2px solid #dbeafe; text-shadow:0 1px 2px #000; z-index:1; }
.card .art { font-size:44px; text-align:center; margin-top:16px; filter:drop-shadow(0 4px 6px #0009); }
.card .nm { font-weight:800; text-align:center; font-size:13px; line-height:1.1; min-height:28px; display:grid; place-items:center; }
.card .tx { flex:1; text-align:center; color:#e9d5ff; font-size:11px; line-height:1.25; background:#00000040; border-radius:8px; padding:4px; overflow:hidden; }
.card .st { position:absolute; bottom:4px; width:30px; height:30px; border-radius:50%; display:grid; place-items:center; font-weight:900; font-size:16px; text-shadow:0 1px 2px #000; }
.card .st.a { left:4px; background:radial-gradient(circle at 35% 30%, #fde68a, #b45309); } .card .st.h { right:4px; background:radial-gradient(circle at 35% 30%, #fca5a5, #b91c1c); }
.card .cnt { position:absolute; right:6px; top:6px; background:#000a; border-radius:999px; padding:1px 8px; font-weight:800; z-index:1; }
.card .gem { position:absolute; left:50%; bottom:6px; transform:translateX(-50%); width:12px; height:12px; border-radius:3px; rotate:45deg; background:var(--rc); }
.tc-filters { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px; align-items:center; } .tc-filters button.on { background:#7c3aed; } .tc-filters input { max-width:220px; padding:7px 10px; }
.tc-box { background:#ffffff0d; border:1px solid #ffffff1a; border-radius:16px; padding:14px; } .tc-box h3 { margin:0 0 8px; }
.tc-row2 { display:grid; gap:12px; grid-template-columns:repeat(auto-fit,minmax(270px,1fr)); margin-top:12px; }
.tc-decks { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:10px; }
.tc-deck { border-radius:14px; padding:12px; background:linear-gradient(135deg,var(--fc),#1e1433); cursor:pointer; border:2px solid transparent; } .tc-deck.on { border-color:#facc15; }
.tc-edit { display:grid; grid-template-columns:minmax(0,1fr) 280px; gap:14px; align-items:start; }
.tc-list { display:flex; flex-direction:column; gap:3px; max-height:60vh; overflow:auto; }
.tc-li { display:flex; gap:8px; align-items:center; padding:5px 8px; border-radius:8px; background:#ffffff10; cursor:pointer; border-left:4px solid var(--rc); } .tc-li b { width:22px; text-align:center; color:#93c5fd; } .tc-li span { flex:1; } .tc-li:hover { background:#ef444433; }
.tc-packs { display:flex; gap:14px; flex-wrap:wrap; justify-content:center; margin:20px 0; }
.tc-reveal { display:flex; gap:12px; justify-content:center; flex-wrap:wrap; } .tc-reveal .card { width:150px; animation: tcflip .5s backwards; } @keyframes tcflip { from { transform:rotateY(90deg) scale(.6); opacity:0; } }
.tc-new { position:absolute; top:44px; left:50%; transform:translateX(-50%); background:#facc15; color:#111; font-weight:900; border-radius:999px; padding:0 8px; font-size:11px; z-index:1; }
.tc-bar { height:8px; border-radius:4px; background:#0007; overflow:hidden; margin:4px 0; } .tc-bar b { display:block; height:100%; background:linear-gradient(90deg,#a855f7,#facc15); }
.tc-quest { display:flex; gap:10px; align-items:center; padding:8px; border-radius:10px; background:#ffffff0d; margin-bottom:6px; } .tc-quest div { flex:1; }
.tc-modal { position:fixed; inset:0; background:#000b; z-index:50; display:grid; place-items:center; padding:12px; } .tc-modal > div { background:#1e1433; border:2px solid #c4b5fd; border-radius:18px; padding:18px; max-width:720px; width:100%; max-height:92vh; overflow:auto; }
.tc-mcard { display:grid; grid-template-columns:200px 1fr; gap:16px; } .tc-mcard .card { width:200px; cursor:default; } .tc-mcard .card:hover { transform:none; }
.tc-mini { display:grid; grid-template-columns:repeat(auto-fill,minmax(110px,1fr)); gap:8px; max-height:44vh; overflow:auto; padding:4px; } .tc-mini .card { font-size:10px; } .tc-mini .card .art { font-size:30px; margin-top:12px; } .tc-mini .card .tx { display:none; }
.tc-trade { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.tc-chip { display:inline-flex; gap:4px; align-items:center; background:#ffffff14; border-radius:999px; padding:2px 10px; margin:2px; cursor:pointer; font-size:13px; }
/* plateau */
.tb { position:absolute; inset:0; display:grid; grid-template-rows:auto 1fr 1fr auto; background:radial-gradient(ellipse at 50% 50%, #5b3b1a 0%, #2a1a0c 65%, #120a05); overflow:hidden; }
.tb-row { display:flex; align-items:center; justify-content:center; gap:10px; padding:6px 210px 6px 10px; min-height:0; }
.tb-board { border-top:1px dashed #ffffff22; }
.tb-hero { display:flex; align-items:center; gap:12px; padding:8px 220px 8px 14px; }
.hero { position:relative; width:86px; height:86px; border-radius:50%; display:grid; place-items:center; font-size:44px; background:radial-gradient(circle at 40% 35%, var(--fc), #1e1433); border:4px solid #fde68a; cursor:pointer; flex:none; }
.hero .hp { position:absolute; right:-6px; bottom:-6px; background:radial-gradient(circle at 35% 30%, #fca5a5, #b91c1c); border-radius:50%; width:34px; height:34px; display:grid; place-items:center; font-weight:900; font-size:16px; border:2px solid #fff3; }
.hero .ar { position:absolute; left:-6px; bottom:-6px; background:#64748b; border-radius:8px; padding:2px 6px; font-weight:900; font-size:13px; }
.hero.tg, .mi.tg { box-shadow:0 0 0 4px #ef4444, 0 0 24px #ef4444; } .hero.frz, .mi.frz { filter:hue-rotate(160deg) saturate(2); }
.pinfo { font-size:13px; } .pinfo b { font-size:16px; } .mana { display:flex; gap:3px; margin-top:4px; } .mana i { width:14px; height:14px; border-radius:50%; background:#1e3a8a; border:1px solid #60a5fa; } .mana i.on { background:radial-gradient(circle at 35% 30%, #bfdbfe, #2563eb); }
.power { width:62px; height:62px; border-radius:50%; background:radial-gradient(circle at 35% 30%, #fde68a, #92400e); border:3px solid #fef3c7; display:grid; place-items:center; font-size:26px; cursor:pointer; position:relative; flex:none; } .power.used { filter:grayscale(1) brightness(.5); } .power small { position:absolute; top:-6px; left:-6px; background:#2563eb; border-radius:50%; width:22px; height:22px; display:grid; place-items:center; font-size:12px; font-weight:900; }
.mi { position:relative; width:84px; height:108px; border-radius:42px 42px 18px 18px; background:linear-gradient(160deg,var(--fc),#1e1433); border:3px solid #a8a29e; display:flex; flex-direction:column; align-items:center; justify-content:center; font-size:38px; cursor:pointer; transition:transform .15s; flex:none; }
.mi.can { border-color:#4ade80; box-shadow:0 0 16px #4ade80aa; } .mi.sel { transform:translateY(-10px); border-color:#facc15; box-shadow:0 0 20px #facc15; }
.mi.taunt { border-radius:12px; border-width:5px; border-color:#9ca3af; } .mi.shield::after { content:''; position:absolute; inset:-6px; border-radius:inherit; border:3px solid #fde68a; box-shadow:0 0 14px #fde68a; }
.mi.stealth { opacity:.55; filter:blur(.4px); } .mi.gold { border-color:#fde047; }
.mi .a, .mi .h { position:absolute; bottom:-8px; width:28px; height:28px; border-radius:50%; display:grid; place-items:center; font-size:15px; font-weight:900; } .mi .a { left:-6px; background:radial-gradient(circle at 35% 30%, #fde68a, #b45309); } .mi .h { right:-6px; background:radial-gradient(circle at 35% 30%, #fca5a5, #b91c1c); }
.mi .h.hurt { color:#fecaca; } .mi .k { position:absolute; top:-8px; font-size:13px; letter-spacing:-2px; } .mi .sleep { position:absolute; top:4px; right:2px; font-size:14px; }
.tb-hand { display:flex; justify-content:center; padding:0 220px 8px 10px; height:150px; align-items:flex-end; }
.tb-hand .card { width:108px; flex:none; margin:0 -8px; transition:transform .15s, margin .15s; } .tb-hand .card:hover { transform:translateY(-36px) scale(1.25); z-index:3; margin:0 14px; }
.tb-hand .card.ok { border-color:#4ade80; box-shadow:0 0 16px #4ade80aa; }
.tb-side { position:absolute; right:10px; top:10px; bottom:10px; width:200px; display:flex; flex-direction:column; gap:8px; }
.tb-log { flex:1; overflow:auto; background:#0008; border-radius:12px; padding:8px; font-size:12px; display:flex; flex-direction:column; gap:3px; }
.tb-end { font-size:18px; padding:14px; border-radius:14px; border:0; font-weight:900; cursor:pointer; background:linear-gradient(135deg,#facc15,#f97316); color:#111; } .tb-end:disabled { filter:grayscale(1); opacity:.6; }
.tb-timer { text-align:center; font-weight:800; }
.tb-msg { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); background:#0c0718ee; border:2px solid #c4b5fd; border-radius:18px; padding:22px; text-align:center; z-index:10; min-width:300px; }
.tb-msg .cards { display:flex; gap:10px; justify-content:center; margin:12px 0; } .tb-msg .card { width:120px; }
.tb-float { position:absolute; pointer-events:none; font-weight:900; font-size:30px; text-shadow:0 2px 6px #000; animation: tbf 1.1s forwards; z-index:20; } @keyframes tbf { to { transform:translateY(-50px); opacity:0; } }
.tb-hint { position:absolute; left:50%; top:46%; transform:translateX(-50%); background:#000a; padding:6px 14px; border-radius:999px; font-weight:700; pointer-events:none; z-index:6; }
@media (max-width:900px) { .tb-row, .tb-hero, .tb-hand { padding-right:10px; } .tb-side { position:static; width:auto; flex-direction:row; } .tb-log { display:none; } .tc-edit, .tc-mcard, .tc-trade { grid-template-columns:1fr; } .mi { width:62px; height:84px; font-size:28px; } }
`);

let api, ST, S, sh, root, tab = 'play', deckSel = 0, filt = { f: 'all', r: 'all', own: 'all', q: '' }, edit = null, sel = null, lastFx = 0, packReveal = null, mullSel = new Set(), lastHtml = '', modal = null, market = null, mkFilt = '', tradeDraft = null;
const C = id => ST.cards.find(c => c.id === id);
const FC = f => (ST.factions[f]?.color || '#57534e');
const own = id => (S.me.col[id] || 0) + (S.me.gold[id] || 0);
const maxC = c => (c.r === 'l' ? 1 : 2);
function cardText(c) { return [...(c.kw || []).map(k => `<b title="${esc(ST.kwHelp[k] || '')}">${ST.kw[k]}</b>`), c.text ? esc(c.text) : ''].filter(Boolean).join('. '); }
function cardHTML(c, o = {}) {
  return `<div class="card ${o.gold ? 'gold' : ''} ${o.cls || ''}" style="--fc:${FC(c.f)};--rc:${ST.rar[c.r].color}" ${o.attr || ''} title="${esc(c.name)}">
    <span class="cost">${c.cost}</span>${o.count != null ? `<span class="cnt">${o.count}</span>` : ''}${o.isNew ? '<span class="tc-new">NOUVEAU</span>' : ''}
    <div class="art">${c.icon}</div><div class="nm">${o.gold ? '✨ ' : ''}${esc(c.name)}</div><div class="tx">${cardText(c) || (c.type === 's' ? 'Sort' : '')}</div>
    ${c.type === 'm' ? `<span class="st a">${c.atk}</span><span class="st h">${c.hp}</span>` : ''}<span class="gem"></span></div>`;
}
const FACS = () => [...Object.entries(ST.factions).map(([k, f]) => [k, f.icon + ' ' + f.name]), ['neutre', '⚪ Neutres']];

// ---------------- Menu ----------------
function topBar(me) {
  return `<div class="tc-top"><span class="res">💎 ${me.eclats} éclats</span><span class="res">✨ ${me.dust} poussière</span><span class="res">🎁 ${me.packs} booster(s)</span><span class="res">${me.rank.icon} ${me.rank.name} · ${me.rating}</span><span class="res">📚 ${me.colP.uniq}/${me.colP.total}</span>${me.guest ? '<span class="res" style="background:#7f1d1d">⚠️ Invité : collection non sauvegardée</span>' : ''}</div>
    <div class="tc-tabs">${[['play', '⚔️ Jouer'], ['arena', '🏟️ Arène'], ['col', '📚 Collection'], ['decks', '🛠️ Decks'], ['shop', '🛒 Boutique'], ['trade', '🤝 Échanges'], ['market', '🏷️ Marché']].map(([k, l]) => `<button class="gk-btn ${tab === k ? 'on' : ''}" data-tab="${k}">${l}${k === 'shop' && me.packs ? ` (${me.packs})` : ''}${k === 'trade' && S.trades.some(t => !t.mine) ? ' 🔔' : ''}</button>`).join('')}</div>`;
}
function pagePlay(me) {
  const queue = me.status === 'queue';
  return `<div class="tc-box"><h3>Choisissez votre deck</h3><div class="tc-decks">${me.decks.map((d, i) => `<div class="tc-deck ${deckSel === i ? 'on' : ''}" style="--fc:${FC(d.f)}" data-deck="${i}"><div style="font-size:28px">${ST.factions[d.f].icon}</div><b>${esc(d.name)}</b><div style="font-size:12px;opacity:.8">${d.cards.length} cartes</div></div>`).join('')}</div></div>
    <div class="tc-row2">
      <div class="tc-box"><h3>🤖 Contre l’IA</h3><p style="opacity:.8;font-size:13px">Victoire : 20 / 35 / 55 éclats.</p>${[[1, '🌱 Apprenti'], [2, '🔮 Mage'], [3, '👑 Archimage']].map(([l, n]) => `<button class="gk-btn primary" data-ai="${l}" style="margin:3px">${n}</button>`).join('')}</div>
      <div class="tc-box"><h3>⚔️ Duel classé</h3><p style="opacity:.8;font-size:13px">Contre un joueur du salon : +50 éclats et cote. Rang : <b>${me.rank.icon} ${me.rank.name}</b> (${me.rating}, record ${me.peak}).</p>${queue ? '<p>⏳ En attente d’un adversaire…</p><button class="gk-btn" data-cancel>Annuler</button>' : '<button class="gk-btn primary" data-queue>Chercher un adversaire</button>'}
        <div style="margin-top:8px;font-size:13px">${ST.ranks.map(r => `<span style="opacity:${me.rating >= r[0] ? 1 : 0.4}">${r[2]} ${r[1]} ${r[0]}</span>`).join(' · ')}</div></div>
      <div class="tc-box"><h3>📜 Quêtes du jour</h3>${me.quests.map(q => `<div class="tc-quest"><div><b>${esc(q.txt)}</b><div class="tc-bar"><b style="width:${q.prog / q.need * 100}%"></b></div><small>${q.prog}/${q.need} · +${q.rw} éclats</small></div>${q.done ? '✅' : me.qReroll ? `<button class="gk-btn" data-reroll="${q.k}" title="Changer cette quête (1 fois par jour)">🔄</button>` : ''}</div>`).join('')}${me.daily ? '<p style="color:#facc15;font-size:13px">🎁 +100 éclats pour votre première victoire du jour !</p>' : ''}</div>
      <div class="tc-box"><h3>👥 Joueurs du salon</h3>${S.lobby.map(p => `<div>${p.status === 'match' ? '⚔️' : p.status === 'queue' ? '⏳' : '🟢'} <b style="color:${p.color}">${esc(p.name)}</b> <small style="opacity:.7">${p.rank.icon} ${p.rating}</small></div>`).join('')}<p style="font-size:13px;opacity:.8">Victoires : ${me.wins} en duel, ${me.aiWins} contre l’IA · défaites en duel : ${me.losses}</p></div></div>`;
}
function pageArena(me) {
  const A = me.arena, R = ST.arena;
  if (!A) return `<div class="tc-box" style="text-align:center"><h2 style="margin-top:0">🏟️ L’Arène</h2><p>Choisissez une faction, puis construisez un deck carte par carte (une parmi trois, 20 fois). Jouez jusqu’à <b>${R.wins} victoires</b> ou <b>${R.losses} défaites</b>. Les cartes tirées ne s’ajoutent pas à votre collection, mais les récompenses grimpent avec les victoires : éclats, boosters, poussière.</p>
    <p>Meilleur score : <b>${me.arenaBest} victoire(s)</b></p><button class="gk-btn primary" data-arenabuy style="padding:14px 22px;font-size:16px">🎟️ Entrer · ${me.tickets ? '1 ticket' : R.cost + ' éclats'}</button>
    <p style="opacity:.75;font-size:13px">Récompenses : 0 victoire = 40 éclats + 1 booster · 4 victoires = 180 éclats + 2 boosters · 7 victoires = 285 éclats + 3 boosters + 150 poussière</p></div>`;
  if (A.phase === 'faction') return `<div class="tc-box" style="text-align:center"><h2 style="margin-top:0">Choisissez votre faction</h2><div class="tc-packs">${A.fopts.map(f => `<button class="tc-deck" style="--fc:${FC(f)};min-width:160px" data-arenaf="${f}"><div style="font-size:40px">${ST.factions[f].icon}</div><b>${ST.factions[f].name}</b><div style="font-size:12px">${esc(ST.factions[f].power.desc)}</div></button>`).join('')}</div></div>`;
  const deckList = [...new Set(A.deck)].map(C).sort((a, b) => a.cost - b.cost).map(c => `<div class="tc-li" style="--rc:${ST.rar[c.r].color}"><b>${c.cost}</b><span>${c.icon} ${esc(c.name)}</span>×${A.deck.filter(x => x === c.id).length}</div>`).join('');
  if (A.phase === 'draft') return `<div class="tc-edit"><div class="tc-box" style="text-align:center"><h2 style="margin-top:0">Choix ${A.deck.length + 1} / ${ST.deckSize}</h2><div class="tc-reveal">${A.opts.map(id => cardHTML(C(id), { attr: `data-arenapick="${id}"` })).join('')}</div></div><div class="tc-box"><h3>${ST.factions[A.f].icon} Votre deck</h3><div class="tc-list">${deckList}</div></div></div>`;
  return `<div class="tc-edit"><div class="tc-box" style="text-align:center"><h2 style="margin-top:0">${ST.factions[A.f].icon} Arène : ${A.wins} victoire(s) · ${A.losses} défaite(s)</h2><div style="font-size:30px">${'🏆'.repeat(A.wins)}${'·'.repeat(Math.max(0, R.wins - A.wins))} ${'❌'.repeat(A.losses)}</div>
    ${A.phase === 'done' ? `<p>Arène terminée !</p><button class="gk-btn primary" data-arenaclaim style="padding:12px 20px">🎁 Récupérer les récompenses</button>` : `<button class="gk-btn primary" data-arenaplay style="padding:14px 22px;font-size:16px;margin:10px">⚔️ Combat suivant</button><br><button class="gk-btn" data-arenaretire>Abandonner l’arène (garder les récompenses actuelles)</button>`}</div>
    <div class="tc-box"><h3>Votre deck</h3><div class="tc-list">${deckList}</div></div></div>`;
}
function pageCol(me) {
  const n = s => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const list = ST.cards.filter(c => !c.token && (filt.f === 'all' || c.f === filt.f) && (filt.r === 'all' || c.r === filt.r) && (filt.own === 'all' || (filt.own === 'own' ? own(c.id) : filt.own === 'gold' ? me.gold[c.id] : !own(c.id))) && (!filt.q || n(c.name + ' ' + (c.text || '')).includes(n(filt.q)))).sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
  const P = me.colP;
  const rew = ST.colRew.map((r, i) => { const ok = P.uniq / P.total >= r.pct, got = me.colRew[i]; return `<div class="tc-quest"><div><b>${Math.round(r.pct * 100)} % — ${esc(r.name)}</b><small style="display:block">${r.rw.packs ? `+${r.rw.packs} booster(s) ` : ''}${r.rw.eclats ? `+${r.rw.eclats} éclats` : ''}</small></div>${got ? '✅' : ok ? `<button class="gk-btn primary" data-claim="${i}">Récupérer</button>` : '🔒'}</div>`; }).join('');
  const facs = Object.entries(P.fac).map(([f, F]) => `<div style="margin-bottom:6px"><b>${f === 'neutre' ? '⚪ Neutres' : ST.factions[f].icon + ' ' + ST.factions[f].name}</b> ${F.have}/${F.total}${F.golden ? ` · ✨${F.golden}` : ''}<div class="tc-bar"><b style="width:${F.have / F.total * 100}%"></b></div>${F.have >= F.total && f !== 'neutre' ? (me.colRew['f_' + f] ? '<small>✅ Bonus obtenu</small>' : `<button class="gk-btn primary" data-claim="f_${f}">+300 éclats</button>`) : ''}</div>`).join('');
  return `<div class="tc-row2" style="margin-top:0;margin-bottom:12px"><div class="tc-box"><h3>📚 Album : ${P.uniq} / ${P.total} cartes (${Math.round(P.uniq / P.total * 100)} %) · ✨ ${P.goldenUniq} dorées</h3>${facs}</div><div class="tc-box"><h3>🏆 Récompenses de collection</h3>${rew}</div></div>
    <div class="tc-filters">${[['all', 'Toutes'], ...FACS()].map(([k, l]) => `<button class="gk-btn ${filt.f === k ? 'on' : ''}" data-ff="${k}">${l}</button>`).join('')}</div>
    <div class="tc-filters">${[['all', 'Toutes raretés'], ...Object.entries(ST.rar).map(([k, r]) => [k, r.name])].map(([k, l]) => `<button class="gk-btn ${filt.r === k ? 'on' : ''}" data-fr="${k}">${l}</button>`).join('')}
      ${[['all', 'Toutes'], ['own', 'Possédées'], ['miss', 'Manquantes'], ['gold', '✨ Dorées']].map(([k, l]) => `<button class="gk-btn ${filt.own === k ? 'on' : ''}" data-fo="${k}">${l}</button>`).join('')}
      <input id="cq" placeholder="🔎 Rechercher…" value="${esc(filt.q)}"><button class="gk-btn" data-dustall>✨ Désenchanter les doublons</button></div>
    <div class="tc-grid">${list.map(c => cardHTML(c, { cls: own(c.id) ? '' : 'off', gold: !!me.gold[c.id], count: `${me.col[c.id] || 0}${me.gold[c.id] ? ` +✨${me.gold[c.id]}` : ''}`, attr: `data-card="${c.id}"` })).join('')}</div>`;
}
function pageDecks(me) {
  if (!edit) return `<div class="tc-decks">${me.decks.map((d, i) => `<div class="tc-deck" style="--fc:${FC(d.f)}"><div style="font-size:28px">${ST.factions[d.f].icon}</div><b>${esc(d.name)}</b><div style="font-size:12px">${d.cards.length} cartes</div><div style="margin-top:8px;display:flex;gap:4px"><button class="gk-btn" data-edit="${i}">✏️ Modifier</button>${me.decks.length > 1 ? `<button class="gk-btn" data-del="${i}">🗑️</button>` : ''}</div></div>`).join('')}</div>
    <div class="tc-box" style="margin-top:14px"><b>➕ Nouveau deck :</b> ${Object.entries(ST.factions).map(([k, f]) => `<button class="gk-btn" data-new="${k}" style="margin:3px">${f.icon} ${f.name}</button>`).join('')}</div>`;
  const cnt = id => edit.cards.filter(x => x === id).length;
  const pool = ST.cards.filter(c => !c.token && (c.f === edit.f || c.f === 'neutre') && own(c.id)).sort((a, b) => (b.f === edit.f) - (a.f === edit.f) || a.cost - b.cost);
  const grouped = [...new Set(edit.cards)].map(C).sort((a, b) => a.cost - b.cost);
  const curve = Array.from({ length: 8 }, (_, k) => edit.cards.filter(x => Math.min(7, C(x).cost) === k).length);
  return `<div class="tc-edit"><div><div class="tc-filters"><input id="dname" value="${esc(edit.name)}" maxlength="30"><span>${ST.factions[edit.f].icon} ${ST.factions[edit.f].name} + neutres · cliquez pour ajouter</span></div>
    <div class="tc-grid">${pool.map(c => { const n = cnt(c.id), max = Math.min(maxC(c), own(c.id)); return cardHTML(c, { cls: n >= max ? 'off' : '', gold: !!S.me.gold[c.id], count: `${n}/${max}`, attr: `data-add="${c.id}"` }); }).join('')}</div></div>
    <div class="tc-box" style="position:sticky;top:70px"><h3>${edit.cards.length} / ${ST.deckSize} cartes</h3>
    <div style="display:flex;align-items:flex-end;gap:3px;height:50px;margin-bottom:8px">${curve.map((n, k) => `<div style="flex:1;text-align:center;font-size:10px"><div style="background:#7c3aed;height:${n * 8}px;border-radius:3px"></div>${k === 7 ? '7+' : k}</div>`).join('')}</div>
    <div class="tc-list">${grouped.map(c => `<div class="tc-li" style="--rc:${ST.rar[c.r].color}" data-rem="${c.id}"><b>${c.cost}</b><span>${c.icon} ${esc(c.name)}</span>×${cnt(c.id)}</div>`).join('') || '<p style="opacity:.7">Deck vide</p>'}</div>
    <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"><button class="gk-btn primary" data-savedeck ${edit.cards.length !== ST.deckSize ? 'disabled' : ''}>💾 Enregistrer</button><button class="gk-btn" data-auto>🪄 Compléter</button><button class="gk-btn" data-clear>Vider</button><button class="gk-btn" data-back>Annuler</button></div></div></div>`;
}
function pageShop(me) {
  return `<div class="tc-box" style="text-align:center"><h2 style="margin-top:0">🛒 Boutique de boosters</h2><p style="opacity:.8">5 cartes par booster dont au moins une rare. Rare 25 % · Épique 9 % · Légendaire 3 % · ✨ Dorée 5 %.</p>
    <div class="tc-packs"><button class="gk-btn primary" data-buy="1" style="padding:16px 22px">🎁 1 booster · 100 éclats</button><button class="gk-btn primary" data-buy="5" style="padding:16px 22px">🎁×5 · 450 éclats</button>
    <button class="gk-btn" data-open ${me.packs ? '' : 'disabled'} style="padding:16px 22px;background:linear-gradient(135deg,#facc15,#f97316);color:#111;font-weight:900">✨ Ouvrir un booster (${me.packs})</button></div>
    ${packReveal ? `<div class="tc-reveal">${packReveal.map((x, i) => cardHTML(C(x.id), { isNew: x.isNew, gold: x.golden, attr: `style="animation-delay:${i * 0.25}s"` })).join('')}</div><p>${packReveal.some(x => x.dust) ? `✨ Exemplaires en trop transformés en poussière : +${packReveal.reduce((a, x) => a + (x.dust || 0), 0)}` : ''}</p>` : ''}
    <p style="opacity:.7;font-size:13px">Boosters ouverts : ${me.opened}. Gagnez des éclats en jouant, avec les quêtes du jour, l’arène, la collection et le marché.</p></div>`;
}
function pageTrade(me) {
  const inc = S.trades.filter(t => !t.mine), out = S.trades.filter(t => t.mine);
  const items = (l, e) => (l.map(x => `<span class="tc-chip">${C(x.id).icon} ${esc(C(x.id).name)}${x.golden ? ' ✨' : ''}</span>`).join('') || '') + (e ? `<span class="tc-chip">💎 ${e} éclats</span>` : '') || '<i>rien</i>';
  let html = `<div class="tc-row2" style="margin-top:0">${inc.length ? `<div class="tc-box"><h3>📥 Propositions reçues</h3>${inc.map(t => `<div class="tc-quest"><div><b>${esc(t.fromName)}</b> vous donne : ${items(t.give, t.giveE)}<br>contre : ${items(t.get, t.getE)}</div><button class="gk-btn primary" data-tok="${t.id}">✔ Accepter</button><button class="gk-btn" data-tno="${t.id}">✖</button></div>`).join('')}</div>` : ''}
    ${out.length ? `<div class="tc-box"><h3>📤 Vos propositions</h3>${out.map(t => `<div class="tc-quest"><div>À <b>${esc(t.toName)}</b> : ${items(t.give, t.giveE)} ⇄ ${items(t.get, t.getE)}</div><button class="gk-btn" data-tcancel="${t.id}">Annuler</button></div>`).join('')}</div>` : ''}</div>`;
  const others = S.lobby.filter(p => p.id !== api.myId);
  html += `<div class="tc-box" style="margin-top:12px"><h3>🤝 Proposer un échange</h3>${me.guest ? '<p>Créez un compte pour échanger.</p>' : !others.length ? '<p>Personne d’autre dans le salon : invitez un ami pour échanger des cartes !</p>' : `<p>Avec : ${others.map(p => `<button class="gk-btn ${S.their?.id === p.id ? 'on' : ''}" data-tw="${p.id}" style="margin:2px">${esc(p.name)}</button>`).join('')}</p>`}`;
  if (S.their && tradeDraft) {
    const pick = (list, key) => `<div class="tc-mini">${list.map(x => { const c = C(x.id), chosen = tradeDraft[key].filter(y => y.id === x.id && !!y.golden === x.golden).length; return cardHTML(c, { gold: x.golden, count: `${chosen}/${x.n}`, cls: chosen ? 'sel' : '', attr: `data-tp="${key}|${x.id}|${x.golden ? 1 : 0}|${x.n}"` }); }).join('') || '<p>Aucune carte échangeable (les cartes utilisées dans un deck sont protégées).</p>'}</div>`;
    html += `<div class="tc-trade"><div><h4>Vous donnez (${tradeDraft.give.length})</h4>${pick(S.myTradable || [], 'give')}<label>+ éclats : <input type="number" min="0" id="tge" value="${tradeDraft.giveE}" style="width:100px"></label></div>
      <div><h4>Vous recevez de ${esc(S.their.name)} (${tradeDraft.get.length})</h4>${pick(S.their.cards, 'get')}<label>+ éclats : <input type="number" min="0" id="tgt" value="${tradeDraft.getE}" style="width:100px"></label></div></div>
      <p>Résumé : ${items(tradeDraft.give, tradeDraft.giveE)} ⇄ ${items(tradeDraft.get, tradeDraft.getE)}</p><button class="gk-btn primary" data-tsend>📨 Envoyer la proposition</button> <button class="gk-btn" data-treset>Vider</button>`;
  }
  return html + '</div>';
}
function pageMarket(me) {
  if (!market) return '<div class="tc-box">Chargement du marché…</div>';
  const n = s => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const list = market.list.filter(l => !l.mine && (!mkFilt || n(C(l.card).name).includes(n(mkFilt))));
  const mine = market.list.filter(l => l.mine);
  return `<div class="tc-box"><h3>🏷️ Marché des Arcanes</h3><p style="opacity:.8;font-size:13px">Commun à tout le site. Le vendeur reçoit 90 % du prix (même s’il n’est pas connecté). Mettez une carte en vente depuis la <b>Collection</b> (cliquez sur une carte). Les annonces durent 72 h.</p>
    <div class="tc-filters"><input id="mkq" placeholder="🔎 Chercher une carte…" value="${esc(mkFilt)}"><button class="gk-btn" data-mkrefresh>🔄 Actualiser</button></div>
    <div class="tc-grid">${list.map(l => { const c = C(l.card); return `<div>${cardHTML(c, { gold: l.golden, count: own(c.id) ? `vous : ${own(c.id)}` : 'nouvelle !' })}<div style="text-align:center;margin-top:4px"><small>par ${esc(l.seller)} · ${l.left} h</small><br><button class="gk-btn ${me.eclats >= l.price ? 'primary' : ''}" data-mkbuy="${l.lid}">Acheter ${l.price} 💎</button></div></div>`; }).join('') || '<p style="grid-column:1/-1">Aucune carte en vente pour le moment.</p>'}</div></div>
    <div class="tc-box" style="margin-top:12px"><h3>📋 Mes ventes (${mine.length}/12)</h3><div class="tc-grid">${mine.map(l => `<div>${cardHTML(C(l.card), { gold: l.golden })}<div style="text-align:center"><small>${l.price} 💎 · ${l.left} h</small><br><button class="gk-btn" data-mkcancel="${l.lid}">Retirer</button></div></div>`).join('') || '<p>Rien en vente.</p>'}</div></div>`;
}
function modalHTML(me) {
  if (!modal) return '';
  const c = C(modal.id), r = ST.rar[c.r], n = me.col[c.id] || 0, g = me.gold[c.id] || 0, full = n + g >= maxC(c);
  return `<div class="tc-modal" data-mclose><div><div class="tc-mcard">${cardHTML(c, { gold: g > 0 && !n })}<div><h2 style="margin:0">${c.icon} ${esc(c.name)}</h2><p>${r.name} · ${c.f === 'neutre' ? 'Neutre' : ST.factions[c.f].icon + ' ' + ST.factions[c.f].name} · ${c.type === 'm' ? `Serviteur ${c.atk}/${c.hp}` : 'Sort'}</p>
    ${(c.kw || []).map(k => `<p style="font-size:13px"><b>${ST.kw[k]}</b> : ${esc(ST.kwHelp[k])}</p>`).join('')}
    <p>Vous avez : <b>${n}</b> normale(s), <b>${g}</b> dorée(s) ✨</p>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="gk-btn primary" data-craft="0" ${full || me.dust < r.craft ? 'disabled' : ''}>🔨 Fabriquer · ${r.craft} ✨</button><button class="gk-btn" data-craft="1" ${full || me.dust < r.craft * 4 ? 'disabled' : ''}>🔨 Version dorée · ${r.craft * 4} ✨</button></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button class="gk-btn" data-dis="0" ${n ? '' : 'disabled'}>💨 Désenchanter · +${r.dust}</button><button class="gk-btn" data-dis="1" ${g ? '' : 'disabled'}>💨 Dorée · +${r.dust * 4}</button></div>
    ${me.guest ? '' : `<div style="margin-top:10px" class="tc-box"><b>🏷️ Vendre sur le marché</b><div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><input type="number" id="mprice" min="5" value="${{ c: 30, r: 90, e: 350, l: 1400 }[c.r] * (g && !n ? 4 : 1)}" style="width:110px"><button class="gk-btn" data-sell="0" ${n ? '' : 'disabled'}>Vendre la normale</button><button class="gk-btn" data-sell="1" ${g ? '' : 'disabled'}>Vendre la dorée</button></div></div>`}
    <div style="text-align:right;margin-top:10px"><button class="gk-btn" data-mx>Fermer</button></div></div></div></div></div>`;
}
function renderMenu() {
  const me = S.me;
  const body = { play: pagePlay, arena: pageArena, col: pageCol, decks: pageDecks, shop: pageShop, trade: pageTrade, market: pageMarket }[tab](me);
  const html = `<div class="tc">${topBar(me)}<div class="tc-page">${body}</div>${modalHTML(me)}</div>`;
  if (html === lastHtml) return; lastHtml = html;
  const sc = root.querySelector('.tc')?.scrollTop || 0, focus = document.activeElement?.id, caret = document.activeElement?.selectionStart;
  root.innerHTML = html; root.querySelector('.tc').scrollTop = sc;
  if (focus && root.querySelector('#' + focus)) { const el = root.querySelector('#' + focus); el.focus(); try { el.setSelectionRange(caret, caret); } catch { } }
  bindMenu(me);
}
function bindMenu(me) {
  const on = (s2, f) => root.querySelectorAll(s2).forEach(b => { b.onclick = e => { e.stopPropagation(); f(b, e); }; });
  const send = (x, snd) => { api.send(x); if (snd) sfx.play(snd); };
  root.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
  on('[data-tab]', b => { tab = b.dataset.tab; edit = null; packReveal = null; modal = null; if (tab === 'market') send({ type: 'mOpen' }); if (tab !== 'trade') { tradeDraft = null; } sfx.play('click'); lastHtml = ''; renderMenu(); });
  on('[data-deck]', b => { deckSel = +b.dataset.deck; renderMenu(); });
  on('[data-ai]', b => send({ type: 'ai', deck: deckSel, level: +b.dataset.ai }, 'deal'));
  on('[data-queue]', () => send({ type: 'queue', deck: deckSel })); on('[data-cancel]', () => send({ type: 'cancel' }));
  on('[data-reroll]', b => send({ type: 'reroll', k: b.dataset.reroll }));
  // arène
  on('[data-arenabuy]', () => send({ type: 'arenaBuy' }, 'coin')); on('[data-arenaf]', b => send({ type: 'arenaFaction', f: b.dataset.arenaf }, 'click'));
  on('[data-arenapick]', b => send({ type: 'arenaPick', id: b.dataset.arenapick }, 'card')); on('[data-arenaplay]', () => send({ type: 'arenaPlay' }, 'deal'));
  on('[data-arenaclaim]', () => send({ type: 'arenaClaim' }, 'win')); on('[data-arenaretire]', () => { if (confirm('Terminer l’arène maintenant ?')) send({ type: 'arenaRetire' }); });
  // collection
  on('[data-ff]', b => { filt.f = b.dataset.ff; renderMenu(); }); on('[data-fr]', b => { filt.r = b.dataset.fr; renderMenu(); }); on('[data-fo]', b => { filt.own = b.dataset.fo; renderMenu(); });
  const cq = root.querySelector('#cq'); if (cq) cq.oninput = () => { filt.q = cq.value; renderMenu(); };
  on('[data-dustall]', () => { if (confirm('Désenchanter tous les exemplaires au-delà du maximum ?')) send({ type: 'dustExtras' }, 'magic'); });
  on('[data-claim]', b => send({ type: 'claimCol', k: b.dataset.claim }, 'win'));
  on('[data-card]', b => { modal = { id: b.dataset.card }; lastHtml = ''; renderMenu(); });
  root.querySelectorAll('[data-mclose]').forEach(b => { b.onclick = e => { if (e.target === b) { modal = null; lastHtml = ''; renderMenu(); } }; });
  on('[data-mx]', () => { modal = null; lastHtml = ''; renderMenu(); });
  on('[data-craft]', b => send({ type: 'craft', id: modal.id, golden: b.dataset.craft === '1' }));
  on('[data-dis]', b => send({ type: 'disenchant', id: modal.id, golden: b.dataset.dis === '1' }, 'magic'));
  on('[data-sell]', b => { send({ type: 'mSell', id: modal.id, golden: b.dataset.sell === '1', price: +root.querySelector('#mprice').value }); modal = null; });
  // decks
  on('[data-edit]', b => { const d = me.decks[+b.dataset.edit]; edit = { i: +b.dataset.edit, name: d.name, f: d.f, cards: d.cards.slice() }; renderMenu(); });
  on('[data-del]', b => { if (confirm('Supprimer ce deck ?')) send({ type: 'deleteDeck', i: +b.dataset.del }); });
  on('[data-new]', b => { edit = { i: -1, name: `Deck ${ST.factions[b.dataset.new].name}`, f: b.dataset.new, cards: [] }; renderMenu(); });
  on('[data-add]', b => { const c = C(b.dataset.add), n = edit.cards.filter(x => x === c.id).length; if (edit.cards.length >= ST.deckSize) return api.toast('Le deck est complet (20 cartes)'); if (n >= Math.min(maxC(c), own(c.id))) return; edit.cards.push(c.id); sfx.play('card'); renderMenu(); });
  on('[data-rem]', b => { const i = edit.cards.indexOf(b.dataset.rem); if (i >= 0) edit.cards.splice(i, 1); renderMenu(); });
  on('[data-auto]', () => { const pool = ST.cards.filter(c => !c.token && (c.f === edit.f || c.f === 'neutre') && own(c.id)).sort((a, b) => (b.f === edit.f) - (a.f === edit.f) || a.cost - b.cost); for (const c of pool) while (edit.cards.length < ST.deckSize && edit.cards.filter(x => x === c.id).length < Math.min(maxC(c), own(c.id))) edit.cards.push(c.id); renderMenu(); });
  on('[data-clear]', () => { edit.cards = []; renderMenu(); }); on('[data-back]', () => { edit = null; renderMenu(); });
  on('[data-savedeck]', () => send({ type: 'saveDeck', i: edit.i >= 0 ? edit.i : undefined, name: root.querySelector('#dname').value, f: edit.f, cards: edit.cards }));
  root.querySelector('#dname')?.addEventListener('input', e => { edit.name = e.target.value; });
  // boutique
  on('[data-buy]', b => send({ type: 'buyPack', n: +b.dataset.buy }, 'coin')); on('[data-open]', () => send({ type: 'openPack' }));
  // échanges
  on('[data-tw]', b => { send({ type: 'tradeWith', id: b.dataset.tw }); tradeDraft = { give: [], get: [], giveE: 0, getE: 0 }; });
  on('[data-tp]', b => { const [key, id, g, max] = b.dataset.tp.split('|'), golden = g === '1', L2 = tradeDraft[key], cur = L2.filter(y => y.id === id && !!y.golden === golden).length; if (cur < +max) L2.push({ id, golden }); else tradeDraft[key] = L2.filter(y => !(y.id === id && !!y.golden === golden)); renderMenu(); });
  const ge = root.querySelector('#tge'), gt = root.querySelector('#tgt'); if (ge) ge.onchange = () => { tradeDraft.giveE = Math.max(0, +ge.value || 0); renderMenu(); }; if (gt) gt.onchange = () => { tradeDraft.getE = Math.max(0, +gt.value || 0); renderMenu(); };
  on('[data-tsend]', () => send({ type: 'tradePropose', to: S.their.id, give: tradeDraft.give, get: tradeDraft.get, giveE: tradeDraft.giveE, getE: tradeDraft.getE }, 'pop'));
  on('[data-treset]', () => { tradeDraft = { give: [], get: [], giveE: 0, getE: 0 }; renderMenu(); });
  on('[data-tok]', b => send({ type: 'tradeAnswer', id: +b.dataset.tok, ok: true }, 'win')); on('[data-tno]', b => send({ type: 'tradeAnswer', id: +b.dataset.tno, ok: false }));
  on('[data-tcancel]', b => send({ type: 'tradeCancel', id: +b.dataset.tcancel }));
  // marché
  const mq = root.querySelector('#mkq'); if (mq) mq.oninput = () => { mkFilt = mq.value; renderMenu(); };
  on('[data-mkrefresh]', () => send({ type: 'mOpen' })); on('[data-mkbuy]', b => send({ type: 'mBuy', lid: +b.dataset.mkbuy }, 'coin')); on('[data-mkcancel]', b => send({ type: 'mCancel', lid: +b.dataset.mkcancel }));
}

// ---------------- Duel ----------------
function needsTarget(c, m) {
  if (!c.target) return false;
  const me = m.p[m.me], foe = m.p[1 - m.me], fb = foe.board.filter(x => !x.kw?.stealth);
  if (c.type === 's') return true;
  if (c.target === 'enemyMinion') return fb.length > 0;
  if (c.target === 'friendlyMinion') return me.board.length > 0;
  if (c.target === 'minion') return me.board.length + fb.length > 0;
  return true;
}
function heroHTML(p, i, m) { const fx = ST.factions[p.faction]; return `<div class="hero ${p.hero.frozen ? 'frz' : ''} ${sel && i !== m.me ? 'tg' : ''}" style="--fc:${fx.color}" data-hero="h${i}">${fx.icon}<span class="hp">${p.hero.hp}</span>${p.hero.armor ? `<span class="ar">🛡${p.hero.armor}</span>` : ''}</div>`; }
function miHTML(mi, mine) {
  const c = C(mi.id), k = mi.kw || {};
  const tgt = sel && !(k.stealth && !mine) && ((sel.type === 'attack' && !mine) || (sel.type !== 'attack' && targetOk(sel.target, mine, true)));
  const icons = (k.poison ? '☠️' : '') + (k.lifesteal ? '🩸' : '') + (k.windfury ? '🌀' : '') + (k.reborn ? '♻️' : '') + (mi.sp ? '✨' : '') + (mi.silenced ? '🔇' : '');
  return `<div class="mi ${mi.can ? 'can' : ''} ${sel?.from === mi.uid ? 'sel' : ''} ${k.taunt ? 'taunt' : ''} ${k.shield ? 'shield' : ''} ${k.stealth ? 'stealth' : ''} ${mi.g ? 'gold' : ''} ${mi.frozen ? 'frz' : ''} ${tgt ? 'tg' : ''}" style="--fc:${FC(c.f)}" data-mi="${mi.uid}" data-mine="${mine ? 1 : 0}" title="${esc(c.name)} — ${esc(cardText(c).replace(/<[^>]+>/g, ''))}">
    ${c.icon}<span class="a">${mi.atk}</span><span class="h ${mi.hp < mi.maxHp ? 'hurt' : ''}">${mi.hp}</span>${icons ? `<span class="k">${icons}</span>` : ''}${mi.sick && !k.charge && mine ? '<span class="sleep">💤</span>' : ''}${mi.frozen ? '<span class="sleep">🧊</span>' : ''}</div>`;
}
function targetOk(kind, mine, minion) { if (kind === 'any') return true; if (kind === 'minion') return minion; if (kind === 'enemyMinion') return minion && !mine; if (kind === 'friendlyMinion') return minion && mine; if (kind === 'enemy') return !mine; return false; }
function renderMatch() {
  const m = S.match, meI = m.me, me = m.p[meI], foe = m.p[1 - meI], myTurn = m.turn === meI && m.phase === 'play';
  const pinfo = (p, i) => `<div class="pinfo"><b style="color:${p.color}">${esc(p.name)}</b> ${m.turn === i && m.phase === 'play' ? '⏳' : ''}<div>💧 ${p.mana}/${p.maxMana} · 🂠 ${p.deck} · ✋ ${Array.isArray(p.hand) ? p.hand.length : p.hand}</div><div class="mana">${Array.from({ length: 10 }, (_, k) => `<i class="${k < p.mana ? 'on' : ''}" style="${k >= p.maxMana ? 'opacity:.25' : ''}"></i>`).join('')}</div></div>`;
  const power = (p, i) => { const P = ST.factions[p.faction].power; return `<div class="power ${p.powerUsed || (i === meI && (!myTurn || p.mana < 2)) ? 'used' : ''}" ${i === meI ? 'data-power' : ''} title="${esc(P.name)} (2 mana) : ${esc(P.desc)}"><small>2</small>${ST.factions[p.faction].icon}</div>`; };
  const hand = me.hand.map(h => { const c = C(h.id); const ok = myTurn && c.cost <= me.mana; return cardHTML(c, { cls: `${ok ? 'ok' : ''} ${sel?.hand === h.uid ? 'sel' : ''}`, attr: `data-hand="${h.uid}"` }); }).join('');
  let msg = '';
  if (m.phase === 'mulligan' && !me.mull) msg = `<div class="tb-msg"><h2 style="margin:0">Main de départ</h2><p>Cliquez sur les cartes à remplacer, puis validez. ${m.turn === meI ? 'Vous commencez !' : 'Vous jouez en second : vous recevez La Pièce 🪙'}</p><div class="cards">${me.hand.map(h => cardHTML(C(h.id), { cls: mullSel.has(h.uid) ? 'off' : '', attr: `data-mull="${h.uid}"` })).join('')}</div><button class="gk-btn primary" data-mullok>✔ Valider</button></div>`;
  else if (m.phase === 'mulligan') msg = '<div class="tb-msg"><h2 style="margin:0">⏳ L’adversaire choisit sa main…</h2></div>';
  if (m.phase === 'over' || m.done) {
    const win = m.winner === meI, r = me.reward;
    msg = `<div class="tb-msg"><h1 style="margin:0">${m.winner == null ? '🤝 Match nul' : win ? '🏆 VICTOIRE !' : '💀 DÉFAITE'}</h1>${r ? `<p style="font-size:18px">${m.kind === 'arena' ? `🏟️ Arène : ${S.me.arena ? `${S.me.arena.wins} victoire(s), ${S.me.arena.losses} défaite(s)` : ''}` : `+${r.eclats} éclats 💎`}${r.delta ? ` · cote ${r.delta > 0 ? '+' : ''}${r.delta}` : ''}</p>` : ''}<button class="gk-btn primary" data-menu>Retour au menu</button></div>`;
  }
  const hint = sel ? `<div class="tb-hint">${sel.type === 'attack' ? '🎯 Choisissez la cible de l’attaque' : '🎯 Choisissez une cible'} · clic droit pour annuler</div>` : '';
  const html = `<div class="tb">
    <div class="tb-hero">${heroHTML(foe, 1 - meI, m)}${power(foe, 1 - meI)}${pinfo(foe, 1 - meI)}<div style="margin-left:auto;display:flex;gap:2px">${Array.from({ length: Array.isArray(foe.hand) ? foe.hand.length : foe.hand }, () => '<div style="width:26px;height:38px;border-radius:5px;background:linear-gradient(135deg,#4c1d95,#1e1433);border:1px solid #c4b5fd"></div>').join('')}</div></div>
    <div class="tb-row">${foe.board.map(mi => miHTML(mi, false)).join('')}</div>
    <div class="tb-row tb-board">${me.board.map(mi => miHTML(mi, true)).join('')}</div>
    <div><div class="tb-hero" style="padding-bottom:0">${heroHTML(me, meI, m)}${power(me, meI)}${pinfo(me, meI)}</div><div class="tb-hand">${hand}</div></div>
    <div class="tb-side"><div class="tb-timer">${m.phase === 'play' ? (myTurn ? `⏱ ${Math.ceil(m.left / 1000)} s` : `Tour de ${esc(m.p[m.turn].name)}`) : ''}</div><button class="tb-end" data-endturn ${myTurn ? '' : 'disabled'}>${myTurn ? 'Fin du tour ➤' : 'Tour adverse'}</button>
    <button class="gk-btn" data-concede>🏳️ Abandonner</button><div class="tb-log">${m.log.map(l => `<div>${esc(l)}</div>`).join('')}</div></div>${hint}${msg}</div>`;
  if (html !== lastHtml) { lastHtml = html; root.innerHTML = html; const lg = root.querySelector('.tb-log'); if (lg) lg.scrollTop = 1e6; bindMatch(m); }
  for (const f of m.fx) if (f.n > lastFx) { lastFx = f.n; showFx(f); }
}
function showFx(f) {
  const el = typeof f.to === 'string' ? root.querySelector(`[data-hero="${f.to}"]`) : root.querySelector(`[data-mi="${f.to}"]`);
  if (f.k === 'play' || f.k === 'power') sfx.play(f.k === 'power' ? 'magic' : 'card');
  if (f.k === 'attack') sfx.play('hit'); if (f.k === 'die') sfx.play('break', 0.5); if (f.k === 'steal' || f.k === 'transform') sfx.play('magic');
  if (!el) return;
  const r = el.getBoundingClientRect(), rr = root.getBoundingClientRect();
  const txt = { dmg: [`-${f.n}`, '#f87171'], heal: [`+${f.n}`, '#4ade80'], armor: [`+${f.n}🛡`, '#cbd5e1'], shield: ['🛡️', '#fde68a'], freeze: ['🧊', '#7dd3fc'], buff: ['⬆️', '#facc15'], destroy: ['💀', '#fff'], silence: ['🔇', '#fff'], transform: ['🐑', '#fff'], steal: ['🎭', '#c084fc'], bounce: ['↩️', '#fff'] }[f.k];
  if (!txt) return;
  const d = document.createElement('div'); d.className = 'tb-float'; d.textContent = txt[0]; d.style.color = txt[1];
  d.style.left = `${r.left - rr.left + r.width / 2 - 14}px`; d.style.top = `${r.top - rr.top + r.height / 3}px`;
  root.querySelector('.tb')?.appendChild(d); setTimeout(() => d.remove(), 1100);
}
function bindMatch(m) {
  const on = (s2, f) => root.querySelectorAll(s2).forEach(b => { b.onclick = e => { e.stopPropagation(); f(b, e); }; });
  const meI = m.me, me = m.p[meI], myTurn = m.turn === meI && m.phase === 'play';
  on('[data-mull]', b => { const u = +b.dataset.mull; mullSel.has(u) ? mullSel.delete(u) : mullSel.add(u); lastHtml = ''; renderMatch(); });
  on('[data-mullok]', () => { api.send({ type: 'mull', swap: [...mullSel] }); mullSel.clear(); });
  on('[data-menu]', () => { api.send({ type: 'cancel' }); S.match = null; tab = m.kind === 'arena' ? 'arena' : 'play'; lastHtml = ''; render(); });
  on('[data-endturn]', () => { sel = null; api.send({ type: 'end' }); sfx.play('tick'); });
  on('[data-concede]', () => { if (confirm('Abandonner le duel ?')) api.send({ type: 'concede' }); });
  root.querySelector('.tb').oncontextmenu = e => { e.preventDefault(); sel = null; lastHtml = ''; renderMatch(); };
  root.querySelector('.tb').onclick = () => { if (sel) { sel = null; lastHtml = ''; renderMatch(); } };
  const fire = ref => { if (!sel) return false; if (sel.type === 'attack') api.send({ type: 'attack', from: sel.from, to: ref }); if (sel.type === 'play') api.send({ type: 'play', uid: sel.hand, target: ref }); if (sel.type === 'power') api.send({ type: 'power', target: ref }); sel = null; lastHtml = ''; return true; };
  on('[data-hand]', b => {
    if (!myTurn) return api.toast('Ce n’est pas votre tour');
    const h = me.hand.find(x => x.uid === +b.dataset.hand), c = C(h.id);
    if (c.cost > me.mana) return api.toast('Pas assez de mana');
    if (needsTarget(c, m)) { sel = { type: 'play', hand: h.uid, target: c.target }; lastHtml = ''; renderMatch(); return; }
    api.send({ type: 'play', uid: h.uid });
  });
  on('[data-power]', () => { if (!myTurn) return; const P = ST.factions[me.faction].power; if (P.target) { sel = { type: 'power', target: P.target }; lastHtml = ''; renderMatch(); } else api.send({ type: 'power' }); });
  on('[data-mi]', b => {
    const uid = +b.dataset.mi, mine = b.dataset.mine === '1';
    if (sel && fire(uid)) return;
    if (mine && myTurn) { const mi = me.board.find(x => x.uid === uid); if (mi?.can) { sel = { type: 'attack', from: uid }; lastHtml = ''; renderMatch(); } else api.toast(mi?.frozen ? 'Ce serviteur est gelé' : mi?.sick ? 'Il vient d’arriver : il pourra attaquer au prochain tour' : 'Il a déjà attaqué'); }
  });
  on('[data-hero]', b => { fire(b.dataset.hero); });
}

function render() {
  if (!S || !root || !S.me) return;
  if (S.match) { if (!root.querySelector('.tb')) lastHtml = ''; renderMatch(); }
  else { if (!root.querySelector('.tc')) lastHtml = ''; renderMenu(); }
  sh.bar.textContent = S.match ? ({ ranked: '⚔️ Duel classé', ai: '🤖 Duel contre l’IA', arena: '🏟️ Arène' }[S.match.kind] || 'Duel') : `${S.me.rank.icon} ${S.me.rank.name} · ${S.me.colP.uniq}/${S.me.colP.total} cartes`;
}

export default {
  mount(r, a) {
    api = a; ST = a.static; tab = 'play'; edit = null; sel = null; lastFx = 0; packReveal = null; lastHtml = ''; modal = null; market = null; tradeDraft = null;
    sh = shell(r, api, { title: 'Arcanes', icon: '🃏' });
    root = document.createElement('div'); root.style.cssText = 'position:absolute;inset:0'; sh.main.appendChild(root);
  },
  update(s) {
    const was = S?.match?.id; S = s;
    if (s.match && s.match.id !== was) { lastFx = s.match.fx.length ? s.match.fx[s.match.fx.length - 1].n : 0; sel = null; sfx.play('deal'); }
    if (s.their && !tradeDraft) tradeDraft = { give: [], get: [], giveE: 0, getE: 0 };
    render();
  },
  event(e) {
    if (e.type === 'pack') { packReveal = e.cards; tab = 'shop'; sfx.play('win'); lastHtml = ''; render(); if (e.cards.some(x => C(x.id)?.r === 'l')) api.toast('🌟 Une carte LÉGENDAIRE !'); if (e.cards.some(x => x.golden)) api.toast('✨ Une carte DORÉE !'); }
    if (e.type === 'saved') { api.toast('💾 Deck enregistré'); edit = null; render(); }
    if (e.type === 'crafted') { api.toast(`✨ Carte fabriquée : ${C(e.id)?.name}${e.golden ? ' (dorée)' : ''}`); sfx.play('magic'); }
    if (e.type === 'reward') sfx.play(e.eclats >= 20 ? 'win' : 'bad');
    if (e.type === 'matched') api.toast('⚔️ Adversaire trouvé !');
    if (e.type === 'market') { market = e; lastHtml = ''; render(); }
    if (e.type === 'quest') { api.toast(`📜 Quête réussie : ${e.txt} (+${e.rw} éclats)`); sfx.play('win'); }
    if (e.type === 'rank') api.toast(`${e.rank.icon} Nouveau rang : ${e.rank.name} !`);
    if (e.type === 'tradeIn') { api.toast(`🤝 ${e.from} vous propose un échange (onglet Échanges)`); sfx.play('pop'); }
    if (e.type === 'info') api.toast(e.text);
  },
  unmount() { S = null; root = null; },
};
