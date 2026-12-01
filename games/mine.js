// =====================================================================
//  MINE D'OR — jeu incrémental (idle) (serveur)
//  Puits → ascenseur → entrepôt. Managers à raretés (bonus et boosts),
//  9 mines, prestige, laboratoire de recherche (pépites 🔶), expéditions
//  et 12 reliques à collectionner, filons d'or et ruées, missions du
//  jour, classement de tout le site. Gains hors ligne. Sauvegardé.
// =====================================================================
const U = require('./lib/util');

const MINES = [
  { id: 'charbon', name: 'Mine de charbon', icon: '⚫', M: 1, unlock: 0, color: '#57534e' },
  { id: 'cuivre', name: 'Mine de cuivre', icon: '🟤', M: 30, unlock: 1.5e5, color: '#b45309' },
  { id: 'fer', name: 'Mine de fer', icon: '🔩', M: 900, unlock: 6e7, color: '#64748b' },
  { id: 'argent', name: 'Mine d’argent', icon: '⚪', M: 2.7e4, unlock: 2e10, color: '#94a3b8' },
  { id: 'or', name: 'Mine d’or', icon: '🪙', M: 8e5, unlock: 7e12, color: '#ca8a04' },
  { id: 'rubis', name: 'Mine de rubis', icon: '♦️', M: 2.4e7, unlock: 2.5e15, color: '#be123c' },
  { id: 'emeraude', name: 'Mine d’émeraudes', icon: '💚', M: 7e8, unlock: 9e17, color: '#059669' },
  { id: 'diamant', name: 'Mine de diamants', icon: '💎', M: 2e10, unlock: 3e20, color: '#0891b2' },
  { id: 'adamantium', name: 'Cœur d’adamantium', icon: '🔮', M: 6e11, unlock: 1e23, color: '#7c3aed' },
];
const MINE = Object.fromEntries(MINES.map(m => [m.id, m]));
const MAX_SHAFTS = 15, WORK_TIME = 12, BOOST_CD = 600;

// ---------------- Managers à raretés ----------------
const MGR_R = [
  { id: 'c', name: 'Commun', color: '#d6d3d1', bonus: 0.1, boost: 2, w: 60 },
  { id: 'r', name: 'Rare', color: '#60a5fa', bonus: 0.25, boost: 3, w: 28 },
  { id: 'e', name: 'Épique', color: '#c084fc', bonus: 0.6, boost: 4, w: 10 },
  { id: 'l', name: 'Légendaire', color: '#fb923c', bonus: 1.5, boost: 6, w: 2 },
];
const MGR_NAMES = ['Gaston', 'Lucie', 'Bertrand', 'Yvette', 'Marcel', 'Odette', 'Jules', 'Germaine', 'Hector', 'Simone', 'Firmin', 'Paulette', 'Edmond', 'Rosalie', 'Léon', 'Margot'];
function rollMgr(min = 0) { let x = Math.random() * 100, r = 0; for (let i = MGR_R.length - 1; i >= 0; i--) { const acc = MGR_R.slice(i).reduce((a, q) => a + q.w, 0); if (x < acc) { r = i; break; } } return { r: Math.max(min, r), name: U.pick(MGR_NAMES) }; }
const mgrBonus = mg => mg ? 1 + MGR_R[mg.r].bonus : 1;

// ---------------- Laboratoire (pépites 🔶) ----------------
const RESEARCH = {
  income:  { name: 'Négoce', icon: '💰', desc: '+10 % de revenu par niveau', max: 25, cost: l => Math.round(5 * Math.pow(1.55, l)) },
  offline: { name: 'Contremaîtres de nuit', icon: '🌙', desc: '+1 h de gains hors ligne par niveau (8 h de base)', max: 16, cost: l => Math.round(4 * Math.pow(1.5, l)) },
  tap:     { name: 'Pioche renforcée', icon: '⛏️', desc: 'Coup de pioche ×2 par niveau', max: 12, cost: l => Math.round(3 * Math.pow(1.6, l)) },
  cost:    { name: 'Ingénierie', icon: '📐', desc: '−3 % sur le prix des améliorations par niveau', max: 12, cost: l => Math.round(6 * Math.pow(1.6, l)) },
  boost:   { name: 'Motivation', icon: '📣', desc: 'Boosts des managers +15 s par niveau', max: 10, cost: l => Math.round(4 * Math.pow(1.5, l)) },
  auto:    { name: 'Foreuse automatique', icon: '🤖', desc: '1 coup de pioche automatique par seconde par niveau', max: 6, cost: l => Math.round(10 * Math.pow(2, l)) },
  luck:    { name: 'Géologie', icon: '🧭', desc: '+12 % de butin d’expédition par niveau', max: 10, cost: l => Math.round(6 * Math.pow(1.6, l)) },
  filon:   { name: 'Détecteur de filons', icon: '📡', desc: 'Filons d’or plus fréquents et plus riches', max: 6, cost: l => Math.round(8 * Math.pow(1.8, l)) },
  slots:   { name: 'Équipes d’explorateurs', icon: '🧗', desc: '+1 expédition simultanée par niveau', max: 2, cost: l => [30, 120][l] },
};
const rl = (sv, k) => sv.lab[k] || 0;

// ---------------- Expéditions et reliques ----------------
const EXPED = [
  { id: 'grotte', name: 'Grotte voisine', icon: '🕳️', secs: 15 * 60, nug: [2, 4], gems: [0, 2], relic: 0.08 },
  { id: 'gouffre', name: 'Gouffre oublié', icon: '🌋', secs: 3600, nug: [5, 10], gems: [1, 3], relic: 0.25 },
  { id: 'abysses', name: 'Abysses', icon: '🐉', secs: 4 * 3600, nug: [15, 30], gems: [3, 8], relic: 0.6 },
  { id: 'noyau', name: 'Noyau de la Terre', icon: '🔥', secs: 10 * 3600, nug: [40, 80], gems: [8, 15], relic: 1 },
];
const RELICS = {
  lampe:    { name: 'Lampe ancienne', icon: '🪔', desc: '+6 % de revenu par niveau', r: 'c' },
  pioche:   { name: 'Pioche runique', icon: '⛏️', desc: '+10 % de production des puits par niveau', r: 'c' },
  wagon:    { name: 'Wagon doré', icon: '🛒', desc: '+10 % de vitesse d’ascenseur par niveau', r: 'c' },
  balance:  { name: 'Balance d’or', icon: '⚖️', desc: '+10 % de vente à l’entrepôt par niveau', r: 'c' },
  sablier:  { name: 'Sablier du temps', icon: '⏳', desc: '+30 min de gains hors ligne par niveau', r: 'r' },
  trefle:   { name: 'Trèfle à quatre feuilles', icon: '🍀', desc: '+10 % de butin d’expédition par niveau', r: 'r' },
  carte:    { name: 'Carte au trésor', icon: '🗺️', desc: '−8 % de durée d’expédition par niveau', r: 'r' },
  cor:      { name: 'Cor de chasse', icon: '📯', desc: 'Boosts des managers +10 s par niveau', r: 'r' },
  couronne: { name: 'Couronne du roi nain', icon: '👑', desc: '+3 % de revenu par mine possédée, par niveau', r: 'e' },
  aimant:   { name: 'Aimant à pépites', icon: '🧲', desc: '+1 pépite à chaque filon par niveau', r: 'e' },
  oeil:     { name: 'Œil du dragon', icon: '👁️', desc: 'Prestige : +10 % de pépites par niveau', r: 'e' },
  coeur:    { name: 'Cœur de la montagne', icon: '❤️‍🔥', desc: '+20 % de revenu par niveau', r: 'l' },
};
const rel = (sv, k) => sv.relics[k] || 0;
function rollRelic() { const x = Math.random(), r = x < 0.06 ? 'l' : x < 0.25 ? 'e' : x < 0.55 ? 'r' : 'c'; return U.pick(Object.keys(RELICS).filter(k => RELICS[k].r === r)); }

// ---------------- Missions du jour ----------------
const MISSIONS = [
  { k: 'taps', need: 150, txt: 'Donnez 150 coups de pioche', rw: { gems: 5 } }, { k: 'ups', need: 40, txt: 'Achetez 40 niveaux d’amélioration', rw: { gems: 5, nug: 2 } },
  { k: 'filon', need: 3, txt: 'Attrapez 3 filons d’or', rw: { nug: 4 } }, { k: 'exped', need: 2, txt: 'Lancez 2 expéditions', rw: { gems: 6 } },
  { k: 'boost', need: 5, txt: 'Activez 5 boosts de managers', rw: { gems: 4, nug: 2 } }, { k: 'hire', need: 2, txt: 'Embauchez 2 managers', rw: { nug: 3 } },
  { k: 'shaft', need: 1, txt: 'Creusez un nouveau puits', rw: { gems: 4 } }, { k: 'online', need: 600, txt: 'Restez 10 minutes dans la mine', rw: { gems: 5 } },
];
const today = () => new Date().toISOString().slice(0, 10);
function refreshMissions(sv) { if (sv.mDay === today()) return; sv.mDay = today(); sv.missions = U.shuffle(MISSIONS.slice()).slice(0, 3).map(q => ({ k: q.k, txt: q.txt, need: q.need, rw: q.rw, prog: 0, done: false, claimed: false })); }
function bump(sv, k, n = 1) { for (const q of sv.missions || []) if (q.k === k && !q.done) { q.prog = Math.min(q.need, q.prog + n); if (q.prog >= q.need) q.done = true; } }

// ---------------- Formules ----------------
const milestone = l => Math.pow(2, Math.floor(l / 25)) * (l >= 100 ? 2 : 1) * (l >= 200 ? 2 : 1);
const prestigeMul = n => 1 + 0.5 * n;
const shaftProd = (i, l, M) => l <= 0 ? 0 : 3 * Math.pow(3.2, i) * M * l * milestone(l);
const shaftCost = (i, l, M) => 8 * Math.pow(4.2, i) * M * Math.pow(1.12, l);
const shaftUnlock = (i, M) => 40 * Math.pow(11, i) * M;
const carryRate = (l, M) => 6 * M * Math.pow(l, 1.25) * milestone(l);
const carryCost = (l, M) => 20 * M * Math.pow(1.13, l);
const mgrCost = (k, M) => k === 'elev' || k === 'ware' ? 150 * M : 90 * Math.pow(7, +k.slice(1)) * M;
const sumCost = (fn, l, n) => { let c = 0; for (let k = 0; k < n; k++) c += fn(l + k); return c; };
function maxBuy(fn, l, cash, cap = 1000) { let n = 0, c = 0; while (n < cap) { const nx = fn(l + n); if (c + nx > cash) break; c += nx; n++; } return { n, c }; }
const prestigeNeed = (mi, n) => mi.M * 2e6 * Math.pow(8, n);
const costMul = sv => Math.pow(0.97, rl(sv, 'cost'));
const incomeMul = sv => (1 + 0.1 * rl(sv, 'income')) * (1 + 0.06 * rel(sv, 'lampe')) * (1 + 0.2 * rel(sv, 'coeur')) * (1 + 0.03 * rel(sv, 'couronne') * Object.keys(sv.mines).length);
const offlineMax = sv => (8 + rl(sv, 'offline') + 0.5 * rel(sv, 'sablier')) * 3600;
const boostTime = sv => 60 + 15 * rl(sv, 'boost') + 10 * rel(sv, 'cor');

// ---------------- Sauvegarde ----------------
function newMineState(id) { return { id, shafts: [1], elev: 1, ware: 1, mgr: {}, prestige: 0, earned: 0, dep: [0], surf: 0, work: {}, boost: {} }; }
function newSave(now) { return { v: 2, cash: 30, gems: 10, nug: 0, total: 0, at: now, active: 'charbon', mines: { charbon: newMineState('charbon') }, ach: {}, lastDaily: '', speed: 0, clicks: 0, lab: {}, relics: {}, exps: [], missions: [], mDay: '', rush: 0, nextFilon: 0, best: 0 }; }
function migrate(sv, now) {
  if (!sv) return newSave(now);
  if (sv.v === 1) { Object.assign(sv, { v: 2, nug: 0, lab: {}, relics: {}, exps: [], missions: [], mDay: '', rush: 0, nextFilon: 0, best: 0 }); for (const m of Object.values(sv.mines)) for (const k of Object.keys(m.mgr)) if (m.mgr[k] === 1) m.mgr[k] = { r: 0, name: U.pick(MGR_NAMES) }; }
  for (const m of Object.values(sv.mines)) { m.dep ||= []; while (m.dep.length < m.shafts.length) m.dep.push(0); m.work = {}; m.boost ||= {}; m.surf ||= 0; }
  return sv;
}
const speedMul = (sv, now) => (sv.speed > now ? 2 : 1) * (sv.rush > now ? 3 : 1);
function simMine(sv, m, dt, now, offline) {
  const D = MINE[m.id], M = D.M * prestigeMul(m.prestige) * speedMul(sv, now);
  const active = k => m.mgr[k] || (!offline && m.work[k] > now);
  const boost = k => (m.boost[k]?.until > now ? MGR_R[m.mgr[k]?.r ?? 0].boost : 1);
  const sMul = 1 + 0.1 * rel(sv, 'pioche'), eMul = 1 + 0.1 * rel(sv, 'wagon'), wMul = 1 + 0.1 * rel(sv, 'balance');
  m.shafts.forEach((l, i) => { const k = 's' + i; if (active(k)) m.dep[i] += shaftProd(i, l, M) * sMul * mgrBonus(m.mgr[k]) * boost(k) * dt; });
  if (active('elev')) { let cap = carryRate(m.elev, M) * eMul * mgrBonus(m.mgr.elev) * boost('elev') * dt; for (let i = 0; i < m.dep.length && cap > 0; i++) { const t = Math.min(cap, m.dep[i]); m.dep[i] -= t; cap -= t; m.surf += t; } }
  let gained = 0;
  if (active('ware')) { const t = Math.min(m.surf, carryRate(m.ware, M) * wMul * mgrBonus(m.mgr.ware) * boost('ware') * dt); m.surf -= t; gained = t * incomeMul(sv); }
  m.earned += gained; sv.cash += gained; sv.total += gained;
  return gained;
}
function incomeOf(sv, m, now) {
  const D = MINE[m.id], M = D.M * prestigeMul(m.prestige) * speedMul(sv, now);
  const prod = m.shafts.reduce((a, l, i) => a + shaftProd(i, l, M) * (1 + 0.1 * rel(sv, 'pioche')) * mgrBonus(m.mgr['s' + i]), 0);
  const elev = carryRate(m.elev, M) * (1 + 0.1 * rel(sv, 'wagon')) * mgrBonus(m.mgr.elev), ware = carryRate(m.ware, M) * (1 + 0.1 * rel(sv, 'balance')) * mgrBonus(m.mgr.ware);
  return { prod, elev, ware, inc: Math.min(prod, elev, ware) * incomeMul(sv) };
}
const totalInc = (sv, now) => Object.values(sv.mines).reduce((a, mm) => a + incomeOf(sv, mm, now).inc, 0);
const ACH = [
  { id: 'cash1k', name: 'Premier pécule', test: sv => sv.total >= 1e3, gems: 5 }, { id: 'cash1m', name: 'Millionnaire', test: sv => sv.total >= 1e6, gems: 15 },
  { id: 'cash1b', name: 'Milliardaire', test: sv => sv.total >= 1e9, gems: 30 }, { id: 'cash1t', name: 'Magnat des profondeurs', test: sv => sv.total >= 1e12, gems: 60 },
  { id: 'cash1q', name: 'Seigneur des abysses', test: sv => sv.total >= 1e18, gems: 150 },
  { id: 'mine2', name: 'Prospecteur', test: sv => Object.keys(sv.mines).length >= 2, gems: 15 }, { id: 'mine5', name: 'Empire minier', test: sv => Object.keys(sv.mines).length >= 5, gems: 60 }, { id: 'mine9', name: 'Maître de la montagne', test: sv => Object.keys(sv.mines).length >= 9, gems: 300 },
  { id: 'shaft5', name: 'Puits profond', test: sv => Object.values(sv.mines).some(m => m.shafts.length >= 5), gems: 10 }, { id: 'shaft15', name: 'Jusqu’au noyau', test: sv => Object.values(sv.mines).some(m => m.shafts.length >= 15), gems: 80 },
  { id: 'lvl100', name: 'Centurion', test: sv => Object.values(sv.mines).some(m => m.shafts.some(l => l >= 100)), gems: 25 }, { id: 'lvl200', name: 'Bicentenaire', test: sv => Object.values(sv.mines).some(m => m.shafts.some(l => l >= 200)), gems: 50 },
  { id: 'prest1', name: 'Renaissance', test: sv => Object.values(sv.mines).some(m => m.prestige >= 1), gems: 20 }, { id: 'prest10', name: 'Phénix minier', test: sv => Object.values(sv.mines).reduce((a, m) => a + m.prestige, 0) >= 10, gems: 80 },
  { id: 'legend', name: 'Recruteur de légende', test: sv => Object.values(sv.mines).some(m => Object.values(m.mgr).some(g => g?.r === 3)), gems: 40 },
  { id: 'relic6', name: 'Archéologue', test: sv => Object.keys(sv.relics).length >= 6, gems: 30 }, { id: 'relic12', name: 'Gardien des reliques', test: sv => Object.keys(sv.relics).length >= 12, gems: 120 },
  { id: 'lab20', name: 'Savant fou', test: sv => Object.values(sv.lab).reduce((a, b) => a + b, 0) >= 20, gems: 40 },
];

// ---------------- Classement de tout le site ----------------
function publish(u, ctx) { if (u.guest || !ctx?.shared) return; const uid = ctx.uid?.(u.id); if (!uid) return; const B = ctx.shared('board'); B[uid] = { name: u.name, total: u.sv.total, mines: Object.keys(u.sv.mines).length, at: Date.now() }; const ks = Object.keys(B); if (ks.length > 300) delete B[ks.sort((a, b) => B[a].total - B[b].total)[0]]; ctx.saveShared('board'); }

module.exports = {
  id: 'mine',
  name: 'Mine d’Or',
  description: 'Jeu incrémental : creusez, embauchez des managers, explorez, collectionnez des reliques et devenez magnat des profondeurs. Gains hors ligne !',
  category: 'Stratégie', icon: '⛏️', color: '#ca8a04', order: 3, joinInProgress: true, broadcastOnAction: true,
  tags: ['💤 Idle', '💾 Sauvegardé'],
  rules: `<ul><li>Les <b>mineurs</b> remplissent la réserve de leur puits, l’<b>ascenseur</b> remonte le minerai, l’<b>entrepôt</b> le vend 💰. Le poste le plus lent limite le revenu : équilibrez !</li>
    <li>Sans manager, un poste ne travaille que 12 s après un clic sur ▶. Les <b>managers</b> (commun → légendaire) automatisent tout, même hors ligne, donnent un bonus permanent et un <b>boost</b> (×2 à ×6).</li>
    <li>Tous les 25 niveaux, la production double. 9 mines à débloquer, <b>prestige</b> pour un bonus permanent et des pépites 🔶.</li>
    <li>Le <b>laboratoire</b> dépense les pépites en recherches. Les <b>expéditions</b> rapportent pépites, gemmes et <b>12 reliques</b> à collectionner et améliorer.</li>
    <li>Attrapez les <b>filons d’or</b> qui apparaissent, profitez des <b>ruées</b> ×3, faites les <b>missions du jour</b> et grimpez au classement de tout le site !</li></ul>`,
  settings: [],
  minPlayers: 1, maxPlayers: 12, tickRate: 2,
  _t: { shaftProd, carryRate, simMine, newSave, incomeOf, MINES, migrate },

  create(players, ctx) { const s = { users: {}, pubT: 5 }; for (const p of players) this.onJoin(s, p, ctx); return s; },
  onJoin(s, p, ctx) {
    const now = ctx?.now ? ctx.now() : Date.now();
    const sv = migrate(ctx?.load?.(p.id), now); refreshMissions(sv);
    const away = Math.min(offlineMax(sv), Math.max(0, (now - (sv.at || now)) / 1000));
    let off = 0;
    if (away > 30) { const steps = 80, dt = away / steps; for (let k = 0; k < steps; k++) for (const m of Object.values(sv.mines)) off += simMine(sv, m, dt, now, true); }
    sv.at = now; sv.nextFilon = now + U.rand(60, 150) * 1000;
    s.users[p.id] = { id: p.id, name: p.name, color: p.color, guest: !!ctx?.isGuest?.(p.id), sv, offline: away > 30 ? { secs: Math.round(away), cash: off, max: offlineMax(sv) } : null, saveT: 0, filon: null, autoAcc: 0 };
  },
  onLeave(s, id, ctx) { const u = s.users[id]; if (u) publish(u, ctx); delete s.users[id]; },
  persist(s, id) { const u = s.users[id]; if (!u || u.guest) return null; u.sv.at = Date.now(); return u.sv; },
  records(s) { return Object.values(s.users).filter(u => !u.guest && u.sv.total > 0).map(u => ({ id: u.id, key: 'mine:total', value: Math.floor(u.sv.total) })); },
  results() { return null; },

  tick(s, dt, ctx) {
    const now = Date.now();
    for (const u of Object.values(s.users)) {
      const sv = u.sv;
      for (const m of Object.values(sv.mines)) simMine(sv, m, dt, now, false);
      sv.at = now; bump(sv, 'online', dt);
      // foreuse automatique
      if (rl(sv, 'auto')) { u.autoAcc += dt * rl(sv, 'auto'); while (u.autoAcc >= 1) { u.autoAcc--; const g = Math.max(1, incomeOf(sv, sv.mines[sv.active], now).inc * 0.25 * Math.pow(2, rl(sv, 'tap'))); sv.cash += g; sv.total += g; } }
      // filons d'or et ruées
      if (!u.filon && now > sv.nextFilon) { u.filon = { until: now + 25000, x: U.rand(10, 85), y: U.rand(20, 80), rush: Math.random() < 0.15 }; ctx.emit({ type: 'filon' }, u.id); }
      if (u.filon && now > u.filon.until) { u.filon = null; sv.nextFilon = now + U.rand(120, 300) * 1000 / (1 + 0.25 * rl(sv, 'filon')); }
      // expéditions terminées
      for (const e of sv.exps) if (!e.done && now >= e.until) { e.done = true; ctx.emit({ type: 'expDone', name: EXPED.find(x => x.id === e.id)?.name }, u.id); }
      for (const a of ACH) if (!sv.ach[a.id] && a.test(sv)) { sv.ach[a.id] = 1; sv.gems += a.gems; ctx.emit({ type: 'ach', name: a.name, gems: a.gems }, u.id); }
      if ((u.saveT += dt) > 20 && !u.guest) { u.saveT = 0; ctx.save?.(u.id, sv); }
    }
    if ((s.pubT -= dt) <= 0) { s.pubT = 60; for (const u of Object.values(s.users)) publish(u, ctx); }
  },

  onAction(s, id, a, ctx) {
    const u = s.users[id]; if (!u) return;
    const sv = u.sv, now = Date.now(), m = sv.mines[a.mine || sv.active], D = m && MINE[m.id];
    const M = D ? D.M : 1, cm = costMul(sv), n = a.n === 'max' ? 'max' : Math.max(1, Math.min(1000, +a.n || 1));
    const buy = (fn, l) => { const f2 = x => fn(x) * cm; const r = n === 'max' ? maxBuy(f2, l, sv.cash) : { n, c: sumCost(f2, l, n) }; if (!r.n || r.c > sv.cash) return 0; sv.cash -= r.c; bump(sv, 'ups', r.n); return r.n; };
    switch (a.type) {
      case 'select': if (sv.mines[a.mine]) sv.active = a.mine; return;
      case 'work': { if (!m) return; const k = String(a.k); if (k !== 'elev' && k !== 'ware' && !(m.shafts[+k.slice(1)] >= 0)) return; if (!m.mgr[k]) m.work[k] = now + WORK_TIME * 1000; return; }
      case 'workAll': { if (!m) return; for (const k of ['elev', 'ware', ...m.shafts.map((_, i) => 's' + i)]) if (!m.mgr[k]) m.work[k] = now + WORK_TIME * 1000; return; }
      case 'upShaft': { const i = +a.i; if (!m || m.shafts[i] == null) return; const k = buy(l => shaftCost(i, l, M), m.shafts[i]); if (!k) return { error: 'Pas assez d’argent' }; m.shafts[i] += k; ctx.emit({ type: 'up' }, id); return; }
      case 'upElev': case 'upWare': { if (!m) return; const key = a.type === 'upElev' ? 'elev' : 'ware'; const k = buy(l => carryCost(l, M), m[key]); if (!k) return { error: 'Pas assez d’argent' }; m[key] += k; ctx.emit({ type: 'up' }, id); return; }
      case 'newShaft': { if (!m || m.shafts.length >= MAX_SHAFTS) return; const c = shaftUnlock(m.shafts.length, M) * cm; if (sv.cash < c) return { error: 'Pas assez d’argent' }; sv.cash -= c; m.shafts.push(1); m.dep.push(0); bump(sv, 'shaft'); ctx.emit({ type: 'up' }, id); return; }
      case 'hire': {
        if (!m) return; const k = String(a.k); if (m.mgr[k]) return; if (k !== 'elev' && k !== 'ware' && m.shafts[+k.slice(1)] == null) return;
        const c = mgrCost(k, M); if (sv.cash < c) return { error: 'Pas assez d’argent' }; sv.cash -= c; m.mgr[k] = rollMgr(); bump(sv, 'hire');
        ctx.emit({ type: 'hired', r: m.mgr[k].r, name: m.mgr[k].name }, id); return;
      }
      case 'reroll': { // nouveau manager (au moins rare) contre des gemmes
        if (!m?.mgr[a.k]) return; if (sv.gems < 15) return { error: 'Il faut 15 💎' }; sv.gems -= 15; const old = m.mgr[a.k].r; m.mgr[a.k] = rollMgr(1); if (m.mgr[a.k].r < old) m.mgr[a.k].r = old;
        ctx.emit({ type: 'hired', r: m.mgr[a.k].r, name: m.mgr[a.k].name }, id); return;
      }
      case 'boost': { if (!m || !m.mgr[a.k]) return; const b = m.boost[a.k]; if (b && b.cd > now) return { error: `Boost disponible dans ${Math.ceil((b.cd - now) / 1000)} s` }; m.boost[a.k] = { until: now + boostTime(sv) * 1000, cd: now + BOOST_CD * 1000 }; bump(sv, 'boost'); ctx.emit({ type: 'boosted' }, id); return; }
      case 'boostAll': { if (!m) return; let k2 = 0; for (const k of Object.keys(m.mgr)) { const b = m.boost[k]; if (b && b.cd > now) continue; m.boost[k] = { until: now + boostTime(sv) * 1000, cd: now + BOOST_CD * 1000 }; k2++; } bump(sv, 'boost', k2); if (k2) ctx.emit({ type: 'boosted' }, id); return; }
      case 'unlockMine': { const d = MINE[a.mine]; if (!d || sv.mines[d.id]) return; if (sv.cash < d.unlock) return { error: 'Pas assez d’argent' }; sv.cash -= d.unlock; sv.mines[d.id] = newMineState(d.id); sv.active = d.id; ctx.emit({ type: 'newMine', name: d.name }, id); return; }
      case 'prestige': {
        if (!m) return; const need = prestigeNeed(D, m.prestige); if (m.earned < need) return { error: 'Pas encore assez de gains dans cette mine' };
        const g = 10 + 5 * m.prestige, nug = Math.round((5 + 3 * m.prestige) * (1 + MINES.indexOf(D) * 0.5) * (1 + 0.1 * rel(sv, 'oeil')));
        Object.assign(m, newMineState(m.id), { prestige: m.prestige + 1 }); sv.gems += g; sv.nug += nug; ctx.emit({ type: 'prestige', n: m.prestige, gems: g, nug }, id); return;
      }
      case 'tap': { if (!m) return; const g = Math.max(1, incomeOf(sv, m, now).inc * 0.25 * Math.pow(2, rl(sv, 'tap'))); sv.cash += g; sv.total += g; m.earned += g; sv.clicks++; bump(sv, 'taps'); return; }
      case 'filon': {
        const f = u.filon; if (!f) return; u.filon = null; sv.nextFilon = now + U.rand(120, 300) * 1000 / (1 + 0.25 * rl(sv, 'filon'));
        bump(sv, 'filon');
        if (f.rush) { sv.rush = now + 60e3; ctx.emit({ type: 'rush' }, id); return; }
        const g = totalInc(sv, now) * 60 * (1 + 0.3 * rl(sv, 'filon')), nug = (Math.random() < 0.35 ? 1 : 0) + rel(sv, 'aimant');
        sv.cash += g; sv.total += g; sv.nug += nug; ctx.emit({ type: 'filonGot', cash: g, nug }, id); return;
      }
      // laboratoire
      case 'research': { const R = RESEARCH[a.k]; if (!R) return; const l = rl(sv, a.k); if (l >= R.max) return { error: 'Niveau maximum' }; const c = R.cost(l); if (sv.nug < c) return { error: `Il faut ${c} 🔶` }; sv.nug -= c; sv.lab[a.k] = l + 1; ctx.emit({ type: 'researched', name: R.name }, id); return; }
      // expéditions
      case 'expedition': {
        const E = EXPED.find(x => x.id === a.e); if (!E) return;
        if (sv.exps.filter(e => !e.claimed).length >= 1 + rl(sv, 'slots')) return { error: 'Toutes vos équipes sont parties' };
        const secs = E.secs * Math.pow(0.92, rel(sv, 'carte'));
        const needMines = EXPED.indexOf(E) + 1; if (Object.keys(sv.mines).length < needMines) return { error: `Il faut ${needMines} mine(s) pour cette expédition` };
        sv.exps.push({ id: E.id, start: now, until: now + secs * 1000, done: false, claimed: false }); bump(sv, 'exped'); ctx.emit({ type: 'expStart' }, id); return;
      }
      case 'expClaim': {
        const e = sv.exps.find(x => x.done && !x.claimed && x.start === a.start); if (!e) return; e.claimed = true; sv.exps = sv.exps.filter(x => !x.claimed);
        const E = EXPED.find(x => x.id === e.id), luck = (1 + 0.12 * rl(sv, 'luck')) * (1 + 0.1 * rel(sv, 'trefle'));
        const nug = Math.round(U.randInt(...E.nug) * luck), gems = Math.round(U.randInt(...E.gems) * luck); sv.nug += nug; sv.gems += gems;
        let relic = null; if (Math.random() < E.relic * Math.min(2, luck)) { relic = rollRelic(); const lv = rel(sv, relic); if (lv < 5) sv.relics[relic] = lv + 1; else sv.nug += 10; }
        ctx.emit({ type: 'expLoot', nug, gems, relic: relic && { ...RELICS[relic], id: relic, lvl: sv.relics[relic] } }, id); return;
      }
      case 'expRush': { const e = sv.exps.find(x => !x.done && x.start === a.start); if (!e) return; const g = Math.max(1, Math.ceil((e.until - now) / 600000)); if (sv.gems < g) return { error: `Il faut ${g} 💎` }; sv.gems -= g; e.until = now; return; }
      // missions et boutique
      case 'claimMission': { refreshMissions(sv); const q = sv.missions.find(x => x.k === a.k && x.done && !x.claimed); if (!q) return; q.claimed = true; sv.gems += q.rw.gems || 0; sv.nug += q.rw.nug || 0; ctx.emit({ type: 'mission', txt: q.txt }, id); return; }
      case 'gemSpeed': { if (sv.gems < 20) return { error: 'Il faut 20 💎' }; sv.gems -= 20; sv.speed = Math.max(now, sv.speed) + 3600e3; ctx.emit({ type: 'boosted' }, id); return; }
      case 'gemCash': { if (sv.gems < 30) return { error: 'Il faut 30 💎' }; sv.gems -= 30; const g = totalInc(sv, now) * 7200; sv.cash += g; sv.total += g; ctx.emit({ type: 'cash', n: g }, id); return; }
      case 'gemNug': { if (sv.gems < 25) return { error: 'Il faut 25 💎' }; sv.gems -= 25; sv.nug += 5; return; }
      case 'daily': { if (sv.lastDaily === today()) return { error: 'Déjà récupéré aujourd’hui' }; sv.lastDaily = today(); sv.gems += 10; sv.nug += 2; ctx.emit({ type: 'daily' }, id); return; }
      case 'board': { const B = ctx.shared?.('board') || {}; ctx.emit({ type: 'board', list: Object.values(B).sort((x, y) => y.total - x.total).slice(0, 25) }, id); return; }
      case 'seenOffline': u.offline = null; return;
    }
  },

  view(s, id) {
    const u = s.users[id], now = Date.now(); if (!u) return {};
    const sv = u.sv, m = sv.mines[sv.active], D = MINE[m.id], M = D.M * prestigeMul(m.prestige), inc = incomeOf(sv, m, now), cm = costMul(sv);
    const st = k => { const g = m.mgr[k]; return { mgr: g ? { r: g.r, name: g.name, rn: MGR_R[g.r].name, color: MGR_R[g.r].color, bonus: MGR_R[g.r].bonus, boostX: MGR_R[g.r].boost } : null, working: !!g || m.work[k] > now, workLeft: g ? 0 : Math.max(0, Math.ceil(((m.work[k] || 0) - now) / 1000)), boost: m.boost[k]?.until > now ? Math.ceil((m.boost[k].until - now) / 1000) : 0, cd: m.boost[k]?.cd > now ? Math.ceil((m.boost[k].cd - now) / 1000) : 0, hire: mgrCost(k, D.M) }; };
    const cset = (fn, l) => ({ cost: fn(l) * cm, cost10: sumCost(fn, l, 10) * cm, cost50: sumCost(fn, l, 50) * cm });
    return {
      cash: sv.cash, gems: sv.gems, nug: sv.nug, total: sv.total, guest: u.guest, offline: u.offline, speed: sv.speed > now ? Math.ceil((sv.speed - now) / 1000) : 0, rush: sv.rush > now ? Math.ceil((sv.rush - now) / 1000) : 0,
      daily: sv.lastDaily !== today(), totalInc: totalInc(sv, now), incomeMul: incomeMul(sv), offlineH: offlineMax(sv) / 3600,
      filon: u.filon ? { x: u.filon.x, y: u.filon.y, left: Math.ceil((u.filon.until - now) / 1000), rush: u.filon.rush } : null,
      active: m.id, mines: MINES.map(d => ({ id: d.id, name: d.name, icon: d.icon, color: d.color, owned: !!sv.mines[d.id], unlock: d.unlock, prestige: sv.mines[d.id]?.prestige || 0 })),
      mine: { id: m.id, name: D.name, icon: D.icon, color: D.color, prestige: m.prestige, mul: prestigeMul(m.prestige), earned: m.earned, need: prestigeNeed(D, m.prestige), surf: m.surf, prod: inc.prod, inc: inc.inc, elevRate: inc.elev, wareRate: inc.ware,
        nugPrestige: Math.round((5 + 3 * m.prestige) * (1 + MINES.indexOf(D) * 0.5) * (1 + 0.1 * rel(sv, 'oeil'))),
        shafts: m.shafts.map((l, i) => ({ l, dep: m.dep[i], prod: shaftProd(i, l, M) * mgrBonus(m.mgr['s' + i]), next: shaftProd(i, l + 1, M) - shaftProd(i, l, M), ...cset(x => shaftCost(i, x, D.M), l), ...st('s' + i) })),
        newShaft: m.shafts.length < MAX_SHAFTS ? shaftUnlock(m.shafts.length, D.M) * cm : null,
        elev: { l: m.elev, ...cset(x => carryCost(x, D.M), m.elev), ...st('elev') }, ware: { l: m.ware, ...cset(x => carryCost(x, D.M), m.ware), ...st('ware') } },
      lab: Object.fromEntries(Object.entries(RESEARCH).map(([k, R]) => [k, { name: R.name, icon: R.icon, desc: R.desc, max: R.max, lvl: rl(sv, k), cost: rl(sv, k) < R.max ? R.cost(rl(sv, k)) : null }])),
      exps: sv.exps.map(e => ({ ...e, left: Math.max(0, Math.ceil((e.until - now) / 1000)), info: EXPED.find(x => x.id === e.id) })), expList: EXPED.map((E, i) => ({ ...E, secs: Math.round(E.secs * Math.pow(0.92, rel(sv, 'carte'))), needMines: i + 1 })), slots: 1 + rl(sv, 'slots'),
      relics: Object.entries(RELICS).map(([k, R]) => ({ id: k, ...R, lvl: rel(sv, k) })),
      missions: sv.missions, ach: ACH.map(a => ({ id: a.id, name: a.name, gems: a.gems, done: !!sv.ach[a.id] })), mgrR: MGR_R,
      room: Object.values(s.users).map(x => ({ name: x.name, color: x.color, total: x.sv.total, inc: totalInc(x.sv, now) })).sort((a, b) => b.total - a.total),
    };
  },
  staticData() { return { maxShafts: MAX_SHAFTS }; },
};
