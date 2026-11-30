// =====================================================================
//  LOUP-GAROU — règles (serveur)
//  Le village s'endort… Rôles secrets, nuits (loups, voyante, sorcière,
//  salvateur, cupidon), jours (débat, vote), chasseur, amoureux.
//  Narrateur automatique, chats séparés (village / meute / morts), bots.
// =====================================================================
const U = require('./lib/util');

const ROLES = {
  loup:       { name: 'Loup-Garou', icon: '🐺', team: 'loups', desc: 'Chaque nuit, avec la meute, dévorez un villageois. Ne vous faites pas démasquer le jour.' },
  villageois: { name: 'Villageois', icon: '🧑‍🌾', team: 'village', desc: 'Pas de pouvoir… à part votre flair et votre vote. Démasquez les loups !' },
  voyante:    { name: 'Voyante', icon: '🔮', team: 'village', desc: 'Chaque nuit, découvrez le vrai rôle d’un joueur.' },
  sorciere:   { name: 'Sorcière', icon: '🧙‍♀️', team: 'village', desc: 'Une potion de vie (sauver la victime des loups) et une potion de mort, une seule fois chacune.' },
  chasseur:   { name: 'Chasseur', icon: '🏹', team: 'village', desc: 'Quand vous mourez, vous emportez quelqu’un avec vous d’un dernier tir.' },
  cupidon:    { name: 'Cupidon', icon: '💘', team: 'village', desc: 'La première nuit, liez deux amoureux : si l’un meurt, l’autre meurt de chagrin.' },
  salvateur:  { name: 'Salvateur', icon: '🛡️', team: 'village', desc: 'Chaque nuit, protégez un joueur des loups (pas deux fois de suite le même).' },
  petite:     { name: 'Petite Fille', icon: '👧', team: 'village', desc: 'La nuit, vous espionnez la meute : vous lisez leurs messages (sans les noms).' },
  idiot:      { name: 'Idiot du village', icon: '🤪', team: 'village', desc: 'Si le village vous élimine au vote, vous survivez (une fois)… mais perdez le droit de voter.' },
};
const BOT_NAMES = ['Gaspard', 'Margot', 'Bastien', 'Léonie', 'Firmin', 'Rosalie', 'Achille', 'Hortense', 'Victorin', 'Philomène', 'Anatole', 'Capucine', 'Eugène', 'Mathilde', 'Ferdinand'];
const BOT_LINES = ['Je suis simple villageois, je le jure !', 'Quelqu’un a remarqué un comportement bizarre ?', 'Je trouve %N très silencieux…', '%N a voté bizarrement hier.', 'Je ne fais pas confiance à %N.', 'On devrait réfléchir avant de voter.', 'Moi je vote %N, son histoire ne tient pas.', 'Les loups sont parmi nous, restons calmes.', 'Pourquoi tu m’accuses ? Je suis innocent !', '%N, tu étais où cette nuit ? 😏'];
const NIGHT_STEPS = ['cupidon', 'salvateur', 'loups', 'voyante', 'sorciere'];
const STEP_TEXT = { cupidon: '💘 Cupidon se réveille et désigne deux amoureux…', salvateur: '🛡️ Le Salvateur se réveille et choisit qui protéger…', loups: '🐺 Les Loups-Garous se réveillent et choisissent leur victime…', voyante: '🔮 La Voyante se réveille et sonde un joueur…', sorciere: '🧙‍♀️ La Sorcière se réveille… va-t-elle utiliser ses potions ?' };

const log = (s, text, kind = 'info') => { s.log.push({ text, kind, n: ++s.logN }); if (s.log.length > 120) s.log.shift(); };
const alive = s => s.players.filter(p => p.alive);
const P = (s, id) => s.players.find(p => p.id === id);
const isWolf = p => p.role === 'loup';
const now = () => Date.now();

function composition(n, o) {
  const wolves = n >= 16 ? 4 : n >= 11 ? 3 : n >= 7 ? 2 : 1;
  const roles = Array(wolves).fill('loup');
  const specials = ['voyante', 'sorciere', 'chasseur', 'salvateur', 'cupidon', 'petite', 'idiot'].filter(r => o[r] !== false);
  for (const r of specials) if (roles.length < n - 1) roles.push(r);
  while (roles.length < n) roles.push('villageois');
  return U.shuffle(roles);
}
function setPhase(s, phase, secs) { s.phase = phase; s.until = now() + secs * 1000; s.acted = new Set(); }

function startNight(s, ctx) {
  s.night++; s.victim = null; s.witchHeal = false; s.witchKill = null; s.protect = null; s.wolfVotes = {};
  for (const p of s.players) p.vote = null;
  log(s, `🌙 Nuit ${s.night} : le village s’endort…`, 'night');
  ctx.emit({ type: 'say', text: 'Le village s’endort. Fermez les yeux.' });
  nextStep(s, ctx, -1);
}
function stepActors(s, step) {
  const r = step === 'loups' ? 'loup' : step;
  return alive(s).filter(p => p.role === r);
}
function nextStep(s, ctx, from) {
  for (let i = from + 1; i < NIGHT_STEPS.length; i++) {
    const st = NIGHT_STEPS[i];
    if (st === 'cupidon' && s.night !== 1) continue;
    if (st === 'sorciere' && !alive(s).some(p => p.role === 'sorciere' && (p.potions.heal || p.potions.kill))) continue;
    if (!stepActors(s, st).length) continue;
    s.step = st; s.stepI = i;
    setPhase(s, 'night', st === 'loups' ? s.wolfTime : 20);
    if (st === 'sorciere') s.victim = resolveWolfVictim(s);
    log(s, STEP_TEXT[st], 'night'); ctx.emit({ type: 'say', text: STEP_TEXT[st].replace(/^\S+\s/, '') });
    return;
  }
  dawn(s, ctx);
}
function resolveWolfVictim(s) {
  if (s.victimResolved) return s.victim;
  const tally = {};
  for (const [w, t] of Object.entries(s.wolfVotes)) if (P(s, w)?.alive && t) tally[t] = (tally[t] || 0) + 1;
  const max = Math.max(0, ...Object.values(tally));
  const top = Object.keys(tally).filter(k => tally[k] === max);
  s.victimResolved = true;
  return max ? U.pick(top) : null;
}
function dawn(s, ctx) {
  const victim = resolveWolfVictim(s);
  s.victimResolved = false;
  const deaths = [];
  if (victim && victim !== s.protect && !s.witchHeal) deaths.push(victim);
  if (victim && victim === s.protect) log(s, '🛡️ Le Salvateur a protégé quelqu’un cette nuit…', 'good');
  if (victim && s.witchHeal) log(s, '✨ Une potion de vie a été utilisée cette nuit.', 'good');
  if (s.witchKill && !deaths.includes(s.witchKill)) deaths.push(s.witchKill);
  log(s, `☀️ Le jour se lève sur le village (jour ${s.night}).`, 'day');
  ctx.emit({ type: 'say', text: 'Le village se réveille.' });
  if (!deaths.length) { log(s, '😮 Miracle : personne n’est mort cette nuit !', 'good'); ctx.emit({ type: 'say', text: 'Personne n’est mort cette nuit.' }); }
  s.pendingDeaths = deaths; s.afterDeaths = 'day';
  processDeaths(s, ctx);
}
function kill(s, id, cause, ctx) {
  const p = P(s, id); if (!p || !p.alive) return;
  p.alive = false; p.deathCause = cause; p.diedOn = s.night;
  const txt = { loups: 'a été dévoré(e) par les loups', poison: 'a été empoisonné(e)', vote: 'a été éliminé(e) par le village', chasseur: 'a été abattu(e) par le Chasseur', chagrin: 'meurt de chagrin', depart: 'a quitté le village' }[cause] || 'est mort(e)';
  log(s, `💀 ${p.name} ${txt}${s.reveal ? ` — c’était ${ROLES[p.role].icon} ${ROLES[p.role].name}` : ''}.`, 'death');
  ctx.emit({ type: 'death', id, name: p.name, role: s.reveal ? p.role : null, cause });
  if (p.lover) { const l = P(s, p.lover); if (l?.alive) s.pendingDeaths.push(l.id + ':chagrin'); }
  if (p.role === 'chasseur' && cause !== 'depart') s.hunters.push(p.id);
}
function processDeaths(s, ctx) {
  while (s.pendingDeaths.length) {
    const d = s.pendingDeaths.shift(); const [id, c] = String(d).split(':');
    kill(s, id, c || (s.afterDeaths === 'day' ? (id === s.witchKill ? 'poison' : 'loups') : 'vote'), ctx);
  }
  if (checkWin(s, ctx)) return;
  if (s.hunters.length) { s.hunter = s.hunters.shift(); setPhase(s, 'hunter', 20); log(s, `🏹 ${P(s, s.hunter).name} était Chasseur ! Il tire une dernière fois…`, 'night'); ctx.emit({ type: 'say', text: 'Le chasseur tire sa dernière balle.' }); return; }
  if (s.afterDeaths === 'day') { setPhase(s, 'debate', s.debateTime); log(s, '🗣️ Débattez : qui sont les loups ?', 'day'); }
  else startNight(s, ctx);
}
function checkWin(s, ctx) {
  const a = alive(s), w = a.filter(isWolf).length, v = a.length - w;
  let winner = null;
  const lovers = a.filter(p => p.lover);
  if (a.length === 2 && lovers.length === 2 && isWolf(lovers[0]) !== isWolf(lovers[1])) winner = 'amoureux';
  else if (!w) winner = 'village';
  else if (w >= v) winner = 'loups';
  else if (!a.length) winner = 'personne';
  if (!winner) return false;
  s.phase = 'over'; s.winner = winner;
  const T = { village: '🏆 Le VILLAGE a gagné : tous les loups sont morts !', loups: '🐺 Les LOUPS-GAROUS ont gagné : ils dévorent le village !', amoureux: '💘 Les AMOUREUX ont gagné, seuls contre tous !', personne: 'Personne ne survit…' }[winner];
  log(s, T, 'end'); ctx.emit({ type: 'say', text: T.replace(/^\S+\s/, '') }); ctx.emit({ type: 'end', winner });
  return true;
}
function wonBy(s, p) { return s.winner === 'village' ? p.role !== 'loup' && !(p.lover && isWolf(P(s, p.lover))) : s.winner === 'loups' ? isWolf(p) : s.winner === 'amoureux' ? !!p.lover : false; }

function resolveVote(s, ctx) {
  const tally = {};
  for (const p of alive(s)) if (p.vote && !p.noVote) tally[p.vote] = (tally[p.vote] || 0) + 1;
  const max = Math.max(0, ...Object.values(tally)), top = Object.keys(tally).filter(k => tally[k] === max);
  s.lastTally = tally;
  if (!max || top.length > 1) { log(s, '⚖️ Égalité ou aucun vote : personne n’est éliminé aujourd’hui.', 'day'); ctx.emit({ type: 'say', text: 'Égalité, personne n’est éliminé.' }); return startNight(s, ctx); }
  const t = P(s, top[0]);
  if (t.role === 'idiot' && !t.idiotUsed) { t.idiotUsed = true; t.noVote = true; log(s, `🤪 ${t.name} est l’Idiot du village ! Le village l’épargne… mais il ne votera plus.`, 'good'); return startNight(s, ctx); }
  s.pendingDeaths = [t.id + ':vote']; s.afterDeaths = 'night';
  processDeaths(s, ctx);
}

// ---------------- Bots ----------------
function botAct(s, ctx) {
  const t = now();
  for (const b of s.players.filter(p => p.bot && p.alive)) {
    if (b.nextAct > t) continue;
    b.nextAct = t + U.rand(1500, 4000);
    const others = alive(s).filter(p => p !== b);
    const suspect = () => { const known = Object.entries(b.seen || {}).find(([id, r]) => r === 'loup' && P(s, id)?.alive); if (known) return known[0]; const pool = others.filter(p => !(isWolf(b) && isWolf(p)) && p.id !== b.lover); return U.pick(pool.length ? pool : others)?.id; };
    if (s.phase === 'night') {
      if (s.acted.has(b.id)) continue;
      if (s.step === 'loups' && isWolf(b)) { const team = Object.values(s.wolfVotes).find(Boolean); const tgt = team || U.pick(others.filter(p => !isWolf(p)))?.id; if (tgt) act(s, b, { type: 'target', target: tgt }, ctx); }
      else if (s.step === 'voyante' && b.role === 'voyante') { const unk = others.filter(p => !(b.seen || {})[p.id]); act(s, b, { type: 'target', target: U.pick(unk.length ? unk : others).id }, ctx); }
      else if (s.step === 'salvateur' && b.role === 'salvateur') { const c = others.concat([b]).filter(p => p.id !== b.lastProtect); act(s, b, { type: 'target', target: U.pick(c).id }, ctx); }
      else if (s.step === 'cupidon' && b.role === 'cupidon') { const two = U.shuffle(alive(s).slice()).slice(0, 2); act(s, b, { type: 'cupid', a: two[0].id, b: two[1].id }, ctx); }
      else if (s.step === 'sorciere' && b.role === 'sorciere') act(s, b, { type: 'witch', heal: b.potions.heal && s.victim && (s.victim === b.id || Math.random() < 0.5), kill: b.potions.kill && Math.random() < 0.2 ? suspect() : null }, ctx);
    } else if (s.phase === 'debate' && Math.random() < 0.07) {
      const n = P(s, suspect())?.name || 'quelqu’un'; say(s, b, U.pick(BOT_LINES).replace('%N', n), ctx);
    } else if (s.phase === 'vote' && !b.vote && !b.noVote) {
      const lead = Object.entries(s.players.filter(p => p.alive && p.vote).reduce((a, p) => (a[p.vote] = (a[p.vote] || 0) + 1, a), {})).sort((x, y) => y[1] - x[1])[0];
      let tgt = Math.random() < 0.45 && lead && lead[0] !== b.id && !(isWolf(b) && isWolf(P(s, lead[0]))) ? lead[0] : suspect();
      act(s, b, { type: 'vote', target: tgt }, ctx);
    } else if (s.phase === 'hunter' && s.hunter === b.id) act(s, b, { type: 'target', target: suspect() }, ctx);
  }
}
function say(s, p, text, ctx, chan) {
  const ch = chan || (!p.alive ? 'morts' : s.phase === 'night' && isWolf(p) && s.step === 'loups' ? 'loups' : s.phase === 'night' ? null : 'village');
  if (!ch) return;
  s.chat.push({ id: p.id, name: p.name, color: p.color, text: String(text).slice(0, 200), ch, n: ++s.logN });
  if (s.chat.length > 150) s.chat.shift();
}

function act(s, p, a, ctx) {
  if (s.phase === 'over' || s.phase === 'roles') return;
  if (a.type === 'say') { const t = String(a.text || '').trim(); if (t) say(s, p, t, ctx); return; }
  if (!p.alive && !(s.phase === 'hunter' && s.hunter === p.id)) return;
  if (s.phase === 'night') {
    const st = s.step;
    if (st === 'loups' && isWolf(p) && a.type === 'target') { const t = P(s, a.target); if (!t?.alive || isWolf(t)) return { error: 'Choisissez un non-loup vivant' }; s.wolfVotes[p.id] = t.id; s.acted.add(p.id); }
    else if (st === 'voyante' && p.role === 'voyante' && a.type === 'target' && !s.acted.has(p.id)) { const t = P(s, a.target); if (!t?.alive || t === p) return; (p.seen ||= {})[t.id] = t.role; s.acted.add(p.id); ctx.emit({ type: 'vision', name: t.name, role: t.role }, p.id); }
    else if (st === 'salvateur' && p.role === 'salvateur' && a.type === 'target' && !s.acted.has(p.id)) { const t = P(s, a.target); if (!t?.alive || t.id === p.lastProtect) return { error: 'Pas deux fois de suite la même personne' }; s.protect = t.id; p.lastProtect = t.id; s.acted.add(p.id); }
    else if (st === 'cupidon' && p.role === 'cupidon' && a.type === 'cupid' && !s.acted.has(p.id)) { const x = P(s, a.a), y = P(s, a.b); if (!x || !y || x === y) return { error: 'Choisissez deux joueurs différents' }; x.lover = y.id; y.lover = x.id; s.acted.add(p.id); ctx.emit({ type: 'love' }, x.id); ctx.emit({ type: 'love' }, y.id); }
    else if (st === 'sorciere' && p.role === 'sorciere' && a.type === 'witch' && !s.acted.has(p.id)) {
      if (a.heal && p.potions.heal && s.victim) { s.witchHeal = true; p.potions.heal = false; }
      if (a.kill && p.potions.kill) { const t = P(s, a.kill); if (t?.alive && t !== p) { s.witchKill = t.id; p.potions.kill = false; } }
      s.acted.add(p.id);
    } else return;
    if (stepActors(s, s.step).every(q => s.acted.has(q.id))) s.until = Math.min(s.until, now() + 1200);
    return;
  }
  if (s.phase === 'vote' && a.type === 'vote') { const t = P(s, a.target); if (p.noVote) return { error: 'L’idiot ne vote plus' }; if (!t?.alive) return; p.vote = t.id; if (alive(s).filter(q => !q.noVote).every(q => q.vote)) s.until = Math.min(s.until, now() + 2000); return; }
  if (s.phase === 'debate' && a.type === 'ready') { p.ready = true; if (alive(s).every(q => q.ready || q.bot)) s.until = Math.min(s.until, now() + 1000); return; }
  if (s.phase === 'hunter' && s.hunter === p.id && a.type === 'target') { const t = P(s, a.target); if (!t?.alive) return; s.hunter = null; s.pendingDeaths.push(t.id + ':chasseur'); processDeaths(s, ctx); }
}

module.exports = {
  id: 'loupgarou',
  name: 'Loup-Garou',
  description: 'Le village s’endort… Rôles secrets, nuits de chasse et votes enflammés : démasquez les loups avant qu’ils ne vous dévorent !',
  category: 'Fête', icon: '🐺', color: '#4338ca', order: 3.5,
  tags: ['🌙 Bluff', '🎭 9 rôles'],
  rules: `<ul><li>Chacun reçoit un <b>rôle secret</b>. Les <b>Loups-Garous</b> veulent dévorer le village, les <b>villageois</b> veulent les démasquer.</li>
    <li><b>La nuit</b>, les rôles se réveillent tour à tour : Cupidon (1re nuit), Salvateur, Loups (chat privé de la meute), Voyante, Sorcière.</li>
    <li><b>Le jour</b>, on découvre les victimes, on débat dans le chat puis on <b>vote</b> pour éliminer un suspect.</li>
    <li>Rôles : 🐺 Loup · 🔮 Voyante · 🧙‍♀️ Sorcière · 🏹 Chasseur · 💘 Cupidon · 🛡️ Salvateur · 👧 Petite Fille · 🤪 Idiot · 🧑‍🌾 Villageois.</li>
    <li>Pas assez d’amis ? Complétez le village avec des <b>bots</b>. Les morts discutent entre eux et voient tout.</li></ul>`,
  settings: [
    { key: 'size', label: 'Taille du village (avec bots)', type: 'select', default: 8, options: [{ v: 6, l: '6' }, { v: 8, l: '8' }, { v: 10, l: '10' }, { v: 12, l: '12' }, { v: 16, l: '16' }], help: 'Les places libres sont prises par des bots.' },
    { key: 'debate', label: 'Temps de débat', type: 'number', default: 90, min: 30, max: 300, step: 15, unit: ' s' },
    { key: 'voteTime', label: 'Temps de vote', type: 'number', default: 40, min: 15, max: 120, step: 5, unit: ' s' },
    { key: 'wolfTime', label: 'Temps des loups la nuit', type: 'number', default: 35, min: 15, max: 90, step: 5, unit: ' s' },
    { key: 'reveal', label: 'Révéler le rôle des morts', type: 'toggle', default: true },
    { key: 'sorciere', label: 'Sorcière', type: 'toggle', default: true }, { key: 'chasseur', label: 'Chasseur', type: 'toggle', default: true },
    { key: 'cupidon', label: 'Cupidon', type: 'toggle', default: true }, { key: 'salvateur', label: 'Salvateur', type: 'toggle', default: true },
    { key: 'petite', label: 'Petite Fille', type: 'toggle', default: true }, { key: 'idiot', label: 'Idiot du village', type: 'toggle', default: false },
  ],
  minPlayers: 1, maxPlayers: 18, tickRate: 4, broadcastOnAction: true,

  create(players, ctx, o) {
    const s = { players: [], night: 0, log: [], logN: 0, chat: [], phase: 'roles', until: now() + 12000, step: null, stepI: -1, wolfVotes: {}, victim: null, protect: null, witchHeal: false, witchKill: null,
      hunters: [], hunter: null, pendingDeaths: [], afterDeaths: 'day', winner: null, reveal: o.reveal !== false, debateTime: o.debate || 90, voteTime: o.voteTime || 40, wolfTime: o.wolfTime || 35, acted: new Set(), lastTally: null };
    const size = Math.max(players.length, Math.min(18, o.size || 8));
    const all = [...players.map(p => ({ ...p, bot: false })), ...Array.from({ length: Math.max(0, size - players.length) }, (_, i) => ({ id: 'bot' + i, name: '🤖 ' + BOT_NAMES[i % BOT_NAMES.length], color: ['#a8a29e', '#94a3b8', '#a3a3a3', '#9ca3af'][i % 4], bot: true }))];
    const roles = composition(all.length, o);
    all.forEach((p, i) => s.players.push({ ...p, role: roles[i], alive: true, potions: { heal: true, kill: true }, vote: null, seen: {}, nextAct: 0 }));
    log(s, `🏘️ Bienvenue à Thiercelieux ! ${all.length} habitants, dont ${roles.filter(r => r === 'loup').length} loup(s)-garou(s)… Découvrez votre rôle.`, 'info');
    return s;
  },
  onJoin() {},
  onLeave(s, id, ctx) { const p = P(s, id); if (!p || !p.alive || s.phase === 'over') return; p.bot = true; p.name += ' (parti)'; },

  tick(s, dt, ctx) {
    if (s.phase === 'over') return;
    botAct(s, ctx);
    if (now() < s.until) return;
    if (s.phase === 'roles') return startNight(s, ctx);
    if (s.phase === 'night') {
      if (s.step === 'loups') { s.victim = resolveWolfVictim(s); }
      return nextStep(s, ctx, s.stepI);
    }
    if (s.phase === 'debate') { setPhase(s, 'vote', s.voteTime); for (const p of s.players) { p.vote = null; p.ready = false; } log(s, '🗳️ Place au vote ! Désignez le suspect à éliminer.', 'day'); ctx.emit({ type: 'say', text: 'Il est temps de voter.' }); return; }
    if (s.phase === 'vote') return resolveVote(s, ctx);
    if (s.phase === 'hunter') { const h = P(s, s.hunter); const t = U.pick(alive(s)); log(s, `⏱ ${h?.name} hésite… et tire au hasard !`, 'night'); s.hunter = null; if (t) s.pendingDeaths.push(t.id + ':chasseur'); return processDeaths(s, ctx); }
  },
  onAction(s, id, a, ctx) { const p = P(s, id); if (!p || p.bot) return; return act(s, p, a, ctx); },

  results(s) {
    if (s.phase !== 'over') return null;
    return { key: 'over', players: s.players.filter(p => !p.bot).map(p => ({ id: p.id, place: wonBy(s, p) ? 1 : 2, win: wonBy(s, p), score: ROLES[p.role].name })) };
  },
  view(s, id) {
    const me = P(s, id), over = s.phase === 'over', dead = me && !me.alive;
    const seeRole = p => over || p.id === id || (dead) || (me && isWolf(me) && isWolf(p)) || (me?.seen?.[p.id] !== undefined) || (!p.alive && s.reveal) || (me?.lover === p.id);
    const myTurn = me && me.alive && s.phase === 'night' && ((s.step === 'loups' && isWolf(me)) || me.role === s.step) && !(s.step !== 'loups' && s.acted.has(id));
    const chat = s.chat.filter(c => c.ch === 'village' || (c.ch === 'loups' && me && (isWolf(me) || dead || over)) || (c.ch === 'morts' && (dead || over)) || (c.ch === 'loups' && me?.role === 'petite' && me.alive))
      .slice(-60).map(c => c.ch === 'loups' && me?.role === 'petite' && me.alive && !isWolf(me) ? { ...c, name: '🐺 ???', color: '#94a3b8', id: null } : c);
    return {
      phase: s.phase, step: s.step, night: s.night, left: Math.max(0, s.until - now()), winner: s.winner, reveal: s.reveal,
      me: me && { id, role: me.role, alive: me.alive, lover: me.lover || null, potions: me.role === 'sorciere' ? me.potions : null, seen: me.seen, noVote: !!me.noVote, lastProtect: me.lastProtect || null, won: over ? wonBy(s, me) : null },
      myTurn, victim: me?.role === 'sorciere' && s.step === 'sorciere' && s.phase === 'night' ? s.victim : null, hunter: s.hunter,
      wolfVotes: me && isWolf(me) ? s.wolfVotes : null,
      players: s.players.map(p => ({ id: p.id, name: p.name, color: p.color, bot: p.bot, alive: p.alive, role: seeRole(p) ? p.role : null, vote: s.phase === 'vote' || s.phase === 'over' ? p.vote : null, voted: !!p.vote, lover: over || dead || p.id === id || me?.lover === p.id ? p.lover || null : null, noVote: !!p.noVote })),
      log: s.log.slice(-40), chat, tally: s.lastTally,
    };
  },
  staticData() { return { roles: ROLES }; },
};
