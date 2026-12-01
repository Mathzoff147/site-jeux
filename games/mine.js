// =====================================================================
//  MINE D'OR — jeu incrémental (idle) (serveur)
//  Des mineurs creusent dans les puits, l'ascenseur remonte le minerai,
//  l'entrepôt le vend. Améliorez, embauchez des managers pour que tout
//  tourne tout seul (même hors ligne), débloquez de nouvelles mines et
//  faites du prestige. Progression sauvegardée dans le compte.
// =====================================================================
const U = require('./lib/util');

const MINES = [
  { id: 'charbon', name: 'Mine de charbon', icon: '⚫', ore: 'charbon', M: 1, unlock: 0, color: '#57534e' },
  { id: 'fer', name: 'Mine de fer', icon: '🔩', ore: 'fer', M: 40, unlock: 2e5, color: '#64748b' },
  { id: 'or', name: 'Mine d’or', icon: '🪙', ore: 'or', M: 2000, unlock: 2e8, color: '#ca8a04' },
  { id: 'rubis', name: 'Mine de rubis', icon: '♦️', ore: 'rubis', M: 1.2e5, unlock: 3e11, color: '#be123c' },
  { id: 'diamant', name: 'Mine de diamants', icon: '💎', ore: 'diamant', M: 1e7, unlock: 8e14, color: '#0891b2' },
];
const MINE = Object.fromEntries(MINES.map(m => [m.id, m]));
const MAX_SHAFTS = 12, OFFLINE_MAX = 8 * 3600, WORK_TIME = 12, BOOST_TIME = 60, BOOST_CD = 600;

// ---------------- Formules ----------------
const milestone = l => Math.pow(2, Math.floor(l / 25));             // ×2 tous les 25 niveaux
const prestigeMul = n => 1 + 0.5 * n;                              // +50 % par prestige
const shaftProd = (i, l, M) => l <= 0 ? 0 : 3 * Math.pow(3.2, i) * M * l * milestone(l);
const shaftCost = (i, l, M) => 8 * Math.pow(4.2, i) * M * Math.pow(1.12, l);
const shaftUnlock = (i, M) => 40 * Math.pow(11, i) * M;
const carryRate = (l, M) => 6 * M * Math.pow(l, 1.25) * milestone(l);  // ascenseur / entrepôt (minerai par seconde)
const carryCost = (l, M) => 20 * M * Math.pow(1.13, l);
const mgrCost = (k, M) => k === 'elev' || k === 'ware' ? 150 * M : 90 * Math.pow(7, +k.slice(1)) * M;
const sumCost = (fn, l, n) => { let c = 0; for (let k = 0; k < n; k++) c += fn(l + k); return c; };
function maxBuy(fn, l, cash, cap = 1000) { let n = 0, c = 0; while (n < cap) { const nx = fn(l + n); if (c + nx > cash) break; c += nx; n++; } return { n, c }; }
const prestigeNeed = (mi, n) => mi.M * 2e6 * Math.pow(8, n);

// ---------------- Sauvegarde ----------------
function newMineState(id) { return { id, shafts: [1], elev: 1, ware: 1, mgr: {}, prestige: 0, earned: 0, dep: [0], surf: 0, work: {}, boost: {} }; }
function newSave(now) { return { v: 1, cash: 30, gems: 10, total: 0, at: now, active: 'charbon', mines: { charbon: newMineState('charbon') }, ach: {}, lastDaily: '', speed: 0, clicks: 0 }; }
function fixSave(sv) {
  for (const m of Object.values(sv.mines)) { m.dep ||= []; while (m.dep.length < m.shafts.length) m.dep.push(0); m.work = {}; m.boost ||= {}; m.surf ||= 0; }
  return sv;
}
const speedMul = (sv, now) => (sv.speed > now ? 2 : 1);
// simulation d'une mine pendant dt secondes (online = les postes sans manager travaillent seulement après un clic)
function simMine(sv, m, dt, now, offline) {
  const D = MINE[m.id], M = D.M * prestigeMul(m.prestige) * speedMul(sv, now);
  const active = k => m.mgr[k] || (!offline && m.work[k] > now);
  const boost = k => (m.boost[k]?.until > now ? 2 : 1);
  m.shafts.forEach((l, i) => { if (active('s' + i)) m.dep[i] += shaftProd(i, l, M) * boost('s' + i) * dt; });
  if (active('elev')) { let cap = carryRate(m.elev, M) * boost('elev') * dt; for (let i = 0; i < m.dep.length && cap > 0; i++) { const t = Math.min(cap, m.dep[i]); m.dep[i] -= t; cap -= t; m.surf += t; } }
  let gained = 0;
  if (active('ware')) { const t = Math.min(m.surf, carryRate(m.ware, M) * boost('ware') * dt); m.surf -= t; gained = t; }
  m.earned += gained; sv.cash += gained; sv.total += gained;
  return gained;
}
function incomeOf(sv, m, now) { // revenu par seconde estimé (goulot d'étranglement)
  const D = MINE[m.id], M = D.M * prestigeMul(m.prestige) * speedMul(sv, now);
  const prod = m.shafts.reduce((a, l, i) => a + shaftProd(i, l, M), 0);
  return { prod, elev: carryRate(m.elev, M), ware: carryRate(m.ware, M), inc: Math.min(prod, carryRate(m.elev, M), carryRate(m.ware, M)) };
}
const ACH = [
  { id: 'cash1k', name: 'Premier pécule', test: sv => sv.total >= 1e3, gems: 5 }, { id: 'cash1m', name: 'Millionnaire', test: sv => sv.total >= 1e6, gems: 15 },
  { id: 'cash1b', name: 'Milliardaire', test: sv => sv.total >= 1e9, gems: 30 }, { id: 'cash1t', name: 'Magnat des profondeurs', test: sv => sv.total >= 1e12, gems: 60 },
  { id: 'mine2', name: 'Prospecteur', test: sv => Object.keys(sv.mines).length >= 2, gems: 15 }, { id: 'mine5', name: 'Empire minier', test: sv => Object.keys(sv.mines).length >= 5, gems: 100 },
  { id: 'shaft5', name: 'Puits profond', test: sv => Object.values(sv.mines).some(m => m.shafts.length >= 5), gems: 10 }, { id: 'shaft12', name: 'Jusqu’au noyau', test: sv => Object.values(sv.mines).some(m => m.shafts.length >= 12), gems: 50 },
  { id: 'lvl100', name: 'Centurion', test: sv => Object.values(sv.mines).some(m => m.shafts.some(l => l >= 100)), gems: 25 }, { id: 'prest1', name: 'Renaissance', test: sv => Object.values(sv.mines).some(m => m.prestige >= 1), gems: 20 },
  { id: 'mgrall', name: 'Patron', test: sv => Object.values(sv.mines).some(m => m.mgr.elev && m.mgr.ware && m.shafts.every((_, i) => m.mgr['s' + i])), gems: 10 },
];
const today = () => new Date().toISOString().slice(0, 10);

module.exports = {
  id: 'mine',
  name: 'Mine d’Or',
  description: 'Jeu incrémental : creusez, améliorez vos puits, embauchez des managers et devenez magnat des profondeurs. Gains même hors ligne !',
  category: 'Stratégie', icon: '⛏️', color: '#ca8a04', order: 3, joinInProgress: true, broadcastOnAction: true,
  tags: ['💤 Idle', '💾 Sauvegardé'],
  rules: `<ul><li>Les <b>mineurs</b> remplissent la réserve de leur puits, l’<b>ascenseur</b> remonte le minerai, l’<b>entrepôt</b> le vend contre de l’argent 💰.</li>
    <li>Sans manager, un poste ne travaille que quelques secondes quand vous cliquez sur ▶. <b>Embauchez des managers</b> pour tout automatiser : ils travaillent même quand vous n’êtes pas là (jusqu’à 8 h) et ont un <b>boost ×2</b>.</li>
    <li>Le revenu est limité par le poste le plus lent : améliorez puits, ascenseur et entrepôt de façon équilibrée. Tous les 25 niveaux, la production double !</li>
    <li>Débloquez de nouvelles mines (fer, or, rubis, diamants) et faites du <b>prestige</b> pour un bonus permanent. Les 💎 gemmes (succès, bonus quotidien) servent aux accélérations.</li>
    <li>Votre mine est <b>sauvegardée dans votre compte</b> : revenez quand vous voulez récupérer vos gains !</li></ul>`,
  settings: [],
  minPlayers: 1, maxPlayers: 12, tickRate: 2,
  _t: { shaftProd, carryRate, simMine, newSave, incomeOf, MINES },

  create(players, ctx) { const s = { users: {} }; for (const p of players) this.onJoin(s, p, ctx); return s; },
  onJoin(s, p, ctx) {
    const now = ctx?.now ? ctx.now() : Date.now();
    let sv = ctx?.load?.(p.id); if (!sv || sv.v !== 1) sv = newSave(now); fixSave(sv);
    // gains hors ligne (seuls les postes avec manager travaillent)
    const away = Math.min(OFFLINE_MAX, Math.max(0, (now - (sv.at || now)) / 1000));
    let off = 0;
    if (away > 30) { const steps = 60, dt = away / steps; for (let k = 0; k < steps; k++) for (const m of Object.values(sv.mines)) off += simMine(sv, m, dt, now, true); }
    sv.at = now;
    s.users[p.id] = { id: p.id, name: p.name, color: p.color, guest: !!ctx?.isGuest?.(p.id), sv, offline: away > 30 ? { secs: Math.round(away), cash: off } : null, saveT: 0 };
  },
  onLeave(s, id) { delete s.users[id]; },
  persist(s, id) { const u = s.users[id]; if (!u || u.guest) return null; u.sv.at = Date.now(); return u.sv; },
  records(s) { return Object.values(s.users).filter(u => !u.guest && u.sv.total > 0).map(u => ({ id: u.id, key: 'mine:total', value: Math.floor(u.sv.total) })); },
  results() { return null; },

  tick(s, dt, ctx) {
    const now = Date.now();
    for (const u of Object.values(s.users)) {
      const sv = u.sv;
      for (const m of Object.values(sv.mines)) simMine(sv, m, dt, now, false);
      sv.at = now;
      for (const a of ACH) if (!sv.ach[a.id] && a.test(sv)) { sv.ach[a.id] = 1; sv.gems += a.gems; ctx.emit({ type: 'ach', name: a.name, gems: a.gems }, u.id); }
      if ((u.saveT += dt) > 20 && !u.guest) { u.saveT = 0; ctx.save?.(u.id, sv); }
    }
  },

  onAction(s, id, a, ctx) {
    const u = s.users[id]; if (!u) return;
    const sv = u.sv, now = Date.now(), m = sv.mines[a.mine || sv.active], D = m && MINE[m.id];
    const M = D ? D.M : 1, n = a.n === 'max' ? 'max' : Math.max(1, Math.min(1000, +a.n || 1));
    const buy = (fn, l) => { const r = n === 'max' ? maxBuy(fn, l, sv.cash) : { n, c: sumCost(fn, l, n) }; if (!r.n || r.c > sv.cash) return 0; sv.cash -= r.c; return r.n; };
    switch (a.type) {
      case 'select': if (sv.mines[a.mine]) sv.active = a.mine; return;
      case 'work': { if (!m) return; const k = String(a.k); if (k !== 'elev' && k !== 'ware' && !(m.shafts[+k.slice(1)] >= 0)) return; if (!m.mgr[k]) m.work[k] = now + WORK_TIME * 1000; sv.clicks++; return; }
      case 'upShaft': { const i = +a.i; if (!m || m.shafts[i] == null) return; const k = buy(l => shaftCost(i, l, M), m.shafts[i]); if (!k) return { error: 'Pas assez d’argent' }; m.shafts[i] += k; ctx.emit({ type: 'up', what: 's' + i }, id); return; }
      case 'upElev': case 'upWare': { if (!m) return; const key = a.type === 'upElev' ? 'elev' : 'ware'; const k = buy(l => carryCost(l, M), m[key]); if (!k) return { error: 'Pas assez d’argent' }; m[key] += k; ctx.emit({ type: 'up', what: key }, id); return; }
      case 'newShaft': { if (!m || m.shafts.length >= MAX_SHAFTS) return; const c = shaftUnlock(m.shafts.length, M); if (sv.cash < c) return { error: 'Pas assez d’argent' }; sv.cash -= c; m.shafts.push(1); m.dep.push(0); ctx.emit({ type: 'up', what: 'new' }, id); return; }
      case 'hire': { if (!m) return; const k = String(a.k); if (m.mgr[k]) return; if (k !== 'elev' && k !== 'ware' && m.shafts[+k.slice(1)] == null) return; const c = mgrCost(k, M); if (sv.cash < c) return { error: 'Pas assez d’argent' }; sv.cash -= c; m.mgr[k] = 1; ctx.emit({ type: 'hired' }, id); return; }
      case 'boost': { if (!m || !m.mgr[a.k]) return; const b = m.boost[a.k]; if (b && b.cd > now) return { error: `Boost disponible dans ${Math.ceil((b.cd - now) / 1000)} s` }; m.boost[a.k] = { until: now + BOOST_TIME * 1000, cd: now + BOOST_CD * 1000 }; ctx.emit({ type: 'boosted' }, id); return; }
      case 'unlockMine': { const d = MINE[a.mine]; if (!d || sv.mines[d.id]) return; if (sv.cash < d.unlock) return { error: 'Pas assez d’argent' }; sv.cash -= d.unlock; sv.mines[d.id] = newMineState(d.id); sv.active = d.id; ctx.emit({ type: 'newMine', name: d.name }, id); return; }
      case 'prestige': { if (!m) return; const need = prestigeNeed(D, m.prestige); if (m.earned < need) return { error: 'Pas encore assez de gains dans cette mine' }; const g = 10 + 5 * m.prestige; Object.assign(m, newMineState(m.id), { prestige: m.prestige + 1 }); sv.gems += g; ctx.emit({ type: 'prestige', n: m.prestige, gems: g }, id); return; }
      case 'tap': { if (!m) return; const inc = incomeOf(sv, m, now).inc; const g = Math.max(1, inc * 0.25); sv.cash += g; sv.total += g; m.earned += g; sv.clicks++; return; }
      case 'gemSpeed': { if (sv.gems < 20) return { error: 'Il faut 20 💎' }; sv.gems -= 20; sv.speed = Math.max(now, sv.speed) + 3600e3; ctx.emit({ type: 'boosted' }, id); return; }
      case 'gemCash': { if (sv.gems < 30) return { error: 'Il faut 30 💎' }; sv.gems -= 30; const inc = Object.values(sv.mines).reduce((x, mm) => x + incomeOf(sv, mm, now).inc, 0); const g = inc * 7200; sv.cash += g; sv.total += g; ctx.emit({ type: 'cash', n: g }, id); return; }
      case 'daily': { if (sv.lastDaily === today()) return { error: 'Déjà récupéré aujourd’hui' }; sv.lastDaily = today(); sv.gems += 10; ctx.emit({ type: 'daily' }, id); return; }
      case 'seenOffline': u.offline = null; return;
    }
  },

  view(s, id) {
    const u = s.users[id], now = Date.now(); if (!u) return {};
    const sv = u.sv, m = sv.mines[sv.active], D = MINE[m.id], M = D.M * prestigeMul(m.prestige), inc = incomeOf(sv, m, now);
    const totalInc = Object.values(sv.mines).reduce((a, mm) => a + incomeOf(sv, mm, now).inc, 0);
    const st = k => ({ mgr: !!m.mgr[k], working: !!m.mgr[k] || m.work[k] > now, workLeft: m.mgr[k] ? 0 : Math.max(0, Math.ceil(((m.work[k] || 0) - now) / 1000)), boost: m.boost[k]?.until > now ? Math.ceil((m.boost[k].until - now) / 1000) : 0, cd: m.boost[k]?.cd > now ? Math.ceil((m.boost[k].cd - now) / 1000) : 0, hire: mgrCost(k, D.M) });
    return {
      cash: sv.cash, gems: sv.gems, total: sv.total, guest: u.guest, offline: u.offline, speed: sv.speed > now ? Math.ceil((sv.speed - now) / 1000) : 0, daily: sv.lastDaily !== today(), totalInc,
      active: m.id, mines: MINES.map(d => ({ id: d.id, name: d.name, icon: d.icon, color: d.color, owned: !!sv.mines[d.id], unlock: d.unlock, prestige: sv.mines[d.id]?.prestige || 0 })),
      mine: { id: m.id, name: D.name, icon: D.icon, color: D.color, prestige: m.prestige, mul: prestigeMul(m.prestige), earned: m.earned, need: prestigeNeed(D, m.prestige), surf: m.surf, prod: inc.prod, inc: inc.inc, elevRate: inc.elev, wareRate: inc.ware,
        shafts: m.shafts.map((l, i) => ({ l, dep: m.dep[i], prod: shaftProd(i, l, M * speedMul(sv, now)), next: shaftProd(i, l + 1, M) - shaftProd(i, l, M), cost: shaftCost(i, l, D.M), cost10: sumCost(x => shaftCost(i, x, D.M), l, 10), cost50: sumCost(x => shaftCost(i, x, D.M), l, 50), ...st('s' + i) })),
        newShaft: m.shafts.length < MAX_SHAFTS ? shaftUnlock(m.shafts.length, D.M) : null,
        elev: { l: m.elev, cost: carryCost(m.elev, D.M), cost10: sumCost(x => carryCost(x, D.M), m.elev, 10), cost50: sumCost(x => carryCost(x, D.M), m.elev, 50), ...st('elev') },
        ware: { l: m.ware, cost: carryCost(m.ware, D.M), cost10: sumCost(x => carryCost(x, D.M), m.ware, 10), cost50: sumCost(x => carryCost(x, D.M), m.ware, 50), ...st('ware') } },
      ach: ACH.map(a => ({ id: a.id, name: a.name, gems: a.gems, done: !!sv.ach[a.id] })),
      board: Object.values(s.users).map(x => ({ name: x.name, color: x.color, total: x.sv.total, inc: Object.values(x.sv.mines).reduce((a, mm) => a + incomeOf(x.sv, mm, now).inc, 0) })).sort((a, b) => b.total - a.total),
    };
  },
  staticData() { return { maxShafts: MAX_SHAFTS }; },
};
