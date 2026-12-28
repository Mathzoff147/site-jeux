// =====================================================================
//  ROYAUMES D'ÉTHER — MMORPG (serveur autoritaire)
//  Tout le contenu (races, classes, sorts, monstres, boss, donjons,
//  quêtes, objets, zones, PNJ) vient de /content (voir games/mmo/content.js).
//  Le serveur décide de tout : déplacements, dégâts, butin, quêtes.
//  Sections : monde · personnages · combat · IA · boss & donjons ·
//             quêtes & PNJ · inventaire · social · admin · réseau
// =====================================================================
const U = require('./lib/util');
const R = require('./mmo/rules');
const { load } = require('./mmo/content');
const { migrate } = require('./mmo/migrations');

const { data: C, errors: CONTENT_ERRORS } = load();
if (CONTENT_ERRORS.length) { console.error(`⚠️  MMORPG : ${CONTENT_ERRORS.length} erreur(s) dans /content :`); for (const e of CONTENT_ERRORS) console.error('   - ' + e); }

const TICK = 15, VIEW = 1300, GCD = 1, AUTO_CD = 2, RESPAWN_PLAYER = 6, MOB_RESPAWN = 35, NODE_RESPAWN = 40, MAX_CHARS = 5, AGGRO = 210, LEASH = 750;
const ZONES = Object.values(C.zones);
const WORLD = { w: Math.max(...ZONES.map(z => z.rect.x + z.rect.w)), h: Math.max(...ZONES.map(z => z.rect.y + z.rect.h)) };
const TOWN = (() => { const z = ZONES.find(z => z.safe) || ZONES[0]; return { x: z.rect.x + z.rect.w / 2, y: z.rect.y + z.rect.h / 2 + 80 }; })();

// ---------------------------------------------------------------- monde
// Décor (arbres, rochers, maisons…) généré à partir des zones, identique à chaque démarrage
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const hash = str => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const OBS = [];
for (const z of ZONES) {
  const r = rng(hash(z.id)), n = Math.round(z.theme.density * z.rect.w * z.rect.h / 40000);
  const keep = [...Object.values(C.npcs).filter(p => p.zone === z.id), ...Object.values(C.dungeons).map(d => d.entrance), TOWN];
  for (let i = 0; i < n; i++) {
    const x = z.rect.x + 40 + r() * (z.rect.w - 80), y = z.rect.y + 40 + r() * (z.rect.h - 80), rad = z.theme.deco === 'house' ? 46 : 14 + r() * 12;
    if (keep.some(p => Math.hypot(p.x - x, p.y - y) < 160 + rad)) continue;
    if (z.safe && Math.hypot(x - TOWN.x, y - TOWN.y) < 360) continue; // place centrale dégagée
    OBS.push({ x: Math.round(x), y: Math.round(y), r: Math.round(rad), k: z.theme.deco });
  }
}
const CELL = 200, GRID = new Map();
for (const o of OBS) { const k = `${Math.floor(o.x / CELL)},${Math.floor(o.y / CELL)}`; if (!GRID.has(k)) GRID.set(k, []); GRID.get(k).push(o); }
function collide(e, rad) {
  const cx = Math.floor(e.x / CELL), cy = Math.floor(e.y / CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of GRID.get(`${cx + i},${cy + j}`) || []) {
    const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy), m = o.r + rad;
    if (d < m && d > 0.01) { e.x = o.x + dx / d * m; e.y = o.y + dy / d * m; }
  }
}
const zoneAt = (x, y) => ZONES.find(z => x >= z.rect.x && x < z.rect.x + z.rect.w && y >= z.rect.y && y < z.rect.y + z.rect.h) || ZONES[0];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const now = () => Date.now() / 1000;

// ---------------------------------------------------------------- personnages
const NAME_RE = /^[A-Za-zÀ-ÖØ-öø-ÿ]{3,14}$/;
function newChar(name, race, cls, sex) {
  const ch = { id: Math.random().toString(36).slice(2, 10), name, race, cls, sex: sex === 'f' ? 'f' : 'm', lvl: 1, xp: 0, gold: 20, x: TOWN.x + U.rand(-60, 60), y: TOWN.y + U.rand(-40, 40),
    hp: null, res: null, inv: [], equip: {}, talents: {}, quests: { active: {}, done: [], daily: null }, god: false, allSkills: false, bar: [], created: Date.now(), played: 0 };
  const c = C.classes[cls], wpn = Object.values(C.items).find(i => i.type === 'weapon' && i.level === 1 && i.weaponType === c.weaponType);
  if (wpn) ch.equip.weapon = wpn.id;
  R.addItem(ch.inv, 'potion_soin_1', 3, C); if (c.resource === 'mana') R.addItem(ch.inv, 'potion_mana_1', 3, C);
  ch.bar = c.skills.map(s => s.skill).slice(0, 8);
  return ch;
}
const knows = (ch, sid) => ch.allSkills || ch.god || C.classes[ch.cls]?.skills.some(s => s.skill === sid && s.level <= ch.lvl);
function refresh(P) { // recalcule les statistiques (équipement, niveau, effets)
  const ch = P.ch; P.st = R.stats({ ...ch, effects: P.effects }, C);
  if (ch.hp == null) ch.hp = P.st.maxHp; if (ch.res == null) ch.res = P.st.resource === 'rage' ? 0 : P.st.maxRes;
  ch.hp = Math.min(ch.hp, P.st.maxHp); ch.res = Math.min(ch.res, P.st.maxRes);
}
const charSummary = c => ({ name: c.name, race: c.race, cls: c.cls, lvl: c.lvl, zone: zoneAt(c.x, c.y).name, played: c.played });

// ---------------------------------------------------------------- combat
function addEffect(target, e, src, lvl) {
  const eff = { type: e.type, until: now() + (e.dur || 0), src };
  if (e.type === 'dot' || e.type === 'hot') { eff.value = Math.round((e.value || 0) + (e.scale || 0) * lvl * 4); eff.next = now() + 1; }
  if (e.type === 'shield') eff.value = Math.round((e.value || 0) + (e.scale || 0) * lvl);
  if (e.type === 'slow') eff.value = e.value || 30;
  if (e.type === 'buff') { eff.stat = e.stat; eff.value = e.value; }
  target.effects = (target.effects || []).filter(x => !(x.type === eff.type && x.stat === eff.stat));
  target.effects.push(eff);
}
const has = (e, type) => (e.effects || []).some(x => x.type === type && x.until > now());
const slowK = e => { const s = (e.effects || []).find(x => x.type === 'slow' && x.until > now()); return s ? 1 - s.value / 100 : 1; };

// dégâts reçus par un joueur (boucliers, invulnérabilité, esquive, mort)
function hurtPlayer(s, P, amount, ctx, from) {
  if (!P.ch || P.dead) return 0;
  if (P.ch.god || P.st.invuln) { ctx.emit({ type: 'fx', k: 'immune', x: P.ch.x, y: P.ch.y }, ids(s, P)); return 0; }
  if (from !== 'aoe' && U.chance(P.st.dodge / 100)) { ctx.emit({ type: 'dmg', x: P.ch.x, y: P.ch.y, n: 'Esquive', to: 'p' }, ids(s, P)); return 0; }
  for (const e of P.effects) if (e.type === 'shield' && e.until > now() && amount > 0) { const k = Math.min(e.value, amount); e.value -= k; amount -= k; }
  P.effects = P.effects.filter(e => !(e.type === 'shield' && e.value <= 0));
  amount = Math.round(amount); P.ch.hp -= amount; P.combatUntil = now() + 5;
  if (P.st.resource === 'rage') P.ch.res = Math.min(100, P.ch.res + 5);
  ctx.emit({ type: 'dmg', x: P.ch.x, y: P.ch.y, n: amount, to: 'p', id: P.pid }, ids(s, P));
  if (P.ch.hp <= 0) { P.ch.hp = 0; P.dead = true; P.respawnAt = now() + RESPAWN_PLAYER; P.target = null; ctx.emit({ type: 'died', id: P.pid, name: P.ch.name }, ids(s, P)); for (const m of s.mobs.values()) delete m.threat[P.pid]; }
  return amount;
}
// dégâts infligés à un monstre ; gère la mort, l'XP, l'or, le butin et les quêtes
function hurtMob(s, M, amount, crit, P, ctx) {
  if (M.dead) return;
  M.hp -= amount; M.threat[P.pid] = (M.threat[P.pid] || 0) + amount; if (M.state === 'idle' || M.state === 'patrol') M.state = 'chase';
  ctx.emit({ type: 'dmg', x: M.x, y: M.y, n: amount, crit, to: 'm' }, ids(s, P));
  if (P.st.resource === 'rage') P.ch.res = Math.min(100, P.ch.res + 4);
  if (M.hp > 0) return;
  M.dead = true; M.hp = 0; M.respawnAt = now() + (M.boss || M.inst ? 1e9 : MOB_RESPAWN);
  const D = M.boss ? C.bosses[M.def] : C.mobs[M.def];
  const party = partyNear(s, P, M);
  for (const Q of party) {
    const xp = R.killXp(D.xp, D.level, Q.ch.lvl, Q.st.xpPct) / Math.max(1, party.length * 0.8), ups = R.gainXp(Q.ch, xp);
    if (ups) levelUp(s, Q, ctx); if (xp) ctx.emit({ type: 'xp', n: Math.round(xp) }, Q.pid);
    if (R.progress(Q.ch, C, 'kill', M.def)) ctx.emit({ type: 'quest' }, Q.pid);
    // butin : chaque membre du groupe tire ses propres objets (pas de vol de butin)
    const gold = Math.round(U.randInt(D.gold[0], D.gold[1]) * (1 + Q.st.goldPct / 100) / party.length); Q.ch.gold += gold;
    const got = []; for (const id of R.rollLoot(D.loot)) if (R.addItem(Q.ch.inv, id, 1, C)) got.push(id); else ctx.emit({ type: 'info', text: 'Sac plein : un objet est perdu' }, Q.pid);
    ctx.emit({ type: 'loot', gold, items: got, x: M.x, y: M.y }, Q.pid);
  }
  ctx.emit({ type: 'kill', id: M.id, x: M.x, y: M.y, boss: !!M.boss }, ids(s, P));
  if (M.boss) bossDown(s, M, ctx);
}
function partyNear(s, P, M) {
  const g = P.group && s.groups.get(P.group);
  return (g ? g.members.map(id => s.players.get(id)).filter(Q => Q?.ch && !Q.dead && Q.inst === P.inst && dist(Q.ch, M) < 1400) : [P]);
}
function levelUp(s, P, ctx) {
  refresh(P); P.ch.hp = P.st.maxHp; if (P.st.resource === 'mana') P.ch.res = P.st.maxRes;
  const newSk = C.classes[P.ch.cls].skills.filter(k => k.level === P.ch.lvl).map(k => C.skills[k.skill].name);
  for (const k of C.classes[P.ch.cls].skills) if (k.level <= P.ch.lvl && !P.ch.bar.includes(k.skill) && P.ch.bar.length < 8) P.ch.bar.push(k.skill);
  ctx.emit({ type: 'level', id: P.pid, lvl: P.ch.lvl, skills: newSk, x: P.ch.x, y: P.ch.y }, ids(s, P));
}
// lancement d'un sort par un joueur (tout est vérifié ici)
function cast(s, P, a, ctx) {
  const ch = P.ch, sk = C.skills[a.skill], t = now();
  if (!sk || P.dead || has(P, 'stun')) return;
  if (!knows(ch, sk.id)) return { error: 'Vous ne connaissez pas encore ce pouvoir' };
  if ((P.cds[sk.id] || 0) > t) return { error: 'Pas encore prêt' };
  if (P.gcd > t) return;
  if (ch.res < sk.cost && !ch.god) return { error: { mana: 'Pas assez de mana', energy: 'Pas assez d’énergie', rage: 'Pas assez de rage' }[P.st.resource] };
  let target = null, point = null;
  if (sk.target === 'enemy') { target = s.mobs.get(a.target ?? P.target); if (!target || target.dead || target.inst !== P.inst) return { error: 'Aucune cible' }; if (dist(ch, target) > sk.range + target.size) return { error: 'Trop loin' }; P.target = target.id; }
  if (sk.target === 'ally') { const Q = a.ally != null && s.players.get(a.ally); target = Q && Q.ch && !Q.dead && Q.inst === P.inst && dist(Q.ch, ch) <= sk.range ? Q : P; }
  if (sk.target === 'point') { point = { x: +a.x, y: +a.y }; if (!isFinite(point.x) || !isFinite(point.y)) return; if (dist(point, ch) > sk.range) { const k = sk.range / dist(point, ch); point = { x: ch.x + (point.x - ch.x) * k, y: ch.y + (point.y - ch.y) * k }; } }
  if (!ch.god) ch.res -= sk.cost; if (sk.gain) ch.res = Math.min(P.st.maxRes, ch.res + sk.gain);
  P.cds[sk.id] = t + sk.cooldown; P.gcd = t + GCD; P.combatUntil = t + 5;
  const power = sk.school === 'magic' ? P.st.spell : P.st.power;
  const hitMob = M => {
    const execK = sk.execute && M.hp / M.max < 0.3 ? 2 : 1, D = M.boss ? C.bosses[M.def] : C.mobs[M.def];
    const r = R.damage({ base: sk.base * execK, ratio: sk.ratio * execK, power, weapon: sk.weapon ? P.st.weaponDmg : 0, dmgPct: P.st.dmgPct, crit: P.st.crit, alwaysCrit: sk.alwaysCrit, school: sk.school, armor: D.armor, attackerLvl: ch.lvl });
    if (sk.kind === 'damage' && (sk.base || sk.ratio)) hurtMob(s, M, r.amount, r.crit, P, ctx); else { M.threat[P.pid] = (M.threat[P.pid] || 0) + 10; if (M.state === 'idle' || M.state === 'patrol') M.state = 'chase'; }
    if (!M.dead) for (const e of sk.effects || []) if (!(M.boss && e.type === 'stun')) addEffect(M, e, P.pid, ch.lvl);
  };
  if (sk.target === 'enemy') { if (sk.dash) { const ang = Math.atan2(ch.y - target.y, ch.x - target.x); ch.x = target.x + Math.cos(ang) * (target.size + 30); ch.y = target.y + Math.sin(ang) * (target.size + 30); } hitMob(target); }
  if (sk.target === 'area' || sk.target === 'point') { const c = point || ch; for (const M of s.mobs.values()) if (!M.dead && M.inst === P.inst && dist(M, c) < (sk.radius || 100) + M.size) hitMob(M); }
  if (sk.kind === 'heal') {
    const list = sk.target === 'allies' ? partyMembers(s, P).filter(Q => dist(Q.ch, ch) < (sk.radius || 200)) : [target || P];
    for (const Q of list) { const h = R.heal({ base: sk.base, ratio: sk.ratio, spell: P.st.spell, healPct: P.st.healPct, crit: P.st.crit }); if (h.amount) { Q.ch.hp = Math.min(Q.st.maxHp, Q.ch.hp + h.amount); ctx.emit({ type: 'dmg', x: Q.ch.x, y: Q.ch.y, n: '+' + h.amount, heal: true, crit: h.crit, to: 'p' }, ids(s, P)); } for (const e of sk.effects || []) addEffect(Q, e, P.pid, ch.lvl); refresh(Q); }
  }
  if (sk.kind === 'buff') { const Q = sk.target === 'ally' ? target : P; for (const e of sk.effects || []) addEffect(Q, e, P.pid, ch.lvl); refresh(Q); }
  ctx.emit({ type: 'cast', id: P.pid, skill: sk.id, x: ch.x, y: ch.y, tx: (target?.ch || target)?.x ?? point?.x, ty: (target?.ch || target)?.y ?? point?.y, r: sk.radius || 0 }, ids(s, P));
}
const partyMembers = (s, P) => { const g = P.group && s.groups.get(P.group); return g ? g.members.map(id => s.players.get(id)).filter(Q => Q?.ch && !Q.dead && Q.inst === P.inst) : [P]; };
// destinataires des événements : les joueurs proches dans la même instance
function ids(s, P) { const out = []; for (const Q of s.players.values()) if (Q.ch && Q.inst === P.inst && dist(Q.ch, P.ch) < VIEW) out.push(Q.pid); return out; }
function idsAt(s, inst, x, y) { const out = []; for (const Q of s.players.values()) if (Q.ch && Q.inst === inst && Math.hypot(Q.ch.x - x, Q.ch.y - y) < VIEW) out.push(Q.pid); return out; }

// ---------------------------------------------------------------- monstres et IA
let NID = 1;
function spawnMob(s, def, x, y, inst = null, boss = false) {
  const D = boss ? C.bosses[def] : C.mobs[def];
  const M = { id: NID++, def, boss, x, y, hx: x, hy: y, hp: D.hp, max: D.hp, size: D.size, state: 'idle', threat: {}, attackAt: 0, effects: [], dead: false, inst, wanderAt: 0, phase: 0, atkCd: {}, fleeUntil: 0 };
  s.mobs.set(M.id, M); return M;
}
function mobTick(s, M, dt, ctx) {
  const t = now(), D = M.boss ? C.bosses[M.def] : C.mobs[M.def];
  if (M.dead) { if (t > M.respawnAt) { Object.assign(M, { dead: false, hp: M.max, x: M.hx, y: M.hy, state: 'idle', threat: {}, effects: [] }); } return; }
  // effets (poison, ralentissement…)
  for (const e of M.effects) if (e.type === 'dot' && t >= e.next && e.until > t) { e.next = t + 1; const P = s.players.get(e.src); if (P?.ch) hurtMob(s, M, e.value, false, P, ctx); if (M.dead) return; }
  M.effects = M.effects.filter(e => e.until > t);
  if (has(M, 'stun')) return;
  const spd = D.speed * slowK(M) * (M.boss ? (D.phases[M.phase]?.speedMul || 1) : 1);
  const moveTo = (x, y, k = 1) => { const d = Math.hypot(x - M.x, y - M.y); if (d < 2) return d; const st = Math.min(d, spd * k * dt); M.x += (x - M.x) / d * st; M.y += (y - M.y) / d * st; if (!M.inst) collide(M, M.size * 0.6); return d; };
  // choix de la cible : le plus de menace, sinon un joueur proche si le monstre est agressif
  let P = null, best = -1;
  for (const [pid, th] of Object.entries(M.threat)) { const Q = s.players.get(+pid) || s.players.get(pid); if (Q?.ch && !Q.dead && Q.inst === M.inst && th > best) { best = th; P = Q; } }
  if (!P && (D.behavior === 'aggressive' || M.boss) && M.state !== 'return') for (const Q of s.players.values()) if (Q.ch && !Q.dead && Q.inst === M.inst && !zoneAt(Q.ch.x, Q.ch.y).safe && dist(Q.ch, M) < (M.boss ? 500 : AGGRO) && !Q.ch.god) { P = Q; M.threat[Q.pid] = 1; break; }
  if (M.state === 'return') { if (moveTo(M.hx, M.hy, 1.4) < 6) { M.state = 'idle'; M.hp = M.max; } return; }
  if (!P) { // patrouille autour du point d'apparition
    M.state = 'patrol'; if (t > M.wanderAt) { M.wanderAt = t + U.rand(3, 7); M.wx = M.hx + U.rand(-150, 150); M.wy = M.hy + U.rand(-150, 150); }
    if (M.wx != null) moveTo(M.wx, M.wy, 0.35); return;
  }
  if (!M.inst && Math.hypot(M.x - M.hx, M.y - M.hy) > LEASH) { M.state = 'return'; M.threat = {}; return; }
  // fuite des monstres peureux sous 25 % de vie
  if (D.behavior === 'cowardly' && M.hp / M.max < 0.25 && !M.fled) { M.fled = true; M.fleeUntil = t + 4; }
  if (M.fleeUntil > t) { M.state = 'flee'; const a = Math.atan2(M.y - P.ch.y, M.x - P.ch.x); moveTo(M.x + Math.cos(a) * 100, M.y + Math.sin(a) * 100, 1.1); return; }
  M.state = 'chase';
  if (M.boss) bossAttacks(s, M, P, ctx);
  const d = dist(M, P.ch);
  if (d > D.attackRange + M.size) moveTo(P.ch.x, P.ch.y);
  else if (t > M.attackAt) {
    M.attackAt = t + D.attackCooldown;
    const r = R.damage({ base: D.dmg, ratio: 0, power: 0, school: D.school || 'physical', armor: P.st.armor, resist: P.st.resist, attackerLvl: D.level, crit: 5 });
    const dealt = hurtPlayer(s, P, r.amount, ctx);
    ctx.emit({ type: 'matk', id: M.id, ranged: D.attackRange > 120, tx: P.ch.x, ty: P.ch.y }, ids(s, P));
    for (const ab of D.abilities || []) if (U.chance(ab.chance ?? 1)) { if (ab.type === 'drain') M.hp = Math.min(M.max, M.hp + dealt * (ab.value || 0.5)); else addEffect(P, ab, -M.id, D.level); }
  }
}
// ---------------------------------------------------------------- boss et donjons
function bossAttacks(s, M, P, ctx) {
  const B = C.bosses[M.def], t = now(), I = s.instances.get(M.inst);
  let ph = 0; B.phases.forEach((p, i) => { if (M.hp / M.max <= p.at) ph = i; });
  if (ph !== M.phase) { M.phase = ph; if (B.phases[ph].say) ctx.emit({ type: 'say', name: B.name, text: B.phases[ph].say }, idsAt(s, M.inst, M.x, M.y)); }
  if (!I || (M.nextAtk || 0) > t) return;
  const ready = B.phases[ph].attacks.filter(k => (M.atkCd[k] || 0) <= t);
  if (!ready.length) return;
  const k = U.pick(ready), A = B.attacks[k]; M.atkCd[k] = t + A.cooldown; M.nextAtk = t + 2.2;
  if (A.type === 'summon') { for (let i = 0; i < (A.count || 2); i++) { const m = spawnMob(s, A.mob, M.x + U.rand(-120, 120), M.y + U.rand(-120, 120), M.inst); m.threat[P.pid] = 1; } ctx.emit({ type: 'say', name: B.name, text: `${A.name} !` }, idsAt(s, M.inst, M.x, M.y)); return; }
  const tg = { id: NID++, kind: A.type, name: A.name, t0: t, at: t + (A.telegraph || 1.5), dmg: A.dmg || 50, r: A.radius || 100, safe: A.safeRadius || 0, w: A.width || 60, len: A.length || 400 };
  if (A.type === 'circle') { const c = A.onTarget ? P.ch : M; tg.x = c.x; tg.y = c.y; }
  else { tg.x = M.x; tg.y = M.y; tg.a = Math.atan2(P.ch.y - M.y, P.ch.x - M.x); }
  I.tele.push(tg);
}
function teleTick(s, I, ctx) {
  const t = now();
  for (const tg of I.tele) if (t >= tg.at && !tg.done) {
    tg.done = true;
    for (const P of s.players.values()) if (P.ch && !P.dead && P.inst === I.id) {
      const dx = P.ch.x - tg.x, dy = P.ch.y - tg.y, d = Math.hypot(dx, dy);
      let hit = false;
      if (tg.kind === 'circle') hit = d < tg.r + 14;
      if (tg.kind === 'nova') hit = d < tg.r && d > tg.safe;
      if (tg.kind === 'line') { const ax = Math.cos(tg.a), ay = Math.sin(tg.a), along = dx * ax + dy * ay, side = Math.abs(-dx * ay + dy * ax); hit = along > 0 && along < tg.len && side < tg.w / 2 + 14; }
      if (hit) hurtPlayer(s, P, tg.dmg * (1 - R.armorReduction(P.st.armor, 20) * 0.5), ctx, 'aoe');
    }
    ctx.emit({ type: 'boom', x: tg.x, y: tg.y, kind: tg.kind, r: tg.r, a: tg.a, len: tg.len, w: tg.w }, idsAt(s, I.id, tg.x, tg.y));
  }
  I.tele = I.tele.filter(tg => !tg.done || t - tg.at < 0.4);
}
function enterDungeon(s, P, did, ctx) {
  const D = C.dungeons[did]; if (!D) return;
  if (dist(P.ch, D.entrance) > 160) return { error: 'Approchez-vous de l’entrée' };
  if (P.ch.lvl < D.level - 3 && !P.ch.god) return { error: `Niveau ${D.level - 3} minimum conseillé` };
  const key = P.group ? `g${P.group}:${did}` : `p${P.pid}:${did}`;
  let I = [...s.instances.values()].find(i => i.key === key && !i.closed);
  if (!I) {
    I = { id: 'i' + NID++, key, dungeon: did, tele: [], created: now(), emptySince: 0, cleared: false, closed: false };
    s.instances.set(I.id, I);
    for (const p of D.packs) for (let k = 0; k < p.count; k++) spawnMob(s, p.mob, p.x + U.rand(-60, 60), p.y + U.rand(-60, 60), I.id);
    I.boss = spawnMob(s, D.boss, D.bossPos.x, D.bossPos.y, I.id, true).id;
  }
  const inside = [...s.players.values()].filter(Q => Q.inst === I.id).length;
  if (inside >= D.maxPlayers) return { error: 'Donjon complet' };
  P.back = { x: P.ch.x, y: P.ch.y }; P.inst = I.id; P.ch.x = 110; P.ch.y = D.size.h / 2; P.target = null;
  ctx.emit({ type: 'info', text: `Vous entrez dans : ${D.name}` }, P.pid);
}
function leaveDungeon(s, P, ctx) {
  if (!P.inst) return; const I = s.instances.get(P.inst), D = I && C.dungeons[I.dungeon];
  const b = P.back || (D ? D.entrance : TOWN); P.inst = null; P.ch.x = b.x + 40; P.ch.y = b.y + 40; P.target = null;
  ctx.emit({ type: 'info', text: 'Vous êtes sorti du donjon' }, P.pid);
}
function bossDown(s, M, ctx) {
  const I = s.instances.get(M.inst); if (!I) return; I.cleared = true; I.tele = [];
  for (const m of s.mobs.values()) if (m.inst === I.id && !m.dead && !m.boss) { m.dead = true; m.respawnAt = 1e12; }
  for (const P of s.players.values()) if (P.inst === I.id && P.ch) { if (R.progress(P.ch, C, 'dungeon', I.dungeon)) ctx.emit({ type: 'quest' }, P.pid); ctx.emit({ type: 'banner', text: `${C.bosses[M.def].name} est vaincu`, sub: 'Le donjon est terminé : butin rare obtenu' }, P.pid); }
}

// ---------------------------------------------------------------- quêtes et PNJ
function npcNear(P, nid) { const n = C.npcs[nid]; return n && !P.inst && dist(P.ch, n) < 140 ? n : null; }
function dialog(P, n) {
  const ch = P.ch;
  const offer = Object.values(C.quests).filter(q => q.giver === n.id && R.canTake(ch, q)).map(q => q.id);
  const done = Object.keys(ch.quests.active).filter(id => C.quests[id]?.turnIn === n.id && R.complete(ch, C, id, n.id));
  return { npc: n.id, offer, done, shop: n.shop || [] };
}

// ---------------------------------------------------------------- module de jeu
module.exports = {
  id: 'mmo',
  name: 'Royaumes d’Éther',
  description: 'MMORPG : 5 races, 6 classes, monde ouvert de 9 zones, quêtes, donjons à boss, groupes, guildes et échanges. Vos personnages sont sauvegardés.',
  category: 'Aventure', icon: '🗡️', color: '#7c3aed', order: 1, joinInProgress: true,
  tags: ['🌍 Monde ouvert', '💾 Sauvegardé', '👥 Jusqu’à 40'],
  rules: `<ul><li>Créez jusqu’à ${MAX_CHARS} personnages : race (bonus et capacité spéciale) et classe (tank, dégâts ou soin).</li>
    <li><b>Déplacement</b> : ZQSD / WASD ou flèches. <b>Cible</b> : clic sur un monstre ou Tab. <b>Pouvoirs</b> : 1 à 8. <b>Parler / récolter / entrer</b> : F.</li>
    <li>Toutes les touches se changent dans <b>Options</b> (bouton ⚙ en haut). Les fenêtres : inventaire (I), personnage (C), quêtes (L), carte (M), talents (N), social (O).</li>
    <li>Suivez la quête principale du Capitaine Aldric à Havre-Clair. Les donjons (portails violets) se font seul ou en groupe jusqu’à 5.</li>
    <li>Évitez les zones rouges des boss ! Les monstres réapparaissent et lâchent or et équipement (commun → légendaire).</li></ul>`,
  settings: [],
  minPlayers: 1, maxPlayers: 40, tickRate: TICK,

  create(players, ctx) {
    const s = { players: new Map(), mobs: new Map(), instances: new Map(), groups: new Map(), trades: new Map(), nodes: [], gid: 1, tid: 1, saveT: 0, _guilds: ctx?.shared?.('guilds') || {} };
    for (const z of ZONES) {
      const r = rng(hash(z.id + 'mobs'));
      for (const sp of z.spawns) for (let i = 0; i < sp.count; i++) {
        let x, y, tries = 0; do { x = z.rect.x + 120 + r() * (z.rect.w - 240); y = z.rect.y + 120 + r() * (z.rect.h - 240); } while (tries++ < 20 && OBS.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 30));
        spawnMob(s, sp.mob, x, y);
      }
      for (const nd of z.nodes) for (let i = 0; i < nd.count; i++) s.nodes.push({ id: NID++, item: nd.item, x: Math.round(z.rect.x + 100 + r() * (z.rect.w - 200)), y: Math.round(z.rect.y + 100 + r() * (z.rect.h - 200)), readyAt: 0 });
    }
    for (const p of players) this.onJoin(s, p, ctx);
    return s;
  },
  onJoin(s, p, ctx) {
    const save = migrate(ctx?.load?.(p.id) || null);
    s.players.set(p.id, { pid: p.id, acc: p.name, color: p.color, guest: !!ctx?.isGuest?.(p.id), uid: ctx?.uid?.(p.id) ?? null, save, ch: null, effects: [], cds: {}, gcd: 0, target: null, inst: null, input: { x: 0, y: 0 }, dead: false, group: null, autoAt: 0, combatUntil: 0, invites: [] });
  },
  onLeave(s, id, ctx) {
    const P = s.players.get(id); if (!P) return;
    this.persistChar(P); if (P.uid && !P.guest) ctx?.save?.(id, P.save);
    if (P.group) leaveGroup(s, P, ctx);
    for (const [tid, T] of s.trades) if (T.a === id || T.b === id) s.trades.delete(tid);
    s.players.delete(id);
  },
  persistChar(P) { if (!P.ch) return; if (P.inst && P.back) { const k = P.ch; const keep = { x: k.x, y: k.y }; k.x = P.back.x; k.y = P.back.y; P.save.chars[P.save.last] = JSON.parse(JSON.stringify(k)); k.x = keep.x; k.y = keep.y; } else P.save.chars[P.save.last] = JSON.parse(JSON.stringify(P.ch)); },
  persist(s, id) { const P = s.players.get(id); if (!P || P.guest) return null; this.persistChar(P); return P.save; },
  results() { return null; },

  tick(s, dt, ctx) {
    const t = now();
    for (const P of s.players.values()) {
      if (!P.ch) continue; const ch = P.ch;
      if (P.dead) { if (t > P.respawnAt) { P.dead = false; if (P.inst) leaveDungeon(s, P, ctx); else { ch.x = TOWN.x; ch.y = TOWN.y; } refresh(P); ch.hp = Math.round(P.st.maxHp * 0.5); ctx.emit({ type: 'info', text: 'Vous revenez à la vie' }, P.pid); } continue; }
      ch.played += dt;
      // effets sur le joueur
      for (const e of P.effects) if ((e.type === 'dot' || e.type === 'hot') && t >= e.next && e.until > t) { e.next = t + 1; if (e.type === 'dot') hurtPlayer(s, P, e.value, ctx, 'aoe'); else ch.hp = Math.min(P.st.maxHp, ch.hp + e.value); }
      const before = P.effects.length; P.effects = P.effects.filter(e => e.until > t); if (P.effects.length !== before) refresh(P);
      // déplacement autoritaire
      if (!has(P, 'stun')) {
        let { x: ix, y: iy } = P.input; const L = Math.hypot(ix, iy); if (L > 1) { ix /= L; iy /= L; }
        ch.x += ix * P.st.speed * slowK(P) * dt; ch.y += iy * P.st.speed * slowK(P) * dt;
      }
      if (P.inst) { const I = s.instances.get(P.inst), D = I && C.dungeons[I.dungeon]; if (D) { ch.x = U.clamp(ch.x, 30, D.size.w - 30); ch.y = U.clamp(ch.y, 30, D.size.h - 30); } }
      else { collide(ch, 14); ch.x = U.clamp(ch.x, 20, WORLD.w - 20); ch.y = U.clamp(ch.y, 20, WORLD.h - 20);
        const z = zoneAt(ch.x, ch.y); if (z.id !== P.zone) { P.zone = z.id; ctx.emit({ type: 'zone', name: z.name, lvl: z.level, safe: z.safe }, P.pid); if (R.progress(ch, C, 'explore', z.id)) ctx.emit({ type: 'quest' }, P.pid); } }
      // régénération
      const inC = t < P.combatUntil, reg = P.st.regen;
      ch.hp = Math.min(P.st.maxHp, ch.hp + (inC ? 0.004 : 0.03) * P.st.maxHp * reg * dt);
      if (P.st.resource === 'mana') ch.res = Math.min(P.st.maxRes, ch.res + (2 + P.st.spi * 0.25) * (inC ? 1 : 2.5) * reg * dt);
      else if (P.st.resource === 'energy') ch.res = Math.min(100, ch.res + 12 * dt);
      else if (!inC) ch.res = Math.max(0, ch.res - 4 * dt);
      // attaque automatique sur la cible
      const M = P.target != null && s.mobs.get(P.target);
      if (M && !M.dead && M.inst === P.inst && t > P.autoAt && dist(ch, M) <= P.st.attackRange + M.size && !has(P, 'stun')) {
        P.autoAt = t + AUTO_CD; P.combatUntil = t + 5; const D = M.boss ? C.bosses[M.def] : C.mobs[M.def];
        const r = R.damage({ base: P.st.weaponDmg, ratio: 0.45, power: P.st.power, dmgPct: P.st.dmgPct, crit: P.st.crit, armor: D.armor, attackerLvl: ch.lvl });
        hurtMob(s, M, r.amount, r.crit, P, ctx); ctx.emit({ type: 'auto', id: P.pid, ranged: P.st.attackRange > 100, tx: M.x, ty: M.y }, ids(s, P));
        if (P.st.resource === 'rage') ch.res = Math.min(100, ch.res + 6);
      } else if (M && M.dead) P.target = null;
    }
    // IA des monstres : seulement près des joueurs (les autres dorment)
    const active = [...s.players.values()].filter(P => P.ch);
    for (const M of s.mobs.values()) {
      if (M.dead && !M.boss && !M.inst) { mobTick(s, M, dt, ctx); continue; }
      if (active.some(P => P.inst === M.inst && dist(P.ch, M) < 1500) || Object.keys(M.threat).length) mobTick(s, M, dt, ctx);
    }
    for (const I of s.instances.values()) {
      teleTick(s, I, ctx);
      const n = active.filter(P => P.inst === I.id).length;
      if (n) I.emptySince = 0; else if (!I.emptySince) I.emptySince = t; else if (t - I.emptySince > 90) { I.closed = true; for (const [id, m] of s.mobs) if (m.inst === I.id) s.mobs.delete(id); s.instances.delete(I.id); }
    }
    if ((s.saveT += dt) > 30) { s.saveT = 0; for (const P of s.players.values()) if (P.ch && !P.guest) { this.persistChar(P); ctx.save?.(P.pid, P.save); } }
  },

  onAction(s, id, a, ctx) {
    const P = s.players.get(id); if (!P || !a || typeof a.type !== 'string') return;
    const ch = P.ch;
    // --- écran des personnages
    if (a.type === 'create') {
      const name = String(a.name || '').trim();
      if (!NAME_RE.test(name)) return { error: 'Nom : 3 à 14 lettres, sans espace ni chiffre' };
      if (!C.races[a.race] || !C.classes[a.cls]) return { error: 'Race ou classe inconnue' };
      if (P.save.chars.length >= MAX_CHARS) return { error: `${MAX_CHARS} personnages maximum` };
      const names = ctx.shared?.('names') || {}; const key = name.toLowerCase();
      if ((names[key] && names[key] !== P.uid) || P.save.chars.some(c => c.name.toLowerCase() === key)) return { error: 'Ce nom est déjà pris' };
      if (P.uid && !P.guest) { names[key] = P.uid; ctx.saveShared?.('names'); }
      P.save.chars.push(newChar(name, a.race, a.cls, a.sex)); if (!P.guest) ctx.save?.(id, P.save); return;
    }
    if (a.type === 'delete') {
      const c = P.save.chars[+a.i]; if (!c || ch) return; if (a.confirm !== c.name) return { error: 'Tapez le nom exact pour confirmer' };
      const names = ctx.shared?.('names'); if (names) { delete names[c.name.toLowerCase()]; ctx.saveShared('names'); }
      P.save.chars.splice(+a.i, 1); if (!P.guest) ctx.save?.(id, P.save); return;
    }
    if (a.type === 'play') {
      const c = P.save.chars[+a.i]; if (!c || ch) return; P.save.last = +a.i; P.ch = c; P.effects = []; P.cds = {}; P.zone = null; P.dead = false; refresh(P);
      if (zoneAt(c.x, c.y) == null) { c.x = TOWN.x; c.y = TOWN.y; }
      ctx.emit({ type: 'banner', text: `Bienvenue, ${c.name}`, sub: zoneAt(c.x, c.y).name }, id); return;
    }
    if (a.type === 'keys') { const k = a.keys; if (!k || typeof k !== 'object') return; const clean = {}; for (const [act, code] of Object.entries(k).slice(0, 40)) if (/^[a-z0-9]{1,16}$/i.test(act) && typeof code === 'string' && code.length <= 24) clean[act] = code; P.save.keys = clean; if (!P.guest) ctx.save?.(id, P.save); return; }
    if (!ch) return;
    if (a.type === 'logout') { this.persistChar(P); if (!P.guest) ctx.save?.(id, P.save); if (P.inst) leaveDungeon(s, P, ctx); P.ch = null; return; }
    if (a.type === 'in') { const x = +a.x, y = +a.y; P.input = { x: isFinite(x) ? U.clamp(x, -1, 1) : 0, y: isFinite(y) ? U.clamp(y, -1, 1) : 0 }; return; }
    if (P.dead) return;
    switch (a.type) {
      case 'target': { const M = s.mobs.get(+a.id); P.target = M && !M.dead && M.inst === P.inst ? M.id : null; return; }
      case 'tab': { // cible la plus proche devant soi
        let best = null, bd = 700; for (const M of s.mobs.values()) if (!M.dead && M.inst === P.inst && M.id !== P.target) { const d = dist(M, ch); if (d < bd) { bd = d; best = M; } }
        P.target = best?.id ?? P.target; return;
      }
      // les refus de combat (recharge, portée…) s'affichent au-dessus du joueur, pas en notification
      case 'cast': { const r = cast(s, P, a, ctx); if (r?.error) ctx.emit({ type: 'nope', text: r.error }, id); return; }
      case 'bar': { const bar = Array.isArray(a.bar) ? a.bar.slice(0, 8).map(String).filter(k => C.skills[k]) : null; if (bar) ch.bar = bar; return; }
      case 'talent': { const node = C.classes[ch.cls].talents.flatMap(t => t.nodes).find(n => n.id === a.id); if (!node) return; if (R.talentPoints(ch) <= 0) return { error: 'Plus de points de talent' }; if ((ch.talents[a.id] || 0) >= node.max) return { error: 'Talent au maximum' }; ch.talents[a.id] = (ch.talents[a.id] || 0) + 1; refresh(P); return; }
      case 'resetTalents': { if (ch.gold < 50) return { error: 'Il faut 50 or' }; ch.gold -= 50; ch.talents = {}; refresh(P); return; }
      // --- inventaire et équipement
      case 'equip': {
        const slot = ch.inv[+a.i], it = slot && C.items[slot.id]; if (!it || !it.slot) return;
        if (it.level > ch.lvl && !ch.god) return { error: `Niveau ${it.level} requis` };
        if (it.classes && !it.classes.includes(ch.cls)) return { error: 'Votre classe ne peut pas utiliser cet objet' };
        const old = ch.equip[it.slot]; R.removeItem(ch.inv, it.id, 1); ch.equip[it.slot] = it.id; if (old) R.addItem(ch.inv, old, 1, C); refresh(P); return;
      }
      case 'unequip': { const id2 = ch.equip[a.slot]; if (!id2) return; if (ch.inv.length >= R.BAG) return { error: 'Sac plein' }; delete ch.equip[a.slot]; R.addItem(ch.inv, id2, 1, C); refresh(P); return; }
      case 'use': {
        const slot = ch.inv[+a.i], it = slot && C.items[slot.id]; if (!it?.use) return; if ((P.potionAt || 0) > now()) return { error: 'Attendez un peu' };
        P.potionAt = now() + 1.5; R.removeItem(ch.inv, it.id, 1);
        if (it.use.heal) ch.hp = Math.min(P.st.maxHp, ch.hp + it.use.heal); if (it.use.mana && P.st.resource === 'mana') ch.res = Math.min(P.st.maxRes, ch.res + it.use.mana);
        ctx.emit({ type: 'dmg', x: ch.x, y: ch.y, n: '+' + (it.use.heal || it.use.mana), heal: true, to: 'p' }, ids(s, P)); return;
      }
      case 'drop': { const slot = ch.inv[+a.i]; if (!slot) return; if (C.items[slot.id]?.type === 'quest') return { error: 'Objet de quête' }; ch.inv.splice(+a.i, 1); return; }
      // --- PNJ, quêtes, marchands
      case 'talk': { const n = npcNear(P, a.npc); if (!n) return { error: 'Trop loin' }; if (R.progress(ch, C, 'talk', n.id)) ctx.emit({ type: 'quest' }, id); ctx.emit({ type: 'dialog', ...dialog(P, n) }, id); return; }
      case 'accept': {
        const q = C.quests[a.q]; if (!q || !npcNear(P, q.giver)) return; if (!R.canTake(ch, q)) return { error: 'Quête indisponible' };
        if (Object.keys(ch.quests.active).length >= 20) return { error: 'Journal plein (20 quêtes)' };
        ch.quests.active[q.id] = { prog: q.objectives.map(() => 0), at: Date.now() };
        for (const it of q.onAccept?.items || []) R.addItem(ch.inv, it, 1, C);
        for (const n of Object.values(C.npcs)) if (n.id === q.giver) R.progress(ch, C, 'talk', n.id);
        ctx.emit({ type: 'info', text: `Nouvelle quête : ${q.name}` }, id); ctx.emit({ type: 'dialog', ...dialog(P, C.npcs[q.giver]) }, id); return;
      }
      case 'abandon': { const q = C.quests[a.q]; if (!q || !ch.quests.active[a.q]) return; delete ch.quests.active[a.q]; return; }
      case 'turnin': {
        const q = C.quests[a.q]; if (!q || !npcNear(P, q.turnIn)) return; if (!R.complete(ch, C, q.id, q.turnIn)) return { error: 'Objectifs incomplets' };
        const r = R.turnIn(ch, C, q.id); if (r.ups) levelUp(s, P, ctx);
        ctx.emit({ type: 'questDone', name: q.name, ...r }, id); ctx.emit({ type: 'dialog', ...dialog(P, C.npcs[q.turnIn]) }, id); return;
      }
      case 'buy': {
        const n = npcNear(P, a.npc), it = C.items[a.item]; if (!n || !it || !(n.shop || []).includes(it.id)) return;
        const qty = U.clamp(Math.floor(+a.n || 1), 1, 20); if (ch.gold < it.price * qty) return { error: 'Pas assez d’or' };
        const got = R.addItem(ch.inv, it.id, qty, C); if (!got) return { error: 'Sac plein' }; ch.gold -= it.price * got; return;
      }
      case 'sell': {
        const n = npcNear(P, a.npc), slot = ch.inv[+a.i], it = slot && C.items[slot.id]; if (!n || !n.shop || !it) return; if (it.type === 'quest') return { error: 'Objet de quête' };
        ch.gold += Math.max(1, Math.floor(it.price / 4)) * slot.n; ch.inv.splice(+a.i, 1); return;
      }
      // --- récolte et donjons
      case 'gather': {
        const nd = s.nodes.find(x => x.id === +a.id); if (!nd || P.inst || nd.readyAt > now() || dist(nd, ch) > 80) return;
        if (!R.addItem(ch.inv, nd.item, 1, C)) return { error: 'Sac plein' }; nd.readyAt = now() + NODE_RESPAWN; ctx.emit({ type: 'loot', gold: 0, items: [nd.item], x: nd.x, y: nd.y }, id); return;
      }
      case 'enter': return enterDungeon(s, P, a.d, ctx);
      case 'leave': return leaveDungeon(s, P, ctx);
      // --- social
      case 'say': return say(s, P, a, ctx);
      case 'invite': { const Q = byName(s, a.name); if (!Q || Q === P) return { error: 'Joueur introuvable dans ce royaume' }; Q.invites = [P.pid]; ctx.emit({ type: 'invite', from: P.pid, name: ch.name }, Q.pid); return; }
      case 'join': {
        const Q = s.players.get(a.from); if (!Q?.ch || !P.invites.includes(a.from)) return; P.invites = [];
        if (P.group) leaveGroup(s, P, ctx);
        let g = Q.group && s.groups.get(Q.group); if (!g) { g = { id: s.gid++, leader: Q.pid, members: [Q.pid] }; s.groups.set(g.id, g); Q.group = g.id; }
        if (g.members.length >= 5) return { error: 'Groupe complet (5)' };
        g.members.push(P.pid); P.group = g.id; for (const m of g.members) ctx.emit({ type: 'info', text: `${ch.name} rejoint le groupe` }, m); return;
      }
      case 'leaveGroup': return leaveGroup(s, P, ctx);
      case 'friend': { const nm = String(a.name || '').trim().slice(0, 14); if (!nm) return; const f = P.save.friends; if (a.remove) P.save.friends = f.filter(x => x !== nm); else if (!f.includes(nm) && f.length < 50) f.push(nm); return; }
      case 'guild': return guild(s, P, a, ctx);
      case 'trade': return trade(s, P, a, ctx);
    }
  },

  view(s, id) {
    const P = s.players.get(id); if (!P) return {};
    if (!P.ch) return { screen: 'chars', chars: P.save.chars.map(charSummary), guest: P.guest, keys: P.save.keys, errors: CONTENT_ERRORS.slice(0, 30) };
    const ch = P.ch, t = now(), near = e => e.inst === P.inst && Math.abs(e.x - ch.x) < VIEW && Math.abs(e.y - ch.y) < VIEW;
    const players = [], mobs = [];
    for (const Q of s.players.values()) if (Q.ch && Q !== P && near({ ...Q.ch, inst: Q.inst })) players.push({ id: Q.pid, n: Q.ch.name, x: Math.round(Q.ch.x), y: Math.round(Q.ch.y), c: Q.ch.cls, r: Q.ch.race, s: Q.ch.sex, l: Q.ch.lvl, hp: Math.round(Q.ch.hp), m: Q.st.maxHp, d: Q.dead ? 1 : 0, g: guildTag(s, Q, P), grp: Q.group && Q.group === P.group ? 1 : 0, god: Q.ch.god ? 1 : 0 });
    for (const M of s.mobs.values()) if (!M.dead && near(M)) mobs.push({ id: M.id, d: M.def, b: M.boss ? 1 : 0, x: Math.round(M.x), y: Math.round(M.y), hp: Math.round(M.hp), m: M.max, s: M.state[0], st: has(M, 'stun') ? 1 : 0 });
    const I = P.inst && s.instances.get(P.inst);
    const g = P.group && s.groups.get(P.group);
    const T = [...s.trades.values()].find(x => x.a === id || x.b === id);
    return {
      screen: 'world', t, pid: id,
      me: { ...ch, hp: Math.round(ch.hp), res: Math.round(ch.res), st: P.st, dead: P.dead, respawn: P.dead ? Math.ceil(P.respawnAt - t) : 0, target: P.target, inst: P.inst, dungeon: I?.dungeon || null, cleared: !!I?.cleared,
        cds: Object.fromEntries(Object.entries(P.cds).filter(([, v]) => v > t).map(([k, v]) => [k, +(v - t).toFixed(1)])), gcd: Math.max(0, +(P.gcd - t).toFixed(2)),
        effects: P.effects.map(e => ({ type: e.type, stat: e.stat, value: e.value, left: Math.ceil(e.until - t) })), points: R.talentPoints(ch), next: R.xpToNext(ch.lvl), zone: P.inst ? null : zoneAt(ch.x, ch.y).id },
      players, mobs,
      nodes: P.inst ? [] : s.nodes.filter(n => n.readyAt <= t && near({ ...n, inst: null })).map(n => ({ id: n.id, i: n.item, x: n.x, y: n.y })),
      tele: I ? I.tele.filter(x => !x.done).map(x => ({ k: x.kind, x: Math.round(x.x), y: Math.round(x.y), r: x.r, safe: x.safe, a: x.a, w: x.w, len: x.len, p: +((t - x.t0) / (x.at - x.t0)).toFixed(2), n: x.name })) : [],
      group: g ? { leader: g.leader, members: g.members.map(m => { const Q = s.players.get(m); return Q?.ch ? { id: m, n: Q.ch.name, c: Q.ch.cls, l: Q.ch.lvl, hp: Math.round(Q.ch.hp), m: Q.st.maxHp } : null; }).filter(Boolean) } : null,
      invites: P.invites.map(f => ({ from: f, name: s.players.get(f)?.ch?.name })).filter(x => x.name),
      friends: P.save.friends.map(n => ({ n, on: !!byName(s, n) })), keys: P.save.keys, guest: P.guest,
      guild: guildInfo(s, P), trade: T ? tradeView(s, T, id) : null,
      online: [...s.players.values()].filter(Q => Q.ch).map(Q => ({ id: Q.pid, n: Q.ch.name, l: Q.ch.lvl, c: Q.ch.cls })).slice(0, 60),
    };
  },
  staticData() {
    const pick = (o, keys) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.fromEntries(keys.map(x => [x, v[x]]).filter(([, y]) => y !== undefined))]));
    return { world: WORLD, town: TOWN, obs: OBS, zones: C.zones, races: C.races, classes: C.classes, skills: C.skills, items: C.items, npcs: C.npcs, quests: C.quests,
      dungeons: C.dungeons, mobs: pick(C.mobs, ['name', 'level', 'shape', 'color', 'size', 'behavior']), bosses: pick(C.bosses, ['name', 'level', 'shape', 'color', 'size', 'attacks']), errors: CONTENT_ERRORS };
  },
  _t: { C, R, OBS, WORLD, TOWN, zoneAt, newChar },
};

// ---------------------------------------------------------------- social : chat, groupes, guildes, échanges
function byName(s, name) { const n = String(name || '').toLowerCase(); for (const Q of s.players.values()) if (Q.ch && Q.ch.name.toLowerCase() === n) return Q; return null; }
function say(s, P, a, ctx) {
  const text = String(a.text || '').replace(/\s+/g, ' ').trim().slice(0, 200); if (!text) return;
  const msg = { type: 'chat', ch: a.ch, from: P.ch.name, cls: P.ch.cls, text };
  if (a.ch === 'group') { const g = P.group && s.groups.get(P.group); if (!g) return { error: 'Vous n’êtes pas dans un groupe' }; for (const m of g.members) ctx.emit(msg, m); return; }
  if (a.ch === 'guild') { const G = guildOf(s, P); if (!G) return { error: 'Vous n’avez pas de guilde' }; for (const Q of s.players.values()) if (Q.ch && G.members[Q.uid]) ctx.emit(msg, Q.pid); return; }
  if (a.ch === 'whisper') { const Q = byName(s, a.to); if (!Q) return { error: 'Joueur introuvable dans ce royaume' }; ctx.emit({ ...msg, to: Q.ch.name }, Q.pid); ctx.emit({ ...msg, to: Q.ch.name }, P.pid); return; }
  for (const Q of s.players.values()) if (Q.ch) ctx.emit({ ...msg, ch: 'general' }, Q.pid);
}
function leaveGroup(s, P, ctx) {
  const g = P.group && s.groups.get(P.group); P.group = null; if (!g) return;
  g.members = g.members.filter(m => m !== P.pid);
  if (g.members.length <= 1) { for (const m of g.members) { const Q = s.players.get(m); if (Q) Q.group = null; } s.groups.delete(g.id); }
  else { if (g.leader === P.pid) g.leader = g.members[0]; for (const m of g.members) ctx.emit({ type: 'info', text: `${P.ch?.name || P.acc} quitte le groupe` }, m); }
}
// Guildes : enregistrées dans le stockage partagé du serveur (communes à tous les royaumes)
const guilds = ctx => ctx.shared?.('guilds') || {};
function guildOf(s, P) { if (!P.uid) return null; const G = s._guilds || {}; return Object.values(G).find(g => g.members[P.uid]) || null; }
function guildTag(s, Q) { const g = guildOf(s, Q); return g ? g.tag : ''; }
function guildInfo(s, P) { const g = guildOf(s, P); if (!g) return null; return { name: g.name, tag: g.tag, leader: g.leader === P.uid, members: Object.entries(g.members).map(([uid, m]) => ({ n: m.name, rank: m.rank, on: [...s.players.values()].some(Q => Q.uid === +uid && Q.ch) })) }; }
function guild(s, P, a, ctx) {
  const G = guilds(ctx); s._guilds = G; if (P.guest || !P.uid) return { error: 'Créez un compte pour rejoindre une guilde' };
  const mine = guildOf(s, P);
  if (a.op === 'create') {
    if (mine) return { error: 'Vous êtes déjà dans une guilde' }; const name = String(a.name || '').trim().slice(0, 24), tag = String(a.tag || '').trim().toUpperCase().slice(0, 4);
    if (name.length < 3 || !/^[A-Z0-9]{2,4}$/.test(tag)) return { error: 'Nom de 3 lettres minimum et sigle de 2 à 4 lettres/chiffres' };
    if (G[name.toLowerCase()] || Object.values(G).some(g => g.tag === tag)) return { error: 'Nom ou sigle déjà pris' };
    if (P.ch.gold < 100) return { error: 'Créer une guilde coûte 100 or' }; P.ch.gold -= 100;
    G[name.toLowerCase()] = { name, tag, leader: P.uid, members: { [P.uid]: { name: P.ch.name, rank: 'Chef' } }, created: Date.now() }; ctx.saveShared('guilds'); return;
  }
  if (a.op === 'invite') { if (!mine || mine.leader !== P.uid) return { error: 'Seul le chef peut inviter' }; const Q = byName(s, a.name); if (!Q || !Q.uid || Q.guest) return { error: 'Joueur introuvable (compte requis)' }; Q.ginvite = mine.name.toLowerCase(); ctx.emit({ type: 'ginvite', name: mine.name, from: P.ch.name }, Q.pid); return; }
  if (a.op === 'accept') { if (mine) return; const g = G[P.ginvite]; if (!g) return; if (Object.keys(g.members).length >= 100) return { error: 'Guilde complète' }; g.members[P.uid] = { name: P.ch.name, rank: 'Membre' }; P.ginvite = null; ctx.saveShared('guilds'); return; }
  if (a.op === 'leave') { if (!mine) return; delete mine.members[P.uid]; if (mine.leader === P.uid) { const next = Object.keys(mine.members)[0]; if (next) { mine.leader = +next; mine.members[next].rank = 'Chef'; } else delete G[mine.name.toLowerCase()]; } ctx.saveShared('guilds'); return; }
  if (a.op === 'kick') { if (!mine || mine.leader !== P.uid) return; const e = Object.entries(mine.members).find(([, m]) => m.name === a.name); if (e && +e[0] !== P.uid) { delete mine.members[e[0]]; ctx.saveShared('guilds'); } return; }
}
// Échanges : chacun propose des objets et de l'or, verrouille, puis confirme ; tout est revérifié au moment de l'échange
function tradeView(s, T, id) { const me = T.a === id ? 'A' : 'B', ot = me === 'A' ? 'B' : 'A', Q = s.players.get(me === 'A' ? T.b : T.a); return { id: T.id, other: Q?.ch?.name, mine: T['o' + me], theirs: T['o' + ot], myLock: T['l' + me], theirLock: T['l' + ot], open: T.open }; }
function trade(s, P, a, ctx) {
  if (a.op === 'ask') { const Q = s.players.get(a.to); if (!Q?.ch || Q === P || Q.inst !== P.inst || dist(Q.ch, P.ch) > 300) return { error: 'Approchez-vous du joueur' }; if ([...s.trades.values()].some(T => [T.a, T.b].includes(Q.pid))) return { error: 'Ce joueur échange déjà' };
    const T = { id: s.tid++, a: P.pid, b: Q.pid, oA: { items: [], gold: 0 }, oB: { items: [], gold: 0 }, lA: false, lB: false, open: false }; s.trades.set(T.id, T); ctx.emit({ type: 'tradeAsk', name: P.ch.name, id: T.id }, Q.pid); return; }
  const T = [...s.trades.values()].find(x => x.a === P.pid || x.b === P.pid); if (!T) return; const me = T.a === P.pid ? 'A' : 'B';
  if (a.op === 'accept' && me === 'B') { T.open = true; return; }
  if (a.op === 'cancel') { s.trades.delete(T.id); for (const x of [T.a, T.b]) ctx.emit({ type: 'info', text: 'Échange annulé' }, x); return; }
  if (!T.open) return;
  if (a.op === 'offer') { const items = (Array.isArray(a.items) ? a.items : []).slice(0, 8).map(x => ({ id: String(x.id), n: Math.max(1, Math.floor(+x.n || 1)) })).filter(x => C.items[x.id] && C.items[x.id].type !== 'quest');
    T['o' + me] = { items, gold: U.clamp(Math.floor(+a.gold || 0), 0, 1e9) }; T.lA = T.lB = false; return; }
  if (a.op === 'lock') { T['l' + me] = true; if (T.lA && T.lB) {
    const A = s.players.get(T.a), B = s.players.get(T.b); if (!A?.ch || !B?.ch) return;
    const okHave = (X, o) => X.ch.gold >= o.gold && o.items.every(i => R.countItem(X.ch.inv, i.id) >= i.n);
    if (!okHave(A, T.oA) || !okHave(B, T.oB)) { T.lA = T.lB = false; return { error: 'Un des joueurs n’a plus les objets proposés' }; }
    if (A.ch.inv.length - T.oA.items.length + T.oB.items.length > R.BAG || B.ch.inv.length - T.oB.items.length + T.oA.items.length > R.BAG) { T.lA = T.lB = false; return { error: 'Sac plein' }; }
    for (const i of T.oA.items) { R.removeItem(A.ch.inv, i.id, i.n); R.addItem(B.ch.inv, i.id, i.n, C); } for (const i of T.oB.items) { R.removeItem(B.ch.inv, i.id, i.n); R.addItem(A.ch.inv, i.id, i.n, C); }
    A.ch.gold += T.oB.gold - T.oA.gold; B.ch.gold += T.oA.gold - T.oB.gold; s.trades.delete(T.id);
    for (const x of [T.a, T.b]) ctx.emit({ type: 'info', text: 'Échange réussi' }, x);
  } }
}

// ---------------------------------------------------------------- admin : donner / retirer
const ITEM_OPTS = [['', '— aucun —'], ...Object.values(C.items).filter(i => i.slot).sort((a, b) => b.level - a.level).map(i => [i.id, `${i.name} (niv. ${i.level}, ${i.rarity})`])];
function adminChar(o) { return o.ch !== undefined ? o.ch : (o.chars ? o.chars[o.last || 0] : null); }
module.exports.admin = {
  saved: true,
  noSave: 'Ce joueur n’a pas encore de personnage dans Royaumes d’Éther.',
  fields: [
    { k: 'gold', label: '🪙 Or', type: 'num' }, { k: 'levels', label: '⬆️ Niveaux en plus', type: 'num' },
    { k: 'cls', label: '🎓 Changer de classe', type: 'select', options: [['', '— garder —'], ...Object.values(C.classes).map(c => [c.id, c.name])] },
    { k: 'race', label: '🧬 Changer de race', type: 'select', options: [['', '— garder —'], ...Object.values(C.races).map(r => [r.id, r.name])] },
    { k: 'allSkills', label: '✨ Tous les pouvoirs de la classe', type: 'bool' }, { k: 'item', label: '⚔️ Objet', type: 'select', options: ITEM_OPTS },
    { k: 'legend', label: '🌟 Équipement légendaire complet', type: 'bool' }, { k: 'potions', label: '🧪 Potions (de chaque)', type: 'num' },
    { k: 'god', label: '🛡️ Invulnérabilité (mode dieu)', type: 'bool' }, { k: 'heal', label: '❤️ Soin complet', type: 'bool' }, { k: 'talents', label: '🌳 Points de talent en plus (niveaux)', type: 'num' },
  ],
  takeFields: [
    { k: 'gold', label: '🪙 Or', type: 'num' }, { k: 'levels', label: '⬇️ Niveaux', type: 'num' }, { k: 'inv', label: 'Vider le sac', type: 'bool' }, { k: 'equip', label: 'Retirer l’équipement', type: 'bool' },
    { k: 'quests', label: 'Effacer les quêtes', type: 'bool' }, { k: 'god', label: 'Retirer l’invulnérabilité et les pouvoirs offerts', type: 'bool' }, { k: 'talents', label: 'Effacer les talents', type: 'bool' },
    { k: 'kill', label: '💀 Tuer le personnage (en partie)', type: 'bool', live: true },
  ],
  fresh: null,
  live(s, id) { const P = s.players.get(id); return P?.ch ? P : null; },
  apply(o, v) {
    const P = o.pid != null ? o : null, ch = P ? P.ch : adminChar(o); if (!ch) throw new Error(module.exports.admin.noSave);
    const out = [], n = k => Math.max(0, Math.floor(+v[k] || 0));
    if (n('gold')) { ch.gold += n('gold'); out.push(`+${n('gold')} or`); }
    if (n('levels')) { const before = ch.lvl; ch.lvl = Math.min(R.MAX_LEVEL, ch.lvl + n('levels')); ch.xp = 0; out.push(`niveau ${before} → ${ch.lvl}`); }
    if (v.cls && C.classes[v.cls]) { ch.cls = v.cls; ch.talents = {}; ch.bar = C.classes[v.cls].skills.map(k => k.skill).slice(0, 8); for (const sl of ['weapon']) if (ch.equip[sl] && C.items[ch.equip[sl]]?.classes && !C.items[ch.equip[sl]].classes.includes(v.cls)) { R.addItem(ch.inv, ch.equip[sl], 1, C); delete ch.equip[sl]; } out.push(`classe : ${C.classes[v.cls].name}`); }
    if (v.race && C.races[v.race]) { ch.race = v.race; out.push(`race : ${C.races[v.race].name}`); }
    if (v.allSkills) { ch.allSkills = true; ch.bar = C.classes[ch.cls].skills.map(k => k.skill).slice(0, 8); out.push('tous les pouvoirs'); }
    if (v.item && C.items[v.item]) { if (R.addItem(ch.inv, v.item, 1, C)) out.push(C.items[v.item].name); else out.push('sac plein'); }
    if (v.legend) { const best = {}; for (const it of Object.values(C.items)) if (it.slot && (!it.classes || it.classes.includes(ch.cls)) && (!best[it.slot] || it.level > best[it.slot].level || (it.level === best[it.slot].level && it.rarity === 'legendary'))) best[it.slot] = it; for (const [sl, it] of Object.entries(best)) ch.equip[sl] = it.id; out.push('équipement complet du plus haut niveau'); }
    if (n('potions')) { for (const id of ['potion_soin_3', 'potion_mana_3']) R.addItem(ch.inv, id, n('potions'), C); out.push(`+${n('potions')} potions`); }
    if (v.god) { ch.god = true; out.push('invulnérable'); }
    if (n('talents')) { ch.lvl = Math.min(R.MAX_LEVEL, ch.lvl + n('talents')); out.push(`+${n('talents')} points de talent`); }
    if (P) { refresh(P); if (v.heal || n('levels') || v.cls) { ch.hp = P.st.maxHp; ch.res = P.st.resource === 'rage' ? ch.res : P.st.maxRes; } if (v.heal) out.push('soin complet'); }
    return out;
  },
  take(o, v) {
    const P = o.pid != null ? o : null, ch = P ? P.ch : adminChar(o); if (!ch) throw new Error(module.exports.admin.noSave);
    const out = [], n = k => Math.max(0, +v[k] || 0);
    if (n('gold')) { const b = ch.gold; ch.gold = Math.max(0, ch.gold - n('gold')); out.push(`−${b - ch.gold} or`); }
    if (n('levels')) { const b = ch.lvl; ch.lvl = Math.max(1, ch.lvl - Math.floor(n('levels'))); ch.xp = 0; out.push(`niveau ${b} → ${ch.lvl}`); }
    if (v.inv) { ch.inv = []; out.push('sac vidé'); }
    if (v.equip) { ch.equip = {}; out.push('équipement retiré'); }
    if (v.quests) { ch.quests = { active: {}, done: [], daily: null }; out.push('quêtes effacées'); }
    if (v.god) { ch.god = false; ch.allSkills = false; out.push('invulnérabilité et pouvoirs retirés'); }
    if (v.talents) { ch.talents = {}; out.push('talents effacés'); }
    if (P) { refresh(P); if (v.kill && !P.dead) { ch.hp = 0; P.dead = true; P.respawnAt = now() + RESPAWN_PLAYER; out.push('personnage tué'); } }
    return out;
  },
};
// L'admin hors ligne : la sauvegarde est un objet { chars, last } ; on la met à niveau d'abord
module.exports.admin.prepare = save => migrate(save);
