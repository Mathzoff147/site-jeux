// =====================================================================
//  TOWER DEFENSE — règles (serveur)
//  Coopération : placez et améliorez des tours pour empêcher les vagues
//  d'ennemis d'atteindre la sortie. 8 tours × 3 niveaux, 8 ennemis, boss.
// =====================================================================
const U = require('./lib/util');
const C = 56, COLS = 22, ROWS = 13, W = COLS * C, H = ROWS * C, TICK = 20;

const MAPS = {
  serpent: { name: 'Serpent', theme: 'prairie', pts: [[-1, 2], [17, 2], [17, 6], [3, 6], [3, 10], [22, 10]] },
  spirale: { name: 'Spirale', theme: 'desert', pts: [[-1, 1], [20, 1], [20, 11], [2, 11], [2, 4], [16, 4], [16, 8], [7, 8]] },
  double:  { name: 'Croisement', theme: 'neige', pts: [[10, -1], [10, 3], [3, 3], [3, 9], [18, 9], [18, 3], [13, 3], [13, 13]] },
  zigzag:  { name: 'Zigzag', theme: 'marais', pts: [[-1, 6], [4, 6], [4, 1], [9, 1], [9, 11], [14, 11], [14, 1], [19, 1], [19, 6], [22, 6]] },
  labyrinthe: { name: 'Labyrinthe', theme: 'cimetiere', pts: [[-1, 1], [5, 1], [5, 11], [9, 11], [9, 1], [13, 1], [13, 11], [17, 11], [17, 1], [22, 1]] },
  boucle:  { name: 'Grande boucle', theme: 'prairie', pts: [[-1, 11], [19, 11], [19, 2], [4, 2], [4, 8], [15, 8], [15, 5], [22, 5]] },
  eclair:  { name: 'Éclair', theme: 'volcan', pts: [[-1, 3], [6, 3], [6, 9], [11, 9], [11, 3], [16, 3], [16, 9], [22, 9]] },
  escalier: { name: 'Escalier', theme: 'neige', pts: [[-1, 1], [4, 1], [4, 4], [8, 4], [8, 7], [12, 7], [12, 10], [16, 10], [16, 5], [20, 5], [20, 13]] },
  cheval:  { name: 'Fer à cheval', theme: 'desert', pts: [[2, -1], [2, 10], [19, 10], [19, 2], [9, 2], [9, 6], [13, 6], [13, 13]] },
  oasis:   { name: 'Oasis', theme: 'desert', pts: [[-1, 6], [3, 6], [3, 2], [8, 2], [8, 10], [13, 10], [13, 2], [18, 2], [18, 10], [22, 10]] },
  crypte:  { name: 'Crypte', theme: 'cimetiere', pts: [[11, -1], [11, 2], [2, 2], [2, 10], [7, 10], [7, 5], [15, 5], [15, 10], [20, 10], [20, 2], [22, 2]] },
  sprint:  { name: 'Ligne droite (difficile)', theme: 'volcan', pts: [[-1, 6], [22, 6]] },
};
// dmg, rate (s), range (px), cost, upgrades multiplient
const TOWERS = {
  canon:   { name: 'Canon', icon: '💣', cost: 100, dmg: 22, rate: 0.9, range: 150, color: '#64748b', desc: 'Polyvalent' },
  mitrail: { name: 'Mitrailleuse', icon: '🔫', cost: 160, dmg: 7, rate: 0.12, range: 130, color: '#ca8a04', desc: 'Tire très vite' },
  mortier: { name: 'Mortier', icon: '💥', cost: 260, dmg: 45, rate: 2.0, range: 230, splash: 70, color: '#7c2d12', desc: 'Dégâts de zone' },
  givre:   { name: 'Givre', icon: '❄️', cost: 180, dmg: 4, rate: 0.6, range: 120, slow: 0.45, aura: true, color: '#0ea5e9', desc: 'Ralentit tous les ennemis proches' },
  sniper:  { name: 'Sniper', icon: '🎯', cost: 300, dmg: 120, rate: 2.2, range: 380, color: '#166534', desc: 'Très longue portée, vise les plus forts' },
  tesla:   { name: 'Tesla', icon: '⚡', cost: 380, dmg: 30, rate: 1.1, range: 150, chain: 4, color: '#7c3aed', desc: 'Éclair qui rebondit' },
  laser:   { name: 'Laser', icon: '🔆', cost: 520, dmg: 90, rate: 0.1, range: 170, beam: true, color: '#dc2626', desc: 'Rayon continu, perce les blindés' },
  banque:  { name: 'Banque', icon: '🏦', cost: 250, income: 40, range: 0, color: '#eab308', desc: '+40 $ à chaque vague (par niveau)' },
  flamme:  { name: 'Lance-flammes', icon: '🔥', cost: 230, dmg: 5, rate: 0.12, range: 105, burn: 1, color: '#ea580c', desc: 'Cône de feu, brûle (pas les volants)' },
  missile: { name: 'Lance-missiles', icon: '🚀', cost: 480, dmg: 150, rate: 2.6, range: 320, splash: 95, air: true, color: '#475569', desc: 'Missiles longue portée, touche aussi les volants' },
  totem:   { name: 'Totem de puissance', icon: '🗿', cost: 350, range: 125, boost: 0.25, color: '#b45309', desc: '+25 % de dégâts aux tours voisines (par niveau)' },
};
const ENEMIES = {
  soldat:   { hp: 60, speed: 60, reward: 6, r: 12, color: '#ef4444' },
  rapide:   { hp: 35, speed: 120, reward: 6, r: 10, color: '#f59e0b' },
  tank:     { hp: 380, speed: 36, reward: 22, r: 18, armor: 0.4, color: '#525252' },
  regen:    { hp: 160, speed: 55, reward: 14, r: 14, regen: 12, color: '#22c55e' },
  bouclier: { hp: 140, speed: 50, reward: 16, r: 14, shield: 120, color: '#3b82f6' },
  essaim:   { hp: 120, speed: 58, reward: 10, r: 15, split: 4, color: '#a855f7' },
  mini:     { hp: 30, speed: 95, reward: 2, r: 8, color: '#c084fc' },
  furtif:   { hp: 90, speed: 85, reward: 14, r: 12, stealth: true, color: '#0f172a' },
  volant:   { hp: 80, speed: 78, reward: 13, r: 12, flying: true, color: '#38bdf8' },
  soigneur: { hp: 170, speed: 48, reward: 18, r: 14, healer: true, color: '#10b981' },
  geant:    { hp: 1500, speed: 32, reward: 90, r: 22, armor: 0.25, mini: true, color: '#78350f' },
  boss:     { hp: 5000, speed: 30, reward: 400, r: 28, armor: 0.3, boss: true, name: 'Titan', color: '#991b1b' },
  dragon:   { hp: 4200, speed: 52, reward: 450, r: 28, boss: true, flying: true, name: 'Dragon', color: '#b91c1c' },
  necro:    { hp: 4500, speed: 32, reward: 450, r: 26, boss: true, summon: true, name: 'Nécromancien', color: '#581c87' },
  colosse:  { hp: 7500, speed: 24, reward: 550, r: 32, armor: 0.55, boss: true, name: 'Colosse', color: '#3f3f46' },
};
const DIFF = { facile: 0.75, normal: 1, difficile: 1.35, extreme: 1.8 };

function buildPath(m) {
  const pts = MAPS[m].pts.map(([x, y]) => ({ x: x * C + C / 2, y: y * C + C / 2 }));
  const cells = new Set();
  const P = MAPS[m].pts;
  for (let i = 0; i < P.length - 1; i++) {
    let [x, y] = P[i]; const [x2, y2] = P[i + 1];
    while (x !== x2 || y !== y2) { cells.add(`${x},${y}`); x += Math.sign(x2 - x); y += Math.sign(y2 - y); }
    cells.add(`${x2},${y2}`);
  }
  let len = 0; const segs = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = U.dist(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y); segs.push({ a: pts[i], b: pts[i + 1], l, s: len }); len += l; }
  return { pts, cells, segs, len };
}
function posAt(path, d) {
  for (const sg of path.segs) if (d <= sg.s + sg.l) { const f = (d - sg.s) / sg.l; return { x: U.lerp(sg.a.x, sg.b.x, f), y: U.lerp(sg.a.y, sg.b.y, f) }; }
  return path.pts[path.pts.length - 1];
}
const stat = (t, k) => { const T = TOWERS[t.type], L = t.level; if (k === 'dmg') return T.dmg * [1, 1.7, 2.8][L - 1] * (1 + (t.boost || 0)); if (k === 'boost') return T.boost * L; if (k === 'range') return T.range * [1, 1.15, 1.3][L - 1]; if (k === 'rate') return T.rate * [1, 0.85, 0.7][L - 1]; if (k === 'slow') return Math.min(0.7, (T.slow || 0) + (L - 1) * 0.1); if (k === 'chain') return (T.chain || 0) + (L - 1) * 2; if (k === 'income') return T.income * L; return T[k]; };
const upCost = t => Math.round(TOWERS[t.type].cost * [0.8, 1.4][t.level - 1]);

function waveList(s) {
  const n = s.wave, out = [];
  const count = Math.round((6 + n * 2.2) * Math.sqrt(s.players.length));
  for (let i = 0; i < count; i++) {
    let t = 'soldat'; const r = Math.random();
    if (n >= 2 && r < 0.3) t = 'rapide';
    if (n >= 4 && r > 0.8) t = 'tank';
    if (n >= 6 && r > 0.7 && r <= 0.8) t = 'regen';
    if (n >= 8 && r > 0.6 && r <= 0.7) t = 'bouclier';
    if (n >= 7 && r > 0.52 && r <= 0.6) t = 'essaim';
    if (n >= 11 && r > 0.45 && r <= 0.52) t = 'furtif';
    if (n >= 9 && r > 0.38 && r <= 0.45) t = 'volant';
    if (n >= 13 && r > 0.33 && r <= 0.38) t = 'soigneur';
    out.push({ t, at: i * Math.max(0.35, 1.1 - n * 0.03) });
  }
  if (n % 10 === 0) out.push({ t: ['boss', 'dragon', 'necro', 'colosse'][(n / 10 - 1) % 4], at: out.length * 0.5 + 2 });
  else if (n % 5 === 0) out.push({ t: 'geant', at: out.length * 0.5 + 1 });
  return out;
}
function spawn(s, type, dist = 0) {
  const E = ENEMIES[type], hp = Math.round(E.hp * Math.pow(1.12, s.wave - 1) * s.diff * (E.boss ? s.players.length : 1));
  s.enemies.push({ id: s.nid++, type, d: dist, hp, maxHp: hp, shield: E.shield ? E.shield * (1 + s.wave * 0.1) : 0, slow: 0, speed: E.speed * (1 + Math.min(0.6, s.wave * 0.012)), x: 0, y: 0 });
}
// ---------------- Héros (un par joueur) ----------------
const newHero = (s, p) => { const end = s.path.pts[s.path.pts.length - 1]; return { owner: p.id, color: p.color, name: p.name, x: U.clamp(end.x - 60, 20, W - 20), y: U.clamp(end.y - 60, 20, H - 20), tx: null, ty: null, lvl: 1, xp: 0, cd: 0, abT: 0, a: 0 }; };
const heroNext = h => 60 + h.lvl * 70;
function heroTick(s, dt, ctx) {
  if (!s.heroesOn) return;
  for (const h of s.heroes) {
    h.abT -= dt; h.cd -= dt;
    if (h.tx != null) { const d = U.dist(h.x, h.y, h.tx, h.ty); if (d < 4) h.tx = null; else { const st = Math.min(d, 150 * dt); h.x += (h.tx - h.x) / d * st; h.y += (h.ty - h.y) / d * st; h.a = Math.atan2(h.ty - h.y, h.tx - h.x); } }
    const R = 150 + h.lvl * 6;
    const e = s.enemies.filter(e => e.hp > 0 && !ENEMIES[e.type].stealth && U.dist(h.x, h.y, e.x, e.y) < R).sort((a, b) => b.d - a.d)[0];
    if (e && h.cd <= 0) { h.cd = 0.45; h.a = Math.atan2(e.y - h.y, e.x - h.x); const dmg = 16 * (1 + 0.3 * (h.lvl - 1)); const before = e.hp; hit(s, e, dmg, { owner: h.owner, dmgDone: 0, kills: 0 }, ctx); if (before > 0 && e.hp <= 0) heroXp(s, h, ENEMIES[e.type].reward * 2, ctx); ctx.emit({ type: 'heroShot', x: Math.round(h.x), y: Math.round(h.y), x2: Math.round(e.x), y2: Math.round(e.y) }); }
  }
}
function heroXp(s, h, n, ctx) { h.xp += n; while (h.lvl < 10 && h.xp >= heroNext(h)) { h.xp -= heroNext(h); h.lvl++; ctx.emit({ type: 'heroLvl', name: h.name, lvl: h.lvl, x: Math.round(h.x), y: Math.round(h.y) }); } }
function reward(s, ownerId, amount) {
  if (s.shared) { const each = Math.ceil(amount / s.players.length); for (const p of s.players) p.money += each; }
  else { const p = s.players.find(q => q.id === ownerId) || s.players[0]; if (p) p.money += amount; }
}
function hit(s, e, dmg, tower, ctx, pierce) {
  if (e.hp <= 0) return;
  const E = ENEMIES[e.type];
  if (e.shield > 0) { const a = Math.min(e.shield, dmg); e.shield -= a; dmg -= a; }
  if (E.armor && !pierce) dmg *= 1 - E.armor;
  e.hp -= dmg;
  if (tower) tower.dmgDone += dmg;
  if (e.hp <= 0) {
    if (tower) tower.kills++;
    reward(s, tower?.owner, Math.round(E.reward * (1 + s.wave * 0.03)));
    ctx.emit({ type: 'die', x: Math.round(e.x), y: Math.round(e.y), t: e.type });
    if (E.split) for (let k = 0; k < E.split; k++) spawn(s, 'mini', Math.max(0, e.d - k * 12));
  }
}

module.exports = {
  id: 'towers',
  name: 'Tower Defense',
  description: 'En équipe, construisez et améliorez des tours pour stopper les vagues d’ennemis.',
  category: 'Stratégie', icon: '🏰', color: '#0d9488', order: 15, joinInProgress: true,
  tags: ['🤝 Coopération', '🧠 Stratégie'],
  rules: `<ul><li>Choisissez une tour en bas puis cliquez sur une case libre (pas sur le chemin) pour la construire.</li>
    <li>Cliquez sur une tour pour l’<b>améliorer</b> (3 niveaux) ou la <b>vendre</b>.</li>
    <li>Chaque ennemi éliminé rapporte de l’argent. S’il atteint la sortie, l’équipe perd des vies.</li>
    <li><b>Votre héros</b> : <b>clic droit</b> pour le déplacer, il attaque seul et monte jusqu’au niveau 10 · <kbd>H</kbd> onde de choc (étourdit les ennemis proches).</li>
    <li>Attention : les ennemis <b>furtifs</b> ne sont vus que par le Sniper, la Tesla, le Laser et les missiles ! Les <b>volants</b> échappent au mortier et au lance-flammes.</li>
    <li>11 tours (dont le Lance-flammes, le Lance-missiles et le Totem qui renforce ses voisines), 12 ennemis, 4 boss différents et 7 cartes.</li></ul>`,
  settings: [
    { key: 'map', label: 'Carte', type: 'select', default: 'serpent', options: Object.entries(MAPS).map(([v, m]) => ({ v, l: m.name })) },
    { key: 'difficulty', label: 'Difficulté', type: 'select', default: 'normal', options: [{ v: 'facile', l: 'Facile' }, { v: 'normal', l: 'Normal' }, { v: 'difficile', l: 'Difficile' }, { v: 'extreme', l: 'Extrême' }] },
    { key: 'lives', label: 'Vies', type: 'select', default: 20, options: [{ v: 1, l: '1' }, { v: 10, l: '10' }, { v: 20, l: '20' }, { v: 50, l: '50' }] },
    { key: 'money', label: 'Argent de départ (par joueur)', type: 'select', default: 400, options: [{ v: 250, l: '250 $' }, { v: 400, l: '400 $' }, { v: 800, l: '800 $' }, { v: 2000, l: '2 000 $' }] },
    { key: 'waves', label: 'Vagues pour gagner', type: 'select', default: 30, options: [{ v: 20, l: '20' }, { v: 30, l: '30' }, { v: 50, l: '50' }, { v: 0, l: 'Infini' }] },
    { key: 'heroes', label: 'Héros', type: 'toggle', default: true, help: 'Chaque joueur dirige un héros (clic droit) qui attaque et gagne des niveaux.' },
    { key: 'shared', label: 'Argent partagé', type: 'toggle', default: false, help: 'Les gains sont répartis entre tous les joueurs.' },
  ],
  minPlayers: 1, maxPlayers: 6, tickRate: TICK,

  create(players, ctx, o) {
    const map = MAPS[o.map] ? o.map : 'serpent';
    const st = {
      map, path: buildPath(map), towers: [], enemies: [], shots: [], nid: 1,
      players: players.map(p => ({ ...p, money: o.money || 400, cur: null })),
      lives: o.lives || 20, maxLives: o.lives || 20, wave: 0, goal: o.waves ?? 30, diff: DIFF[o.difficulty] || 1, difficulty: o.difficulty || 'normal', shared: !!o.shared,
      phase: 'build', timer: 25, queue: [], qt: 0, speed: 1, over: false, win: false, startMoney: o.money || 400, heroesOn: o.heroes !== false, heroes: [],
    };
    st.heroes = st.players.map(p => newHero(st, p));
    return st;
  },
  onJoin(s, p) { s.players.push({ ...p, money: s.startMoney + s.wave * 40, cur: null }); s.heroes.push(newHero(s, p)); },
  onLeave(s, id) { s.heroes = s.heroes.filter(h => h.owner !== id); const p = s.players.find(q => q.id === id); s.players = s.players.filter(q => q.id !== id); const heir = s.players[0]; for (const t of s.towers) if (t.owner === id && heir) t.owner = heir.id; },

  onAction(s, id, a, ctx) {
    const p = s.players.find(q => q.id === id); if (!p || s.over) return;
    switch (a.type) {
      case 'build': {
        const T = TOWERS[a.tower], cx = a.cx | 0, cy = a.cy | 0;
        if (!T || cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return;
        if (s.path.cells.has(`${cx},${cy}`) || s.towers.some(t => t.cx === cx && t.cy === cy)) return { error: 'Case occupée' };
        if (p.money < T.cost) return { error: "Pas assez d'argent" };
        p.money -= T.cost;
        s.towers.push({ id: s.nid++, type: a.tower, cx, cy, x: cx * C + C / 2, y: cy * C + C / 2, level: 1, cd: 0, a: 0, owner: id, color: p.color, spent: T.cost, kills: 0, dmgDone: 0, target: 'first' });
        ctx.emit({ type: 'built', x: cx * C + C / 2, y: cy * C + C / 2 });
        return;
      }
      case 'upgrade': {
        const t = s.towers.find(x => x.id === a.id); if (!t || t.level >= 3) return;
        const c = upCost(t); if (p.money < c) return { error: "Pas assez d'argent" };
        p.money -= c; t.level++; t.spent += c; ctx.emit({ type: 'upgraded', x: t.x, y: t.y }); return;
      }
      case 'sell': {
        const i = s.towers.findIndex(x => x.id === a.id); if (i < 0) return;
        p.money += Math.round(s.towers[i].spent * 0.7); s.towers.splice(i, 1); ctx.emit({ type: 'sold' }); return;
      }
      case 'target': { const t = s.towers.find(x => x.id === a.id); if (t && ['first', 'last', 'strong', 'close'].includes(a.mode)) t.target = a.mode; return; }
      case 'go': if (s.phase === 'build') s.timer = 0; return;
      case 'hero': { const h = s.heroes.find(h => h.owner === id); if (h) { h.tx = U.clamp(+a.x || 0, 15, W - 15); h.ty = U.clamp(+a.y || 0, 15, H - 15); } return; }
      case 'heroAb': { const h = s.heroes.find(h => h.owner === id); if (!h || h.abT > 0) return; h.abT = 20; for (const e of s.enemies) if (e.hp > 0 && U.dist(h.x, h.y, e.x, e.y) < 170) { const before = e.hp; hit(s, e, 60 * h.lvl, { owner: id, dmgDone: 0, kills: 0 }, ctx, true); e.stunT = 1.5; if (before > 0 && e.hp <= 0) heroXp(s, h, ENEMIES[e.type].reward * 2, ctx); } ctx.emit({ type: 'heroWave', x: Math.round(h.x), y: Math.round(h.y) }); return; }
      case 'speed': s.speed = s.speed === 1 ? 2 : s.speed === 2 ? 3 : 1; return;
      case 'cur': p.cur = [U.clamp(+a.x || 0, 0, W), U.clamp(+a.y || 0, 0, H)]; return;
      case 'give': { const q = s.players.find(x => x.id === a.to); const n = Math.min(p.money, Math.max(0, a.n | 0)); if (q && q !== p && n) { p.money -= n; q.money += n; ctx.emit({ type: 'gift', from: p.name, n }, q.id); } return; }
    }
  },

  tick(s, rdt, ctx) {
    if (s.over) return;
    const dt = rdt * s.speed;
    if (s.phase === 'build') {
      s.timer -= rdt;
      if (s.timer <= 0) { s.wave++; s.phase = 'wave'; s.queue = waveList(s); s.qt = 0; ctx.emit({ type: 'wave', n: s.wave, boss: s.wave % 10 === 0 ? ENEMIES[['boss', 'dragon', 'necro', 'colosse'][(s.wave / 10 - 1) % 4]].name : s.wave % 5 === 0 ? 'Géant' : null }); }
    } else {
      s.qt += dt;
      while (s.queue.length && s.queue[0].at <= s.qt) spawn(s, s.queue.shift().t);
      if (!s.queue.length && !s.enemies.length) {
        const bonus = 60 + s.wave * 8;
        for (const p of s.players) p.money += bonus;
        for (const t of s.towers) if (t.type === 'banque') reward(s, t.owner, stat(t, 'income'));
        ctx.emit({ type: 'waveDone', n: s.wave, bonus });
        if (s.goal && s.wave >= s.goal) { s.over = true; s.win = true; return; }
        s.phase = 'build'; s.timer = 15;
      }
    }
    // ennemis
    for (const e of s.enemies) {
      const E = ENEMIES[e.type];
      let slow = 0;
      for (const t of s.towers) if (TOWERS[t.type].aura && U.dist(t.x, t.y, e.x, e.y) < stat(t, 'range')) slow = Math.max(slow, stat(t, 'slow'));
      e.slowed = slow > 0;
      if (e.stunT > 0) { e.stunT -= dt; } else e.d += e.speed * (1 - slow) * dt;
      if (e.burn > 0) { e.burn -= dt; hit(s, e, e.burnDps * dt, s.towers.find(t => t.id === e.burnBy), ctx); if (e.hp <= 0) continue; }
      if (E.healer) { e.healT = (e.healT || 0) - dt; if (e.healT <= 0) { e.healT = 1.5; for (const o of s.enemies) if (o !== e && o.hp > 0 && U.dist(o.x, o.y, e.x, e.y) < 110) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.05); ctx.emit({ type: 'heal', x: Math.round(e.x), y: Math.round(e.y) }); } }
      if (E.summon) { e.sumT = (e.sumT || 4) - dt; if (e.sumT <= 0) { e.sumT = 6; for (let k = 0; k < 5; k++) spawn(s, 'mini', Math.max(0, e.d - k * 14)); ctx.emit({ type: 'summon', x: Math.round(e.x), y: Math.round(e.y) }); } }
      if (E.regen && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + E.regen * Math.pow(1.1, s.wave / 3) * dt);
      const p = posAt(s.path, e.d); e.x = p.x; e.y = p.y;
      if (e.d >= s.path.len) { e.hp = 0; e.leaked = true; s.lives -= E.boss ? 10 : E.mini ? 5 : e.type === 'tank' ? 3 : 1; ctx.emit({ type: 'leak' }); }
    }
    if (s.lives <= 0) { s.lives = 0; s.over = true; s.win = false; return; }
    heroTick(s, dt, ctx);
    // tours
    const visible = (t, e) => (!ENEMIES[e.type].stealth || ['sniper', 'tesla', 'laser', 'missile'].includes(t.type)) && (!ENEMIES[e.type].flying || !['mortier', 'flamme'].includes(t.type));
    for (const t of s.towers) { t.boost = 0; for (const o of s.towers) if (o.type === 'totem' && o !== t && U.dist(o.x, o.y, t.x, t.y) < stat(o, 'range')) t.boost = Math.max(t.boost, stat(o, 'boost')); }
    for (const t of s.towers) {
      const T = TOWERS[t.type]; if (T.income || T.boost) continue;
      t.cd -= dt;
      const R = stat(t, 'range');
      const inRange = s.enemies.filter(e => e.hp > 0 && visible(t, e) && U.dist(t.x, t.y, e.x, e.y) < R);
      if (T.aura) { if (t.cd <= 0 && inRange.length) { t.cd = stat(t, 'rate'); for (const e of inRange) hit(s, e, stat(t, 'dmg'), t, ctx); ctx.emit({ type: 'frost', x: t.x, y: t.y, r: R }); } continue; }
      if (!inRange.length) { t.beam = null; continue; }
      const mode = t.type === 'sniper' && t.target === 'first' ? 'strong' : t.target;
      const e = inRange.sort((a, b) => mode === 'last' ? a.d - b.d : mode === 'strong' ? b.hp - a.hp : mode === 'close' ? U.dist(t.x, t.y, a.x, a.y) - U.dist(t.x, t.y, b.x, b.y) : b.d - a.d)[0];
      t.a = Math.atan2(e.y - t.y, e.x - t.x);
      if (T.beam) { t.beam = e.id; hit(s, e, stat(t, 'dmg') * dt, t, ctx, true); continue; }
      if (T.burn) { if (t.cd > 0) continue; t.cd = stat(t, 'rate'); for (const x of inRange) if (Math.abs(U.angDiff(t.a, Math.atan2(x.y - t.y, x.x - t.x))) < 0.55) { hit(s, x, stat(t, 'dmg'), t, ctx); x.burn = 2.5; x.burnDps = stat(t, 'dmg') * 2.5; x.burnBy = t.id; } ctx.emit({ type: 'flame', x: t.x, y: t.y, a: U.r2(t.a), r: Math.round(stat(t, 'range')) }); continue; }
      if (t.cd > 0) continue;
      t.cd = stat(t, 'rate');
      if (T.chain) {
        const chain = [e]; let cur = e;
        for (let k = 1; k < stat(t, 'chain'); k++) { const nx = s.enemies.filter(x => x.hp > 0 && !chain.includes(x) && U.dist(cur.x, cur.y, x.x, x.y) < 110).sort((a, b) => U.dist(cur.x, cur.y, a.x, a.y) - U.dist(cur.x, cur.y, b.x, b.y))[0]; if (!nx) break; chain.push(nx); cur = nx; }
        chain.forEach((x, i) => hit(s, x, stat(t, 'dmg') * Math.pow(0.85, i), t, ctx, true));
        ctx.emit({ type: 'zap', pts: [[t.x, t.y], ...chain.map(x => [Math.round(x.x), Math.round(x.y)])] });
      } else if (T.splash) {
        s.shots.push({ id: s.nid++, kind: T.air ? 'missile' : 'shell', air: !!T.air, x: t.x, y: t.y, tx: e.x, ty: e.y, t: 0, dur: T.air ? 0.5 : 0.7, dmg: stat(t, 'dmg'), r: T.splash * (1 + (t.level - 1) * 0.15), tower: t.id });
        ctx.emit({ type: 'fire', k: t.type, x: t.x, y: t.y });
      } else {
        const sp = t.type === 'sniper' ? 2500 : 700;
        s.shots.push({ id: s.nid++, kind: t.type === 'sniper' ? 'snipe' : t.type === 'mitrail' ? 'bullet' : 'ball', x: t.x, y: t.y, target: e.id, sp, dmg: stat(t, 'dmg'), tower: t.id });
        if (t.type !== 'mitrail' || Math.random() < 0.25) ctx.emit({ type: 'fire', k: t.type, x: t.x, y: t.y, a: U.r2(t.a) });
      }
    }
    for (const sh of s.shots) {
      const tower = s.towers.find(x => x.id === sh.tower);
      if (sh.kind === 'shell' || sh.kind === 'missile') {
        sh.t += dt;
        if (sh.t >= sh.dur) { sh.done = true; for (const e of s.enemies) if (e.hp > 0 && (!ENEMIES[e.type].stealth || sh.air) && (!ENEMIES[e.type].flying || sh.air) && U.dist(sh.tx, sh.ty, e.x, e.y) < sh.r) hit(s, e, sh.dmg, tower, ctx); ctx.emit({ type: 'boom', x: Math.round(sh.tx), y: Math.round(sh.ty), r: sh.r }); }
        continue;
      }
      const e = s.enemies.find(x => x.id === sh.target && x.hp > 0);
      if (!e) { sh.done = true; continue; }
      const d = U.dist(sh.x, sh.y, e.x, e.y), step = sh.sp * dt;
      if (d <= step + 6) { hit(s, e, sh.dmg, tower, ctx); sh.done = true; continue; }
      sh.x += (e.x - sh.x) / d * step; sh.y += (e.y - sh.y) / d * step;
    }
    s.shots = s.shots.filter(x => !x.done);
    s.enemies = s.enemies.filter(e => e.hp > 0);
  },

  results(s) {
    if (!s.over) return null;
    return { key: 'over', players: s.players.map(p => ({ id: p.id, place: 1, win: !!s.win, score: `Vague ${s.wave}` })), records: s.players.map(p => ({ id: p.id, key: 'towers:wave', value: s.win ? s.wave : s.wave - 1 })) };
  },
  view(s) {
    return {
      map: s.map, wave: s.wave, goal: s.goal, lives: s.lives, maxLives: s.maxLives, phase: s.phase, timer: Math.ceil(s.timer), speed: s.speed, over: s.over, win: s.win, shared: s.shared, difficulty: s.difficulty,
      players: s.players.map(p => ({ id: p.id, name: p.name, color: p.color, money: p.money, cur: p.cur })),
      heroes: s.heroes.map(h => ({ owner: h.owner, name: h.name, color: h.color, x: Math.round(h.x), y: Math.round(h.y), a: U.r2(h.a), lvl: h.lvl, xp: h.xp, next: heroNext(h), ab: Math.max(0, Math.ceil(h.abT)), r: 150 + h.lvl * 6 })),
      towers: s.towers.map(t => ({ id: t.id, type: t.type, cx: t.cx, cy: t.cy, x: t.x, y: t.y, level: t.level, a: U.r2(t.a), owner: t.owner, color: t.color, beam: t.beam, kills: t.kills, spent: t.spent, target: t.target, upCost: t.level < 3 ? upCost(t) : null, range: stat(t, 'range'), dmg: Math.round(stat(t, 'dmg')), boost: t.boost || 0 })),
      enemies: s.enemies.map(e => ({ id: e.id, t: e.type, x: U.r1(e.x), y: U.r1(e.y), hp: Math.round(e.hp / e.maxHp * 100), sh: e.shield > 0 ? 1 : 0, sl: e.slowed ? 1 : 0, bn: e.burn > 0 ? 1 : 0 })),
      boss: (() => { const b = s.enemies.find(e => ENEMIES[e.type].boss); return b && { name: ENEMIES[b.type].name, hp: Math.max(0, Math.round(b.hp)), max: b.maxHp }; })(),
      shots: s.shots.map(x => x.kind === 'shell' || x.kind === 'missile' ? [x.id, x.kind, Math.round(x.x + (x.tx - x.x) * x.t / x.dur), Math.round(x.y + (x.ty - x.y) * x.t / x.dur), U.r2(x.t / x.dur)] : [x.id, x.kind, Math.round(x.x), Math.round(x.y)]),
    };
  },
  staticData(s) { return { theme: MAPS[s.map].theme, C, COLS, ROWS, W, H, path: s.path.pts, cells: [...s.path.cells], towers: TOWERS, enemies: ENEMIES, maps: Object.fromEntries(Object.entries(MAPS).map(([k, m]) => [k, { name: m.name, theme: m.theme, pts: m.pts.map(([x, y]) => ({ x: x * C + C / 2, y: y * C + C / 2 })), cells: [...buildPath(k).cells] }])) }; },
};

// ---------------- Bonus d'administration (en partie uniquement) ----------------
module.exports.admin = {
  fields: [{ k: 'money', label: '💰 Or', type: 'num' }, { k: 'lives', label: '❤️ Vies de la base', type: 'num' }],
  live: (s, id) => { const p = s.players?.find(q => q.id === id); return p ? { p, s } : null; },
  apply(o, v) {
    const out = [], n = k => Math.max(0, Math.floor(+v[k] || 0));
    if (n('money')) { o.p.money += n('money'); out.push(`+${n('money')} or`); }
    if (n('lives')) { o.s.lives += n('lives'); o.s.maxLives = Math.max(o.s.maxLives || 0, o.s.lives); out.push(`+${n('lives')} vies`); }
    return out;
  },
};

module.exports.admin.takeFields = [{ k: 'money', label: '💰 Or', type: 'num' }, { k: 'lives', label: '❤️ Vies de la base', type: 'num' }];
module.exports.admin.take = function (o, v) { const out = []; const n = k => Math.max(0, +v[k] || 0), sub = (o, k, l, out) => { const x = n(k); if (!x) return; const before = o[k] || 0; o[k] = Math.max(0, before - x); out.push(`−${Math.round(before - o[k])} ${l}`); }; sub(o.p, 'money', 'or', out); sub(o.s, 'lives', 'vies', out); return out; };
module.exports._t = { spawn, MAPS };
