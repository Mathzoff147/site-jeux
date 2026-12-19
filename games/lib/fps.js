// =====================================================================
//  Moteur FPS commun (serveur) — utilisé par Arène Néon et Tactical Strike
//  - joueurs humains (déplacements validés) et bots (IA serveur)
//  - tirs instantanés avec compensation de latence, têtes, armure
//  - modes : match à mort libre ('ffa') ou manches en équipes ('rounds')
//  - capacités d'agents (dash, mur, soin, radar, grenade)
// =====================================================================
const U = require('./util');
const RK = require('./arena-rank');
const EYE = 1.6, RADIUS = 0.4, HEIGHT = 1.8;

const WEAPONS = {
  rifle:   { name: 'Fusil à impulsion', dmg: 20, head: 2,   rate: 100,  mag: 30, reload: 1600, pellets: 1, range: 200, spread: 0.012 },
  shotgun: { name: 'Fragmenteur',       dmg: 11, head: 1.5, rate: 850,  mag: 6,  reload: 2000, pellets: 9, range: 60,  spread: 0.085 },
  rail:    { name: 'Canon à rail',      dmg: 85, head: 2.5, rate: 1300, mag: 5,  reload: 2400, pellets: 1, range: 400, spread: 0.004 },
  smg:     { name: 'Mitraillette',      dmg: 12, head: 1.8, rate: 65,   mag: 40, reload: 1400, pellets: 1, range: 110, spread: 0.03 },
  rocket:  { name: 'Lance-plasma',      dmg: 75, head: 1,   rate: 1100, mag: 3,  reload: 2600, pellets: 1, range: 300, spread: 0.003, splash: 4.5 },
  pistol:  { name: 'Pistolet',          dmg: 26, head: 2.2, rate: 260,  mag: 12, reload: 1300, pellets: 1, range: 120, spread: 0.014 },
  claw:    { name: 'Griffes',           dmg: 55, head: 1,   rate: 400,  mag: 99, reload: 300,  pellets: 1, range: 4, spread: 0 },
};
// Économie de Tactical Strike : prix d'achat pendant la préparation
const PRICES = { smg: 1250, shotgun: 1100, rifle: 2700, rocket: 3800, rail: 4500, armor: 650 };
const AGENTS = {
  eclair:   { name: 'Éclair', icon: '⚡', color: '#facc15', ability: 'Ruée', desc: 'Fonce en avant à toute vitesse', cd: 9 },
  rempart:  { name: 'Rempart', icon: '🛡️', color: '#60a5fa', ability: 'Mur', desc: 'Dresse un mur d’énergie devant vous (10 s)', cd: 18 },
  medic:    { name: 'Infirmière', icon: '💉', color: '#4ade80', ability: 'Soin', desc: 'Soigne vous et vos alliés proches (+50)', cd: 16 },
  radar:    { name: 'Éclaireur', icon: '📡', color: '#c084fc', ability: 'Radar', desc: 'Révèle les ennemis à travers les murs (5 s)', cd: 20 },
  grenade:  { name: 'Grenadier', icon: '💣', color: '#fb923c', ability: 'Grenade', desc: 'Lance une grenade explosive', cd: 12 },
};
const BOT_NAMES = ['Viper', 'Orion', 'Nova', 'Spectre', 'Raptor', 'Echo', 'Falcon', 'Ghost', 'Blaze', 'Titan', 'Onyx', 'Lynx', 'Comet', 'Jinx', 'Raven'];

// ---------------- Géométrie ----------------
function rayBox(o, d, mn, mx) {
  let t0 = 0, t1 = Infinity;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < mn[a] || o[a] > mx[a]) return Infinity; continue; }
    let ta = (mn[a] - o[a]) / d[a], tb = (mx[a] - o[a]) / d[a];
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return Infinity;
  }
  return t0;
}
function raySphere(o, d, c, r) {
  const ox = o[0] - c[0], oy = o[1] - c[1], oz = o[2] - c[2];
  const b = ox * d[0] + oy * d[1] + oz * d[2], cc = ox * ox + oy * oy + oz * oz - r * r, h = b * b - cc;
  if (h < 0) return Infinity;
  const t = -b - Math.sqrt(h);
  return t >= 0 ? t : Infinity;
}
const boxMM = b => [[b.x - b.w / 2, b.y, b.z - b.d / 2], [b.x + b.w / 2, b.y + b.h, b.z + b.d / 2]];
function allBoxes(s) { return s.walls.length ? s.map.boxes.concat(s.walls) : s.map.boxes; }
function rayWorld(s, o, d) {
  let t = rayBox(o, d, [-1e4, -1e4, -1e4], [1e4, 0, 1e4]);
  for (const b of allBoxes(s)) { const [mn, mx] = boxMM(b); t = Math.min(t, rayBox(o, d, mn, mx)); }
  return t;
}
function insideBox(s, x, y, z) {
  return allBoxes(s).some(b => x > b.x - b.w / 2 + 0.05 && x < b.x + b.w / 2 - 0.05 && z > b.z - b.d / 2 + 0.05 && z < b.z + b.d / 2 - 0.05 && y + 0.5 > b.y && y + 0.5 < b.y + b.h);
}
function boxTop(map, x, z) { let top = 0; for (const b of map.boxes) if (Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2) top = Math.max(top, b.y + b.h); return top; }
function los(s, a, b) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); return rayWorld(s, a, d.map(v => v / L)) >= L - 0.3; }

// Grille de navigation au sol pour les bots
function buildNav(map) {
  const half = map.size / 2, N = map.size, block = new Uint8Array(N * N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = -half + i + 0.5, z = -half + j + 0.5;
    if (map.boxes.some(b => b.y < 1 && b.h > 0.6 && Math.abs(x - b.x) < b.w / 2 + 0.55 && Math.abs(z - b.z) < b.d / 2 + 0.55)) block[i * N + j] = 1;
  }
  return { N, half, block };
}
function navPath(nav, from, to) {
  const { N, half, block } = nav;
  const ci = v => U.clamp(Math.floor(v + half), 0, N - 1);
  const s = ci(from.x) * N + ci(from.z), g = ci(to.x) * N + ci(to.z);
  const prev = new Int32Array(N * N).fill(-1), q = new Int32Array(N * N); let qh = 0, qt = 0;
  q[qt++] = s; prev[s] = s;
  while (qh < qt) {
    const c = q[qh++]; if (c === g) break;
    const i = (c / N) | 0, j = c % N;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
      const n = ni * N + nj; if (prev[n] >= 0 || (block[n] && n !== g)) continue;
      if (di && dj && (block[ni * N + j] || block[i * N + nj])) continue;
      prev[n] = c; q[qt++] = n;
    }
  }
  if (prev[g] < 0) return null;
  const path = []; let c = g;
  while (c !== s) { path.push({ x: -half + ((c / N) | 0) + 0.5, z: -half + (c % N) + 0.5 }); c = prev[c]; }
  return path.reverse().filter((_, i, a) => i % 2 === 1 || i === a.length - 1);
}

// =====================================================================
const GUNGAME = ['smg', 'rifle', 'shotgun', 'rocket', 'rail'];
const AMODES = { infect: 'Infection', ffa: 'Chacun pour soi', tdm: 'Match à mort en équipe', ctf: 'Capture du drapeau', koth: 'Roi de la colline', gungame: 'Course aux armes', instagib: 'Instagib (rail, un tir = un mort)', ranked: 'Classé solo', horde: 'Survie zombie' };
// Survie zombie (coop contre des vagues) : types de zombies
const ZT = {
  rodeur: { name: 'Rôdeur', hp: 90, spd: 0.8, dmg: 0.3, sc: 1, col: '#65a30d' },
  coureur: { name: 'Coureur', hp: 55, spd: 1.1, dmg: 0.22, sc: 0.9, col: '#bef264' },
  brute: { name: 'Brute', hp: 480, spd: 0.62, dmg: 0.75, sc: 1.35, col: '#3f6212' },
  boss: { name: 'Mastodonte', hp: 2600, spd: 0.7, dmg: 1.1, sc: 1.9, col: '#991b1b' },
};
module.exports = function makeFps(cfg) {
  const TICK = 20;
  const teams = cfg.mode === 'rounds';
  const teamPlay = s => teams || s.amode === 'tdm' || s.amode === 'ctf' || s.amode === 'infect' || s.amode === 'horde'; // tir allié désactivé
  const forcedWeapon = (s, p) => s.amode === 'gungame' ? GUNGAME[Math.min(p.gg || 0, GUNGAME.length - 1)] : s.amode === 'instagib' ? 'rail' : (s.amode === 'infect' || s.amode === 'horde') && p.team === 1 ? 'claw' : null;
  // Infection : un (ou deux) patient(s) zéro, les survivants tués rejoignent les infectés
  function infectStart(s) {
    for (const p of s.players) p.team = 0;
    const n = s.players.length >= 8 ? 2 : 1;
    for (const p of U.shuffle(s.players.slice()).slice(0, n)) p.team = 1;
  }
  const bestOwned = p => ['rail', 'rifle', 'rocket', 'smg', 'shotgun', 'pistol'].find(k => p.owned?.includes(k)) || 'pistol';
  function botBuy(s, p) {
    for (const k of ['rifle', 'smg', 'shotgun']) if (!p.owned.includes(k) && p.money >= PRICES[k] + (k === 'rifle' ? 0 : 200)) { p.money -= PRICES[k]; p.owned.push(k); break; }
    if (!p.kevlar && p.money >= PRICES.armor) { p.money -= PRICES.armor; p.kevlar = 1; p.armor = 100; }
    p.weapon = bestOwned(p);
  }

  function fullAmmo() { return Object.fromEntries(Object.entries(WEAPONS).map(([k, w]) => [k, w.mag])); }
  function newPlayer(s, p, team) {
    return { id: p.id, name: p.name, color: p.color, bot: !!p.bot, team, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hp: 100, armor: 0, alive: false, respawnAt: 0,
      skin: p.skin || null, money: 800, owned: ['pistol'], kevlar: 0, lossStreak: 0,
      kills: 0, deaths: 0, streak: 0, assists: 0, weapon: p.bot ? U.pick(['rifle', 'rifle', 'shotgun', 'smg', 'smg']) : 'rifle', ammo: fullAmmo(), reloadUntil: 0, lastShot: 0,
      spawnN: 0, corrN: 0, lastMove: 0, protectUntil: 0, ping: 80, hist: [], killer: null, agent: p.bot ? U.pick(Object.keys(AGENTS)) : null, abilityAt: 0, dashUntil: 0,
      joinedAt: Date.now(), ai: p.bot ? { path: null, pathT: 0, target: null, seenAt: 0, react: 0, strafe: 1, strafeT: 0, goal: null, jitter: 0 } : null };
  }
  function spawnPoint(s, p) {
    if (teams) { const list = s.map.teamSpawns[p.team]; const used = s.players.filter(q => q.alive && q.team === p.team).length; return list[used % list.length]; }
    const enemies = s.players.filter(o => o.alive && o.id !== p.id);
    let best = s.map.spawns[0], bestD = -1;
    for (const sp of s.map.spawns) { const d = (enemies.length ? Math.min(...enemies.map(e => Math.hypot(e.x - sp.x, e.z - sp.z))) : 50) + Math.random() * 6; if (d > bestD) { bestD = d; best = sp; } }
    return best;
  }
  function spawn(s, p, now) {
    const sp = spawnPoint(s, p);
    Object.assign(p, { x: sp.x + (teams ? U.rand(-0.6, 0.6) : 0), z: sp.z + (teams ? U.rand(-0.6, 0.6) : 0), y: boxTop(s.map, sp.x, sp.z), yaw: sp.yaw ?? Math.atan2(sp.x, sp.z), pitch: 0, hp: s.amode === 'infect' && p.team === 1 ? 220 : 100, armor: teams ? (s.eco ? (p.kevlar ? 100 : 0) : 50) : 0, alive: true,
      ammo: fullAmmo(), reloadUntil: 0, lastMove: now, protectUntil: now + (teams ? 0 : 1500), hist: [], killer: null, abilityAt: teams ? 0 : p.abilityAt, nadesN: 2 });
    const fw = forcedWeapon(s, p); if (fw) p.weapon = fw; else if (p.weapon === 'claw') p.weapon = 'rifle';
    if (s.eco) p.weapon = bestOwned(p);
    if (p.ai) Object.assign(p.ai, { path: null, target: null, react: 0 });
    p.spawnN++;
  }
  function kill(s, victim, killer, weapon, head, ctx) {
    victim.alive = false; victim.hp = 0; victim.deaths++; victim.streak = 0; victim.quadUntil = 0;
    victim.respawnAt = Date.now() + (cfg.respawn ?? 3000);
    victim.killer = killer ? killer.id : null;
    if (victim.flag != null) dropFlag(s, victim, ctx);
    if (s.eco && killer && killer !== victim && killer.team !== victim.team) killer.money = Math.min(16000, killer.money + 300);
    if (s.amode === 'horde') {
      victim.respawnAt = Infinity;
      if (killer && killer !== victim && killer.team === 0) { killer.kills++; killer.streak++; streakReward(s, killer, ctx); }
      if (victim.team === 0) ctx.emit({ type: 'info', text: `💀 ${victim.name} est tombé : retour à la prochaine vague` });
      ctx.emit({ type: 'kill', killer: killer?.id || null, victim: victim.id, weapon, head, streak: killer?.streak || 0, x: victim.x, y: victim.y, z: victim.z });
      return;
    }
    if (s.amode === 'infect' && victim.team === 0 && s.phase === 'play') {
      victim.team = 1; victim.respawnAt = Date.now() + 1500;
      ctx.emit({ type: 'info', text: `🧟 ${victim.name} a été infecté !` });
      if (killer && killer !== victim) { killer.kills++; }
      ctx.emit({ type: 'kill', killer: killer?.id || null, victim: victim.id, weapon, head, streak: killer?.streak || 0, x: victim.x, y: victim.y, z: victim.z });
      if (!s.players.some(q => q.team === 0)) { s.forceWT = 1; endMatch(s, ctx); }
      return;
    }
    if (killer && killer !== victim) {
      killer.kills++; killer.streak++;
      if (!teams) {
        if (s.amode === 'tdm') { s.score[killer.team]++; if (s.score[killer.team] >= s.fragLimit) endMatch(s, ctx); }
        else if (s.amode === 'gungame') { killer.ggk = (killer.ggk || 0) + 1; if (killer.ggk >= (killer.gg >= GUNGAME.length - 1 ? 1 : 2)) { killer.ggk = 0; killer.gg = (killer.gg || 0) + 1; if (killer.gg >= GUNGAME.length) { s.ggWinner = killer.id; endMatch(s, ctx); } else { killer.weapon = GUNGAME[killer.gg]; killer.ammo = fullAmmo(); killer.reloadUntil = 0; ctx.emit({ type: 'info', text: `🔫 ${killer.name} passe au ${WEAPONS[killer.weapon].name} (${killer.gg + 1}/${GUNGAME.length})` }); } } }
        else if ((s.amode === 'ffa' || s.amode === 'instagib' || s.amode === 'ranked') && killer.kills >= s.fragLimit) endMatch(s, ctx);
        streakReward(s, killer, ctx);
      }
    }
    else if (!teams) victim.kills = Math.max(0, victim.kills - 1);
    ctx.emit({ type: 'kill', killer: killer?.id || null, victim: victim.id, weapon, head, streak: killer?.streak || 0, x: victim.x, y: victim.y, z: victim.z });
  }
  function damage(s, victim, attacker, amount, weapon, head, ctx) {
    const now = Date.now();
    if (!victim.alive || now < victim.protectUntil) return false;
    if (teamPlay(s) && attacker && attacker !== victim && attacker.team === victim.team) return false;
    if (attacker && attacker !== victim) { victim.lastHitBy = attacker.id; attacker.dmgDone = (attacker.dmgDone || 0) + amount; }
    const absorbed = Math.min(victim.armor, Math.round(amount * 0.6));
    victim.armor -= absorbed; victim.hp -= amount - absorbed;
    if (attacker && victim.ai) { victim.ai.target = attacker.id; victim.ai.seenAt = now; }
    if (attacker) ctx.emit({ type: 'hurt', from: [attacker.x, attacker.y + EYE, attacker.z], dmg: amount }, victim.id);
    if (victim.hp <= 0) { kill(s, victim, attacker, weapon, head, ctx); return true; }
    return false;
  }
  function endMatch(s, ctx) {
    if (s.phase === 'end' || s.phase === 'over') return;
    if (teams) { s.phase = 'over'; s.over = true; s.winnerTeam = s.score[0] > s.score[1] ? 0 : 1; ctx.emit({ type: 'matchEnd', winnerTeam: s.winnerTeam }); return; }
    s.phase = 'end'; s.restartAt = Date.now() + 14000; s.matchNo = (s.matchNo || 0) + 1;
    const ranking = s.players.slice().sort((a, b) => s.amode === 'koth' ? (b.hill || 0) - (a.hill || 0) : s.amode === 'gungame' ? (b.gg || 0) - (a.gg || 0) || b.kills - a.kills : b.kills - a.kills || a.deaths - b.deaths);
    s.winner = s.ggWinner || ranking[0]?.id || null;
    s.winnerTeam = s.forceWT != null ? s.forceWT : teamPlay(s) ? (s.score[0] === s.score[1] ? null : s.score[0] > s.score[1] ? 0 : 1) : null;
    const mvp = s.players.slice().sort((a, b) => (b.kills * 100 + (b.dmgDone || 0) / 10 + (b.caps || 0) * 300 + (b.hill || 0) * 5) - (a.kills * 100 + (a.dmgDone || 0) / 10 + (a.caps || 0) * 300 + (a.hill || 0) * 5))[0];
    s.mvp = mvp?.id || null;
    if (s.amode === 'ranked') rateRanked(s, ranking, ctx);
    ctx.emit({ type: 'matchEnd', winner: s.winner, winnerTeam: s.winnerTeam });
  }
  // Classé solo : seuls les joueurs connectés présents depuis le début (30 s de marge) sont notés
  function rateRanked(s, ranking, ctx) {
    const start = s.endsAt - s.matchTime + 30000;
    ranking.forEach((p, i) => {
      const P = s.prof?.[p.id]; if (p.bot || !P || p.joinedAt > start) return;
      const old = P.rating, d = RK.delta(i + 1, ranking.length, p.kills, p.deaths);
      P.rating = Math.max(0, old + d); P.peak = Math.max(P.peak, P.rating); P.games++; if (i === 0) P.wins++;
      p.rankRes = { old, rating: P.rating, delta: P.rating - old, place: i + 1, n: ranking.length };
      ctx.save?.(p.id, P);
    });
  }
  function rankedProfile(s, p, ctx) {
    if (s.amode !== 'ranked' || p.bot || ctx.isGuest?.(p.id)) return;
    s.prof ||= {}; s.prof[p.id] = { rating: RK.START, peak: RK.START, games: 0, wins: 0, ...(ctx.load?.(p.id) || {}) };
  }
  // niveau des bots calé sur la cote moyenne des joueurs notés
  function rankedBots(s) {
    const r = Object.values(s.prof || {}).map(P => P.rating);
    s.botSkill = RK.botSkillFor(r.length ? r.reduce((a, b) => a + b) / r.length : RK.START);
  }
  function restartFfa(s, ctx) {
    if (s.amode === 'horde') hordeReset(s);
    if (s.amode === 'ranked') { for (const p of s.players) p.rankRes = null; rankedBots(s); }
    s.phase = 'play'; s.endsAt = Date.now() + s.matchTime; s.winner = null; s.winnerTeam = null; s.ggWinner = null; s.mvp = null; s.forceWT = null;
    if (s.amode === 'infect') infectStart(s); s.score = [0, 0]; s.drones = []; s.orbitals = [];
    if (s.flags) s.flags.forEach(f => Object.assign(f, { x: f.hx, z: f.hz, carrier: null, home: true }));
    for (const p of s.players) { Object.assign(p, { kills: 0, deaths: 0, streak: 0, gg: 0, ggk: 0, hill: 0, caps: 0, shots: 0, hits: 0, heads: 0, dmgDone: 0, flag: null, radarUntil: 0 }); spawn(s, p, Date.now()); }
    s.pickups.forEach(pk => { pk.active = true; });
    ctx.emit({ type: 'matchStart' });
  }
  // ---- manches ----
  function startRound(s, ctx) {
    s.round++; s.phase = 'buy'; s.phaseEnd = Date.now() + s.buyTime * 1000; s.capture = { team: null, k: 0 }; s.walls = []; s.nades = [];
    if (s.eco) for (const p of s.players) if (s.round === 1 || !p.alive) { p.owned = ['pistol']; p.kevlar = 0; }
    for (const p of s.players) spawn(s, p, Date.now());
    if (s.eco) for (const p of s.players) if (p.bot) botBuy(s, p);
    ctx.emit({ type: 'round', n: s.round });
  }
  function endRound(s, winnerTeam, why, ctx) {
    if (s.phase !== 'live') return;
    if (winnerTeam != null) s.score[winnerTeam]++;
    if (s.eco) for (const p of s.players) { if (p.team === winnerTeam) { p.money += 3000; p.lossStreak = 0; } else { p.money += 1900 + 500 * Math.min(3, p.lossStreak); p.lossStreak++; } p.money = Math.min(16000, p.money); }
    s.lastRound = { team: winnerTeam, why };
    ctx.emit({ type: 'roundEnd', team: winnerTeam, why, score: s.score });
    if (s.score[0] >= s.toWin || s.score[1] >= s.toWin) { endMatch(s, ctx); return; }
    s.phase = 'post'; s.phaseEnd = Date.now() + 5000;
  }

  // ---- séries d'éliminations ----
  function streakReward(s, p, ctx) {
    const now = Date.now();
    if (p.streak === 3) { p.radarUntil = now + 10000; ctx.emit({ type: 'streak', id: p.id, name: p.name, kind: 'radar' }); }
    if (p.streak === 5) { s.drones.push({ id: s.nid++, owner: p.id, until: now + 20000, cd: 0, x: p.x, y: p.y + 3.2, z: p.z }); ctx.emit({ type: 'streak', id: p.id, name: p.name, kind: 'drone' }); }
    if (p.streak === 7) {
      const d = [-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch)], o = [p.x, p.y + EYE, p.z];
      const t = Math.min(rayWorld(s, o, d), 80), at = [o[0] + d[0] * t, 0, o[2] + d[2] * t];
      s.orbitals.push({ x: at[0], z: at[2], at: now + 2200, owner: p.id }); ctx.emit({ type: 'streak', id: p.id, name: p.name, kind: 'orbital', x: at[0], z: at[2] });
    }
  }
  // ---- capture du drapeau ----
  function dropFlag(s, p, ctx) { const f = s.flags[p.flag]; if (!f) return; f.carrier = null; f.x = p.x; f.z = p.z; f.dropAt = Date.now(); p.flag = null; ctx.emit({ type: 'info', text: `🚩 Le drapeau ${f.team ? 'bleu' : 'rouge'} est tombé !` }); }
  // ---- survie zombie : vagues ----
  const humans = s => s.players.filter(p => !p.bot);
  function hordeReset(s) { s.players = humans(s); Object.assign(s.hw, { n: 0, queue: [], spawnT: 0, pauseUntil: Date.now() + 10000, zid: 0 }); }
  function hordeWave(s, ctx) {
    const H = s.hw, n = ++H.n, k = 0.6 + 0.4 * Math.max(1, humans(s).length);
    const count = Math.round((4 + 3 * n) * k), q = [];
    for (let i = 0; i < count; i++) q.push(n >= 3 && i % 8 === 7 ? 'brute' : n >= 2 && Math.random() < Math.min(0.45, 0.15 + n * 0.03) ? 'coureur' : 'rodeur');
    if (n % 5 === 0) q.splice(Math.floor(q.length / 2), 0, 'boss');
    H.queue = q; H.total = q.length; H.pauseUntil = 0;
    for (const p of humans(s)) { if (!p.alive) spawn(s, p, Date.now()); else p.hp = Math.min(100, p.hp + 50); }
    ctx.emit({ type: 'info', text: n % 5 === 0 ? `☠️ Vague ${n} : un MASTODONTE arrive !` : `🧟 Vague ${n} : ${q.length} zombies` });
  }
  function hordeSpawn(s, type) {
    const H = s.hw, T = ZT[type], hs = humans(s).filter(p => p.alive);
    const far = s.map.spawns.map(sp => ({ sp, d: hs.length ? Math.min(...hs.map(h => Math.hypot(h.x - sp.x, h.z - sp.z))) : 50 })).sort((a, b) => b.d - a.d);
    const sp = far[U.randInt(0, Math.min(3, far.length) - 1)].sp;
    const z = newPlayer(s, { id: 'z' + (++H.zid), name: T.name, color: T.col, bot: true }, 1); z.zt = type; z.agent = null;
    spawn(s, z, Date.now()); z.x = sp.x + U.rand(-1.5, 1.5); z.z = sp.z + U.rand(-1.5, 1.5); z.protectUntil = 0;
    z.hp = Math.round(T.hp * (1 + 0.15 * (H.n - 1)) * (0.75 + 0.25 * Math.max(1, humans(s).length)) * H.hpK);
    s.players.push(z);
  }
  function hordeTick(s, dt, ctx, now) {
    const H = s.hw; if (s.phase !== 'play') return;
    s.players = s.players.filter(p => !(p.bot && !p.alive)); // zombies morts retirés
    const hs = humans(s); if (!hs.length) return;
    if (!hs.some(p => p.alive) && H.n > 0) { H.best = Math.max(H.best || 0, H.n); endMatch(s, ctx); return; }
    if (H.pauseUntil) { if (now >= H.pauseUntil) hordeWave(s, ctx); return; }
    const zs = s.players.filter(p => p.zt), alive = zs.length;
    for (const z of zs) { // zombie coincé 6 s : réapparaît à un spawn
      if (!z.stT || Math.hypot(z.x - z.sx, z.z - z.sz) > 2) { z.stT = now; z.sx = z.x; z.sz = z.z; }
      else if (now - z.stT > 6000) { const sp = U.pick(s.map.spawns); z.x = sp.x; z.z = sp.z; z.stT = 0; if (z.ai) z.ai.path = null; }
    }
    H.spawnT -= dt;
    if (H.queue.length && H.spawnT <= 0 && alive < Math.min(18, 8 + 2 * hs.length)) { hordeSpawn(s, H.queue.shift()); H.spawnT = Math.max(0.35, 1.4 - H.n * 0.06); }
    if (!H.queue.length && !alive) { H.pauseUntil = now + 12000; for (const p of hs) if (p.alive) p.hp = 100; ctx.emit({ type: 'info', text: `✅ Vague ${H.n} repoussée ! Prochaine dans 12 s` }); }
  }
  function modesTick(s, dt, ctx, now) {
    if (s.amode === 'horde') return hordeTick(s, dt, ctx, now);
    if (s.phase !== 'play') return;
    if (s.amode === 'ctf') for (const f of s.flags) {
      if (f.carrier) { const c = s.players.find(q => q.id === f.carrier); if (!c || !c.alive) { if (c) dropFlag(s, c, ctx); else f.carrier = null; continue; } f.x = c.x; f.z = c.z; continue; }
      if (!f.home && now - f.dropAt > 20000) { f.x = f.hx; f.z = f.hz; f.home = true; ctx.emit({ type: 'info', text: `🚩 Le drapeau ${f.team ? 'bleu' : 'rouge'} retourne à sa base` }); }
      for (const p of s.players) {
        if (!p.alive || Math.hypot(p.x - f.x, p.z - f.z) > 1.6 || p.y > 3) continue;
        if (p.team !== f.team && p.flag == null) { f.carrier = p.id; f.home = false; p.flag = f.team; ctx.emit({ type: 'flag', kind: 'take', name: p.name, team: p.team }); break; }
        if (p.team === f.team && !f.home) { f.x = f.hx; f.z = f.hz; f.home = true; ctx.emit({ type: 'flag', kind: 'return', name: p.name, team: p.team }); break; }
        if (p.team === f.team && f.home && p.flag != null) { const ef = s.flags[p.flag]; ef.x = ef.hx; ef.z = ef.hz; ef.home = true; ef.carrier = null; p.flag = null; p.caps = (p.caps || 0) + 1; s.score[p.team]++; ctx.emit({ type: 'flag', kind: 'cap', name: p.name, team: p.team }); if (s.score[p.team] >= s.capLimit) endMatch(s, ctx); break; }
      }
    }
    if (s.amode === 'koth') {
      const H = s.hill, inside = s.players.filter(p => p.alive && Math.hypot(p.x - H.x, p.z - H.z) < H.r);
      H.owner = inside.length === 1 ? inside[0].id : inside.length ? 'contest' : null;
      if (inside.length === 1) { const p = inside[0]; p.hillAcc = (p.hillAcc || 0) + dt; if (p.hillAcc >= 1) { p.hillAcc -= 1; p.hill = (p.hill || 0) + 1; if (p.hill >= s.hillLimit) endMatch(s, ctx); } }
      H.moveT -= dt; if (H.moveT <= 0) { const sp = U.pick(s.map.spawns); H.x = sp.x * 0.6; H.z = sp.z * 0.6; H.moveT = 60; ctx.emit({ type: 'info', text: '⛰️ La colline s’est déplacée !' }); }
    }
    // drones de série
    for (const d of s.drones) {
      const o = s.players.find(q => q.id === d.owner); if (!o || !o.alive || now > d.until) { d.done = true; continue; }
      d.x += (o.x + 1.2 - d.x) * Math.min(1, dt * 4); d.z += (o.z + 1.2 - d.z) * Math.min(1, dt * 4); d.y = o.y + 3.2;
      d.cd -= dt; if (d.cd > 0) continue;
      const tgt = s.players.filter(q => q.alive && q !== o && !(teamPlay(s) && q.team === o.team) && Math.hypot(q.x - d.x, q.z - d.z) < 30 && los(s, [d.x, d.y, d.z], [q.x, q.y + 1.2, q.z])).sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z))[0];
      if (tgt) { d.cd = 0.35; damage(s, tgt, o, 9, 'drone', false, ctx); ctx.emit({ type: 'shot', by: 'drone' + d.id, w: 'smg', o: [d.x, d.y, d.z].map(U.r2), ends: [[U.r2(tgt.x), U.r2(tgt.y + 1.1), U.r2(tgt.z), 1]] }); }
    }
    s.drones = s.drones.filter(d => !d.done);
    // frappes orbitales
    for (const ob of s.orbitals) if (now >= ob.at) {
      ob.done = true; const o = s.players.find(q => q.id === ob.owner);
      ctx.emit({ type: 'boom', x: ob.x, y: 0.5, z: ob.z, big: true });
      for (const q of s.players) { const d = Math.hypot(q.x - ob.x, q.z - ob.z); if (q.alive && d < 9) damage(s, q, o, Math.round(220 * (1 - d / 12)), 'orbital', false, ctx); }
    }
    s.orbitals = s.orbitals.filter(o => !o.done);
  }

  function rewind(p, t) {
    const h = p.hist; if (!h.length) return p;
    for (let k = h.length - 1; k >= 0; k--) if (h[k].t <= t) { const a = h[k], b = h[k + 1]; if (!b) return a; const f = (t - a.t) / (b.t - a.t); return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f }; }
    return h[0];
  }
  function shoot(s, p, o, dirs, ctx) {
    const now = Date.now(), w = WEAPONS[p.weapon];
    const t = p.bot ? now : now - Math.min(350, 100 + p.ping / 2);
    const targets = s.players.filter(q => q.alive && q.id !== p.id && !(teamPlay(s) && q.team === p.team)).map(q => ({ q, pos: p.bot ? q : rewind(q, t) }));
    p.shots = (p.shots || 0) + 1;
    const dmgBy = new Map(), ends = [];
    for (let d of dirs) {
      if (!Array.isArray(d) || d.length !== 3 || !d.every(Number.isFinite)) continue;
      const L = Math.hypot(...d); if (L < 1e-6) continue; d = d.map(v => v / L);
      let best = Math.min(rayWorld(s, o, d), w.range), hit = null, head = false;
      for (const { q, pos } of targets) {
        const ch = q.crouch ? 0.5 : 0; // accroupi : tête et corps plus bas
        const th = raySphere(o, d, [pos.x, pos.y + 1.6 - ch, pos.z], 0.32);
        const tb = rayBox(o, d, [pos.x - RADIUS, pos.y, pos.z - RADIUS], [pos.x + RADIUS, pos.y + 1.42 - ch, pos.z + RADIUS]);
        if (th < best) { best = th; hit = q; head = true; }
        if (tb < best) { best = tb; hit = q; head = false; }
      }
      ends.push([U.r2(o[0] + d[0] * best), U.r2(o[1] + d[1] * best), U.r2(o[2] + d[2] * best), hit ? 1 : 0]);
      const quad = p.quadUntil > now ? 3 : 1;
      if (hit && !w.splash) { const e = dmgBy.get(hit) || { dmg: 0, head: false }; e.dmg += w.dmg * (head ? w.head : 1) * s.dmgMul * quad * (p.zt ? ZT[p.zt].dmg * s.hw.dmg : 1); e.head ||= head; dmgBy.set(hit, e); }
      if (w.splash) { // explosion au point d'impact
        const ex = [o[0] + d[0] * (best - 0.3), o[1] + d[1] * (best - 0.3), o[2] + d[2] * (best - 0.3)];
        for (const q of s.players) {
          if (!q.alive || (teamPlay(s) && q.team === p.team && q !== p)) continue;
          const dist = Math.hypot(q.x - ex[0], q.y + 0.9 - ex[1], q.z - ex[2]); if (dist > w.splash) continue;
          const e = dmgBy.get(q) || { dmg: 0, head: false }; e.dmg += w.dmg * (q === hit ? 1.2 : 1 - dist / w.splash * 0.6) * s.dmgMul * quad * (q === p ? 0.35 : 1); dmgBy.set(q, e);
        }
      }
    }
    ctx.emit({ type: 'shot', by: p.id, w: p.weapon, o: o.map(U.r2), ends });
    if ([...dmgBy.keys()].some(q => q !== p)) { p.hits = (p.hits || 0) + 1; if ([...dmgBy.values()].some(e => e.head)) p.heads = (p.heads || 0) + 1; }
    for (const [q, e] of dmgBy) { const killed = damage(s, q, p, Math.round(e.dmg), p.weapon, e.head, ctx); if (!p.bot) ctx.emit({ type: 'hit', dmg: Math.round(e.dmg), head: e.head, kill: killed }, p.id); }
  }
  function canFire(s, p, now) { const w = WEAPONS[p.weapon]; return p.alive && !p.reloadUntil && p.ammo[p.weapon] > 0 && now - p.lastShot >= w.rate - 40 && (s.phase === 'play' || s.phase === 'live'); }

  function useAbility(s, p, ctx, now) {
    if (!teams || !p.agent || !p.alive || s.phase !== 'live') return;
    const A = AGENTS[p.agent]; if (now < p.abilityAt) return;
    p.abilityAt = now + A.cd * 1000;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    if (p.agent === 'eclair') { p.dashUntil = now + 450; if (p.bot) { p.x += fx * 4; p.z += fz * 4; } }
    if (p.agent === 'rempart') { const alongX = Math.abs(fx) < Math.abs(fz); s.walls.push({ id: s.nid++, x: p.x + fx * 2.2, y: 0, z: p.z + fz * 2.2, w: alongX ? 4 : 0.4, h: 2.6, d: alongX ? 0.4 : 4, c: 'cyan', until: now + 10000, team: p.team, wall: true }); }
    if (p.agent === 'medic') for (const q of s.players) if (q.alive && q.team === p.team && Math.hypot(q.x - p.x, q.z - p.z) < 8) { q.hp = Math.min(100, q.hp + 50); ctx.emit({ type: 'healed', id: q.id }); }
    if (p.agent === 'radar') s.reveal[1 - p.team] = now + 5000;
    if (p.agent === 'grenade') { const sp = 18, cp = Math.cos(p.pitch); s.nades.push({ id: s.nid++, x: p.x + fx, y: p.y + EYE, z: p.z + fz, vx: fx * cp * sp, vy: Math.sin(p.pitch) * sp + 4, vz: fz * cp * sp, t: 1.8, owner: p.id }); }
    ctx.emit({ type: 'ability', id: p.id, agent: p.agent, x: p.x, y: p.y, z: p.z });
  }

  // ---------------- IA des bots ----------------
  function botThink(s, p, dt, now, ctx) {
    const ai = p.ai, eye = [p.x, p.y + EYE, p.z];
    if (s.phase === 'buy') return;
    // cible visible la plus proche
    let tgt = null, best = 70;
    for (const q of s.players) {
      if (!q.alive || q === p || (teamPlay(s) && q.team === p.team)) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < best && los(s, eye, [q.x, q.y + 1.2, q.z])) { best = d; tgt = q; }
    }
    if (tgt) { if (ai.target !== tgt.id) { ai.target = tgt.id; ai.react = now + U.rand(450, 900) / s.botSkill; } ai.seenAt = now; }
    else if (now - ai.seenAt > 2500) ai.target = null;
    const t = s.players.find(q => q.id === ai.target && q.alive);
    let moveTo = null;
    if (t) {
      // les bots visent là où la cible était il y a ~300 ms : on peut les esquiver en bougeant
      const seen = rewind(t, now - 300 / s.botSkill), dx = seen.x - p.x, dz = seen.z - p.z, dy = (seen.y + (t.crouch ? 0.8 : 1.15)) - (p.y + EYE), d = Math.hypot(dx, dz);
      const wantYaw = Math.atan2(-dx, -dz), wantPitch = Math.atan2(dy, d);
      const turn = 3.5 * s.botSkill * dt;
      p.yaw += U.clamp(U.angDiff(p.yaw, wantYaw), -turn, turn); p.pitch += U.clamp(wantPitch - p.pitch, -turn, turn);
      if (tgt && now > ai.react && Math.abs(U.angDiff(p.yaw, wantYaw)) < 0.08 && canFire(s, p, now)) {
        const w = WEAPONS[p.weapon]; p.lastShot = now; p.ammo[p.weapon]--;
        const err = (0.12 / s.botSkill) * (1 + d / 30), dirs = [];
        for (let k = 0; k < w.pellets; k++) {
          const yaw = p.yaw + (Math.random() - 0.5) * (err + w.spread * 2), pitch = p.pitch + (Math.random() - 0.5) * (err + w.spread * 2);
          dirs.push([-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]);
        }
        shoot(s, p, eye, dirs, ctx);
        if (p.zt) p.lastShot = now + 450; // coups de griffe espacés
      }
      if (p.ammo[p.weapon] <= 0 && !p.reloadUntil) p.reloadUntil = now + WEAPONS[p.weapon].reload;
      // déplacement de combat
      ai.strafeT -= dt; if (ai.strafeT <= 0) { ai.strafe = U.chance(0.5) ? 1 : -1; ai.strafeT = U.rand(0.5, 1.5); }
      const ideal = p.weapon === 'claw' ? 1 : p.weapon === 'pistol' ? 12 : p.weapon === 'shotgun' ? 6 : p.weapon === 'rail' ? 30 : p.weapon === 'smg' ? 9 : p.weapon === 'rocket' ? 18 : 15;
      const fw = p.weapon === 'claw' ? (d > 1.4 ? 1 : 0) : d > ideal + 4 ? 1 : d < ideal - 4 ? -1 : 0;
      const yaw = Math.atan2(-dx, -dz), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const sf = p.zt ? 0 : ai.strafe; // les zombies foncent droit
      moveTo = { x: p.x + (fx * fw + fz * sf) * 3, z: p.z + (fz * fw - fx * sf) * 3, direct: true };
      if (teams && p.agent && now > p.abilityAt && U.chance(0.02)) useAbility(s, p, ctx, now);
    } else {
      // objectif : zone (équipes) ou errance
      if (!ai.goal || Math.hypot(ai.goal.x - p.x, ai.goal.z - p.z) < 2 || U.chance(dt * ((s.amode === 'infect' || s.amode === 'horde') && p.team === 1 ? 1 : 0.05))) {
        if (teams && s.map.zone) { const a = Math.random() * 6.28, r = Math.random() * s.map.zone.r; ai.goal = { x: s.map.zone.x + Math.cos(a) * r, z: s.map.zone.z + Math.sin(a) * r }; }
        else if (s.amode === 'ctf' && s.flags) { const mine = s.flags[p.team], theirs = s.flags[1 - p.team]; const g = p.flag != null ? { x: mine.hx, z: mine.hz } : !mine.home && !mine.carrier ? mine : U.chance(0.6) ? theirs : (s.players.find(q => q.id === theirs.carrier) || theirs); ai.goal = { x: g.x, z: g.z }; }
        else if ((s.amode === 'infect' || s.amode === 'horde') && p.team === 1) { const v = s.players.filter(q => q.alive && q.team === 0).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; ai.goal = v ? { x: v.x, z: v.z } : { x: 0, z: 0 }; }
        else if (s.amode === 'koth' && s.hill && U.chance(0.7)) { const a = Math.random() * 6.28; ai.goal = { x: s.hill.x + Math.cos(a) * 3, z: s.hill.z + Math.sin(a) * 3 }; }
        else { const sp = U.pick(s.map.spawns); ai.goal = { x: sp.x, z: sp.z }; }
        ai.path = null;
      }
      moveTo = ai.goal;
      if (p.agent === 'medic' && p.hp < 60 && now > p.abilityAt) useAbility(s, p, ctx, now);
    }
    // suivi de chemin
    let dir = null;
    if (moveTo.direct) dir = { x: moveTo.x - p.x, z: moveTo.z - p.z };
    else {
      ai.pathT -= dt;
      if (!ai.path || ai.pathT <= 0) { ai.path = navPath(s.nav, p, moveTo) || []; ai.pathT = 1.5; }
      while (ai.path.length && Math.hypot(ai.path[0].x - p.x, ai.path[0].z - p.z) < 0.8) ai.path.shift();
      const n = ai.path[0] || moveTo; dir = { x: n.x - p.x, z: n.z - p.z };
      if (!t) { const yaw = Math.atan2(-dir.x, -dir.z); p.yaw += U.clamp(U.angDiff(p.yaw, yaw), -4 * dt, 4 * dt); p.pitch *= 0.9; }
    }
    const L = Math.hypot(dir.x, dir.z);
    if (L > 0.2) {
      const sp = 7.5 * (p.dashUntil > now ? 2.4 : 1) * (p.weapon === 'claw' ? 1.25 : 1) * (p.zt ? ZT[p.zt].spd * s.hw.spd : 1) * dt;
      const nx = p.x + dir.x / L * sp, nz = p.z + dir.z / L * sp;
      const hit = (x, z) => allBoxes(s).some(b => b.y < 1 && b.h > 0.6 && Math.abs(x - b.x) < b.w / 2 + RADIUS && Math.abs(z - b.z) < b.d / 2 + RADIUS);
      const lim = s.map.size / 2 - 1;
      if (!hit(nx, nz)) { p.x = U.clamp(nx, -lim, lim); p.z = U.clamp(nz, -lim, lim); }
      else if (!hit(nx, p.z)) p.x = U.clamp(nx, -lim, lim); // glisse le long du mur
      else if (!hit(p.x, nz)) p.z = U.clamp(nz, -lim, lim);
      else if (ai) { ai.path = null; ai.strafe *= -1; }
    }
    p.y = 0; p.lastMove = now;
  }

  function rankView(s, me) {
    const P = s.prof?.[me.id]; if (!P) return { guest: true };
    const t = RK.tierOf(P.rating), n = RK.nextTier(P.rating);
    return { rating: P.rating, peak: P.peak, games: P.games, wins: P.wins, tier: t, next: n, res: me.rankRes || null, tiers: RK.TIERS };
  }
  // ---------------- Module de jeu ----------------
  return {
    admin: FPS_ADMIN,
    id: cfg.id, name: cfg.name, description: cfg.description, category: cfg.category, icon: cfg.icon, color: cfg.color, order: cfg.order,
    tags: cfg.tags, rules: cfg.rules, settings: cfg.settings,
    minPlayers: cfg.minPlayers ?? 1, maxPlayers: cfg.maxPlayers ?? 16, tickRate: TICK, joinInProgress: true,

    create(players, ctx, o) {
      const map = cfg.buildMap(o, ctx);
      map.title = cfg.settings?.find(k => k.key === 'map')?.options?.find(x => x.v === o.map)?.l || (o.map === 'custom' ? '🛠️ Carte perso' : null);
      const s = { map, nav: buildNav(map), players: [], phase: teams ? 'buy' : 'play', nid: 1, walls: [], nades: [], reveal: [0, 0],
        fragLimit: o.fragLimit || 25, matchTime: (o.time || 6) * 60000, endsAt: Date.now() + (o.time || 6) * 60000, winner: null, restartAt: 0,
        pickups: (map.pickups || []).map(pk => ({ ...pk, active: true, respawnAt: 0 })), dmgMul: o.dmg || 1, botSkill: { facile: 0.55, normal: 0.85, fort: 1.2 }[o.botLevel || 'normal'],
        score: [0, 0], round: 0, toWin: o.toWin || 5, buyTime: 8, roundTime: (o.roundTime || 100), capture: { team: null, k: 0 }, captureTime: 8, over: false };
      s.amode = teams ? 'rounds' : (AMODES[o.amode] ? o.amode : 'ffa'); s.eco = teams && o.eco !== false; if (teams) s.buyTime = s.eco ? 14 : 8; s.drones = []; s.orbitals = []; s.capLimit = o.capLimit || 3; s.hillLimit = o.hillLimit || 90;
      const tp = teamPlay(s);
      players.forEach((p, i) => s.players.push(newPlayer(s, p, (teams || tp) && s.amode !== 'horde' ? i % 2 : 0)));
      if (s.amode === 'ctf') { const sp = s.map.spawns, pair = sp.flatMap(a => sp.map(b => [a, b])).sort((u, v) => Math.hypot(v[0].x - v[1].x, v[0].z - v[1].z) - Math.hypot(u[0].x - u[1].x, u[0].z - u[1].z))[0]; s.flags = pair.map((b, t) => ({ team: t, hx: b.x, hz: b.z, x: b.x, z: b.z, home: true, carrier: null })); }
      if (s.amode === 'koth') s.hill = { x: 0, z: 0, r: 6, owner: null, moveT: 60 };
      if (s.amode === 'instagib') s.dmgMul = 5;
      if (s.amode === 'infect') { s.matchTime = Math.min(s.matchTime, 4 * 60000); s.endsAt = Date.now() + s.matchTime; }
      if (s.amode === 'horde') { o = { ...o, bots: 0 }; s.fragLimit = 1e9; s.matchTime = 24 * 3600000; s.endsAt = Date.now() + s.matchTime;
        const L = { facile: [0.75, 0.7, 0.9], normal: [1, 1, 1], difficile: [1.3, 1.35, 1.08] }[o.zdiff] || [1, 1, 1]; s.hw = { hpK: L[0], dmg: L[1], spd: L[2], n: 0, queue: [], spawnT: 0, pauseUntil: Date.now() + 10000, zid: 0 }; }
      if (s.amode === 'ranked') { o = { ...o, bots: 7 }; s.fragLimit = 20; s.matchTime = 6 * 60000; s.endsAt = Date.now() + s.matchTime; s.dmgMul = 1; for (const p of players) rankedProfile(s, p, ctx); }
      const size = teams ? Math.max(o.teamSize || 5, Math.ceil(players.length / 2)) : 0;
      let nb = 0;
      if (teams) { if (o.bots !== false) for (const t of [0, 1]) while (s.players.filter(p => p.team === t).length < size) s.players.push(newPlayer(s, { id: 'bot' + (nb), name: BOT_NAMES[nb++ % BOT_NAMES.length], color: '#94a3b8', bot: true }, t)); }
      else for (let i = 0; i < (o.bots || 0); i++) s.players.push(newPlayer(s, { id: 'bot' + i, name: BOT_NAMES[i % BOT_NAMES.length], color: ['#94a3b8', '#a8a29e', '#9ca3af'][i % 3], bot: true }, tp ? (players.length + i) % 2 : 0));
      if (s.amode === 'infect') infectStart(s);
      if (s.amode === 'ranked') rankedBots(s);
      if (teams) startRound(s, ctx); else for (const p of s.players) spawn(s, p, Date.now());
      return s;
    },
    onJoin(s, p, ctx) {
      let team = 0;
      if (s.amode === 'infect') team = 1;
      else if (!teams && teamPlay(s) && s.amode !== 'horde') team = s.players.filter(q => q.team === 0).length <= s.players.filter(q => q.team === 1).length ? 0 : 1;
      if (teams) { team = s.players.filter(q => q.team === 0).length <= s.players.filter(q => q.team === 1).length ? 0 : 1; const bot = s.players.find(q => q.bot && q.team === team); if (bot) s.players = s.players.filter(q => q !== bot); }
      const np = newPlayer(s, p, team); s.players.push(np); rankedProfile(s, np, ctx);
      if (s.amode === 'horde' && !s.hw.pauseUntil) { np.alive = false; np.respawnAt = Infinity; } // rejoindra à la prochaine vague
      else if (!teams || s.phase === 'buy') spawn(s, np, Date.now()); else { np.alive = false; np.respawnAt = Infinity; }
      ctx.emit({ type: 'info', text: `${p.name} rejoint la partie` });
    },
    onLeave(s, id, ctx) { const p = s.players.find(q => q.id === id); if (!p) return; s.players = s.players.filter(q => q.id !== id); ctx.emit({ type: 'info', text: `${p.name} est parti` }); },

    onAction(s, id, a, ctx) {
      const p = s.players.find(q => q.id === id); if (!p) return;
      const now = Date.now();
      switch (a.type) {
        case 'move': {
          if (!p.alive || !(s.phase === 'play' || s.phase === 'live' || s.phase === 'buy')) return;
          const x = +a.x, y = +a.y, z = +a.z;
          if (![x, y, z, +a.yaw, +a.pitch].every(Number.isFinite)) return;
          const dt = Math.min(1, Math.max(0.016, (now - p.lastMove) / 1000));
          const horiz = Math.hypot(x - p.x, z - p.z), vert = Math.abs(y - p.y), H = s.map.size / 2;
          const speedCap = (p.dashUntil > now - 200 ? 40 : 17);
          let ok = horiz <= speedCap * dt + 1.2 && vert <= 20 * dt + 1.5 && Math.abs(x) < H && Math.abs(z) < H && y > -1 && y < 30 && !insideBox(s, x, y, z);
          if (s.phase === 'buy' && horiz > 0.05) ok = false; // figé pendant la préparation
          if (!ok) { p.corrN++; p.lastMove = now; return; }
          Object.assign(p, { x, y, z, yaw: +a.yaw, pitch: U.clamp(+a.pitch, -1.6, 1.6), lastMove: now, crouch: !!a.c });
          return;
        }
        case 'weapon': if (WEAPONS[a.w] && a.w !== p.weapon && !forcedWeapon(s, p) && a.w !== 'claw' && (!s.eco || p.owned.includes(a.w))) { p.weapon = a.w; p.reloadUntil = 0; } return;
        case 'buy': {
          if (!s.eco || s.phase !== 'buy' || !p.alive) return;
          const k = a.item, price = PRICES[k]; if (!price) return;
          if (k === 'armor' ? p.kevlar : p.owned.includes(k)) return;
          if (p.money < price) return { error: 'Pas assez de crédits' };
          p.money -= price;
          if (k === 'armor') { p.kevlar = 1; p.armor = 100; } else { p.owned.push(k); p.weapon = k; p.ammo[k] = WEAPONS[k].mag; }
          ctx.emit({ type: 'bought', item: k }, id); return;
        }
        case 'nade': {
          if (teams || !p.alive || !(p.nadesN > 0) || s.phase !== 'play') return;
          p.nadesN--; const sp = 18, cp = Math.cos(p.pitch), fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
          s.nades.push({ id: s.nid++, x: p.x + fx, y: p.y + EYE, z: p.z + fz, vx: fx * cp * sp, vy: Math.sin(p.pitch) * sp + 4, vz: fz * cp * sp, t: 1.6, owner: p.id }); ctx.emit({ type: 'ability', id: p.id, agent: 'grenade', x: p.x, y: p.y, z: p.z }); return;
        }
        case 'reload': { const w = WEAPONS[p.weapon]; if (p.alive && !p.reloadUntil && p.ammo[p.weapon] < w.mag) p.reloadUntil = now + w.reload - 80; return; }
        case 'ping': p.ping = U.clamp(+a.rtt || 80, 0, 400); ctx.emit({ type: 'pong', c: a.c }, id); return;
        case 'agent': if (teams && AGENTS[a.agent] && (s.phase === 'buy' || !p.agent)) p.agent = a.agent; return;
        case 'ability': useAbility(s, p, ctx, now); return;
        case 'shoot': {
          if (!canFire(s, p, now)) return;
          p.lastShot = now; p.ammo[p.weapon]--; p.protectUntil = 0;
          let o = [p.x, p.y + EYE, p.z];
          if (Array.isArray(a.o) && a.o.length === 3 && a.o.every(Number.isFinite) && Math.hypot(a.o[0] - o[0], a.o[1] - o[1], a.o[2] - o[2]) < 2) o = a.o;
          shoot(s, p, o, (Array.isArray(a.dirs) ? a.dirs : []).slice(0, WEAPONS[p.weapon].pellets), ctx);
          return;
        }
      }
    },

    tick(s, dt, ctx) {
      const now = Date.now();
      if (s.over) return;
      if (!teams) {
        if (s.phase === 'play' && now >= s.endsAt) { if (s.amode === 'infect') s.forceWT = s.players.some(q => q.team === 0) ? 0 : 1; endMatch(s, ctx); }
        if (s.phase === 'end' && now >= s.restartAt) restartFfa(s, ctx);
      } else {
        if (s.phase === 'buy' && now >= s.phaseEnd) { s.phase = 'live'; s.phaseEnd = now + s.roundTime * 1000; ctx.emit({ type: 'live' }); }
        else if (s.phase === 'post' && now >= s.phaseEnd) startRound(s, ctx);
        else if (s.phase === 'live') {
          const alive = [0, 1].map(t => s.players.filter(p => p.team === t && p.alive).length);
          if (!alive[0] || !alive[1]) endRound(s, alive[0] ? 0 : alive[1] ? 1 : null, 'elimination', ctx);
          else if (now >= s.phaseEnd) endRound(s, alive[0] === alive[1] ? null : alive[0] > alive[1] ? 0 : 1, 'time', ctx);
          else if (s.map.zone) {
            const z = s.map.zone, inZ = [0, 1].map(t => s.players.filter(p => p.team === t && p.alive && Math.hypot(p.x - z.x, p.z - z.z) < z.r).length);
            const c = s.capture;
            if (inZ[0] && !inZ[1]) { if (c.team !== 0) { c.team = 0; c.k = 0; } c.k += dt / s.captureTime; }
            else if (inZ[1] && !inZ[0]) { if (c.team !== 1) { c.team = 1; c.k = 0; } c.k += dt / s.captureTime; }
            else if (!inZ[0] && !inZ[1]) c.k = Math.max(0, c.k - dt / s.captureTime / 2);
            if (c.k >= 1) endRound(s, c.team, 'zone', ctx);
          }
        }
      }
      for (const p of s.players) {
        if (!p.alive) { if (!teams && s.phase === 'play' && now >= p.respawnAt) spawn(s, p, now); continue; }
        if (p.bot) botThink(s, p, dt, now, ctx);
        p.hist.push({ t: now, x: p.x, y: p.y, z: p.z });
        while (p.hist.length && p.hist[0].t < now - 1000) p.hist.shift();
        if (p.reloadUntil && now >= p.reloadUntil) { p.ammo[p.weapon] = WEAPONS[p.weapon].mag; p.reloadUntil = 0; }
        if (p.y < -5) kill(s, p, null, 'fall', false, ctx);
        for (const pk of s.pickups) {
          if (!pk.active || Math.hypot(p.x - pk.x, p.z - pk.z) > 1.4 || Math.abs(p.y - pk.y) > 2) continue;
          if (pk.type === 'health' && p.hp < 100) p.hp = Math.min(100, p.hp + 50);
          else if (pk.type === 'armor' && p.armor < 100) p.armor = Math.min(100, p.armor + 50);
          else if (pk.type === 'quad') { p.quadUntil = now + 15000; ctx.emit({ type: 'info', text: `💥 ${p.name} a pris les DÉGÂTS ×3 !` }); }
          else if (pk.type === 'mega') { p.hp = 150; p.armor = 100; }
          else continue;
          pk.active = false; pk.respawnAt = now + (pk.type === 'quad' || pk.type === 'mega' ? 45000 : 20000);
          ctx.emit({ type: 'pickup', id: pk.id, kind: pk.type }, p.id);
        }
      }
      for (const pk of s.pickups) if (!pk.active && now >= pk.respawnAt) pk.active = true;
      if (!teams) modesTick(s, dt, ctx, now);
      // grenades
      for (const n of s.nades) {
        n.vy -= 22 * dt; n.x += n.vx * dt; n.y += n.vy * dt; n.z += n.vz * dt; n.t -= dt;
        if (n.y < 0.15) { n.y = 0.15; n.vy *= -0.4; n.vx *= 0.7; n.vz *= 0.7; }
        if (insideBox(s, n.x, n.y - 0.5, n.z)) { n.x -= n.vx * dt; n.z -= n.vz * dt; n.vx *= -0.5; n.vz *= -0.5; }
        if (n.t <= 0) {
          n.done = true; ctx.emit({ type: 'boom', x: n.x, y: n.y, z: n.z });
          const owner = s.players.find(q => q.id === n.owner);
          for (const q of s.players) { const d = Math.hypot(q.x - n.x, q.y + 1 - n.y, q.z - n.z); if (q.alive && d < 6 && !(teamPlay(s) && owner && q !== owner && q.team === owner.team) && los(s, [n.x, n.y + 0.3, n.z], [q.x, q.y + 1, q.z])) damage(s, q, owner, Math.round(95 * (1 - d / 6)), 'grenade', false, ctx); }
        }
      }
      s.nades = s.nades.filter(n => !n.done);
      s.walls = s.walls.filter(w => w.until > now);
    },

    results(s) {
      const key = teams ? (s.over ? 'over' : null) : (s.phase === 'end' ? 'm' + s.matchNo : null);
      if (!key) return null;
      const players = teams || teamPlay(s) ? s.players.map(p => ({ id: p.id, place: p.team === s.winnerTeam ? 1 : 2, win: p.team === s.winnerTeam, score: `${p.kills}/${p.deaths}` }))
        : U.rank(s.players.map(p => ({ id: p.id, score: p.kills, win: p.id === s.winner })));
      return { key, players, records: s.players.map(p => ({ id: p.id, key: (cfg.id) + ':kills', value: p.kills })) };
    },
    view(s, id) {
      const me = s.players.find(p => p.id === id), now = Date.now();
      const left = teams ? Math.max(0, (s.phaseEnd || 0) - now) : Math.max(0, (s.phase === 'play' ? s.endsAt : s.restartAt) - now);
      return {
        amode: s.amode, amodeName: AMODES[s.amode], flags: s.flags?.map(f => ({ team: f.team, x: U.r2(f.x), z: U.r2(f.z), hx: f.hx, hz: f.hz, home: f.home, carrier: f.carrier })), hill: s.hill && { x: s.hill.x, z: s.hill.z, r: s.hill.r, owner: s.hill.owner }, capLimit: s.capLimit, hillLimit: s.hillLimit, mvp: s.mvp, gungame: s.amode === 'gungame' ? GUNGAME : null,
        drones: (s.drones || []).map(d => [d.id, U.r2(d.x), U.r2(d.y), U.r2(d.z)]), orbitals: (s.orbitals || []).map(o => [U.r2(o.x), U.r2(o.z), Math.max(0, o.at - now)]),
        mode: cfg.mode, phase: s.phase, left, fragLimit: s.fragLimit, winner: s.winner, score: s.score, round: s.round, toWin: s.toWin, over: s.over, winnerTeam: s.winnerTeam,
        capture: s.capture, lastRound: s.lastRound,
        players: s.players.map(p => ({ id: p.id, name: p.name, color: p.color, team: p.team, bot: p.bot, skin: p.skin, alive: p.alive, kills: p.kills, deaths: p.deaths, ping: p.bot ? 0 : p.ping, weapon: p.weapon, agent: p.agent, quad: p.quadUntil > Date.now(), hp: teams && me && p.team === me.team ? p.hp : undefined,
          revealed: (teams && me && p.team !== me.team && s.reveal[p.team] > now) || (!teams && me && p !== me && me.radarUntil > now && !(teamPlay(s) && p.team === me.team)),
          gg: p.gg || 0, hill: p.hill || 0, caps: p.caps || 0, flag: p.flag ?? null, streak: p.streak, acc: p.shots ? Math.round((p.hits || 0) / p.shots * 100) : 0, heads: p.heads || 0, dmg: Math.round(p.dmgDone || 0),
          x: U.r2(p.x), y: U.r2(p.y), z: U.r2(p.z), yaw: U.r2(p.yaw), pitch: U.r2(p.pitch), crouch: p.crouch ? 1 : 0, zt: p.zt || undefined, zs: p.zt ? ZT[p.zt].sc : undefined, zhp: p.zt === 'boss' || p.zt === 'brute' ? p.hp : undefined })),
        pickups: s.pickups.filter(pk => pk.active).map(pk => pk.id),
        walls: s.walls.map(w => ({ id: w.id, x: w.x, z: w.z, w: w.w, h: w.h, d: w.d, team: w.team })),
        nades: s.nades.map(n => [n.id, U.r2(n.x), U.r2(n.y), U.r2(n.z)]),
        me: me && { nades: me.nadesN ?? 0, radar: me.radarUntil > now, weapon: me.weapon, hp: me.hp, armor: me.armor, ammo: me.ammo, reloading: !!me.reloadUntil, spawnN: me.spawnN, corrN: me.corrN, team: me.team, agent: me.agent,
          x: me.x, y: me.y, z: me.z, yaw: me.yaw, killer: me.killer, respawnIn: me.alive ? 0 : Math.max(0, Math.min(99999, me.respawnAt - now)), protected: now < me.protectUntil,
          ranked: s.amode === 'ranked' ? rankView(s, me) : null, abilityIn: Math.max(0, me.abilityAt - now), dash: me.dashUntil > now, money: s.eco ? me.money : null, owned: s.eco ? me.owned : null, kevlar: me.kevlar },
        horde: s.hw && { n: s.hw.n, left: s.hw.queue.length + s.players.filter(p => p.zt).length, total: s.hw.total || 0, pauseIn: s.hw.pauseUntil ? Math.max(0, s.hw.pauseUntil - now) : 0, best: s.hw.best || 0 },
        eco: !!s.eco, survivors: s.amode === 'infect' ? s.players.filter(q => q.team === 0).length : null,
      };
    },
    staticData(s) { return { prices: PRICES, map: s.map, weapons: WEAPONS, agents: AGENTS, eye: EYE, radius: RADIUS, height: HEIGHT, mode: cfg.mode, theme: s.map.theme || cfg.theme || 'neon' }; },
  };
};
module.exports.WEAPONS = WEAPONS;
module.exports.AGENTS = AGENTS;

// ---------------- Bonus d'administration (Arène, Tactical : en partie uniquement) ----------------
const FPS_ADMIN = {
  takeFields: [{ k: 'money', label: '💵 Crédits', type: 'num' }, { k: 'weapons', label: '🔫 Ne garder que le pistolet', type: 'bool' }, { k: 'hp', label: '❤️ Points de vie retirés', type: 'num' }],
  take(p, v) { const out = [], m = Math.max(0, +v.money || 0), hp = Math.max(0, +v.hp || 0); if (m) { p.money = Math.max(0, (p.money || 0) - m); out.push(`−${m} crédits`); } if (v.weapons) { p.owned = ['pistol']; p.weapon = 'pistol'; out.push('armes retirées'); } if (hp) { p.hp = Math.max(1, p.hp - hp); out.push(`−${hp} PV`); } return out; },
  fields: [{ k: 'money', label: '💵 Crédits (mode économie)', type: 'num' }, { k: 'weapons', label: '🔫 Toutes les armes achetées (mode économie)', type: 'bool' }, { k: 'heal', label: '❤️ Soin complet + gilet', type: 'bool' }, { k: 'ammo', label: '🔄 Munitions pleines', type: 'bool' }],
  live: (s, id) => s.players?.find(p => p.id === id) || null,
  apply(p, v) {
    const out = [], n = Math.max(0, Math.floor(+v.money || 0));
    if (n) { p.money = (p.money || 0) + n; out.push(`+${n} crédits`); }
    if (v.weapons) { p.owned = Object.keys(WEAPONS); p.ammo = Object.fromEntries(Object.entries(WEAPONS).map(([k, w]) => [k, w.mag])); out.push('toutes les armes'); }
    if (v.heal) { p.hp = 100; p.armor = 100; p.kevlar = 1; out.push('soin + gilet'); }
    if (v.ammo) { p.ammo = Object.fromEntries(Object.entries(WEAPONS).map(([k, w]) => [k, w.mag])); out.push('munitions'); }
    return out;
  },
};
