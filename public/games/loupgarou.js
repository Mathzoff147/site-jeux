// =====================================================================
//  LOUP-GAROU — affichage (navigateur)
//  Village en cercle, ciel jour/nuit animé, carte de rôle, actions de
//  nuit, votes, chat village / meute / morts, narrateur vocal.
// =====================================================================
import { shell, endScreen, sfx, esc, css } from '../lib/kit.js';

css('lg-css', `
.lg { position:absolute; inset:0; display:grid; grid-template-columns:1fr 330px; color:#e5e7eb; transition: background 1.5s; }
.lg.night { background: radial-gradient(ellipse at 50% 0%, #1e1b4b 0%, #0b0a1f 55%, #05040d 100%); }
.lg.day { background: radial-gradient(ellipse at 50% 0%, #7dd3fc 0%, #38bdf8 25%, #166534 70%, #14532d 100%); }
.lg-main { position:relative; min-height:0; overflow:hidden; display:flex; flex-direction:column; }
.lg-sky { position:absolute; inset:0; pointer-events:none; overflow:hidden; }
.lg-sky .orb { position:absolute; right:9%; top:6%; width:90px; height:90px; border-radius:50%; transition: all 1.5s; }
.night .lg-sky .orb { background: radial-gradient(circle at 35% 35%, #fef9c3, #e5e7eb 60%, #a8a29e); box-shadow:0 0 60px #fef9c388; }
.day .lg-sky .orb { background: radial-gradient(circle, #fff7ae, #facc15); box-shadow:0 0 80px #facc15; }
.lg-sky i { position:absolute; width:2px; height:2px; background:#fff; border-radius:50%; opacity:.7; animation: lgtw 3s infinite; } .day .lg-sky i { display:none; }
@keyframes lgtw { 50% { opacity:.15; } }
.lg-head { position:relative; z-index:2; text-align:center; padding:14px 10px 4px; }
.lg-head h2 { margin:0; font-family:'Figtree','Figtree', sans-serif; font-size:28px; text-shadow:0 3px 12px #000a; }
.lg-head .t { font-size:15px; color:#e5e7eb; text-shadow:0 2px 6px #000; } .lg-head .tm { font-weight:800; color:#fde68a; }
.lg-ring { position:relative; flex:1; min-height:360px; }
.lg-p { position:absolute; transform:translate(-50%,-50%); width:118px; text-align:center; cursor:pointer; transition: transform .2s; }
.lg-p .av { width:62px; height:62px; margin:0 auto; border-radius:50%; display:grid; place-items:center; font-size:28px; font-weight:800; color:#fff; border:3px solid rgba(255,255,255,.35); box-shadow:0 8px 20px #0008; position:relative; background:var(--c); }
.lg-p .nm { margin-top:4px; font-weight:700; font-size:13px; text-shadow:0 2px 4px #000; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.lg-p .rl { font-size:11px; color:#fde68a; text-shadow:0 1px 3px #000; min-height:14px; }
.lg-p.dead { opacity:.45; filter:grayscale(1); } .lg-p.dead .av::after { content:'💀'; position:absolute; right:-6px; bottom:-6px; font-size:20px; }
.lg-p.me .av { border-color:#fde047; box-shadow:0 0 0 3px #fde04755, 0 8px 20px #0008; }
.lg-p.pick:hover { transform:translate(-50%,-50%) scale(1.1); } .lg-p.pick .av { border-color:#f472b6; animation: lgpick 1s infinite; }
.lg-p.sel .av { border-color:#ef4444; box-shadow:0 0 0 5px #ef444488; }
@keyframes lgpick { 50% { box-shadow:0 0 0 6px #f472b655, 0 8px 20px #0008; } }
.lg-p .votes { position:absolute; top:-6px; left:50%; transform:translateX(30%); background:#dc2626; color:#fff; border-radius:999px; font-size:12px; font-weight:800; padding:1px 7px; }
.lg-p .heart { position:absolute; top:-4px; left:8px; font-size:16px; }
.lg-center { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); width:min(340px,46%); text-align:center; z-index:2; }
.lg-card { border-radius:18px; padding:14px; background:rgba(10,8,22,.78); border:2px solid #a855f7; backdrop-filter:blur(8px); box-shadow:0 20px 50px #000a; }
.lg-card .ic { font-size:46px; } .lg-card b { font-size:20px; font-family:'Figtree',sans-serif; } .lg-card p { margin:6px 0 0; font-size:13px; color:#c4b5fd; }
.lg-card.loup { border-color:#ef4444; } .lg-card.loup p { color:#fca5a5; }
.lg-act { margin-top:10px; padding:10px; border-radius:14px; background:rgba(0,0,0,.55); font-size:14px; } .lg-act .row { display:flex; gap:6px; justify-content:center; flex-wrap:wrap; margin-top:8px; }
.lg-side { background:rgba(5,5,14,.82); border-left:1px solid rgba(255,255,255,.08); display:flex; flex-direction:column; min-height:0; padding:10px; gap:8px; }
.lg-side h4 { margin:0; font-size:12px; text-transform:uppercase; letter-spacing:.08em; color:#a5b4fc; display:flex; justify-content:space-between; align-items:center; }
.lg-log { max-height:34%; overflow:auto; font-size:13px; display:flex; flex-direction:column; gap:3px; }
.lg-log .night { color:#a5b4fc; } .lg-log .day { color:#fde68a; } .lg-log .death { color:#fca5a5; font-weight:700; } .lg-log .good { color:#86efac; } .lg-log .end { color:#fde047; font-weight:800; font-size:15px; }
.lg-chat { flex:1; overflow:auto; font-size:13px; display:flex; flex-direction:column; gap:3px; min-height:80px; }
.lg-chat .loups { color:#fca5a5; } .lg-chat .morts { color:#94a3b8; font-style:italic; }
.lg-form { display:flex; gap:6px; } .lg-form input { padding:8px 10px; }
@media (max-width:900px) { .lg { grid-template-columns:1fr; } .lg-side { max-height:40vh; } .lg-p { width:80px; } .lg-p .av { width:44px; height:44px; font-size:20px; } .lg-center { width:70%; } }
`);

let api, ST, S, sh, ui = {}, endShown = false, sel = null, cupidSel = [], poisonMode = false, voice = localStorage.getItem('lg-voice') !== '0', lastLogN = 0, lastChatN = 0;
const R = r => ST.roles[r];

function speak(text) {
  if (!voice || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.rate = 0.95; u.pitch = 0.8;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

function render() {
  const me = S.me, night = S.phase === 'night' || S.phase === 'roles';
  ui.root.className = `lg ${night ? 'night' : 'day'}`;
  // en-tête
  const secs = Math.ceil(S.left / 1000);
  const title = { roles: '🎭 Découvrez votre rôle', night: `🌙 Nuit ${S.night}`, debate: `☀️ Jour ${S.night} — Débat`, vote: `🗳️ Jour ${S.night} — Vote`, hunter: '🏹 Le dernier tir du Chasseur', over: '🏁 Fin de la partie' }[S.phase];
  const sub = S.phase === 'night' ? ({ cupidon: '💘 Cupidon choisit deux amoureux', salvateur: '🛡️ Le Salvateur protège quelqu’un', loups: '🐺 Les loups choisissent leur victime', voyante: '🔮 La Voyante sonde un joueur', sorciere: '🧙‍♀️ La Sorcière prépare ses potions' }[S.step] || '') : S.phase === 'debate' ? 'Discutez dans le chat : qui ment ?' : S.phase === 'vote' ? 'Cliquez sur un joueur pour voter contre lui' : '';
  set('head', `<h2>${title}</h2><div class="t">${sub}${S.phase !== 'over' ? ` · <span class="tm">⏱ ${secs} s</span>` : ''}</div>`);
  // anneau de joueurs
  const n = S.players.length, W = ui.ring.clientWidth, H = ui.ring.clientHeight, rx = Math.max(140, W / 2 - 80), ry = Math.max(120, H / 2 - 60);
  const tally = {}; for (const p of S.players) if (p.vote && S.phase === 'vote') tally[p.vote] = (tally[p.vote] || 0) + 1;
  const picking = canPick();
  let html = '';
  S.players.forEach((p, i) => {
    const a = -Math.PI / 2 + i / n * Math.PI * 2, x = W / 2 + Math.cos(a) * rx, y = H / 2 + Math.sin(a) * ry;
    const role = p.role ? R(p.role) : null, pick = picking && picking(p);
    const selected = sel === p.id || cupidSel.includes(p.id) || (S.phase === 'vote' && me?.alive && S.players.find(q => q.id === me.id)?.vote === p.id) || (S.wolfVotes && Object.values(S.wolfVotes).includes(p.id));
    html += `<div class="lg-p ${p.alive ? '' : 'dead'} ${p.id === me?.id ? 'me' : ''} ${pick ? 'pick' : ''} ${selected ? 'sel' : ''}" data-p="${p.id}" style="left:${x}px;top:${y}px">
      <div class="av" style="--c:${p.color}">${role ? role.icon : esc([...p.name.replace('🤖 ', '')][0])}${tally[p.id] ? `<span class="votes">${tally[p.id]}</span>` : ''}${p.lover || (me?.lover === p.id) ? '<span class="heart">💘</span>' : ''}</div>
      <div class="nm">${esc(p.name)}${p.id === me?.id ? ' (vous)' : ''}</div><div class="rl">${role ? role.name : p.alive ? (p.voted && S.phase === 'vote' ? '✔ a voté' : '') : 'mort'}${p.noVote ? ' · 🚫 vote' : ''}</div></div>`;
  });
  if (ui.ring._h !== html) { ui.ring._h = html; ui.ring.innerHTML = html; ui.ring.querySelectorAll('[data-p]').forEach(el => { el.onclick = () => clickPlayer(el.dataset.p); }); }
  // carte de rôle + action
  set('center', centerHTML());
  ui.center.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => centerAction(b.dataset.a); });
  // journal & chat
  if (S.log.length && S.log[S.log.length - 1].n !== lastLogN) {
    lastLogN = S.log[S.log.length - 1].n;
    ui.log.innerHTML = S.log.map(l => `<div class="${l.kind}">${esc(l.text)}</div>`).join(''); ui.log.scrollTop = 1e6;
  }
  const ck = S.chat.map(c => c.n).join();
  if (ck !== ui.chat._k) { ui.chat._k = ck; ui.chat.innerHTML = S.chat.map(c => `<div class="${c.ch}"><b style="color:${c.color}">${c.ch === 'loups' ? '🐺 ' : c.ch === 'morts' ? '👻 ' : ''}${esc(c.name)}</b> ${esc(c.text)}</div>`).join('') || '<i style="color:#94a3b8">Le village est silencieux…</i>'; ui.chat.scrollTop = 1e6; }
  const canChat = me && (me.alive ? (S.phase !== 'night' || (S.step === 'loups' && me.role === 'loup')) : true) && S.phase !== 'roles';
  ui.input.disabled = !canChat;
  ui.input.placeholder = !canChat ? (S.phase === 'night' ? 'Chut… le village dort 🌙' : '…') : !me.alive ? 'Message aux morts 👻' : S.phase === 'night' ? 'Message à la meute 🐺' : 'Message au village';
  if (S.phase === 'over' && !endShown) {
    endShown = true;
    const T = { village: '🏆 Le village gagne !', loups: '🐺 Les loups-garous gagnent !', amoureux: '💘 Les amoureux gagnent !', personne: 'Personne ne gagne…' }[S.winner];
    setTimeout(() => endScreen(sh.main, api, { title: T, sub: me ? (me.won ? '🎉 Vous faites partie des gagnants !' : 'Vous avez perdu… cette fois.') : '',
      rows: S.players.map(p => ({ name: `${R(p.role).icon} ${p.name}`, color: p.color, value: `${R(p.role).name}${p.alive ? '' : ' 💀'}`, me: p.id === me?.id })), valueLabel: 'Rôle' }), 1800);
  }
}
const set = (k, html) => { const el = ui[k]; if (el._h !== html) { el._h = html; el.innerHTML = html; } };

function canPick() {
  const me = S.me; if (!me) return null;
  if (S.phase === 'hunter' && S.hunter === me.id) return p => p.alive && p.id !== me.id;
  if (!me.alive) return null;
  if (S.phase === 'vote' && !me.noVote) return p => p.alive && p.id !== me.id;
  if (S.phase !== 'night' || !S.myTurn) return null;
  if (S.step === 'loups') return p => p.alive && p.role !== 'loup';
  if (S.step === 'voyante') return p => p.alive && p.id !== me.id;
  if (S.step === 'salvateur') return p => p.alive && p.id !== me.lastProtect;
  if (S.step === 'cupidon') return p => p.alive;
  if (S.step === 'sorciere' && poisonMode) return p => p.alive && p.id !== me.id;
  return null;
}
function clickPlayer(id) {
  const ok = canPick(); const p = S.players.find(q => q.id === id);
  if (!ok || !ok(p)) return;
  sfx.play('click');
  if (S.phase === 'vote') return api.send({ type: 'vote', target: id });
  if (S.phase === 'hunter') return api.send({ type: 'target', target: id });
  if (S.step === 'cupidon') { if (cupidSel.includes(id)) cupidSel = cupidSel.filter(x => x !== id); else cupidSel = [...cupidSel, id].slice(-2); if (cupidSel.length === 2) { api.send({ type: 'cupid', a: cupidSel[0], b: cupidSel[1] }); cupidSel = []; } render(); return; }
  if (S.step === 'sorciere' && poisonMode) { sel = id; render(); return; }
  sel = id; api.send({ type: 'target', target: id }); render();
}
function centerHTML() {
  const me = S.me;
  if (!me) return `<div class="lg-card"><b>👁 Spectateur</b></div>`;
  const r = R(me.role);
  let act = '';
  const nm = id => esc(S.players.find(p => p.id === id)?.name || '?');
  if (!me.alive && S.phase !== 'over' && !(S.phase === 'hunter' && S.hunter === me.id)) act = '👻 Vous êtes mort : vous voyez tous les rôles et pouvez parler aux autres morts.';
  else if (S.phase === 'roles') act = 'Mémorisez bien votre rôle… La nuit va tomber.';
  else if (S.phase === 'hunter' && S.hunter === me.id) act = '🏹 <b>Choisissez votre dernière cible</b> en cliquant sur un joueur !';
  else if (S.phase === 'night' && S.myTurn) {
    if (S.step === 'loups') { const v = S.wolfVotes || {}; act = `🐺 Cliquez sur votre victime. Votes de la meute : ${Object.entries(v).map(([w, t]) => `${nm(w)} → ${nm(t)}`).join(', ') || 'aucun'}`; }
    if (S.step === 'voyante') act = '🔮 Cliquez sur un joueur pour découvrir son rôle.';
    if (S.step === 'salvateur') act = '🛡️ Cliquez sur le joueur à protéger cette nuit.';
    if (S.step === 'cupidon') act = `💘 Cliquez sur deux joueurs à rendre amoureux (${cupidSel.length}/2).`;
    if (S.step === 'sorciere') act = `🧙‍♀️ ${S.victim ? `Les loups ont attaqué <b>${nm(S.victim)}</b>.` : 'Personne n’a été attaqué.'}
      <div class="row">${me.potions.heal && S.victim ? '<button class="gk-btn ok" data-a="heal">💚 Sauver</button>' : ''}${me.potions.kill ? `<button class="gk-btn danger" data-a="poison">${poisonMode ? (sel ? `☠️ Empoisonner ${nm(sel)}` : '☠️ Cliquez sur la cible') : '☠️ Potion de mort'}</button>` : ''}<button class="gk-btn" data-a="pass">😴 Rien</button></div>`;
  }
  else if (S.phase === 'night') act = me.role === 'petite' && S.step === 'loups' ? '👧 Vous entrouvrez les yeux… les messages des loups apparaissent dans le chat !' : '😴 Vous dormez… (attendez votre tour)';
  else if (S.phase === 'debate') act = `🗣️ Débattez dans le chat. <div class="row"><button class="gk-btn" data-a="ready">⏩ Passer au vote</button></div>`;
  else if (S.phase === 'vote') act = me.noVote ? '🤪 L’idiot ne peut plus voter.' : '🗳️ Cliquez sur le joueur que vous soupçonnez.';
  const extra = [me.lover ? `💘 Amoureux de ${nm(me.lover)}` : '', me.role === 'sorciere' ? `Potions : ${me.potions.heal ? '💚' : '✖'} ${me.potions.kill ? '☠️' : '✖'}` : '',
    me.role === 'voyante' && Object.keys(me.seen || {}).length ? `Visions : ${Object.entries(me.seen).map(([id, ro]) => `${nm(id)} = ${R(ro).icon}`).join(' · ')}` : ''].filter(Boolean).join('<br>');
  return `<div class="lg-card ${me.role === 'loup' ? 'loup' : ''}"><div class="ic">${r.icon}</div><b>${r.name}</b><p>${esc(r.desc)}</p>${extra ? `<p style="color:#fde68a">${extra}</p>` : ''}</div>${act ? `<div class="lg-act">${act}</div>` : ''}`;
}
function centerAction(a) {
  sfx.play('click');
  if (a === 'ready') return api.send({ type: 'ready' });
  if (a === 'heal') return api.send({ type: 'witch', heal: true, kill: poisonMode ? sel : null });
  if (a === 'pass') { poisonMode = false; sel = null; return api.send({ type: 'witch', heal: false, kill: null }); }
  if (a === 'poison') { if (poisonMode && sel) { api.send({ type: 'witch', heal: false, kill: sel }); poisonMode = false; sel = null; } else { poisonMode = true; render(); } }
}

export default {
  mount(r, a) {
    api = a; ST = a.static; endShown = false; sel = null; cupidSel = []; poisonMode = false; lastLogN = 0;
    sh = shell(r, api, { title: 'Loup-Garou', icon: '🐺' });
    const el = document.createElement('div'); el.className = 'lg night';
    el.innerHTML = `<div class="lg-main"><div class="lg-sky"><div class="orb"></div>${Array.from({ length: 60 }, () => `<i style="left:${Math.random() * 100}%;top:${Math.random() * 60}%;animation-delay:${Math.random() * 3}s"></i>`).join('')}</div>
      <div class="lg-head"></div><div class="lg-ring"></div><div class="lg-center"></div></div>
      <aside class="lg-side"><h4>📜 Le conteur <button class="gk-btn" data-voice style="padding:3px 8px;font-size:12px">${voice ? '🔊 Voix' : '🔇 Voix'}</button></h4><div class="lg-log"></div>
      <h4>💬 Discussion</h4><div class="lg-chat"></div><form class="lg-form" autocomplete="off"><input maxlength="200"><button class="gk-btn primary">➤</button></form></aside>`;
    sh.main.appendChild(el);
    const q = s => el.querySelector(s);
    ui = { root: el, head: q('.lg-head'), ring: q('.lg-ring'), center: q('.lg-center'), log: q('.lg-log'), chat: q('.lg-chat'), input: q('.lg-form input') };
    q('.lg-form').onsubmit = e => { e.preventDefault(); const t = ui.input.value.trim(); if (t) api.send({ type: 'say', text: t }); ui.input.value = ''; };
    q('[data-voice]').onclick = e => { voice = !voice; localStorage.setItem('lg-voice', voice ? '1' : '0'); e.target.textContent = voice ? '🔊 Voix' : '🔇 Voix'; if (!voice) speechSynthesis?.cancel(); };
    this._t = setInterval(() => S && render(), 500);
    addEventListener('resize', this._rs = () => { ui.ring._h = ''; S && render(); });
  },
  update(s) {
    const prev = S; S = s;
    if (prev && prev.step !== s.step) { sel = null; poisonMode = false; cupidSel = []; }
    if (prev && prev.phase !== s.phase) { sel = null; sfx.play(s.phase === 'night' ? 'bad' : s.phase === 'vote' ? 'countdown' : 'good'); }
    render();
  },
  event(e) {
    if (e.type === 'say') speak(e.text);
    if (e.type === 'death') sfx.play('die');
    if (e.type === 'vision') { api.toast?.(`🔮 ${e.name} est ${ST.roles[e.role].icon} ${ST.roles[e.role].name} !`); sfx.play('magic'); }
    if (e.type === 'love') { api.toast?.('💘 Cupidon vous a rendu(e) amoureux(se) !'); sfx.play('magic'); }
  },
  unmount() { clearInterval(this._t); removeEventListener('resize', this._rs); window.speechSynthesis?.cancel(); S = null; },
};
