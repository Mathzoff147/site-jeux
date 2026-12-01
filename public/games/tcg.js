// =====================================================================
//  ARCANES — jeu de cartes à collectionner (navigateur)
// =====================================================================
import { shell, sfx, esc, css } from '../lib/kit.js';

css('tcg-css', `
.tc { position:absolute; inset:0; overflow:auto; background:radial-gradient(circle at 50% 0%, #3b1d6e, #0c0718 70%); color:#f5f3ff; }
.tc-top { display:flex; gap:8px; flex-wrap:wrap; align-items:center; padding:10px 14px; position:sticky; top:0; z-index:5; background:rgba(12,7,24,.85); backdrop-filter:blur(6px); border-bottom:1px solid #ffffff14; }
.tc-top .res { background:#ffffff12; border-radius:999px; padding:5px 12px; font-weight:700; font-size:14px; }
.tc-tabs { display:flex; gap:6px; margin-left:auto; flex-wrap:wrap; } .tc-tabs button.on { background:#7c3aed; border-color:#c4b5fd; }
.tc-page { padding:16px; max-width:1200px; margin:0 auto; }
.tc-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:12px; }
.card { position:relative; width:100%; aspect-ratio:5/7; border-radius:14px; padding:8px; background:linear-gradient(160deg,var(--fc) 0%, #1e1433 55%); border:3px solid var(--rc); box-shadow:0 8px 20px #0008; display:flex; flex-direction:column; gap:3px; cursor:pointer; user-select:none; transition:transform .12s; font-size:12px; overflow:hidden; }
.card:hover { transform:translateY(-4px); } .card.off { filter:grayscale(1) brightness(.45); } .card.sel { outline:3px solid #facc15; }
.card .cost { position:absolute; left:-2px; top:-2px; width:32px; height:32px; border-radius:50%; background:radial-gradient(circle at 35% 30%, #93c5fd, #1d4ed8); display:grid; place-items:center; font-weight:900; font-size:18px; border:2px solid #dbeafe; text-shadow:0 1px 2px #000; }
.card .art { font-size:44px; text-align:center; margin-top:16px; filter:drop-shadow(0 4px 6px #0009); }
.card .nm { font-weight:800; text-align:center; font-size:13px; line-height:1.1; min-height:28px; display:grid; place-items:center; }
.card .tx { flex:1; text-align:center; color:#e9d5ff; font-size:11px; line-height:1.25; background:#00000040; border-radius:8px; padding:4px; }
.card .st { position:absolute; bottom:4px; width:30px; height:30px; border-radius:50%; display:grid; place-items:center; font-weight:900; font-size:16px; text-shadow:0 1px 2px #000; }
.card .st.a { left:4px; background:radial-gradient(circle at 35% 30%, #fde68a, #b45309); } .card .st.h { right:4px; background:radial-gradient(circle at 35% 30%, #fca5a5, #b91c1c); }
.card .cnt { position:absolute; right:6px; top:6px; background:#000a; border-radius:999px; padding:1px 8px; font-weight:800; }
.card .gem { position:absolute; left:50%; bottom:6px; transform:translateX(-50%); width:12px; height:12px; border-radius:3px; rotate:45deg; background:var(--rc); }
.tc-filters { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px; } .tc-filters button.on { background:#7c3aed; }
.tc-box { background:#ffffff0d; border:1px solid #ffffff1a; border-radius:16px; padding:14px; }
.tc-decks { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:10px; }
.tc-deck { border-radius:14px; padding:12px; background:linear-gradient(135deg,var(--fc),#1e1433); cursor:pointer; border:2px solid transparent; } .tc-deck.on { border-color:#facc15; }
.tc-edit { display:grid; grid-template-columns:minmax(0,1fr) 280px; gap:14px; align-items:start; }
.tc-list { display:flex; flex-direction:column; gap:3px; max-height:60vh; overflow:auto; }
.tc-li { display:flex; gap:8px; align-items:center; padding:5px 8px; border-radius:8px; background:#ffffff10; cursor:pointer; border-left:4px solid var(--rc); } .tc-li b { width:22px; text-align:center; color:#93c5fd; }
.tc-li span { flex:1; } .tc-li:hover { background:#ef444433; }
.tc-packs { display:flex; gap:14px; flex-wrap:wrap; justify-content:center; margin:20px 0; }
.tc-reveal { display:flex; gap:12px; justify-content:center; flex-wrap:wrap; } .tc-reveal .card { width:150px; animation: tcflip .5s backwards; } @keyframes tcflip { from { transform:rotateY(90deg) scale(.6); opacity:0; } }
.tc-new { position:absolute; top:44px; left:50%; transform:translateX(-50%); background:#facc15; color:#111; font-weight:900; border-radius:999px; padding:0 8px; font-size:11px; }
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
.mi .a, .mi .h { position:absolute; bottom:-8px; width:28px; height:28px; border-radius:50%; display:grid; place-items:center; font-size:15px; font-weight:900; } .mi .a { left:-6px; background:radial-gradient(circle at 35% 30%, #fde68a, #b45309); } .mi .h { right:-6px; background:radial-gradient(circle at 35% 30%, #fca5a5, #b91c1c); }
.mi .h.hurt { color:#fecaca; } .mi .k { position:absolute; top:-8px; font-size:14px; }
.mi .sleep { position:absolute; top:4px; right:2px; font-size:14px; }
.tb-hand { display:flex; justify-content:center; padding:0 220px 8px 10px; gap:0; height:150px; align-items:flex-end; }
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
@media (max-width:900px) { .tb-row, .tb-hero, .tb-hand { padding-right:10px; } .tb-side { position:static; width:auto; flex-direction:row; } .tb-log { display:none; } .tc-edit { grid-template-columns:1fr; } .mi { width:62px; height:84px; font-size:28px; } }
`);

let api, ST, S, sh, root, tab = 'play', deckSel = 0, filt = { f: 'all', r: 'all', own: false }, edit = null, sel = null, lastFx = 0, packReveal = null, mullSel = new Set(), lastHtmlKey = '';
const C = id => ST.cards.find(c => c.id === id);
const FC = f => (ST.factions[f]?.color || '#57534e');
function cardText(c) { return [...(c.kw || []).map(k => `<b>${ST.kw[k]}</b>`), c.text ? esc(c.text) : ''].filter(Boolean).join('. '); }
function cardHTML(c, o = {}) {
  return `<div class="card ${o.cls || ''}" style="--fc:${FC(c.f)};--rc:${ST.rar[c.r].color}" ${o.attr || ''} title="${esc(c.name)}">
    <span class="cost">${c.cost}</span>${o.count != null ? `<span class="cnt">×${o.count}</span>` : ''}${o.isNew ? '<span class="tc-new">NOUVEAU</span>' : ''}
    <div class="art">${c.icon}</div><div class="nm">${esc(c.name)}</div><div class="tx">${cardText(c) || (c.type === 's' ? 'Sort' : '')}</div>
    ${c.type === 'm' ? `<span class="st a">${c.atk}</span><span class="st h">${c.hp}</span>` : ''}<span class="gem"></span></div>`;
}

// ---------------- Menu ----------------
function topBar(me) {
  return `<div class="tc-top"><span class="res">💎 ${me.eclats} éclats</span><span class="res">✨ ${me.dust} poussière</span><span class="res">🎁 ${me.packs} booster(s)</span><span class="res">🏆 ${me.rating} · ${me.wins}V/${me.losses}D</span>${me.guest ? '<span class="res" style="background:#7f1d1d">⚠️ Invité : collection non sauvegardée</span>' : ''}
    <div class="tc-tabs">${[['play', '⚔️ Jouer'], ['col', '📚 Collection'], ['decks', '🛠️ Decks'], ['shop', '🛒 Boutique']].map(([k, l]) => `<button class="gk-btn ${tab === k ? 'on' : ''}" data-tab="${k}">${l}${k === 'shop' && me.packs ? ` (${me.packs})` : ''}</button>`).join('')}</div></div>`;
}
function renderMenu() {
  const me = S.me; let body = '';
  if (tab === 'play') {
    const queue = me.status === 'queue';
    body = `<div class="tc-box"><h2 style="margin-top:0">Choisissez votre deck</h2><div class="tc-decks">${me.decks.map((d, i) => `<div class="tc-deck ${deckSel === i ? 'on' : ''}" style="--fc:${FC(d.f)}" data-deck="${i}"><div style="font-size:28px">${ST.factions[d.f].icon}</div><b>${esc(d.name)}</b><div style="font-size:12px;opacity:.8">${d.cards.length} cartes · ${ST.factions[d.f].name}</div></div>`).join('')}</div></div>
      <div class="tc-box" style="margin-top:14px;display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">
        <div><h3 style="margin-top:0">🤖 Contre l’IA</h3><p style="opacity:.8;font-size:13px">Entraînez-vous et gagnez des éclats (20 / 35 / 55 par victoire).</p>${[[1, '🌱 Apprenti'], [2, '🔮 Mage'], [3, '👑 Archimage']].map(([l, n]) => `<button class="gk-btn primary" data-ai="${l}" style="margin:3px">${n}</button>`).join('')}</div>
        <div><h3 style="margin-top:0">⚔️ Duel classé</h3><p style="opacity:.8;font-size:13px">Affrontez un autre joueur du salon. Victoire : +50 éclats et cote Elo.</p>${queue ? '<p>⏳ En attente d’un adversaire… (un autre joueur du salon doit aussi cliquer)</p><button class="gk-btn" data-cancel>Annuler</button>' : '<button class="gk-btn primary" data-queue>Chercher un adversaire</button>'}</div>
        <div><h3 style="margin-top:0">👥 Joueurs du salon</h3>${S.lobby.map(p => `<div>${p.status === 'match' ? '⚔️' : p.status === 'queue' ? '⏳' : '🟢'} <b style="color:${p.color}">${esc(p.name)}</b> <small style="opacity:.7">${p.rating} Elo</small></div>`).join('')}${me.daily ? '<p style="color:#facc15;font-size:13px">🎁 Bonus du jour : +100 éclats pour votre première victoire !</p>' : ''}</div></div>`;
  }
  if (tab === 'col') {
    const list = ST.cards.filter(c => !c.token && (filt.f === 'all' || c.f === filt.f) && (filt.r === 'all' || c.r === filt.r) && (!filt.own || me.col[c.id])).sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
    const owned = ST.cards.filter(c => !c.token && me.col[c.id]).length, total = ST.cards.filter(c => !c.token).length;
    body = `<div class="tc-filters">${[['all', 'Toutes'], ...Object.entries(ST.factions).map(([k, f]) => [k, f.icon + ' ' + f.name]), ['neutre', '⚪ Neutres']].map(([k, l]) => `<button class="gk-btn ${filt.f === k ? 'on' : ''}" data-ff="${k}">${l}</button>`).join('')}
      <span style="width:10px"></span>${[['all', 'Toutes raretés'], ...Object.entries(ST.rar).map(([k, r]) => [k, r.name])].map(([k, l]) => `<button class="gk-btn ${filt.r === k ? 'on' : ''}" data-fr="${k}">${l}</button>`).join('')}
      <button class="gk-btn ${filt.own ? 'on' : ''}" data-fo>Possédées</button><button class="gk-btn" data-dustall title="Transforme les exemplaires au-delà du maximum en poussière">✨ Désenchanter les doublons</button></div>
      <p style="opacity:.8">${owned} / ${total} cartes différentes · cliquez sur une carte pour la fabriquer ou la désenchanter.</p>
      <div class="tc-grid">${list.map(c => cardHTML(c, { cls: me.col[c.id] ? '' : 'off', count: me.col[c.id] || 0, attr: `data-card="${c.id}"` })).join('')}</div>`;
  }
  if (tab === 'decks') {
    if (!edit) body = `<div class="tc-decks">${me.decks.map((d, i) => `<div class="tc-deck" style="--fc:${FC(d.f)}"><div style="font-size:28px">${ST.factions[d.f].icon}</div><b>${esc(d.name)}</b><div style="font-size:12px">${d.cards.length} cartes</div><div style="margin-top:8px;display:flex;gap:4px"><button class="gk-btn" data-edit="${i}">✏️ Modifier</button>${me.decks.length > 1 ? `<button class="gk-btn" data-del="${i}">🗑️</button>` : ''}</div></div>`).join('')}</div>
      <div class="tc-box" style="margin-top:14px"><b>➕ Nouveau deck :</b> ${Object.entries(ST.factions).map(([k, f]) => `<button class="gk-btn" data-new="${k}" style="margin:3px">${f.icon} ${f.name}</button>`).join('')}</div>`;
    else {
      const cnt = id => edit.cards.filter(x => x === id).length;
      const pool = ST.cards.filter(c => !c.token && (c.f === edit.f || c.f === 'neutre') && me.col[c.id]).sort((a, b) => (b.f === edit.f) - (a.f === edit.f) || a.cost - b.cost);
      const grouped = [...new Set(edit.cards)].map(C).sort((a, b) => a.cost - b.cost);
      body = `<div class="tc-edit"><div><div class="tc-filters"><input id="dname" value="${esc(edit.name)}" maxlength="30" style="max-width:240px;padding:8px"><span style="padding:8px">${ST.factions[edit.f].icon} ${ST.factions[edit.f].name} + neutres · cliquez pour ajouter</span></div>
        <div class="tc-grid">${pool.map(c => { const n = cnt(c.id), max = Math.min(c.r === 'l' ? 1 : 2, me.col[c.id]); return cardHTML(c, { cls: n >= max ? 'off' : '', count: `${n}/${max}`, attr: `data-add="${c.id}"` }); }).join('')}</div></div>
        <div class="tc-box" style="position:sticky;top:70px"><h3 style="margin:0 0 8px">${edit.cards.length} / ${ST.deckSize} cartes</h3><div class="tc-list">${grouped.map(c => `<div class="tc-li" style="--rc:${ST.rar[c.r].color}" data-rem="${c.id}"><b>${c.cost}</b><span>${c.icon} ${esc(c.name)}</span>×${cnt(c.id)}</div>`).join('') || '<p style="opacity:.7">Deck vide</p>'}</div>
        <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"><button class="gk-btn primary" data-savedeck ${edit.cards.length !== ST.deckSize ? 'disabled' : ''}>💾 Enregistrer</button><button class="gk-btn" data-auto>🪄 Compléter</button><button class="gk-btn" data-clear>Vider</button><button class="gk-btn" data-back>Annuler</button></div></div></div>`;
    }
  }
  if (tab === 'shop') {
    body = `<div class="tc-box" style="text-align:center"><h2 style="margin-top:0">🛒 Boutique de boosters</h2><p style="opacity:.8">Chaque booster contient 5 cartes dont au moins une rare. Chances : Rare 25 % · Épique 9 % · Légendaire 3 % par carte.</p>
      <div class="tc-packs"><button class="gk-btn primary" data-buy="1" style="padding:16px 22px">🎁 1 booster · 100 éclats</button><button class="gk-btn primary" data-buy="5" style="padding:16px 22px">🎁×5 · 450 éclats</button>
      <button class="gk-btn" data-open ${me.packs ? '' : 'disabled'} style="padding:16px 22px;background:linear-gradient(135deg,#facc15,#f97316);color:#111;font-weight:900">✨ Ouvrir un booster (${me.packs})</button></div>
      ${packReveal ? `<div class="tc-reveal">${packReveal.map((x, i) => cardHTML(C(x.id), { isNew: x.isNew, attr: `style="animation-delay:${i * 0.25}s"` }) + (x.dust ? '' : '')).join('')}</div><p>${packReveal.filter(x => x.dust).length ? `✨ Doublons au-delà du maximum transformés en poussière : +${packReveal.reduce((a, x) => a + (x.dust || 0), 0)}` : ''}</p>` : ''}
      <p style="opacity:.7;font-size:13px">Gagnez des éclats en jouant : victoire contre l’IA 20 à 55, duel 50 (15 en cas de défaite), +100 pour la première victoire du jour.</p></div>`;
  }
  const html = `<div class="tc">${topBar(me)}<div class="tc-page">${body}</div></div>`;
  if (html === lastHtmlKey) return; lastHtmlKey = html;
  const scroll = root.querySelector('.tc')?.scrollTop || 0;
  root.innerHTML = html; root.querySelector('.tc').scrollTop = scroll;
  const on = (sel, f) => root.querySelectorAll(sel).forEach(b => { b.onclick = e => f(b, e); });
  on('[data-tab]', b => { tab = b.dataset.tab; edit = null; packReveal = null; sfx.play('click'); render(); });
  on('[data-deck]', b => { deckSel = +b.dataset.deck; render(); });
  on('[data-ai]', b => { api.send({ type: 'ai', deck: deckSel, level: +b.dataset.ai }); sfx.play('deal'); });
  on('[data-queue]', () => api.send({ type: 'queue', deck: deckSel })); on('[data-cancel]', () => api.send({ type: 'cancel' }));
  on('[data-ff]', b => { filt.f = b.dataset.ff; render(); }); on('[data-fr]', b => { filt.r = b.dataset.fr; render(); }); on('[data-fo]', () => { filt.own = !filt.own; render(); });
  on('[data-dustall]', () => { if (confirm('Désenchanter tous les exemplaires au-delà du maximum ?')) api.send({ type: 'dustExtras' }); });
  on('[data-card]', b => { const c = C(b.dataset.card), r = ST.rar[c.r], n = me.col[c.id] || 0; const ch = prompt(`${c.name} (${r.name}) — vous en avez ${n}.\n\nTapez F pour FABRIQUER (${r.craft} poussière) ou D pour DÉSENCHANTER (+${r.dust} poussière).`); if (!ch) return; if (/^f/i.test(ch)) api.send({ type: 'craft', id: c.id }); else if (/^d/i.test(ch)) api.send({ type: 'disenchant', id: c.id }); });
  on('[data-edit]', b => { const d = me.decks[+b.dataset.edit]; edit = { i: +b.dataset.edit, name: d.name, f: d.f, cards: d.cards.slice() }; render(); });
  on('[data-del]', b => { if (confirm('Supprimer ce deck ?')) api.send({ type: 'deleteDeck', i: +b.dataset.del }); });
  on('[data-new]', b => { edit = { i: -1, name: `Deck ${ST.factions[b.dataset.new].name}`, f: b.dataset.new, cards: [] }; render(); });
  on('[data-add]', b => { const c = C(b.dataset.add), n = edit.cards.filter(x => x === c.id).length; if (edit.cards.length >= ST.deckSize) return api.toast('Le deck est complet (20 cartes)'); if (n >= Math.min(c.r === 'l' ? 1 : 2, me.col[c.id])) return; edit.cards.push(c.id); sfx.play('card'); render(); });
  on('[data-rem]', b => { const i = edit.cards.indexOf(b.dataset.rem); if (i >= 0) edit.cards.splice(i, 1); render(); });
  on('[data-auto]', () => { const pool = ST.cards.filter(c => !c.token && (c.f === edit.f || c.f === 'neutre') && me.col[c.id]).sort((a, b) => (b.f === edit.f) - (a.f === edit.f) || a.cost - b.cost); for (const c of pool) while (edit.cards.length < ST.deckSize && edit.cards.filter(x => x === c.id).length < Math.min(c.r === 'l' ? 1 : 2, me.col[c.id])) edit.cards.push(c.id); render(); });
  on('[data-clear]', () => { edit.cards = []; render(); }); on('[data-back]', () => { edit = null; render(); });
  on('[data-savedeck]', () => { api.send({ type: 'saveDeck', i: edit.i >= 0 ? edit.i : undefined, name: root.querySelector('#dname').value, f: edit.f, cards: edit.cards }); });
  root.querySelector('#dname')?.addEventListener('input', e => { edit.name = e.target.value; });
  root.querySelector('#dname')?.addEventListener('keydown', e => e.stopPropagation());
  on('[data-buy]', b => { api.send({ type: 'buyPack', n: +b.dataset.buy }); sfx.play('coin'); });
  on('[data-open]', () => { api.send({ type: 'openPack' }); });
}

// ---------------- Duel ----------------
function needsTarget(c, m) {
  if (!c.target) return false;
  const me = m.p[m.me], foe = m.p[1 - m.me];
  if (c.type === 's') return true;
  if (c.target === 'enemyMinion') return foe.board.length > 0;
  if (c.target === 'friendlyMinion') return me.board.length > 0;
  if (c.target === 'minion') return me.board.length + foe.board.length > 0;
  return true;
}
function heroHTML(p, i, m) {
  const fx = ST.factions[p.faction];
  return `<div class="hero ${p.hero.frozen ? 'frz' : ''} ${sel && i !== m.me && sel.kind !== 'buff' ? 'tg' : ''}" style="--fc:${fx.color}" data-hero="h${i}">${fx.icon}<span class="hp">${p.hero.hp}</span>${p.hero.armor ? `<span class="ar">🛡${p.hero.armor}</span>` : ''}</div>`;
}
function miHTML(mi, mine, m) {
  const c = C(mi.id), k = mi.kw || {};
  const tgt = sel && ((sel.type === 'attack' && !mine) || (sel.type !== 'attack' && targetOk(sel.target, mine, true)));
  return `<div class="mi ${mi.can ? 'can' : ''} ${sel?.from === mi.uid ? 'sel' : ''} ${k.taunt ? 'taunt' : ''} ${k.shield ? 'shield' : ''} ${mi.frozen ? 'frz' : ''} ${tgt ? 'tg' : ''}" style="--fc:${FC(c.f)}" data-mi="${mi.uid}" data-mine="${mine ? 1 : 0}" title="${esc(c.name)} — ${esc(cardText(c).replace(/<[^>]+>/g, ''))}">
    ${c.icon}<span class="a">${mi.atk}</span><span class="h ${mi.hp < mi.maxHp ? 'hurt' : ''}">${mi.hp}</span>${k.poison ? '<span class="k">☠️</span>' : k.lifesteal ? '<span class="k">🩸</span>' : ''}${mi.sick && !k.charge && mine ? '<span class="sleep">💤</span>' : ''}${mi.frozen ? '<span class="sleep">🧊</span>' : ''}</div>`;
}
function targetOk(kind, mine, minion) {
  if (kind === 'any') return true; if (kind === 'minion') return minion; if (kind === 'enemyMinion') return minion && !mine; if (kind === 'friendlyMinion') return minion && mine; if (kind === 'enemy') return !mine; return false;
}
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
    msg = `<div class="tb-msg"><h1 style="margin:0">${m.winner == null ? '🤝 Match nul' : win ? '🏆 VICTOIRE !' : '💀 DÉFAITE'}</h1>${r ? `<p style="font-size:18px">+${r.eclats} éclats 💎${r.delta ? ` · cote ${r.delta > 0 ? '+' : ''}${r.delta}` : ''}</p>` : ''}<button class="gk-btn primary" data-menu>Retour au menu</button></div>`;
  }
  const hint = sel ? `<div class="tb-hint">${sel.type === 'attack' ? '🎯 Choisissez la cible de l’attaque' : '🎯 Choisissez une cible'} · clic droit pour annuler</div>` : '';
  const html = `<div class="tb">
    <div class="tb-hero">${heroHTML(foe, 1 - meI, m)}${power(foe, 1 - meI)}${pinfo(foe, 1 - meI)}<div style="margin-left:auto;display:flex;gap:2px">${Array.from({ length: Array.isArray(foe.hand) ? foe.hand.length : foe.hand }, () => '<div style="width:26px;height:38px;border-radius:5px;background:linear-gradient(135deg,#4c1d95,#1e1433);border:1px solid #c4b5fd"></div>').join('')}</div></div>
    <div class="tb-row">${foe.board.map(mi => miHTML(mi, false, m)).join('')}</div>
    <div class="tb-row tb-board">${me.board.map(mi => miHTML(mi, true, m)).join('')}</div>
    <div><div class="tb-hero" style="padding-bottom:0">${heroHTML(me, meI, m)}${power(me, meI)}${pinfo(me, meI)}</div><div class="tb-hand">${hand}</div></div>
    <div class="tb-side"><div class="tb-timer">${m.phase === 'play' ? (myTurn ? `⏱ ${Math.ceil(m.left / 1000)} s` : `Tour de ${esc(m.p[m.turn].name)}`) : ''}</div><button class="tb-end" data-endturn ${myTurn ? '' : 'disabled'}>${myTurn ? 'Fin du tour ➤' : 'Tour adverse'}</button>
    <button class="gk-btn" data-concede>🏳️ Abandonner</button><div class="tb-log">${m.log.map(l => `<div>${esc(l)}</div>`).join('')}</div></div>${hint}${msg}</div>`;
  if (html !== lastHtmlKey) {
    lastHtmlKey = html; root.innerHTML = html;
    const lg = root.querySelector('.tb-log'); if (lg) lg.scrollTop = 1e6;
    bindMatch(m);
  }
  // effets visuels
  for (const f of m.fx) if (f.n > lastFx) { lastFx = f.n; showFx(f); }
}
function showFx(f) {
  const el = typeof f.to === 'string' ? root.querySelector(`[data-hero="${f.to}"]`) : root.querySelector(`[data-mi="${f.to}"]`);
  if (f.k === 'play' || f.k === 'power') sfx.play(f.k === 'power' ? 'magic' : 'card');
  if (f.k === 'attack') sfx.play('hit');
  if (f.k === 'die') sfx.play('break', 0.5);
  if (!el) return;
  const r = el.getBoundingClientRect(), rr = root.getBoundingClientRect();
  const txt = f.k === 'dmg' ? [`-${f.n}`, '#f87171'] : f.k === 'heal' ? [`+${f.n}`, '#4ade80'] : f.k === 'armor' ? [`+${f.n}🛡`, '#cbd5e1'] : f.k === 'shield' ? ['🛡️', '#fde68a'] : f.k === 'freeze' ? ['🧊', '#7dd3fc'] : f.k === 'buff' ? ['⬆️', '#facc15'] : f.k === 'destroy' ? ['💀', '#fff'] : null;
  if (!txt) return;
  const d = document.createElement('div'); d.className = 'tb-float'; d.textContent = txt[0]; d.style.color = txt[1];
  d.style.left = `${r.left - rr.left + r.width / 2 - 14}px`; d.style.top = `${r.top - rr.top + r.height / 3}px`;
  root.querySelector('.tb')?.appendChild(d); setTimeout(() => d.remove(), 1100);
}
function bindMatch(m) {
  const on = (s2, f) => root.querySelectorAll(s2).forEach(b => { b.onclick = e => { e.stopPropagation(); f(b, e); }; });
  const meI = m.me, me = m.p[meI], myTurn = m.turn === meI && m.phase === 'play';
  on('[data-mull]', b => { const u = +b.dataset.mull; mullSel.has(u) ? mullSel.delete(u) : mullSel.add(u); lastHtmlKey = ''; renderMatch(); });
  on('[data-mullok]', () => { api.send({ type: 'mull', swap: [...mullSel] }); mullSel.clear(); });
  on('[data-menu]', () => { api.send({ type: 'cancel' }); S.match = null; tab = 'play'; render(); });
  on('[data-endturn]', () => { sel = null; api.send({ type: 'end' }); sfx.play('tick'); });
  on('[data-concede]', () => { if (confirm('Abandonner le duel ?')) api.send({ type: 'concede' }); });
  root.querySelector('.tb').oncontextmenu = e => { e.preventDefault(); sel = null; lastHtmlKey = ''; renderMatch(); };
  root.querySelector('.tb').onclick = () => { if (sel) { sel = null; lastHtmlKey = ''; renderMatch(); } };
  const fire = ref => {
    if (!sel) return false;
    if (sel.type === 'attack') api.send({ type: 'attack', from: sel.from, to: ref });
    if (sel.type === 'play') api.send({ type: 'play', uid: sel.hand, target: ref });
    if (sel.type === 'power') api.send({ type: 'power', target: ref });
    sel = null; lastHtmlKey = ''; return true;
  };
  on('[data-hand]', b => {
    if (!myTurn) return api.toast('Ce n’est pas votre tour');
    const h = me.hand.find(x => x.uid === +b.dataset.hand), c = C(h.id);
    if (c.cost > me.mana) return api.toast('Pas assez de mana');
    if (needsTarget(c, m)) { sel = { type: 'play', hand: h.uid, target: c.target }; lastHtmlKey = ''; renderMatch(); return; }
    api.send({ type: 'play', uid: h.uid });
  });
  on('[data-power]', () => {
    if (!myTurn) return; const P = ST.factions[me.faction].power;
    if (P.target) { sel = { type: 'power', target: P.target }; lastHtmlKey = ''; renderMatch(); } else api.send({ type: 'power' });
  });
  on('[data-mi]', b => {
    const uid = +b.dataset.mi, mine = b.dataset.mine === '1';
    if (sel && fire(uid)) return;
    if (mine && myTurn) { const mi = me.board.find(x => x.uid === uid); if (mi?.can) { sel = { type: 'attack', from: uid }; lastHtmlKey = ''; renderMatch(); } else api.toast(mi?.frozen ? 'Ce serviteur est gelé' : mi?.sick ? 'Il vient d’arriver : il pourra attaquer au prochain tour' : 'Il a déjà attaqué'); }
  });
  on('[data-hero]', b => { fire(b.dataset.hero); });
}

function render() {
  if (!S || !root) return;
  if (S.match) { if (!root.querySelector('.tb')) lastHtmlKey = ''; renderMatch(); }
  else { if (!root.querySelector('.tc')) lastHtmlKey = ''; renderMenu(); }
  sh.bar.textContent = S.match ? (S.match.ranked ? '⚔️ Duel classé' : '🤖 Duel contre l’IA') : `Arcanes · ${S.me?.decks.length || 0} deck(s)`;
}

export default {
  mount(r, a) {
    api = a; ST = a.static; tab = 'play'; edit = null; sel = null; lastFx = 0; packReveal = null; lastHtmlKey = '';
    sh = shell(r, api, { title: 'Arcanes', icon: '🃏' });
    root = document.createElement('div'); root.style.cssText = 'position:absolute;inset:0'; sh.main.appendChild(root);
    root.addEventListener('keydown', e => e.stopPropagation());
  },
  update(s) {
    const was = S?.match?.id; S = s;
    if (s.match && s.match.id !== was) { lastFx = s.match.fx.length ? s.match.fx[s.match.fx.length - 1].n : 0; sel = null; sfx.play('deal'); }
    render();
  },
  event(e) {
    if (e.type === 'pack') { packReveal = e.cards; tab = 'shop'; sfx.play('win'); lastHtmlKey = ''; render(); if (e.cards.some(x => ST.cards.find(c => c.id === x.id)?.r === 'l')) api.toast('🌟 Une carte LÉGENDAIRE !'); }
    if (e.type === 'saved') { api.toast('💾 Deck enregistré'); edit = null; render(); }
    if (e.type === 'crafted') { api.toast(`✨ Carte fabriquée : ${ST.cards.find(c => c.id === e.id)?.name}`); sfx.play('magic'); }
    if (e.type === 'reward') sfx.play(e.eclats >= 20 ? 'win' : 'bad');
    if (e.type === 'matched') api.toast('⚔️ Adversaire trouvé !');
  },
  unmount() { S = null; root = null; },
};
