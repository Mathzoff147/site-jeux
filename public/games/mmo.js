// =====================================================================
//  ROYAUMES D'ÉTHER — client (affichage, interface, touches)
//  Le serveur décide de tout : ce fichier dessine et envoie les intentions
//  (déplacement, cible, pouvoir…). Le contenu vient de staticData (/content).
// =====================================================================
import { shell, sfx, esc, css, Stage, Input, Particles, Floaters, Interp, loop, D, clamp } from '../lib/kit.js';

css('mmo-css', `
.mo { position:absolute; inset:0; overflow:hidden; background:#0e0d0b; color:#efe9de; user-select:none; }
.mo .gk-fire { display:none; }
.mo canvas.gk-canvas { position:absolute; inset:0; width:100%; height:100%; }
.mo-ui { position:absolute; inset:0; pointer-events:none; }
.mo-ui > * { pointer-events:auto; }
.mo-frame { position:absolute; left:12px; top:12px; display:flex; flex-direction:column; gap:6px; width:260px; }
.mo-uf { background:rgba(20,18,16,.86); border:1px solid rgba(239,233,222,.12); border-radius:12px; padding:8px 10px; }
.mo-uf .nm { display:flex; justify-content:space-between; font-weight:600; font-size:14px; } .mo-uf .nm small { color:#aaa398; font-weight:500; }
.mo-bar { position:relative; height:14px; border-radius:7px; background:#0006; overflow:hidden; margin-top:5px; } .mo-bar i { position:absolute; inset:0 auto 0 0; border-radius:7px; transition:width .15s; }
.mo-bar b { position:absolute; inset:0; display:grid; place-items:center; font-size:10.5px; font-weight:600; text-shadow:0 1px 2px #000; font-variant-numeric:tabular-nums; }
.mo-hp i { background:linear-gradient(#4ade80,#16a34a); } .mo-res.mana i { background:linear-gradient(#60a5fa,#1d4ed8); } .mo-res.energy i { background:linear-gradient(#fde047,#ca8a04); } .mo-res.rage i { background:linear-gradient(#f87171,#b91c1c); }
.mo-eff { display:flex; gap:3px; margin-top:5px; flex-wrap:wrap; } .mo-eff span { font-size:11px; background:#0007; border-radius:5px; padding:1px 5px; }
.mo-target { position:absolute; left:284px; top:12px; width:230px; }
.mo-grp .mo-uf { padding:5px 8px; } .mo-grp .mo-bar { height:9px; }
.mo-bottom { position:absolute; left:50%; bottom:10px; transform:translateX(-50%); display:flex; flex-direction:column; align-items:center; gap:5px; }
.mo-actbar { display:flex; gap:5px; background:rgba(20,18,16,.86); padding:6px; border-radius:14px; border:1px solid rgba(239,233,222,.12); }
.mo-sk { position:relative; width:52px; height:52px; border-radius:10px; border:1px solid rgba(239,233,222,.18); background:#262421; display:grid; place-items:center; font-size:24px; cursor:pointer; padding:0; color:#efe9de; overflow:hidden; }
.mo-sk:hover { border-color:#e0a84a; } .mo-sk.off { filter:grayscale(1) brightness(.5); } .mo-sk.nores { box-shadow:inset 0 0 0 2px #1d4ed8; filter:saturate(.4); }
.mo-sk kbd { position:absolute; left:3px; top:2px; font:600 10px Figtree,sans-serif; color:#efe9de; text-shadow:0 1px 2px #000; }
.mo-sk .cd { position:absolute; inset:0; background:conic-gradient(rgba(0,0,0,.72) var(--p), transparent 0); display:grid; place-items:center; font:600 14px Figtree,sans-serif; }
.mo-xp { width:100%; height:7px; border-radius:4px; background:#0008; overflow:hidden; } .mo-xp i { display:block; height:100%; background:linear-gradient(90deg,#a78bfa,#e0a84a); }
.mo-mini { position:absolute; right:12px; top:12px; width:190px; display:flex; flex-direction:column; gap:6px; align-items:stretch; }
.mo-mini canvas { width:190px; height:190px; border-radius:14px; border:1px solid rgba(239,233,222,.16); background:#0d0c0a; }
.mo-zone { text-align:center; font-weight:600; font-size:13px; background:rgba(20,18,16,.86); border-radius:10px; padding:4px 6px; } .mo-zone small { display:block; color:#aaa398; font-weight:500; font-size:11px; }
.mo-btns { display:grid; grid-template-columns:repeat(4,1fr); gap:4px; } .mo .mo-btns button { min-width:0; height:34px; border-radius:9px; border:1px solid rgba(239,233,222,.14); background:rgba(38,36,33,.92); color:#efe9de; cursor:pointer; font-size:16px; padding:0; position:relative; }
.mo .mo-btns button:hover { border-color:#e0a84a; } .mo-btns button .dot { position:absolute; right:3px; top:3px; width:7px; height:7px; border-radius:50%; background:#e0a84a; }
.mo-tracker { position:absolute; right:12px; top:300px; width:230px; display:flex; flex-direction:column; gap:6px; }
.mo-tracker .q { background:rgba(20,18,16,.78); border-radius:10px; padding:6px 9px; font-size:12px; } .mo-tracker .q b { display:block; font-size:13px; color:#e8b860; font-weight:600; } .mo-tracker .q .ok { color:#4cc38a; }
.mo-chat { position:absolute; left:12px; bottom:12px; width:360px; background:rgba(20,18,16,.8); border:1px solid rgba(239,233,222,.12); border-radius:12px; display:flex; flex-direction:column; }
.mo-chat .tabs { display:flex; gap:2px; padding:4px; } .mo-chat .tabs button { flex:1; border:0; border-radius:7px; background:transparent; color:#aaa398; font-size:12px; padding:4px; cursor:pointer; } .mo-chat .tabs button.on { background:#262421; color:#efe9de; }
.mo-chat .log { height:130px; overflow-y:auto; padding:2px 9px; font-size:12.5px; line-height:1.45; } .mo-chat .log .sys { color:#aaa398; } .mo-chat .log .w { color:#f0abfc; } .mo-chat .log .g { color:#93c5fd; } .mo-chat .log .gu { color:#86efac; } .mo-chat .log .boss { color:#fca5a5; font-weight:600; }
.mo-chat form { display:flex; gap:4px; padding:5px; } .mo-chat input { flex:1; padding:6px 9px; font-size:13px; border-radius:8px; background:#12110f; border:1px solid rgba(239,233,222,.14); color:#efe9de; }
.mo-win { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); width:min(760px,94vw); max-height:84vh; overflow:auto; background:#1c1a18; border:1px solid rgba(239,233,222,.16); border-radius:16px; padding:16px 18px; box-shadow:0 20px 60px #000a; z-index:5; }
.mo-win h2 { margin:0 0 10px; font-size:19px; font-weight:600; display:flex; justify-content:space-between; align-items:center; } .mo-win h3 { margin:12px 0 6px; font-size:14px; color:#aaa398; font-weight:500; }
.mo-x { border:0; background:#262421; color:#efe9de; width:32px; height:32px; border-radius:8px; cursor:pointer; font-size:16px; }
.mo-btn { border:1px solid rgba(239,233,222,.14); background:#262421; color:#efe9de; border-radius:9px; padding:7px 12px; cursor:pointer; font:500 13px Figtree,sans-serif; } .mo-btn:hover { border-color:#e0a84a; } .mo-btn.pri { background:#e0a84a; color:#1a1408; border-color:transparent; } .mo-btn.red { background:rgba(229,72,77,.15); color:#f2a3a5; border-color:rgba(229,72,77,.3); } .mo-btn:disabled { opacity:.45; cursor:default; }
.mo-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(52px,1fr)); gap:5px; }
.mo-slot { position:relative; aspect-ratio:1; border-radius:9px; background:#12110f; border:2px solid #3a3631; display:grid; place-items:center; font-size:22px; cursor:pointer; }
.mo-slot small { position:absolute; right:3px; bottom:1px; font-size:10px; font-weight:600; } .mo-slot.r-uncommon { border-color:#4cc38a; } .mo-slot.r-rare { border-color:#3b82f6; } .mo-slot.r-epic { border-color:#a855f7; } .mo-slot.r-legendary { border-color:#f59e0b; box-shadow:0 0 10px #f59e0b66; }
.mo-two { display:grid; grid-template-columns:1fr 1fr; gap:14px; } @media (max-width:700px) { .mo-two { grid-template-columns:1fr; } }
.mo-row { display:flex; gap:8px; align-items:center; padding:6px 8px; border-radius:9px; } .mo-row:nth-child(odd) { background:#ffffff06; } .mo-row .grow { flex:1; min-width:0; }
.rar-common { color:#efe9de; } .rar-uncommon { color:#4cc38a; } .rar-rare { color:#60a5fa; } .rar-epic { color:#c084fc; } .rar-legendary { color:#f59e0b; }
.mo-tip { position:fixed; z-index:50; pointer-events:none; background:#12110f; border:1px solid rgba(239,233,222,.2); border-radius:10px; padding:8px 10px; font-size:12.5px; max-width:260px; box-shadow:0 8px 24px #000a; }
.mo-tip b { font-size:14px; }
.mo-chars { position:absolute; inset:0; overflow:auto; background:radial-gradient(circle at 50% 20%, #2a2418, #0e0d0b 70%); padding:24px 16px 60px; }
.mo-chars .wrap { max-width:1040px; margin:0 auto; } .mo-chars h1 { font-weight:500; font-size:30px; margin:0 0 4px; } .mo-chars .sub { color:#aaa398; margin-bottom:18px; }
.mo-cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:10px; }
.mo-card { background:#1c1a18; border:2px solid rgba(239,233,222,.1); border-radius:14px; padding:12px; cursor:pointer; text-align:left; color:#efe9de; font:inherit; } .mo-card:hover { border-color:rgba(224,168,74,.5); } .mo-card.on { border-color:#e0a84a; background:#2a241a; }
.mo-card b { display:block; font-size:15px; margin-bottom:3px; } .mo-card small { color:#aaa398; display:block; line-height:1.4; }
.mo-role { display:inline-block; font-size:11px; border-radius:6px; padding:1px 6px; margin-top:5px; background:#262421; }
.mo-err { background:rgba(229,72,77,.12); border:1px solid rgba(229,72,77,.35); border-radius:12px; padding:10px 12px; margin-bottom:14px; font-size:12.5px; color:#f2a3a5; } .mo-err div { font-family:ui-monospace,monospace; margin-top:3px; }
.mo-banner { position:absolute; left:50%; top:22%; transform:translateX(-50%); text-align:center; pointer-events:none; animation:mob 3s forwards; } .mo-banner b { display:block; font-size:30px; font-weight:500; text-shadow:0 3px 12px #000; } .mo-banner small { color:#e8b860; font-size:15px; }
@keyframes mob { 0% { opacity:0; transform:translate(-50%,8px); } 12%,75% { opacity:1; transform:translate(-50%,0); } 100% { opacity:0; } }
.mo-dead { position:absolute; inset:0; display:grid; place-items:center; background:radial-gradient(circle, rgba(60,0,0,.35), rgba(0,0,0,.7)); font-size:26px; pointer-events:none; text-align:center; }
.mo-keys .mo-row kbd { min-width:86px; text-align:center; background:#12110f; border:1px solid rgba(239,233,222,.2); border-bottom-width:3px; border-radius:7px; padding:4px 8px; font:600 13px Figtree,sans-serif; cursor:pointer; }
.mo-keys .mo-row.conf kbd { border-color:#e5484d; color:#f2a3a5; } .mo-keys .mo-row.wait kbd { border-color:#e0a84a; color:#e8b860; }
.mo-tal { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; } .mo-tal .tree { background:#12110f; border-radius:12px; padding:10px; } .mo-tal .node { display:flex; justify-content:space-between; align-items:center; gap:6px; padding:6px; border-radius:8px; background:#1c1a18; margin-top:6px; font-size:12.5px; }
@media (max-width:760px) { .mo-target { left:12px; top:auto; bottom:218px; width:200px; } .mo-frame { width:200px; } .mo-chat { width:min(300px,60vw); bottom:180px; } .mo-chat .log { height:80px; } .mo-tracker { display:none; } .mo-mini { width:130px; } .mo-mini canvas { width:130px; height:130px; } .mo-sk { width:44px; height:44px; font-size:20px; } .mo-actbar { gap:3px; padding:4px; } .mo-bottom { bottom:8px; right:6px; left:auto; transform:none; width:200px; } .mo-actbar { display:grid; grid-template-columns:repeat(4,44px); } .mo-chat { width:min(260px,62vw); bottom:190px; } .mo-chat .log { height:64px; } .mo-tal { grid-template-columns:1fr; } }
`);

// ------------------------------------------------------------ touches (personnalisables)
const ACTIONS = [
  ['up', 'Avancer', 'KeyW'], ['down', 'Reculer', 'KeyS'], ['left', 'Gauche', 'KeyA'], ['right', 'Droite', 'KeyD'],
  ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => ['s' + i, `Pouvoir ${i}`, 'Digit' + i]),
  ['tab', 'Cible suivante', 'Tab'], ['interact', 'Parler / récolter / entrer', 'KeyF'], ['inv', 'Sac et personnage', 'KeyI'], ['char', 'Fiche personnage', 'KeyC'],
  ['quests', 'Journal de quêtes', 'KeyL'], ['map', 'Carte du monde', 'KeyM'], ['talents', 'Talents', 'KeyN'], ['social', 'Social', 'KeyO'], ['chat', 'Écrire dans le chat', 'Enter'], ['close', 'Fermer la fenêtre', 'Escape'],
];
const DEFAULT_KEYS = Object.fromEntries(ACTIONS.map(([a, , k]) => [a, k]));
const AZERTY = { KeyQ: 'A', KeyW: 'Z', KeyA: 'Q', KeyZ: 'W', KeyM: ',', Semicolon: 'M', Digit1: '&', Digit2: 'é', Digit3: '"', Digit4: '\'', Digit5: '(', Digit6: '-', Digit7: 'è', Digit8: '_' };
let layoutMap = null; navigator.keyboard?.getLayoutMap?.().then(m => { layoutMap = m; }).catch(() => {});
function keyLabel(code, azerty) {
  if (!code) return '—'; const fromMap = layoutMap?.get(code); if (fromMap) return fromMap.toUpperCase();
  if (azerty && AZERTY[code]) return AZERTY[code];
  return { Space: 'Espace', Enter: 'Entrée', Escape: 'Échap', Tab: 'Tab', ShiftLeft: 'Maj', ShiftRight: 'Maj d', ControlLeft: 'Ctrl', AltLeft: 'Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backspace: '⌫' }[code] || code.replace(/^Key|^Digit|^Numpad/, '');
}

// ------------------------------------------------------------ état client
let api, ST, S, sh, root, ui = {}, stage, input, parts, floats, stopLoop, keys = { ...DEFAULT_KEYS }, held = {}, azerty = (navigator.language || '').startsWith('fr');
let win = null, winData = {}, dialogData = null, chatTab = 'general', pred = null, lastIn = '', interp = { p: new Interp(110), m: new Interp(110) }, anims = [], chatLog = [], tracked = true, waitKey = null, pendingTarget = null;
const C = () => ST; // contenu reçu du serveur
const IT = id => ST.items[id] || { name: id, rarity: 'common' };
const RCOL = { common: '#efe9de', uncommon: '#4cc38a', rare: '#60a5fa', epic: '#c084fc', legendary: '#f59e0b' };
const RNAME = { common: 'Commun', uncommon: 'Peu commun', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire' };
const ROLE = { tank: 'Tank', dps: 'Dégâts', healer: 'Soin' }, RES = { mana: 'Mana', energy: 'Énergie', rage: 'Rage' };
const SLOTS = [['weapon', 'Arme'], ['head', 'Tête'], ['chest', 'Torse'], ['hands', 'Mains'], ['legs', 'Jambes'], ['feet', 'Pieds'], ['ring', 'Anneau'], ['neck', 'Cou']];
const ICON = { weapon: { epee: '🗡️', baton: '🪄', arc: '🏹', dagues: '🔪' }, head: '⛑️', chest: '🥋', legs: '👖', feet: '🥾', hands: '🧤', ring: '💍', neck: '📿', consumable: '🧪', material: '🪨', quest: '📜' };
const itemIcon = it => it.type === 'weapon' ? ICON.weapon[it.weaponType] || '🗡️' : it.slot ? ICON[it.slot] : it.use?.mana && !it.use.heal ? '🔷' : it.id === 'pain' ? '🍞' : ICON[it.type] || '📦';
const send = a => api.send(a);
const me = () => S?.me;

// ------------------------------------------------------------ écran des personnages
function charScreen() {
  const ch = S.chars || [], R = ST.races, K = ST.classes;
  winData.newRace ||= 'humain'; winData.newCls ||= 'guerrier';
  const errs = (S.errors || ST.errors || []);
  const html = `<div class="mo-chars"><div class="wrap">
    ${errs.length ? `<div class="mo-err"><b>${errs.length} erreur(s) dans les fichiers de /content</b> (les éléments concernés sont ignorés)${errs.slice(0, 12).map(e => `<div>${esc(e)}</div>`).join('')}</div>` : ''}
    <h1>Royaumes d’Éther</h1><div class="sub">${S.guest ? 'Vous jouez en invité : vos personnages ne seront pas sauvegardés. Créez un compte pour les garder.' : 'Vos personnages sont sauvegardés dans votre compte.'}</div>
    ${ch.length ? `<h3 style="font-weight:500;color:#aaa398">Vos personnages</h3><div class="mo-cards" style="margin-bottom:22px">${ch.map((c, i) => `<div class="mo-card"><b>${esc(c.name)}</b><small>${esc(R[c.race]?.name || c.race)} ${esc(K[c.cls]?.name || c.cls)} · niveau ${c.lvl}</small><small>${esc(c.zone)} · ${Math.round(c.played / 60)} min de jeu</small>
      <div style="display:flex;gap:6px;margin-top:8px"><button class="mo-btn pri" data-play="${i}">Jouer</button><button class="mo-btn red" data-del="${i}">Supprimer</button></div></div>`).join('')}</div>` : ''}
    <h3 style="font-weight:500;color:#aaa398">Créer un personnage</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px"><input id="mo-name" maxlength="14" placeholder="Nom du personnage" style="max-width:260px;padding:9px 12px;border-radius:10px;background:#12110f;border:1px solid rgba(239,233,222,.16);color:#efe9de;font-size:15px"><button class="mo-btn pri" data-create style="padding:10px 18px">Créer</button></div>
    <h3 style="font-weight:500;color:#aaa398">Race</h3><div class="mo-cards">${Object.values(R).map(r => `<button class="mo-card ${winData.newRace === r.id ? 'on' : ''}" data-race="${r.id}"><b>${esc(r.name)}</b><small>${Object.entries(r.stats).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${STATN[k]}`).join(' · ')}</small><small style="color:#e8b860;margin-top:4px">${esc(r.ability.name)}</small><small>${esc(r.ability.description)}</small></button>`).join('')}</div>
    <h3 style="font-weight:500;color:#aaa398;margin-top:16px">Classe</h3><div class="mo-cards">${Object.values(K).map(c => `<button class="mo-card ${winData.newCls === c.id ? 'on' : ''}" data-cls="${c.id}" style="border-left:4px solid ${c.color || '#888'}"><b>${esc(c.name)}</b><small>${esc(c.description || '')}</small><span class="mo-role">${ROLE[c.role]} · ${RES[c.resource]}</span>
      <small style="margin-top:6px">${c.skills.slice(0, 4).map(k => `${ST.skills[k.skill].icon || ''} ${esc(ST.skills[k.skill].name)}`).join('<br>')}</small></button>`).join('')}</div>
  </div></div>`;
  // ne redessine que si quelque chose a changé (sinon le nom tapé serait effacé à chaque mise à jour)
  if (root._h === html) return; const typed = root.querySelector('#mo-name')?.value || ''; root._h = html; root.innerHTML = html; root.querySelector('#mo-name').value = typed;
  root.querySelectorAll('[data-race]').forEach(b => b.onclick = () => { winData.newRace = b.dataset.race; charScreen(); });
  root.querySelectorAll('[data-cls]').forEach(b => b.onclick = () => { winData.newCls = b.dataset.cls; charScreen(); });
  root.querySelector('[data-create]').onclick = () => { const n = root.querySelector('#mo-name').value.trim(); send({ type: 'create', name: n, race: winData.newRace, cls: winData.newCls }); };
  root.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { send({ type: 'play', i: +b.dataset.play }); sfx.play('go'); });
  root.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const c = ch[+b.dataset.del]; const t = prompt(`Supprimer définitivement ${c.name} ? Tapez son nom pour confirmer :`); if (t) send({ type: 'delete', i: +b.dataset.del, confirm: t }); });
}
const STATN = { str: 'Force', agi: 'Agilité', int: 'Intelligence', sta: 'Endurance', spi: 'Esprit', armor: 'Armure', dmg: 'Dégâts' };

// ------------------------------------------------------------ monde : décor et textures
const patterns = new Map();
function groundPattern(g, a, b, seed) {
  const k = a + b; if (patterns.has(k)) return patterns.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 256, 256);
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? b : 'rgba(0,0,0,.08)'; x.globalAlpha = 0.25 + r() * 0.5; x.beginPath(); x.ellipse(r() * 256, r() * 256, 2 + r() * 9, 1 + r() * 5, r() * 3, 0, 6.3); x.fill(); }
  x.globalAlpha = 1; const p = g.createPattern(c, 'repeat'); patterns.set(k, p); return p;
}
function drawObs(g, o, t) {
  const { x, y, r } = o;
  switch (o.k) {
    case 'tree': D.shadow(g, x + 6, y + 10, r * 1.2, r * 0.6, 0.3); g.fillStyle = '#5b3a1a'; g.fillRect(x - 3, y - 4, 6, 14); D.circle(g, x, y - 10, r * 1.1, '#2f6b2a'); D.circle(g, x - r * 0.5, y - 4, r * 0.75, '#3a7d32'); D.circle(g, x + r * 0.45, y - 6, r * 0.7, '#2b5e26'); D.circle(g, x - 3, y - 14, r * 0.45, '#4b8f3e'); break;
    case 'pine': D.shadow(g, x + 6, y + 10, r, r * 0.5, 0.3); g.fillStyle = '#4a3420'; g.fillRect(x - 3, y, 6, 10); for (let k = 0; k < 3; k++) { g.fillStyle = k === 2 ? '#e8f1f8' : '#1f4d2c'; g.beginPath(); g.moveTo(x - r + k * 4, y + 2 - k * r * 0.7); g.lineTo(x + r - k * 4, y + 2 - k * r * 0.7); g.lineTo(x, y - r * 0.9 - k * r * 0.7); g.fill(); } break;
    case 'palm': D.shadow(g, x + 6, y + 8, r, r * 0.5, 0.25); g.strokeStyle = '#8b5a2b'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y + 8); g.quadraticCurveTo(x + 6, y - 10, x + 2, y - 24); g.stroke(); g.fillStyle = '#3f8f3a'; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + 0.3; g.beginPath(); g.ellipse(x + 2 + Math.cos(a) * 12, y - 24 + Math.sin(a) * 8, 14, 5, a, 0, 6.3); g.fill(); } break;
    case 'cactus': D.shadow(g, x + 5, y + 8, r * 0.8, r * 0.4, 0.25); g.fillStyle = '#4d7c0f'; g.beginPath(); g.roundRect(x - 5, y - r * 1.4, 10, r * 1.6, 5); g.roundRect(x - 13, y - r * 0.9, 7, r * 0.6, 3.5); g.roundRect(x + 6, y - r * 1.1, 7, r * 0.7, 3.5); g.fill(); g.fillRect(x - 10, y - r * 0.45, 6, 4); g.fillRect(x + 4, y - r * 0.55, 6, 4); break;
    case 'swamp': g.fillStyle = 'rgba(30,60,50,.75)'; g.beginPath(); g.ellipse(x, y + 4, r * 1.3, r * 0.7, 0, 0, 6.3); g.fill(); g.strokeStyle = '#3f3426'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x - 2, y - r); g.lineTo(x - 10, y - r - 8); g.moveTo(x - 1, y - r * 0.6); g.lineTo(x + 9, y - r - 2); g.stroke(); break;
    case 'lava': { const k = 0.6 + Math.sin(t * 2 + x) * 0.2; g.fillStyle = '#2a1410'; g.beginPath(); g.ellipse(x, y, r * 1.4, r * 0.9, 0, 0, 6.3); g.fill(); g.fillStyle = `rgba(249,115,22,${k})`; g.beginPath(); g.ellipse(x, y, r * 1.05, r * 0.6, 0, 0, 6.3); g.fill(); g.fillStyle = `rgba(253,224,71,${k * 0.7})`; g.beginPath(); g.ellipse(x - 3, y - 2, r * 0.4, r * 0.2, 0, 0, 6.3); g.fill(); break; }
    case 'grave': D.shadow(g, x + 4, y + 8, r * 0.7, r * 0.3, 0.3); g.fillStyle = '#6b7280'; g.beginPath(); g.roundRect(x - 9, y - 18, 18, 24, [9, 9, 2, 2]); g.fill(); g.fillStyle = '#4b5563'; g.fillRect(x - 1.5, y - 13, 3, 11); g.fillRect(x - 5, y - 10, 10, 3); break;
    case 'house': D.shadow(g, x + 8, y + 30, 50, 14, 0.3); g.fillStyle = '#a0522d'; g.fillRect(x - 40, y - 24, 80, 50); g.fillStyle = '#7f1d1d'; g.beginPath(); g.moveTo(x - 48, y - 22); g.lineTo(x, y - 56); g.lineTo(x + 48, y - 22); g.fill(); g.fillStyle = '#3f1d0c'; g.fillRect(x - 9, y + 4, 18, 22); g.fillStyle = '#fde68a'; g.fillRect(x - 32, y - 12, 14, 12); g.fillRect(x + 18, y - 12, 14, 12); break;
    default: D.shadow(g, x + 5, y + 8, r, r * 0.5, 0.3); g.fillStyle = '#6b6560'; g.beginPath(); g.ellipse(x, y, r, r * 0.75, 0, 0, 6.3); g.fill(); g.fillStyle = '#857e77'; g.beginPath(); g.ellipse(x - 3, y - 4, r * 0.6, r * 0.4, 0, 0, 6.3); g.fill();
  }
}
// ------------------------------------------------------------ personnages, monstres, PNJ
const WEAPON_DRAW = {
  epee: g => { g.fillStyle = '#d6d3d1'; g.fillRect(10, -2, 20, 4); g.fillStyle = '#78350f'; g.fillRect(6, -4, 4, 8); },
  baton: g => { g.strokeStyle = '#8b5a2b'; g.lineWidth = 3; g.beginPath(); g.moveTo(6, 6); g.lineTo(26, -10); g.stroke(); D.circle(g, 27, -11, 4, '#93c5fd'); },
  arc: g => { g.strokeStyle = '#8b5a2b'; g.lineWidth = 3; g.beginPath(); g.arc(12, 0, 14, -1.3, 1.3); g.stroke(); g.strokeStyle = '#e7e5e4'; g.lineWidth = 1; g.beginPath(); g.moveTo(12 + Math.cos(-1.3) * 14, Math.sin(-1.3) * 14); g.lineTo(12 + Math.cos(1.3) * 14, Math.sin(1.3) * 14); g.stroke(); },
  dagues: g => { g.fillStyle = '#e5e7eb'; g.fillRect(10, -7, 12, 3); g.fillRect(10, 4, 12, 3); },
};
function drawHero(g, p, t, isMe) {
  const cls = ST.classes[p.c] || {}, race = ST.races[p.r] || {};
  D.shadow(g, p.x, p.y + 14, 16, 7, 0.35);
  if (p.god) { g.strokeStyle = `rgba(253,224,71,${0.5 + Math.sin(t * 6) * 0.3})`; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 22, 0, 6.3); g.stroke(); }
  g.save(); g.translate(p.x, p.y); if (p.d) { g.globalAlpha = 0.4; g.rotate(1.4); }
  const bob = Math.sin(t * 10 + p.id) * (p.mv ? 1.5 : 0); g.translate(0, bob);
  g.save(); g.scale(p.fx || 1, 1); WEAPON_DRAW[cls.weaponType]?.(g); g.restore();
  D.circle(g, 0, 4, 13, cls.color || '#888', 'rgba(0,0,0,.5)', 2);
  D.circle(g, 0, -10, 9, race.skin || '#e2b08a', 'rgba(0,0,0,.4)', 1.5);
  if (p.r === 'orc') { g.fillStyle = '#f5f5f4'; g.fillRect(-4, -6, 2, 4); g.fillRect(2, -6, 2, 4); }
  if (p.r === 'elfe') { g.fillStyle = race.skin; g.beginPath(); g.moveTo(-8, -12); g.lineTo(-15, -17); g.lineTo(-7, -9); g.moveTo(8, -12); g.lineTo(15, -17); g.lineTo(7, -9); g.fill(); }
  if (p.r === 'nain') { g.fillStyle = '#a16207'; g.beginPath(); g.ellipse(0, -4, 7, 6, 0, 0, 3.15); g.fill(); }
  if (p.r === 'mortvivant') { g.fillStyle = '#facc15'; g.fillRect(-4, -12, 2, 2); g.fillRect(2, -12, 2, 2); } else { g.fillStyle = '#1c1917'; g.fillRect(-4, -12, 2, 2); g.fillRect(2, -12, 2, 2); }
  g.restore();
  const name = (p.g ? `<${p.g}> ` : '') + p.n;
  D.text(g, name, p.x, p.y - 30, { size: 12, color: isMe ? '#e8b860' : p.grp ? '#93c5fd' : '#efe9de', weight: 600 });
  if (!isMe) D.bar(g, p.x - 18, p.y - 24, 36, 4, p.hp / p.m, '#4cc38a');
}
const diffCol = (ml, pl) => ml - pl >= 5 ? '#ef4444' : ml - pl >= 3 ? '#f97316' : ml - pl >= -2 ? '#facc15' : ml - pl >= -5 ? '#4cc38a' : '#9ca3af';
function drawMob(g, m, t, sel) {
  const def = m.b ? ST.bosses[m.d] : ST.mobs[m.d]; if (!def) return; const s = def.size, col = def.color, sh = def.shape, w = Math.sin(t * 8 + m.id) * 2;
  D.shadow(g, m.x, m.y + s * 0.6, s * 0.9, s * 0.4, 0.35);
  if (sel) { g.strokeStyle = '#e0a84a'; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.ellipse(m.x, m.y + s * 0.5, s + 8, (s + 8) * 0.45, 0, 0, 6.3); g.stroke(); g.setLineDash([]); }
  if (m.b) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(m.x, m.y, s * 0.3, m.x, m.y, s * 1.6); gr.addColorStop(0, col + '55'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.arc(m.x, m.y, s * 1.6, 0, 6.3); g.fill(); g.restore(); }
  g.save(); g.translate(m.x, m.y);
  const body = (rx, ry, c = col) => { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.5; g.stroke(); };
  const eyes = (y = -s * 0.3, c = '#fef08a', dx = s * 0.25) => { g.fillStyle = c; g.beginPath(); g.arc(-dx, y, Math.max(1.6, s * 0.08), 0, 6.3); g.arc(dx, y, Math.max(1.6, s * 0.08), 0, 6.3); g.fill(); };
  switch (sh) {
    case 'beast': for (const lx of [-0.5, -0.2, 0.2, 0.5]) { g.fillStyle = col; g.fillRect(lx * s - 2, s * 0.3 + (lx > 0 ? w : -w) * 0.6, 4, s * 0.4); } body(s, s * 0.6); D.circle(g, s * 0.85, -s * 0.25, s * 0.42, col, 'rgba(0,0,0,.45)', 1.5); g.fillStyle = '#111'; g.beginPath(); g.arc(s * 1.0, -s * 0.35, 1.8, 0, 6.3); g.fill(); break;
    case 'spider': g.strokeStyle = col; g.lineWidth = 2.5; for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(sd * s * 0.9, -s * 0.4 + k * s * 0.3 + w, sd * s * 1.3, s * 0.1 + k * s * 0.3); g.stroke(); } body(s * 0.7, s * 0.6); eyes(-s * 0.2, '#ef4444', s * 0.18); break;
    case 'slime': { const sq = 1 + Math.sin(t * 6 + m.id) * 0.08; g.scale(1 / sq, sq); body(s, s * 0.7); eyes(-s * 0.15, '#fff'); break; }
    case 'crab': g.strokeStyle = col; g.lineWidth = 3; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * s * 0.6, -s * 0.2); g.lineTo(sd * s * 1.1, -s * 0.7); g.stroke(); D.circle(g, sd * s * 1.15, -s * 0.8, s * 0.3, col); } body(s, s * 0.6); eyes(-s * 0.5, '#111'); break;
    case 'elemental': { g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { g.fillStyle = col + '66'; g.beginPath(); g.arc(Math.sin(t * 3 + k * 2) * s * 0.25, Math.cos(t * 2 + k) * s * 0.2 - k * 3, s * (0.9 - k * 0.2), 0, 6.3); g.fill(); } g.restore(); body(s * 0.6, s * 0.7); eyes(-s * 0.2, '#fff'); break; }
    case 'ghost': g.globalAlpha = 0.8; g.fillStyle = col; g.beginPath(); g.moveTo(-s * 0.8, s * 0.6); g.quadraticCurveTo(-s, -s, 0, -s); g.quadraticCurveTo(s, -s, s * 0.8, s * 0.6); for (let k = 0; k < 4; k++) g.quadraticCurveTo(s * 0.6 - k * s * 0.4, s * (k % 2 ? 0.4 : 0.9) + w, s * 0.4 - k * s * 0.4, s * 0.6); g.fill(); g.globalAlpha = 1; eyes(-s * 0.3, '#1e1b4b'); break;
    case 'dragon': { const fl = Math.sin(t * 5 + m.id) * 0.4; g.fillStyle = shade(col, -0.25); for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, -s * 0.2); g.quadraticCurveTo(sd * s * 1.4, -s * (1 + fl), sd * s * 1.7, -s * 0.1); g.quadraticCurveTo(sd * s, s * 0.1, 0, s * 0.2); g.fill(); } body(s * 0.8, s * 0.6); D.circle(g, s * 0.9, -s * 0.3, s * 0.38, col, 'rgba(0,0,0,.45)', 1.5); eyes(-s * 0.4, '#fde047', s * 0.1); g.translate(s * 0.9, 0); break; }
    case 'undead': case 'humanoid': case 'troll': case 'pharaoh': case 'lich': {
      const k = sh === 'troll' ? 1.2 : 1; body(s * 0.75 * k, s * 0.6 * k, sh === 'undead' ? shade(col, -0.2) : shade(col, -0.1));
      D.circle(g, 0, -s * 0.65 * k, s * 0.42 * k, sh === 'undead' || sh === 'lich' ? '#d6d3d1' : sh === 'troll' ? '#6b8f71' : '#e2b08a', 'rgba(0,0,0,.4)', 1.5);
      if (sh === 'pharaoh') { g.fillStyle = '#facc15'; g.fillRect(-s * 0.45, -s * 1.05, s * 0.9, s * 0.25); g.fillStyle = '#1d4ed8'; g.fillRect(-s * 0.45, -s * 0.9, s * 0.9, s * 0.08); }
      if (sh === 'lich') { g.fillStyle = '#a5b4fc'; g.beginPath(); g.moveTo(-s * 0.4, -s * 0.95); for (let i = 0; i < 5; i++) { g.lineTo(-s * 0.4 + i * s * 0.2, -s * (1.25 + (i % 2) * 0.15)); g.lineTo(-s * 0.3 + i * s * 0.2, -s * 0.95); } g.fill(); }
      eyes(-s * 0.68 * k, sh === 'undead' || sh === 'lich' ? '#67e8f9' : '#111', s * 0.15 * k);
      g.fillStyle = sh === 'troll' ? '#57534e' : '#a8a29e'; g.fillRect(s * 0.55 * k, -s * 0.2, s * 0.6, 3); break;
    }
    default: body(s * 0.8, s * 0.7); eyes();
  }
  g.restore();
  if (m.st) D.text(g, '💫', m.x, m.y - s - 18, { size: 14, stroke: false });
  const lvl = def.level, pl = me()?.lvl || 1;
  D.text(g, `${def.name}`, m.x, m.y - s - 14, { size: m.b ? 14 : 11.5, color: m.b ? '#fca5a5' : diffCol(lvl, pl), weight: 600 });
  if (m.hp < m.m || sel) D.bar(g, m.x - s, m.y - s - 6, s * 2, 5, m.hp / m.m, m.b ? '#ef4444' : '#dc2626');
}
function shade(c, k) { const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
function npcMarker(n) {
  const ch = me(); if (!ch) return '';
  const Q = ST.quests; let mark = '';
  for (const [qid] of Object.entries(ch.quests.active)) if (Q[qid]?.turnIn === n.id && questDone(qid, n.id)) return '?';
  for (const q of Object.values(Q)) if (q.giver === n.id && canTake(q)) mark = '!';
  return mark;
}
const today = () => new Date().toISOString().slice(0, 10);
function canTake(q) { const c = me(), Qs = c.quests; if (Qs.active[q.id]) return false; if (q.type === 'daily') { if (Qs.daily?.day === today() && Qs.daily.done.includes(q.id)) return false; } else if (Qs.done.includes(q.id)) return false; return c.lvl >= q.level - 2 && (q.requires || []).every(r => Qs.done.includes(r)); }
const count = id => me().inv.reduce((a, s) => a + (s.id === id ? s.n : 0), 0);
function questDone(qid, atNpc) { const q = ST.quests[qid], st = me().quests.active[qid]; if (!q || !st) return false; return q.objectives.every((o, i) => o.type === 'collect' ? count(o.target) >= o.count : o.type === 'deliver' ? count(o.target) >= o.count && (atNpc === undefined || atNpc === o.npc) : st.prog[i] >= o.count); }
function objText(o, i, st) {
  const n = o.type === 'collect' || o.type === 'deliver' ? Math.min(o.count, count(o.target)) : st?.prog[i] ?? 0;
  const tg = { kill: () => ST.mobs[o.target]?.name, collect: () => IT(o.target).name, deliver: () => `${IT(o.target).name} → ${ST.npcs[o.npc]?.name}`, explore: () => ST.zones[o.target]?.name, talk: () => ST.npcs[o.target]?.name, dungeon: () => ST.dungeons[o.target]?.name }[o.type]?.() || o.target;
  const verb = { kill: 'Tuer', collect: 'Récolter', deliver: 'Livrer', explore: 'Explorer', talk: 'Parler à', dungeon: 'Terminer le donjon' }[o.type];
  return { txt: `${verb} ${tg}${o.count > 1 ? ` (${n}/${o.count})` : ''}`, ok: n >= o.count };
}

// ------------------------------------------------------------ rendu du monde
function frame(dt, nowMs) {
  if (!S || S.screen !== 'world' || !stage) return;
  const t = nowMs / 1000, m = me(), g = stage.g;
  // prédiction locale du déplacement (le serveur corrige)
  const ix = (held.right ? 1 : 0) - (held.left ? 1 : 0) + (input?.joy.x || 0), iy = (held.down ? 1 : 0) - (held.up ? 1 : 0) + (input?.joy.y || 0);
  const L = Math.hypot(ix, iy), nx = L > 1 ? ix / L : ix, ny = L > 1 ? iy / L : iy;
  const inS = `${nx.toFixed(2)},${ny.toFixed(2)}`; if (inS !== lastIn && !m.dead) { lastIn = inS; send({ type: 'in', x: +nx.toFixed(2), y: +ny.toFixed(2) }); }
  if (!pred || Math.hypot(pred.x - m.x, pred.y - m.y) > 160) pred = { x: m.x, y: m.y };
  if (!m.dead) { pred.x += nx * m.st.speed * dt * 0.95; pred.y += ny * m.st.speed * dt * 0.95; }
  pred.x += (m.x - pred.x) * Math.min(1, dt * 6); pred.y += (m.y - pred.y) * Math.min(1, dt * 6);
  stage.follow(pred.x, pred.y, dt, 10, stage.w < 700 ? 1.6 : 1.05); stage.begin(dt);
  const v = stage.view(), inside = o => o.x > v.x0 - 120 && o.x < v.x1 + 120 && o.y > v.y0 - 120 && o.y < v.y1 + 120;
  if (m.inst) { // donjon
    const Dg = ST.dungeons[m.dungeon]; g.fillStyle = groundPattern(g, Dg.theme.ground, Dg.theme.ground2, 7); g.fillRect(0, 0, Dg.size.w, Dg.size.h);
    g.strokeStyle = Dg.theme.wall; g.lineWidth = 40; g.strokeRect(-20, -20, Dg.size.w + 40, Dg.size.h + 40);
    g.fillStyle = 'rgba(255,255,255,.04)'; for (let x = 0; x < Dg.size.w; x += 80) g.fillRect(x, 0, 2, Dg.size.h);
    portal(g, 60, Dg.size.h / 2, t, 'Sortie', '#60a5fa');
  } else {
    for (const z of Object.values(ST.zones)) { const r = z.rect; if (r.x > v.x1 || r.x + r.w < v.x0 || r.y > v.y1 || r.y + r.h < v.y0) continue; g.fillStyle = groundPattern(g, z.theme.ground, z.theme.ground2, r.x + r.y + 3); g.fillRect(r.x, r.y, r.w, r.h); }
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 6; for (const z of Object.values(ST.zones)) g.strokeRect(z.rect.x, z.rect.y, z.rect.w, z.rect.h);
    // place de la capitale
    const T = ST.town; g.fillStyle = 'rgba(200,190,160,.35)'; g.beginPath(); g.arc(T.x, T.y - 80, 300, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(80,70,50,.4)'; g.lineWidth = 3; g.beginPath(); g.arc(T.x, T.y - 80, 300, 0, 6.3); g.stroke();
    D.circle(g, T.x, T.y - 80, 34, '#7c8a96', '#475569', 4); g.save(); g.globalCompositeOperation = 'lighter'; D.circle(g, T.x, T.y - 80, 24, `rgba(125,211,252,${0.5 + Math.sin(t * 2) * 0.15})`); g.restore();
    for (const d of Object.values(ST.dungeons)) if (inside(d.entrance)) portal(g, d.entrance.x, d.entrance.y, t, `${d.name} (niv. ${d.level})`, '#a855f7');
    for (const n of S.nodes) if (inside(n)) { const it = IT(n.i); D.shadow(g, n.x, n.y + 8, 12, 5, 0.3); g.save(); g.globalCompositeOperation = 'lighter'; D.circle(g, n.x, n.y, 16 + Math.sin(t * 3 + n.id) * 2, 'rgba(253,224,71,.18)'); g.restore(); D.text(g, itemIcon(it), n.x, n.y, { size: 20, stroke: false }); }
    const sorted = ST.obs.filter(inside);
    for (const o of sorted) if (o.k === 'swamp' || o.k === 'lava') drawObs(g, o, t);
  }
  // entités triées par profondeur (y)
  const ents = [];
  if (!m.inst) { for (const o of ST.obs) if (o.k !== 'swamp' && o.k !== 'lava' && inside(o)) ents.push({ y: o.y, f: () => drawObs(g, o, t) }); for (const n of Object.values(ST.npcs)) if (inside(n)) ents.push({ y: n.y, f: () => drawNpc(g, n, t) }); }
  const mobs = interp.m.all ? interp.m.all() : [], players = interp.p.all();
  for (const mb of mobs) ents.push({ y: mb.y, f: () => drawMob(g, mb, t, mb.id === m.target) });
  for (const p of players) ents.push({ y: p.y, f: () => drawHero(g, p, t, false) });
  ents.push({ y: pred.y, f: () => drawHero(g, { id: 0, n: m.name, x: pred.x, y: pred.y, c: m.cls, r: m.race, l: m.lvl, hp: m.hp, m: m.st.maxHp, d: m.dead, mv: L > 0.1, fx: ix < 0 ? -1 : 1, god: m.god, g: S.guild?.tag }, t, true) });
  // zones d'attaque des boss (à esquiver)
  for (const tg of S.tele || []) drawTele(g, tg);
  ents.sort((a, b) => a.y - b.y); for (const e of ents) e.f();
  // animations de sorts
  for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; a.t += dt; if (a.t > a.d) { anims.splice(i, 1); continue; } a.draw(g, a.t / a.d); }
  parts.update(dt); parts.draw(g); floats.update(dt); floats.draw(g);
  stage.screen();
  if (m.inst) { const p = stage.toScreen(pred.x, pred.y), lights = [{ x: p.x, y: p.y, r: 380 * stage.cam.zoom }]; for (const q of players) { const s2 = stage.toScreen(q.x, q.y); lights.push({ x: s2.x, y: s2.y, r: 260 * stage.cam.zoom }); } D.darkness(g, stage.w, stage.h, 0.55, lights); }
  drawMini(t);
  if (!(Math.floor(t * 4) % 2)) updateCds();
}
function portal(g, x, y, t, label, col) {
  g.save(); g.translate(x, y); for (let k = 0; k < 3; k++) { g.rotate(t * (0.8 + k * 0.4)); g.strokeStyle = col; g.globalAlpha = 0.6 - k * 0.15; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 34 - k * 8, 22 - k * 5, 0, 0, 4.5); g.stroke(); }
  g.restore(); g.save(); g.globalCompositeOperation = 'lighter'; D.circle(g, x, y, 20, col + '55'); g.restore(); D.text(g, label, x, y - 40, { size: 12, color: '#e9d5ff', weight: 600 });
}
function drawNpc(g, n, t) {
  D.shadow(g, n.x, n.y + 14, 16, 7, 0.35); D.circle(g, n.x, n.y + 4, 13, n.color, 'rgba(0,0,0,.5)', 2); D.circle(g, n.x, n.y - 10, 9, '#e2b08a', 'rgba(0,0,0,.4)', 1.5);
  D.text(g, n.name, n.x, n.y - 30, { size: 12, color: '#93c5fd', weight: 600 });
  const mk = npcMarker(n); if (mk) D.text(g, mk, n.x, n.y - 50 + Math.sin(t * 3) * 3, { size: 24, color: mk === '?' ? '#4cc38a' : '#e0a84a', weight: 700 });
  if (n.role === 'merchant' || n.shop) D.text(g, '🪙', n.x + 16, n.y - 14, { size: 12, stroke: false });
}
function drawTele(g, tg) {
  g.save(); const red = 'rgba(229,72,77,', p = clamp(tg.p, 0, 1);
  if (tg.k === 'circle') { g.fillStyle = red + '.18)'; g.beginPath(); g.arc(tg.x, tg.y, tg.r, 0, 6.3); g.fill(); g.fillStyle = red + '.35)'; g.beginPath(); g.arc(tg.x, tg.y, tg.r * p, 0, 6.3); g.fill(); g.strokeStyle = red + '.9)'; g.lineWidth = 2; g.beginPath(); g.arc(tg.x, tg.y, tg.r, 0, 6.3); g.stroke(); }
  if (tg.k === 'nova') { g.fillStyle = red + '.22)'; g.beginPath(); g.arc(tg.x, tg.y, tg.r, 0, 6.3); g.arc(tg.x, tg.y, tg.safe, 0, 6.3, true); g.fill('evenodd'); g.strokeStyle = 'rgba(76,195,138,.9)'; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.arc(tg.x, tg.y, tg.safe, 0, 6.3); g.stroke(); g.setLineDash([]); D.text(g, 'Abritez-vous ici', tg.x, tg.y + tg.safe + 16, { size: 12, color: '#86efac' }); g.fillStyle = red + '.3)'; g.beginPath(); g.arc(tg.x, tg.y, tg.safe + (tg.r - tg.safe) * p, 0, 6.3); g.arc(tg.x, tg.y, tg.safe, 0, 6.3, true); g.fill('evenodd'); }
  if (tg.k === 'line') { g.translate(tg.x, tg.y); g.rotate(tg.a); g.fillStyle = red + '.18)'; g.fillRect(0, -tg.w / 2, tg.len, tg.w); g.fillStyle = red + '.35)'; g.fillRect(0, -tg.w / 2, tg.len * p, tg.w); g.strokeStyle = red + '.9)'; g.lineWidth = 2; g.strokeRect(0, -tg.w / 2, tg.len, tg.w); }
  g.restore();
}
// ------------------------------------------------------------ mini-carte et carte du monde
function drawMini(t) {
  const cv = ui.mini, x = cv.getContext('2d'), m = me(), W = cv.width, H = cv.height;
  x.fillStyle = '#0d0c0a'; x.fillRect(0, 0, W, H);
  if (m.inst) { const Dg = ST.dungeons[m.dungeon], k = Math.min(W / Dg.size.w, H / Dg.size.h); x.fillStyle = Dg.theme.ground; x.fillRect(0, 0, Dg.size.w * k, Dg.size.h * k); dots(x, k, 0, 0); return; }
  const R = 900, k = W / (R * 2), ox = pred.x - R, oy = pred.y - R;
  for (const z of Object.values(ST.zones)) { x.fillStyle = z.theme.ground; x.fillRect((z.rect.x - ox) * k, (z.rect.y - oy) * k, z.rect.w * k, z.rect.h * k); }
  for (const d of Object.values(ST.dungeons)) { x.fillStyle = '#a855f7'; x.beginPath(); x.arc((d.entrance.x - ox) * k, (d.entrance.y - oy) * k, 4, 0, 6.3); x.fill(); }
  for (const n of Object.values(ST.npcs)) { const mk = npcMarker(n); x.fillStyle = mk === '?' ? '#4cc38a' : mk ? '#e0a84a' : '#93c5fd'; x.fillRect((n.x - ox) * k - 2, (n.y - oy) * k - 2, 4, 4); }
  dots(x, k, ox, oy);
}
function dots(x, k, ox, oy) {
  for (const mb of S.mobs) { x.fillStyle = mb.b ? '#ef4444' : '#fca5a5'; x.fillRect((mb.x - ox) * k - 1, (mb.y - oy) * k - 1, mb.b ? 5 : 2.5, mb.b ? 5 : 2.5); }
  for (const p of S.players) { x.fillStyle = p.grp ? '#60a5fa' : '#efe9de'; x.beginPath(); x.arc((p.x - ox) * k, (p.y - oy) * k, 2.5, 0, 6.3); x.fill(); }
  x.fillStyle = '#e0a84a'; x.beginPath(); x.arc((pred.x - ox) * k, (pred.y - oy) * k, 4, 0, 6.3); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 1; x.stroke();
}
function worldMap() {
  const W = ST.world, cv = document.createElement('canvas'), sc = Math.min(700 / W.w, 520 / W.h); cv.width = W.w * sc; cv.height = W.h * sc; cv.style.cssText = 'width:100%;max-width:700px;border-radius:12px;display:block;margin:0 auto';
  const x = cv.getContext('2d');
  for (const z of Object.values(ST.zones)) { const r = z.rect; x.fillStyle = z.theme.ground; x.fillRect(r.x * sc, r.y * sc, r.w * sc, r.h * sc); x.strokeStyle = 'rgba(0,0,0,.4)'; x.strokeRect(r.x * sc, r.y * sc, r.w * sc, r.h * sc);
    x.fillStyle = '#fff'; x.font = '600 13px Figtree'; x.textAlign = 'center'; x.strokeStyle = 'rgba(0,0,0,.75)'; x.lineWidth = 3; x.strokeText(z.name, (r.x + r.w / 2) * sc, (r.y + r.h / 2) * sc); x.fillText(z.name, (r.x + r.w / 2) * sc, (r.y + r.h / 2) * sc); x.font = '500 11px Figtree'; const lv = z.safe ? 'Zone sûre' : `Niveaux ${z.level[0]}–${z.level[1]}`; x.strokeText(lv, (r.x + r.w / 2) * sc, (r.y + r.h / 2) * sc + 15); x.fillText(lv, (r.x + r.w / 2) * sc, (r.y + r.h / 2) * sc + 15); }
  for (const d of Object.values(ST.dungeons)) { x.fillStyle = '#a855f7'; x.beginPath(); x.arc(d.entrance.x * sc, d.entrance.y * sc, 5, 0, 6.3); x.fill(); x.fillStyle = '#e9d5ff'; x.font = '500 10px Figtree'; x.fillText(d.name, d.entrance.x * sc, d.entrance.y * sc - 8); }
  for (const n of Object.values(ST.npcs)) { const mk = npcMarker(n); if (mk) { x.fillStyle = mk === '?' ? '#4cc38a' : '#e0a84a'; x.font = '700 14px Figtree'; x.fillText(mk, n.x * sc, n.y * sc); } }
  const m = me(); if (!m.inst) { x.fillStyle = '#e0a84a'; x.beginPath(); x.arc(pred.x * sc, pred.y * sc, 6, 0, 6.3); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 2; x.stroke(); }
  return cv;
}

// ------------------------------------------------------------ interface (HUD)
function buildUI() {
  root.innerHTML = ''; root._h = '';
  stage = new Stage(root, { bg: '#0e0d0b' });
  input = new Input(stage, { touch: true });
  parts = new Particles(); floats = new Floaters();
  const el = document.createElement('div'); el.className = 'mo-ui'; root.appendChild(el);
  el.innerHTML = `<div class="mo-frame"><div class="mo-uf" data-p="me"></div><div class="mo-grp" data-p="grp"></div></div><div class="mo-target" data-p="target"></div>
    <div class="mo-mini"><canvas width="190" height="190"></canvas><div class="mo-zone" data-p="zone"></div><div class="mo-btns">
      <button class="mo-mb" data-w="inv" title="Sac et personnage">🎒</button><button class="mo-mb" data-w="quests" title="Journal de quêtes">📜</button><button class="mo-mb" data-w="map" title="Carte du monde">🗺️</button><button class="mo-mb" data-w="talents" title="Talents">🌳</button>
      <button class="mo-mb" data-w="social" title="Social">👥</button><button class="mo-mb" data-w="keys" title="Options et touches">⚙️</button><button class="mo-mb" data-act="interact" title="Parler / récolter / entrer">💬</button><button class="mo-mb" data-act="logout" title="Changer de personnage">🚪</button></div></div>
    <div class="mo-tracker" data-p="track"></div>
    <div class="mo-chat"><div class="tabs">${[['general', 'Général'], ['group', 'Groupe'], ['guild', 'Guilde'], ['whisper', 'Privé']].map(([k, l]) => `<button data-tab="${k}" class="${k === chatTab ? 'on' : ''}">${l}</button>`).join('')}</div><div class="log"></div><form><input maxlength="200" placeholder="Message (/w Nom pour chuchoter)"></form></div>
    <div class="mo-bottom"><div class="mo-actbar" data-p="bar"></div><div class="mo-xp"><i></i></div></div>
    <div data-p="win"></div><div data-p="fx"></div>`;
  ui.el = el; for (const p of el.querySelectorAll('[data-p]')) ui[p.dataset.p] = p; ui.mini = el.querySelector('.mo-mini canvas'); ui.log = el.querySelector('.mo-chat .log'); ui.chatIn = el.querySelector('.mo-chat input'); ui.xp = el.querySelector('.mo-xp i');
  el.querySelectorAll('[data-w]').forEach(b => b.onclick = () => openWin(b.dataset.w));
  el.querySelector('[data-act="interact"]').onclick = interact;
  el.querySelector('[data-act="logout"]').onclick = () => { if (confirm('Revenir à l’écran des personnages ?')) send({ type: 'logout' }); };
  el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { chatTab = b.dataset.tab; el.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b)); renderLog(); });
  el.querySelector('.mo-chat form').onsubmit = e => { e.preventDefault(); sendChat(ui.chatIn.value); ui.chatIn.value = ''; ui.chatIn.blur(); };
  stage.canvas.addEventListener('pointerdown', onClickWorld);
  stopLoop = loop(frame); renderLog();
}
function sendChat(txt) {
  txt = txt.trim(); if (!txt) return; let ch = chatTab, to;
  const m = /^\/(w|p|g|gu|s)\s+(.*)$/i.exec(txt);
  if (m) { const c = m[1].toLowerCase(); if (c === 'w') { const sp = m[2].indexOf(' '); to = m[2].slice(0, sp); txt = m[2].slice(sp + 1); ch = 'whisper'; } else { ch = { p: 'group', g: 'group', gu: 'guild', s: 'general' }[c]; txt = m[2]; } }
  else if (ch === 'whisper') { to = winData.lastWhisper; if (!to) { sysMsg('Pour chuchoter : /w Nom message'); return; } }
  send({ type: 'say', ch, to, text: txt });
}
function sysMsg(t, cls = 'sys') { chatLog.push({ ch: 'sys', cls, html: esc(t) }); renderLog(); }
function renderLog() {
  const show = chatLog.filter(l => chatTab === 'general' || l.ch === chatTab || l.ch === 'sys').slice(-80);
  ui.log.innerHTML = show.map(l => `<div class="${l.cls || ''}">${l.html}</div>`).join(''); ui.log.scrollTop = 1e9;
}
function frameHTML(name, lvl, hp, max, res, rmax, rtype, eff = []) {
  return `<div class="nm"><span>${esc(name)}</span><small>niv. ${lvl}</small></div><div class="mo-bar mo-hp"><i style="width:${hp / max * 100}%"></i><b>${Math.round(hp)} / ${max}</b></div>
    ${rmax != null ? `<div class="mo-bar mo-res ${rtype}"><i style="width:${res / rmax * 100}%"></i><b>${Math.round(res)} / ${rmax} ${RES[rtype]}</b></div>` : ''}
    ${eff.length ? `<div class="mo-eff">${eff.map(e => `<span>${{ shield: '🛡️', dot: '☠️', hot: '💚', stun: '💫', slow: '🐌', buff: '⬆️' }[e.type] || '•'} ${e.left}s</span>`).join('')}</div>` : ''}`;
}
function renderHUD() {
  const m = me();
  ui.me.innerHTML = frameHTML(m.name, m.lvl, m.hp, m.st.maxHp, m.res, m.st.maxRes, m.st.resource, m.effects);
  const tg = S.mobs.find(x => x.id === m.target);
  if (tg) { const def = tg.b ? ST.bosses[tg.d] : ST.mobs[tg.d]; ui.target.innerHTML = `<div class="mo-uf">${frameHTML(def.name, def.level, tg.hp, tg.m)}</div>`; } else ui.target.innerHTML = '';
  ui.grp.innerHTML = S.group ? S.group.members.filter(g => g.id !== S.pid).map(g => `<div class="mo-uf" data-ally="${g.id}" style="cursor:pointer">${frameHTML(g.n, g.l, g.hp, g.m)}</div>`).join('') : '';
  ui.grp.querySelectorAll('[data-ally]').forEach(b => b.onclick = () => { winData.ally = +b.dataset.ally || b.dataset.ally; sysMsg('Allié sélectionné pour les soins'); });
  const z = m.inst ? null : ST.zones[m.zone];
  ui.zone.innerHTML = m.inst ? `${esc(ST.dungeons[m.dungeon].name)}<small>${m.cleared ? 'Terminé · sortie à gauche' : 'Donjon'}</small>` : `${esc(z?.name || '')}<small>${z?.safe ? 'Zone sûre' : `Niveaux ${z?.level[0]}–${z?.level[1]}`}</small>`;
  ui.xp.style.width = `${m.xp / m.next * 100}%`; ui.xp.parentElement.title = `${m.xp} / ${m.next} XP`;
  // barre de sorts
  const bar = m.bar || [];
  const html = Array.from({ length: 8 }, (_, i) => { const id = bar[i], sk = ST.skills[id]; if (!sk) return `<button class="mo-sk off" data-sk="${i}"><kbd>${keyLabel(keys['s' + (i + 1)], azerty)}</kbd></button>`;
    const learned = m.allSkills || m.god || ST.classes[m.cls].skills.some(k => k.skill === id && k.level <= m.lvl);
    return `<button class="mo-sk ${learned ? '' : 'off'} ${m.res < sk.cost && !m.god ? 'nores' : ''}" data-sk="${i}" data-id="${id}"><kbd>${keyLabel(keys['s' + (i + 1)], azerty)}</kbd>${sk.icon || '✦'}<span class="cd" style="--p:0%;display:none"></span></button>`; }).join('');
  if (ui.bar._h !== html) { ui.bar._h = html; ui.bar.innerHTML = html; ui.bar.querySelectorAll('[data-sk]').forEach(b => { b.onclick = () => useSlot(+b.dataset.sk); b.onmouseenter = e => b.dataset.id && tip(e, skillTip(b.dataset.id)); b.onmouseleave = untip; }); }
  updateCds();
  // suivi des quêtes
  const act = Object.entries(m.quests.active).slice(0, 5);
  ui.track.innerHTML = act.map(([qid, st]) => { const q = ST.quests[qid]; if (!q) return ''; const done = questDone(qid); return `<div class="q"><b>${esc(q.name)}${done ? ' <span class="ok">✓</span>' : ''}</b>${done ? `<span class="ok">À rendre : ${esc(ST.npcs[q.turnIn].name)}</span>` : q.objectives.map((o, i) => { const r = objText(o, i, st); return `<div class="${r.ok ? 'ok' : ''}">${esc(r.txt)}</div>`; }).join('')}</div>`; }).join('');
  // mort
  ui.fx.innerHTML = m.dead ? `<div class="mo-dead"><div>Vous êtes mort<br><small style="font-size:15px;color:#aaa398">Retour à la vie dans ${m.respawn} s</small></div></div>` : '';
  if (win) renderWin();
}
function updateCds() {
  const m = me(); if (!m || !ui.bar) return;
  ui.bar.querySelectorAll('[data-id]').forEach(b => { const sk = ST.skills[b.dataset.id], cd = m.cds[b.dataset.id] || 0, el2 = b.querySelector('.cd'); const left = Math.max(cd, m.gcd); if (left > 0.05) { el2.style.display = ''; el2.style.setProperty('--p', `${Math.min(100, left / Math.max(sk.cooldown, 1) * 100)}%`); el2.textContent = cd > 1 ? Math.ceil(cd) : ''; } else el2.style.display = 'none'; });
}
const skillTip = id => { const sk = ST.skills[id], cl = ST.classes[me().cls].skills.find(k => k.skill === id); return `<b>${sk.icon || ''} ${esc(sk.name)}</b><br><span style="color:#aaa398">${sk.cost ? `${sk.cost} ${RES[me().st.resource]} · ` : ''}${sk.cooldown ? `recharge ${sk.cooldown} s · ` : ''}${sk.range ? `portée ${Math.round(sk.range / 40)} m` : 'sur soi'}</span><br>${esc(sk.description)}${cl && cl.level > me().lvl ? `<br><span style="color:#f2a3a5">Débloqué au niveau ${cl.level}</span>` : ''}`; };
function itemTip(id) { const it = IT(id), m = me(); return `<b class="rar-${it.rarity}">${esc(it.name)}</b><br><span style="color:#aaa398">${RNAME[it.rarity]} · niveau ${it.level}${it.slot ? ` · ${SLOTS.find(s => s[0] === it.slot)?.[1]}` : ''}</span>${it.stats ? '<br>' + Object.entries(it.stats).map(([k, v]) => `+${v} ${STATN[k] || k}`).join('<br>') : ''}${it.use ? `<br>${it.use.heal ? `Rend ${it.use.heal} PV ` : ''}${it.use.mana ? `Rend ${it.use.mana} mana` : ''}` : ''}${it.classes ? `<br><span style="color:${it.classes.includes(m.cls) ? '#aaa398' : '#f2a3a5'}">${it.classes.map(c => ST.classes[c]?.name).join(', ')}</span>` : ''}${it.level > m.lvl ? `<br><span style="color:#f2a3a5">Niveau ${it.level} requis</span>` : ''}<br><span style="color:#e8b860">Vente : ${Math.max(1, Math.floor(it.price / 4))} or</span>`; }
let tipEl = null;
function tip(e, html) { untip(); tipEl = document.createElement('div'); tipEl.className = 'mo-tip'; tipEl.innerHTML = html; document.body.appendChild(tipEl); const r = e.currentTarget.getBoundingClientRect(); tipEl.style.left = Math.min(innerWidth - 270, r.left) + 'px'; tipEl.style.top = Math.max(8, r.top - tipEl.offsetHeight - 8) + 'px'; }
function untip() { tipEl?.remove(); tipEl = null; }

// ------------------------------------------------------------ actions du joueur
function useSlot(i) {
  const m = me(), id = m.bar?.[i], sk = ST.skills[id]; if (!sk) return;
  const a = { type: 'cast', skill: id };
  if (sk.target === 'enemy' && m.target == null) { send({ type: 'tab' }); setTimeout(() => send({ type: 'cast', skill: id }), 120); return; }
  if (sk.target === 'point') { const w = input.world(); a.x = Math.round(w.x); a.y = Math.round(w.y); if (!input.mouse.sx) { const tg = S.mobs.find(x => x.id === m.target); if (tg) { a.x = tg.x; a.y = tg.y; } } }
  if (sk.target === 'ally' && winData.ally != null) a.ally = winData.ally;
  send(a);
}
function nearestThing() {
  const m = me(), p = pred; let best = null, bd = 1e9;
  const test = (d, f) => { if (d < bd) { bd = d; best = f; } };
  if (m.inst) { const Dg = ST.dungeons[m.dungeon]; test(Math.hypot(p.x - 60, p.y - Dg.size.h / 2) - 60, () => send({ type: 'leave' })); }
  else {
    for (const n of Object.values(ST.npcs)) test(Math.hypot(n.x - p.x, n.y - p.y) - 110, () => send({ type: 'talk', npc: n.id }));
    for (const d of Object.values(ST.dungeons)) test(Math.hypot(d.entrance.x - p.x, d.entrance.y - p.y) - 130, () => { if (confirm(`Entrer dans : ${d.name} (niveau ${d.level}) ?${S.group ? ' Votre groupe pourra vous rejoindre.' : ''}`)) send({ type: 'enter', d: d.id }); });
    for (const n of S.nodes) test(Math.hypot(n.x - p.x, n.y - p.y) - 60, () => send({ type: 'gather', id: n.id }));
  }
  return bd <= 0 ? best : null;
}
function interact() { const f = nearestThing(); if (f) f(); else sysMsg('Rien à proximité (approchez-vous d’un PNJ, d’un portail ou d’une ressource)'); }
function onClickWorld(e) {
  sfx.init(); const r = stage.canvas.getBoundingClientRect(), w = stage.toWorld(e.clientX - r.left, e.clientY - r.top);
  let best = null, bd = 50;
  for (const mb of S.mobs) { const def = mb.b ? ST.bosses[mb.d] : ST.mobs[mb.d], d = Math.hypot(mb.x - w.x, mb.y - w.y) - (def?.size || 16); if (d < bd) { bd = d; best = mb; } }
  if (best) { send({ type: 'target', id: best.id }); return; }
  for (const p of S.players) if (Math.hypot(p.x - w.x, p.y - w.y) < 22) { openWin('player', { id: p.id, name: p.n }); return; }
  if (!me().inst) for (const n of Object.values(ST.npcs)) if (Math.hypot(n.x - w.x, n.y - w.y) < 26) { send({ type: 'talk', npc: n.id }); return; }
  for (const n of S.nodes) if (Math.hypot(n.x - w.x, n.y - w.y) < 24) { send({ type: 'gather', id: n.id }); return; }
}
function onKey(e) {
  if (!S || S.screen !== 'world') return;
  if (waitKey) { e.preventDefault(); assignKey(waitKey, e.code); return; }
  const typing = e.target.closest?.('input,textarea');
  const act = Object.entries(keys).find(([, c]) => c === e.code)?.[0];
  if (typing) { if (e.code === 'Escape') e.target.blur(); return; }
  if (!act) return; e.preventDefault();
  if (['up', 'down', 'left', 'right'].includes(act)) { held[act] = true; return; }
  if (e.repeat) return;
  if (act.startsWith('s')) useSlot(+act.slice(1) - 1);
  else if (act === 'tab') send({ type: 'tab' });
  else if (act === 'interact') interact();
  else if (act === 'chat') ui.chatIn.focus();
  else if (act === 'close') { if (win) closeWin(); }
  else openWin({ inv: 'inv', char: 'inv', quests: 'quests', map: 'map', talents: 'talents', social: 'social' }[act], null, true);
}
function onKeyUp(e) { const act = Object.entries(keys).find(([, c]) => c === e.code)?.[0]; if (act && ['up', 'down', 'left', 'right'].includes(act)) held[act] = false; }
function onBlur() { held = {}; }

// ------------------------------------------------------------ fenêtres
function openWin(w, data = null, toggle = false) { if (toggle && win === w) return closeWin(); win = w; winData.w = data; untip(); renderWin(); }
function closeWin() { win = null; dialogData = null; ui.win.innerHTML = ''; untip(); }
function renderWin() {
  const m = me(); let h = '', title = '';
  const slotHTML = (id, extra = '') => { const it = IT(id); return `<div class="mo-slot r-${it.rarity}" data-tip="${id}" ${extra}>${itemIcon(it)}</div>`; };
  if (win === 'inv') {
    title = `${m.name} — ${ST.races[m.race].name} ${ST.classes[m.cls].name} niv. ${m.lvl}`;
    h = `<div class="mo-two"><div><h3>Équipement</h3><div class="mo-grid" style="grid-template-columns:repeat(4,1fr)">${SLOTS.map(([s, l]) => m.equip[s] ? `<div>${slotHTML(m.equip[s], `data-unequip="${s}"`)}<small style="display:block;text-align:center;color:#8a847a;font-size:10px">${l}</small></div>` : `<div><div class="mo-slot" style="opacity:.4">·</div><small style="display:block;text-align:center;color:#8a847a;font-size:10px">${l}</small></div>`).join('')}</div>
        <h3>Statistiques</h3>${[['Force', m.st.str], ['Agilité', m.st.agi], ['Intelligence', m.st.int], ['Endurance', m.st.sta], ['Esprit', m.st.spi], ['Armure', m.st.armor], ['Dégâts de l’arme', m.st.weaponDmg], ['Critique', m.st.crit.toFixed(1) + ' %'], ['Esquive', m.st.dodge.toFixed(1) + ' %'], ['Vitesse', Math.round(m.st.speed)]].map(([k, v]) => `<div class="mo-row"><span class="grow">${k}</span><b>${v}</b></div>`).join('')}
        <div class="mo-row"><span class="grow" style="color:#e8b860">${esc(ST.races[m.race].ability.name)}</span><small>${esc(ST.races[m.race].ability.description)}</small></div></div>
      <div><h3>Sac (${m.inv.length} / 30) · <span style="color:#e8b860">${m.gold} or</span></h3><div class="mo-grid">${m.inv.map((s, i) => `<div class="mo-slot r-${IT(s.id).rarity}" data-tip="${s.id}" data-inv="${i}">${itemIcon(IT(s.id))}${s.n > 1 ? `<small>${s.n}</small>` : ''}</div>`).join('')}</div>
        <p style="color:#8a847a;font-size:12px">Clic : équiper ou utiliser · clic droit : jeter${dialogData?.shop?.length ? ' · chez un marchand : vendre (Maj + clic)' : ''}</p></div></div>`;
  } else if (win === 'quests') {
    title = 'Journal de quêtes'; const act = Object.entries(m.quests.active);
    h = act.length ? act.map(([qid, st]) => { const q = ST.quests[qid]; if (!q) return ''; return `<div class="mo-uf" style="margin-bottom:8px"><div class="nm"><span>${esc(q.name)} <small style="color:${q.type === 'main' ? '#e8b860' : q.type === 'daily' ? '#60a5fa' : '#aaa398'}">${{ main: 'Principale', side: 'Secondaire', daily: 'Journalière' }[q.type]}</small></span><small>niv. ${q.level}</small></div><p style="margin:6px 0;color:#aaa398;font-size:13px">${esc(q.text)}</p>
      ${q.objectives.map((o, i) => { const r = objText(o, i, st); return `<div style="font-size:13px;${r.ok ? 'color:#4cc38a' : ''}">${r.ok ? '✓' : '•'} ${esc(r.txt)}</div>`; }).join('')}
      <div style="font-size:12px;color:#e8b860;margin-top:4px">Récompense : ${q.rewards.xp || 0} XP · ${q.rewards.gold || 0} or${(q.rewards.items || []).map(i => ` · ${esc(IT(i).name)}`).join('')} · à rendre à ${esc(ST.npcs[q.turnIn].name)}</div>
      <button class="mo-btn red" data-abandon="${qid}" style="margin-top:6px">Abandonner</button></div>`; }).join('') : '<p style="color:#aaa398">Aucune quête en cours. Les PNJ marqués d’un « ! » ont du travail pour vous (Capitaine Aldric à Havre-Clair pour commencer).</p>';
    h += `<p style="color:#8a847a;font-size:12px">Terminées : ${m.quests.done.length} · Quête principale : ${Object.values(ST.quests).filter(q => q.type === 'main' && m.quests.done.includes(q.id)).length} / ${Object.values(ST.quests).filter(q => q.type === 'main').length}</p>`;
  } else if (win === 'map') { title = 'Carte du monde'; h = '<div data-map></div><p style="color:#8a847a;font-size:12px;text-align:center">Violet : donjons · ! : quête disponible · ? : quête à rendre</p>'; }
  else if (win === 'talents') {
    title = `Talents — ${m.points} point(s) à dépenser`;
    h = `<div class="mo-tal">${ST.classes[m.cls].talents.map(t => `<div class="tree"><b>${esc(t.name)}</b>${t.nodes.map(n => `<div class="node"><span><b style="font-size:13px">${esc(n.name)}</b><br><small style="color:#aaa398">${esc(n.description)}</small></span><span style="display:flex;gap:6px;align-items:center"><small>${m.talents[n.id] || 0}/${n.max}</small><button class="mo-btn ${m.points > 0 && (m.talents[n.id] || 0) < n.max ? 'pri' : ''}" data-talent="${n.id}" ${m.points > 0 && (m.talents[n.id] || 0) < n.max ? '' : 'disabled'}>+</button></span></div>`).join('')}</div>`).join('')}</div>
      <h3>Pouvoirs de la classe</h3>${ST.classes[m.cls].skills.map(k => { const sk = ST.skills[k.skill]; return `<div class="mo-row"><span style="font-size:22px">${sk.icon || ''}</span><span class="grow"><b>${esc(sk.name)}</b><br><small style="color:#aaa398">${esc(sk.description)}</small></span><small style="color:${k.level <= m.lvl ? '#4cc38a' : '#8a847a'}">niv. ${k.level}</small></div>`; }).join('')}
      <button class="mo-btn" data-reset-tal style="margin-top:8px">Réinitialiser les talents (50 or)</button>`;
  } else if (win === 'social') {
    title = 'Social';
    const G = S.guild;
    h = `<div class="mo-two"><div><h3>Groupe</h3>${S.group ? S.group.members.map(x => `<div class="mo-row"><span class="grow">${x.id === S.group.leader ? '👑 ' : ''}${esc(x.n)} <small style="color:#aaa398">${ST.classes[x.c]?.name} niv. ${x.l}</small></span></div>`).join('') + '<button class="mo-btn red" data-leavegrp>Quitter le groupe</button>' : '<p style="color:#aaa398;font-size:13px">Pas de groupe. Cliquez sur un joueur pour l’inviter.</p>'}
        ${S.invites.map(i => `<div class="mo-row"><span class="grow">${esc(i.name)} vous invite</span><button class="mo-btn pri" data-join="${i.from}">Rejoindre</button></div>`).join('')}
        <h3>Joueurs dans ce royaume (${S.online.length})</h3>${S.online.map(p => `<div class="mo-row"><span class="grow">${esc(p.n)} <small style="color:#aaa398">${ST.classes[p.c]?.name} niv. ${p.l}</small></span>${p.id !== S.pid ? `<button class="mo-btn" data-pl="${p.id}" data-pn="${esc(p.n)}">…</button>` : ''}</div>`).join('')}</div>
      <div><h3>Amis</h3>${S.friends.map(f => `<div class="mo-row"><span class="grow"><span style="color:${f.on ? '#4cc38a' : '#8a847a'}">●</span> ${esc(f.n)}</span>${f.on ? `<button class="mo-btn" data-wh="${esc(f.n)}">Chuchoter</button>` : ''}<button class="mo-btn red" data-unfriend="${esc(f.n)}">✕</button></div>`).join('') || '<p style="color:#aaa398;font-size:13px">Aucun ami.</p>'}
        <div style="display:flex;gap:6px;margin-top:6px"><input data-friendname placeholder="Nom du personnage" style="flex:1;padding:6px 9px;border-radius:8px;background:#12110f;border:1px solid rgba(239,233,222,.14);color:#efe9de"><button class="mo-btn" data-addfriend>Ajouter</button></div>
        <h3>Guilde</h3>${G ? `<div class="mo-uf"><b>&lt;${esc(G.tag)}&gt; ${esc(G.name)}</b>${G.members.map(x => `<div class="mo-row"><span class="grow"><span style="color:${x.on ? '#4cc38a' : '#8a847a'}">●</span> ${esc(x.n)} <small style="color:#aaa398">${esc(x.rank)}</small></span>${G.leader && x.rank !== 'Chef' ? `<button class="mo-btn red" data-gkick="${esc(x.n)}">Exclure</button>` : ''}</div>`).join('')}
          ${G.leader ? `<div style="display:flex;gap:6px;margin-top:6px"><input data-ginv placeholder="Inviter (nom)" style="flex:1;padding:6px 9px;border-radius:8px;background:#12110f;border:1px solid rgba(239,233,222,.14);color:#efe9de"><button class="mo-btn" data-ginvite>Inviter</button></div>` : ''}<button class="mo-btn red" data-gleave style="margin-top:6px">Quitter la guilde</button></div>`
          : `<p style="color:#aaa398;font-size:13px">Fonder une guilde coûte 100 or.</p><div style="display:flex;gap:6px;flex-wrap:wrap"><input data-gname placeholder="Nom de la guilde" style="flex:1;min-width:140px;padding:6px 9px;border-radius:8px;background:#12110f;border:1px solid rgba(239,233,222,.14);color:#efe9de"><input data-gtag placeholder="Sigle" maxlength="4" style="width:70px;padding:6px 9px;border-radius:8px;background:#12110f;border:1px solid rgba(239,233,222,.14);color:#efe9de"><button class="mo-btn pri" data-gcreate>Fonder</button></div>${winData.ginvite ? `<div class="mo-row"><span class="grow">Invitation : ${esc(winData.ginvite)}</span><button class="mo-btn pri" data-gaccept>Rejoindre</button></div>` : ''}`}</div></div>`;
  } else if (win === 'player') {
    const p = winData.w; title = p.name;
    h = `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="mo-btn pri" data-inv-p="${esc(p.name)}">Inviter dans le groupe</button><button class="mo-btn" data-trade-p="${p.id}">Proposer un échange</button><button class="mo-btn" data-wh="${esc(p.name)}">Chuchoter</button><button class="mo-btn" data-friend-p="${esc(p.name)}">Ajouter en ami</button>${S.guild?.leader ? `<button class="mo-btn" data-ginv-p="${esc(p.name)}">Inviter dans la guilde</button>` : ''}</div>`;
  } else if (win === 'npc' && dialogData) {
    const n = ST.npcs[dialogData.npc]; title = n.name;
    h = `<p style="color:#aaa398">« ${esc(n.greeting)} »</p>
      ${dialogData.done.map(qid => { const q = ST.quests[qid]; return `<div class="mo-uf" style="margin-bottom:6px;border-color:#4cc38a"><b>✓ ${esc(q.name)}</b><div style="font-size:12px;color:#e8b860">${q.rewards.xp || 0} XP · ${q.rewards.gold || 0} or${(q.rewards.items || []).map(i => ` · ${esc(IT(i).name)}`).join('')}</div><button class="mo-btn pri" data-turnin="${qid}" style="margin-top:6px">Rendre la quête</button></div>`; }).join('')}
      ${dialogData.offer.map(qid => { const q = ST.quests[qid]; return `<div class="mo-uf" style="margin-bottom:6px"><b>! ${esc(q.name)}</b> <small style="color:#aaa398">${{ main: 'Principale', side: 'Secondaire', daily: 'Journalière' }[q.type]} · niv. ${q.level}</small><p style="margin:5px 0;font-size:13px;color:#aaa398">${esc(q.text)}</p><div style="font-size:12px;color:#e8b860">${q.rewards.xp || 0} XP · ${q.rewards.gold || 0} or</div><button class="mo-btn pri" data-accept="${qid}" style="margin-top:6px">Accepter</button></div>`; }).join('')}
      ${dialogData.shop.length ? `<h3>Marchandises — vous avez ${m.gold} or</h3>${dialogData.shop.map(id => { const it = IT(id); return `<div class="mo-row"><span style="font-size:22px">${itemIcon(it)}</span><span class="grow"><b class="rar-${it.rarity}" data-tip="${id}">${esc(it.name)}</b> <small style="color:#aaa398">niv. ${it.level}</small></span><b style="color:#e8b860">${it.price} or</b><button class="mo-btn" data-buy="${id}" ${m.gold >= it.price ? '' : 'disabled'}>Acheter</button></div>`; }).join('')}<p style="color:#8a847a;font-size:12px">Pour vendre : ouvrez votre sac (I) et faites Maj + clic sur un objet.</p>` : ''}
      ${!dialogData.done.length && !dialogData.offer.length && !dialogData.shop.length ? '<p style="color:#8a847a">Ce personnage n’a rien pour vous pour le moment.</p>' : ''}`;
  } else if (win === 'trade' && S.trade) {
    const T = S.trade; title = `Échange avec ${T.other}`;
    const offerList = o => o.items.map(i => `${esc(IT(i.id).name)}${i.n > 1 ? ` ×${i.n}` : ''}`).join(', ') || 'rien';
    h = !T.open ? '<p>En attente de la réponse de l’autre joueur…</p><button class="mo-btn red" data-tcancel>Annuler</button>' : `<div class="mo-two"><div><h3>Votre offre ${T.myLock ? '🔒' : ''}</h3><p>${offerList(T.mine)} · ${T.mine.gold} or</p>
        <div class="mo-grid">${m.inv.map((s, i) => `<div class="mo-slot r-${IT(s.id).rarity} ${(winData.toff || []).includes(i) ? 'on' : ''}" style="${(winData.toff || []).includes(i) ? 'outline:2px solid #e0a84a' : ''}" data-tip="${s.id}" data-toff="${i}">${itemIcon(IT(s.id))}${s.n > 1 ? `<small>${s.n}</small>` : ''}</div>`).join('')}</div>
        <div style="display:flex;gap:6px;margin-top:6px"><input data-tgold type="number" min="0" placeholder="Or" value="${winData.tgold || ''}" style="width:110px;padding:6px 9px;border-radius:8px;background:#12110f;border:1px solid rgba(239,233,222,.14);color:#efe9de"><button class="mo-btn" data-toffer>Proposer</button></div></div>
      <div><h3>Son offre ${T.theirLock ? '🔒' : ''}</h3><p>${offerList(T.theirs)} · ${T.theirs.gold} or</p><button class="mo-btn pri" data-tlock ${T.myLock ? 'disabled' : ''}>${T.myLock ? 'Verrouillé, en attente' : 'Verrouiller et accepter'}</button> <button class="mo-btn red" data-tcancel>Annuler</button><p style="color:#8a847a;font-size:12px">L’échange se fait quand les deux joueurs ont verrouillé. Toute modification déverrouille.</p></div></div>`;
  } else if (win === 'keys') {
    title = 'Options — touches';
    const used = {}; for (const [a, c] of Object.entries(keys)) if (c) (used[c] ||= []).push(a);
    h = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><span style="color:#aaa398;font-size:13px">Affichage des touches :</span><button class="mo-btn ${azerty ? 'pri' : ''}" data-az="1">AZERTY</button><button class="mo-btn ${!azerty ? 'pri' : ''}" data-az="0">QWERTY</button><span style="color:#8a847a;font-size:12px">Les touches suivent la position physique : ZQSD en AZERTY = WASD en QWERTY.</span></div>
      <div class="mo-keys">${ACTIONS.map(([a, label]) => { const conf = keys[a] && used[keys[a]].length > 1; return `<div class="mo-row ${conf ? 'conf' : ''} ${waitKey === a ? 'wait' : ''}"><span class="grow">${label}${conf ? ` <small style="color:#f2a3a5">conflit avec ${used[keys[a]].filter(x => x !== a).map(x => ACTIONS.find(y => y[0] === x)[1]).join(', ')}</small>` : ''}</span><kbd data-bind="${a}">${waitKey === a ? 'Appuyez…' : keyLabel(keys[a], azerty)}</kbd></div>`; }).join('')}</div>
      <div style="display:flex;gap:8px;margin-top:10px"><button class="mo-btn" data-kreset>Réinitialiser</button><span style="color:#8a847a;font-size:12px;align-self:center">${S.guest ? 'Invité : réglages gardés sur cet appareil' : 'Réglages sauvegardés sur votre compte'}</span></div>`;
  }
  if (!h) { ui.win.innerHTML = ''; return; }
  const html = `<div class="mo-win"><h2><span>${esc(title)}</span><button class="mo-x" data-close>✕</button></h2>${h}</div>`;
  if (ui.win._h === html) return; ui.win._h = html; ui.win.innerHTML = html;
  const W = ui.win, on = (sel, f) => W.querySelectorAll(sel).forEach(b => { b.onclick = e => f(b, e); });
  on('[data-close]', closeWin);
  W.querySelector('[data-map]')?.appendChild(worldMap());
  W.querySelectorAll('[data-tip]').forEach(b => { b.onmouseenter = e => tip(e, itemTip(b.dataset.tip)); b.onmouseleave = untip; });
  on('[data-inv]', (b, e) => { const i = +b.dataset.inv, it = IT(m.inv[i].id); untip(); if (e.shiftKey && dialogData?.shop?.length) send({ type: 'sell', npc: dialogData.npc, i }); else if (it.slot) send({ type: 'equip', i }); else if (it.use) send({ type: 'use', i }); });
  W.querySelectorAll('[data-inv]').forEach(b => b.oncontextmenu = e => { e.preventDefault(); if (confirm(`Jeter ${IT(m.inv[+b.dataset.inv].id).name} ?`)) send({ type: 'drop', i: +b.dataset.inv }); });
  on('[data-unequip]', b => { untip(); send({ type: 'unequip', slot: b.dataset.unequip }); });
  on('[data-abandon]', b => { if (confirm('Abandonner cette quête ?')) send({ type: 'abandon', q: b.dataset.abandon }); });
  on('[data-talent]', b => send({ type: 'talent', id: b.dataset.talent })); on('[data-reset-tal]', () => { if (confirm('Réinitialiser tous vos talents pour 50 or ?')) send({ type: 'resetTalents' }); });
  on('[data-leavegrp]', () => send({ type: 'leaveGroup' })); on('[data-join]', b => send({ type: 'join', from: isNaN(b.dataset.join) ? b.dataset.join : +b.dataset.join }));
  on('[data-pl]', b => openWin('player', { id: isNaN(b.dataset.pl) ? b.dataset.pl : +b.dataset.pl, name: b.dataset.pn }));
  on('[data-wh]', b => { winData.lastWhisper = b.dataset.wh; chatTab = 'whisper'; closeWin(); ui.el.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === 'whisper')); ui.chatIn.value = ''; ui.chatIn.placeholder = `Chuchoter à ${b.dataset.wh}`; ui.chatIn.focus(); });
  on('[data-addfriend]', () => { const n = W.querySelector('[data-friendname]').value.trim(); if (n) send({ type: 'friend', name: n }); });
  on('[data-unfriend]', b => send({ type: 'friend', name: b.dataset.unfriend, remove: true }));
  on('[data-gcreate]', () => send({ type: 'guild', op: 'create', name: W.querySelector('[data-gname]').value, tag: W.querySelector('[data-gtag]').value }));
  on('[data-ginvite]', () => send({ type: 'guild', op: 'invite', name: W.querySelector('[data-ginv]').value })); on('[data-gaccept]', () => { send({ type: 'guild', op: 'accept' }); winData.ginvite = null; });
  on('[data-gleave]', () => { if (confirm('Quitter la guilde ?')) send({ type: 'guild', op: 'leave' }); }); on('[data-gkick]', b => send({ type: 'guild', op: 'kick', name: b.dataset.gkick }));
  on('[data-inv-p]', b => { send({ type: 'invite', name: b.dataset.invP }); sysMsg(`Invitation envoyée à ${b.dataset.invP}`); closeWin(); });
  on('[data-trade-p]', b => { send({ type: 'trade', op: 'ask', to: isNaN(b.dataset.tradeP) ? b.dataset.tradeP : +b.dataset.tradeP }); openWin('trade'); });
  on('[data-friend-p]', b => { send({ type: 'friend', name: b.dataset.friendP }); closeWin(); }); on('[data-ginv-p]', b => { send({ type: 'guild', op: 'invite', name: b.dataset.ginvP }); closeWin(); });
  on('[data-accept]', b => send({ type: 'accept', q: b.dataset.accept })); on('[data-turnin]', b => send({ type: 'turnin', q: b.dataset.turnin }));
  on('[data-buy]', b => { send({ type: 'buy', npc: dialogData.npc, item: b.dataset.buy }); sfx.play('buy'); });
  on('[data-toff]', b => { const i = +b.dataset.toff, l = winData.toff ||= []; if (l.includes(i)) l.splice(l.indexOf(i), 1); else l.push(i); ui.win._h = ''; renderWin(); });
  on('[data-toffer]', () => { winData.tgold = +W.querySelector('[data-tgold]').value || 0; send({ type: 'trade', op: 'offer', gold: winData.tgold, items: (winData.toff || []).map(i => m.inv[i]).filter(Boolean).map(s => ({ id: s.id, n: s.n })) }); });
  on('[data-tlock]', () => send({ type: 'trade', op: 'lock' })); on('[data-tcancel]', () => { send({ type: 'trade', op: 'cancel' }); closeWin(); });
  on('[data-bind]', b => { waitKey = b.dataset.bind; ui.win._h = ''; renderWin(); });
  on('[data-kreset]', () => { keys = { ...DEFAULT_KEYS }; saveKeys(); ui.win._h = ''; renderWin(); ui.bar._h = ''; });
  on('[data-az]', b => { azerty = b.dataset.az === '1'; try { localStorage.setItem('mmo-az', azerty ? '1' : '0'); } catch { } ui.win._h = ''; renderWin(); ui.bar._h = ''; });
}
function assignKey(action, code) {
  waitKey = null;
  if (code !== 'Escape') {
    const other = Object.entries(keys).find(([a, c]) => c === code && a !== action);
    if (other && !confirm(`La touche ${keyLabel(code, azerty)} est déjà utilisée pour « ${ACTIONS.find(x => x[0] === other[0])[1]} ». La réaffecter ? (cette action n’aura plus de touche)`)) { ui.win._h = ''; renderWin(); return; }
    if (other) keys[other[0]] = '';
    keys[action] = code; saveKeys();
  }
  ui.win._h = ''; ui.bar._h = ''; renderWin();
}
function saveKeys() { send({ type: 'keys', keys }); try { localStorage.setItem('mmo-keys', JSON.stringify(keys)); } catch { } }

// ------------------------------------------------------------ module
export default {
  mount(r, a) {
    api = a; ST = a.static; S = null; win = null; chatLog = []; anims = []; pred = null; held = {}; dialogData = null; winData = {};
    try { const az = localStorage.getItem('mmo-az'); if (az != null) azerty = az === '1'; const k = JSON.parse(localStorage.getItem('mmo-keys') || 'null'); if (k) keys = { ...DEFAULT_KEYS, ...k }; } catch { }
    sh = shell(r, api, { title: 'Royaumes d’Éther', icon: '🗡️' });
    root = document.createElement('div'); root.className = 'mo'; sh.main.appendChild(root);
    this._k = e => onKey(e); this._ku = e => onKeyUp(e); this._b = onBlur;
    addEventListener('keydown', this._k); addEventListener('keyup', this._ku); addEventListener('blur', this._b);
  },
  update(s) {
    const was = S?.screen; S = s;
    if (s.screen === 'chars') { if (was !== 'chars') { stopLoop?.(); stopLoop = null; stage?.destroy(); input?.destroy(); stage = null; } sh.bar.textContent = 'Choix du personnage'; if (s.keys && Object.keys(s.keys).length) keys = { ...DEFAULT_KEYS, ...s.keys }; charScreen(); return; }
    if (was !== 'world') { buildUI(); if (s.keys && Object.keys(s.keys).length) keys = { ...DEFAULT_KEYS, ...s.keys }; }
    sh.bar.textContent = `${s.me.name} · niveau ${s.me.lvl}`;
    interp.p.push?.(s.players); interp.m.push?.(s.mobs);
    renderHUD();
    if (s.trade && win !== 'trade') openWin('trade');
    if (!s.trade && win === 'trade') closeWin();
  },
  event(e) {
    if (!S || S.screen !== 'world' || !stage) { if (e.type === 'banner') sfx.play('go'); return; }
    const m = me();
    switch (e.type) {
      case 'dmg': { const col = e.heal ? '#4cc38a' : e.to === 'p' ? '#f87171' : e.crit ? '#fde047' : '#efe9de'; floats.add(e.x + (Math.random() - 0.5) * 20, e.y - 20, String(e.n) + (e.crit ? ' !' : ''), col, e.crit ? 20 : 15); if (e.to === 'm' && typeof e.n === 'number') parts.burst(e.x, e.y, { n: e.crit ? 10 : 5, color: ['#fde047', '#f97316'], speed: 160, life: 0.3, size: 3 }); if (e.to === 'p' && e.id === S.pid) { stage.shake(Math.min(14, 3 + e.n / 20)); sfx.play('hurt', 0.4); } else if (e.to === 'm') sfx.play('hit', 0.3); break; }
      case 'cast': { const sk = ST.skills[e.skill]; if (!sk) break; sfx.play(sk.kind === 'heal' ? 'magic' : sk.school === 'magic' ? 'laser' : 'swing', e.id === S.pid ? 0.6 : 0.3);
        if (sk.projectile && e.tx != null) anims.push({ t: 0, d: 0.28, draw: (g, k) => { const x = e.x + (e.tx - e.x) * k, y = e.y + (e.ty - e.y) * k; g.save(); g.globalCompositeOperation = 'lighter'; D.circle(g, x, y, 8, sk.school === 'magic' ? 'rgba(251,146,60,.9)' : 'rgba(229,231,235,.9)'); D.circle(g, x, y, 15, 'rgba(253,224,71,.25)'); g.restore(); } });
        if (sk.radius) { const cx = sk.target === 'point' ? e.tx : e.x, cy = sk.target === 'point' ? e.ty : e.y; anims.push({ t: 0, d: 0.5, draw: (g, k) => { g.strokeStyle = sk.kind === 'heal' ? `rgba(76,195,138,${1 - k})` : `rgba(224,168,74,${1 - k})`; g.lineWidth = 6 * (1 - k) + 1; g.beginPath(); g.arc(cx, cy, sk.radius * (0.4 + k * 0.6), 0, 6.3); g.stroke(); } }); }
        if (sk.kind === 'heal' || sk.kind === 'buff') parts.burst(e.tx ?? e.x, e.ty ?? e.y, { n: 14, color: sk.kind === 'heal' ? ['#86efac', '#4cc38a'] : ['#fde047', '#e0a84a'], speed: 80, life: 0.7, size: 3, grav: -60, glow: true });
        break; }
      case 'auto': if (e.ranged) anims.push({ t: 0, d: 0.2, draw: (g, k) => { const pl = e.id === S.pid ? pred : interp.p.get?.(e.id); if (!pl) return; const x = pl.x + (e.tx - pl.x) * k, y = pl.y + (e.ty - pl.y) * k; g.strokeStyle = '#efe9de'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - (e.tx - pl.x) * 0.06, y - (e.ty - pl.y) * 0.06); g.stroke(); } }); break;
      case 'matk': if (e.ranged) { const mb = interp.m.get?.(e.id); if (mb) anims.push({ t: 0, d: 0.3, draw: (g, k) => { g.save(); g.globalCompositeOperation = 'lighter'; D.circle(g, mb.x + (e.tx - mb.x) * k, mb.y + (e.ty - mb.y) * k, 6, 'rgba(192,132,252,.9)'); g.restore(); } }); } break;
      case 'boom': stage.shake(8); sfx.play('boom', 0.5); parts.burst(e.x, e.y, { n: 30, color: ['#f87171', '#fde047', '#f97316'], speed: 300, life: 0.5, size: 4, glow: true }); break;
      case 'kill': parts.burst(e.x, e.y, { n: e.boss ? 60 : 14, color: ['#d6d3d1', '#a8a29e'], speed: 200, life: 0.6, size: 3 }); if (e.boss) { stage.shake(18); sfx.play('win'); } break;
      case 'xp': floats.add(pred.x, pred.y - 40, `+${e.n} XP`, '#c4b5fd', 14); break;
      case 'loot': { const t = [e.gold ? `+${e.gold} or` : '', ...e.items.map(i => IT(i).name)].filter(Boolean); if (t.length) { sysMsg('Butin : ' + t.join(', ')); sfx.play('coin', 0.5); e.items.forEach((i, k) => floats.add(e.x, e.y - 30 - k * 16, IT(i).name, RCOL[IT(i).rarity], 13)); } break; }
      case 'level': if (e.id === S.pid) { banner(`Niveau ${e.lvl}`, e.skills.length ? `Nouveau pouvoir : ${e.skills.join(', ')}` : 'Point de talent gagné'); sfx.play('level'); } parts.burst(e.x, e.y, { n: 40, color: ['#fde047', '#e0a84a', '#fff7ae'], speed: 220, life: 1, size: 3, grav: -80, glow: true }); break;
      case 'died': if (e.id === S.pid) { sfx.play('die'); sysMsg('Vous êtes mort'); } break;
      case 'zone': banner(e.name, e.safe ? 'Zone sûre' : `Niveaux ${e.lvl[0]}–${e.lvl[1]}`); break;
      case 'banner': banner(e.text, e.sub); sfx.play('win'); break;
      case 'dialog': dialogData = e; openWin('npc'); sfx.play('click'); break;
      case 'quest': sfx.play('good', 0.4); break;
      case 'questDone': banner('Quête terminée', e.name); sfx.play('win'); sysMsg(`Quête terminée : ${e.name} (+${e.xp} XP, +${e.gold} or)`); break;
      case 'info': sysMsg(e.text); break;
      case 'say': chatLog.push({ ch: 'sys', cls: 'boss', html: `<b>${esc(e.name)}</b> : ${esc(e.text)}` }); renderLog(); break;
      case 'chat': { const cls = { whisper: 'w', group: 'g', guild: 'gu' }[e.ch] || ''; const pre = e.ch === 'whisper' ? (e.from === m.name ? `À ${esc(e.to)}` : `De ${esc(e.from)}`) : `[${{ general: 'Général', group: 'Groupe', guild: 'Guilde' }[e.ch]}] ${esc(e.from)}`;
        if (e.ch === 'whisper' && e.from !== m.name) winData.lastWhisper = e.from; chatLog.push({ ch: e.ch, cls, html: `<b>${pre}</b> : ${esc(e.text)}` }); if (chatLog.length > 200) chatLog.shift(); renderLog(); break; }
      case 'invite': sysMsg(`${e.name} vous invite dans son groupe (fenêtre Social)`); sfx.play('pop'); break;
      case 'ginvite': winData.ginvite = e.name; sysMsg(`${e.from} vous invite dans la guilde ${e.name} (fenêtre Social)`); break;
      case 'tradeAsk': if (confirm(`${e.name} vous propose un échange. Accepter ?`)) { send({ type: 'trade', op: 'accept' }); openWin('trade'); } else send({ type: 'trade', op: 'cancel' }); break;
      case 'nope': { const t = performance.now(); if (t - (winData.nopeAt || 0) > 700 || winData.nope !== e.text) { winData.nopeAt = t; winData.nope = e.text; floats.add(pred.x, pred.y - 46, e.text, '#f2a3a5', 13); sfx.play('empty', 0.4); } break; }
      case 'fx': floats.add(e.x, e.y - 30, 'Immunisé', '#fde047', 14); break;
    }
  },
  unmount() { stopLoop?.(); stage?.destroy(); input?.destroy(); removeEventListener('keydown', this._k); removeEventListener('keyup', this._ku); removeEventListener('blur', this._b); untip(); S = null; stage = null; },
};
function banner(text, sub) { const d = document.createElement('div'); d.className = 'mo-banner'; d.innerHTML = `<b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`; ui.el?.appendChild(d); setTimeout(() => d.remove(), 3000); }
