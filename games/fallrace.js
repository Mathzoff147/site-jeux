// =====================================================================
//  FALL RACE — règles (serveur)
//  Course d'obstacles délirante au-dessus du vide : barres tournantes,
//  portes piégées, plateformes mobiles, pousseurs, bumpers, tapis.
//  Manches éliminatoires : seuls les premiers se qualifient.
// =====================================================================
const U = require('./lib/util');
const TICK = 30, WIDTH = 1000, SEC = 760;
const BOT_NAMES = ['Gélatine', 'Bonbon', 'Patate', 'Nuage', 'Biscotte', 'Cornichon', 'Guimauve', 'Tartine', 'Radis', 'Brioche', 'Pistache', 'Noisette', 'Cookie', 'Praline', 'Sorbet', 'Fondue', 'Kiwi', 'Mangue', 'Litchi', 'Myrtille'];
const PASTEL = ['#f472b6', '#a78bfa', '#60a5fa', '#34d399', '#fbbf24', '#fb923c', '#f87171', '#2dd4bf', '#c084fc', '#facc15'];

// ---------- Génération du parcours ----------
function genCourse(nSec) {
  const C = { walls: [], voids: [], plats: [], sweepers: [], bumpers: [], pushers: [], belts: [], doors: [], checkpoints: [], slime: [], balls: [], tiles: [] };
  const types = U.shuffle(['sweep', 'doors', 'plats', 'bumpers', 'pushers', 'belts', 'sweep2', 'gaps', 'turbo', 'rollers', 'tiles', 'slalom', 'moulins', 'pont']).slice(0, nSec);
  const L = (nSec + 1) * SEC + 400;
  let y = L - 300; // départ en bas
  C.start = y; C.checkpoints.push(y + 100);
  for (const t of types) {
    const y0 = y - SEC; // la section s'étend de y0 à y
    C.checkpoints.push(y - 40);
    if (t === 'sweep' || t === 'sweep2') {
      const n = t === 'sweep' ? 2 : 3;
      for (let k = 0; k < n; k++) C.sweepers.push({ x: t === 'sweep' ? 250 + k * 500 : 170 + k * 330, y: y0 + SEC / 2 + (k % 2 ? 120 : -120), len: t === 'sweep' ? 230 : 160, w: U.rand(1, 1.8) * (k % 2 ? 1 : -1), a: U.rand(0, 6) });
      if (t === 'sweep') C.bumpers.push({ x: 500, y: y0 + SEC / 2, r: 45 });
    }
    if (t === 'doors') {
      for (const row of [y0 + 220, y0 + 540]) {
        const n = 5, w = WIDTH / n, real = new Set(U.shuffle([0, 1, 2, 3, 4]).slice(0, 3));
        for (let k = 0; k < n; k++) C.doors.push({ id: C.doors.length, x: k * w + 8, y: row, w: w - 16, h: 40, real: real.has(k), open: false });
        for (let k = 0; k <= n; k++) C.walls.push({ x: k * w - 8, y: row - 10, w: 16, h: 60 });
      }
    }
    if (t === 'plats' || t === 'gaps') {
      const rows = t === 'plats' ? [y0 + 140, y0 + 420] : [y0 + 120, y0 + 330, y0 + 540];
      rows.forEach((ry, i) => {
        const h = t === 'plats' ? 220 : 120;
        C.voids.push({ x: 0, y: ry, w: WIDTH, h });
        const n = t === 'plats' ? 3 : 2;
        for (let k = 0; k < n; k++) C.plats.push({ x0: U.rand(40, WIDTH - 220), y: ry, w: 180, h, amp: U.rand(150, 350), sp: U.rand(0.5, 1.1) * (k % 2 ? 1 : -1), ph: U.rand(0, 6), x: 0 });
      });
    }
    if (t === 'turbo') { // couloir turbo : tapis qui propulsent vers l'avant, barres au milieu
      for (let k = 0; k < 3; k++) C.belts.push({ x: k % 2 ? 560 : 140, y: y0 + 60 + k * 230, w: 300, h: 120, vy: -420, vx: 0 });
      C.sweepers.push({ x: 300, y: y0 + 290, len: 180, w: 1.6, a: 0 }, { x: 700, y: y0 + 520, len: 180, w: -1.6, a: 1 });
    }
    if (t === 'rollers') { // boules géantes qui dévalent la pente
      for (let k = 0; k < 4; k++) C.balls.push({ x: 125 + k * 250, r: 48, y0: y0 + 40, y1: y - 30, sp: U.rand(0.22, 0.4), ph: U.rand(0, 1) });
      for (let k = 0; k < 3; k++) C.bumpers.push({ x: 250 + k * 250, y: y0 + 200 + (k % 2) * 300, r: 28 });
    }
    if (t === 'tiles') { // dalles qui s'effondrent au-dessus du vide
      const vy0 = y0 + 150, rows = 4, cols = 10, tw = WIDTH / cols, th = 110;
      C.voids.push({ x: 0, y: vy0, w: WIDTH, h: rows * th });
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) C.tiles.push({ x: i * tw + 4, y: vy0 + j * th + 4, w: tw - 8, h: th - 8, st: 0, t: 0 });
    }
    if (t === 'slalom') { // chicanes : murs décalés gauche/droite, un passage à chaque rangée
      for (let k = 0; k < 4; k++) { const ry = y0 + 110 + k * 160, gap = 240, gx = k % 2 ? WIDTH - gap - 60 : 60; C.walls.push({ x: 0, y: ry, w: gx, h: 30 }, { x: gx + gap, y: ry, w: WIDTH - gx - gap, h: 30 }); (C.gates ||= []).push({ y: ry + 30, x: gx + gap / 2 }); }
    }
    if (t === 'moulins') { // moulins : quatre barres qui tournent en quinconce, flaques de slime entre elles
      for (const [x, yy, w] of [[250, 190, 1.3], [750, 190, -1.3], [500, 400, 1.7], [250, 610, -1.1], [750, 610, 1.1]]) C.sweepers.push({ x, y: y0 + yy, len: 170, w, a: U.rand(0, 6) });
      C.slime.push({ x: 420, y: y0 + 560, w: 160, h: 90 }, { x: 60, y: y0 + 330, w: 140, h: 80 }, { x: 800, y: y0 + 330, w: 140, h: 80 });
    }
    if (t === 'pont') { // pont étroit au-dessus du vide, balayé par deux barres
      C.voids.push({ x: 0, y: y0 + 120, w: WIDTH, h: 480 });
      C.plats.push({ x0: WIDTH / 2 - 130, y: y0 + 120, w: 260, h: 480, amp: 0, sp: 0, ph: 0, x: 0 });
      C.sweepers.push({ x: WIDTH / 2, y: y0 + 250, len: 200, w: 1.2, a: 0 }, { x: WIDTH / 2, y: y0 + 480, len: 200, w: -1.5, a: 1.6 });
    }
    if (t === 'bumpers') for (let k = 0; k < 14; k++) C.bumpers.push({ x: U.rand(80, WIDTH - 80), y: U.rand(y0 + 80, y - 80), r: U.rand(26, 46) });
    if (t === 'pushers') for (let k = 0; k < 4; k++) C.pushers.push({ y: y0 + 100 + k * 160, h: 60, gap: 220, ph: U.rand(0, 6), sp: U.rand(0.8, 1.4), x: 0 });
    if (t === 'belts') {
      for (let k = 0; k < 3; k++) C.belts.push({ x: 0, y: y0 + 60 + k * 240, w: WIDTH, h: 160, vy: 170 + k * 30, vx: k % 2 ? 90 : -90 });
      for (let k = 0; k < 5; k++) C.bumpers.push({ x: 100 + k * 200, y: y0 + 200 + (k % 2) * 240, r: 30 });
      C.slime.push({ x: 300, y: y0 + 640, w: 400, h: 80 });
    }
    y = y0;
  }
  C.finish = y - 60; C.length = L;
  // murs extérieurs
  C.walls.push({ x: -40, y: C.finish - 300, w: 40, h: L + 600 }, { x: WIDTH, y: C.finish - 300, w: 40, h: L + 600 }, { x: 0, y: L + 60, w: WIDTH, h: 40 });
  C.types = types;
  return C;
}

// Manche « survie » : une plateforme de dalles au-dessus du vide, des barres qui accélèrent. Le dernier debout gagne.
function genSurvival() {
  const C = { walls: [], voids: [], plats: [], sweepers: [], bumpers: [], pushers: [], belts: [], doors: [], checkpoints: [], slime: [], balls: [], tiles: [], survival: true };
  const top = 200, rows = 11, cols = 10, tw = WIDTH / cols, th = 110, L = top + rows * th + 200;
  C.voids.push({ x: 0, y: top, w: WIDTH, h: rows * th });
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) C.tiles.push({ x: i * tw + 4, y: top + j * th + 4, w: tw - 8, h: th - 8, st: 0, t: 0 });
  C.sweepers.push({ x: WIDTH / 2, y: top + rows * th / 2, len: 330, w: 0.55, a: 0 }, { x: WIDTH / 2, y: top + rows * th / 2, len: 170, w: -0.9, a: 1.5 });
  for (const [x, y] of [[200, top + 250], [800, top + 250], [200, top + rows * th - 250], [800, top + rows * th - 250]]) C.bumpers.push({ x, y, r: 30 });
  C.walls.push({ x: -40, y: -400, w: 40, h: L + 800 }, { x: WIDTH, y: -400, w: 40, h: L + 800 }, { x: 0, y: top - 60, w: WIDTH, h: 40 }, { x: 0, y: top + rows * th + 10, w: WIDTH, h: 40 });
  C.start = top + rows * th / 2; C.finish = -100000; C.length = L; C.checkpoints.push(C.start); C.types = ['survie'];
  return C;
}
function ballY(b, t) { return b.y0 + (((t * b.sp + b.ph) % 1 + 1) % 1) * (b.y1 - b.y0); }
function plat(p, t) { return U.clamp(p.x0 + Math.sin(t * p.sp + p.ph) * p.amp * 0.5, 0, WIDTH - p.w); }
function pusherX(pu, t) { return (Math.sin(t * pu.sp + pu.ph) * 0.5 + 0.5) * (WIDTH - pu.gap); }

function startRace(s) {
  s.round++;
  s.kind = s.round < s.rounds && (s.mode === 'survie' || (s.mode === 'mix' && s.round === s.survRound)) ? 'survie' : 'course';
  s.course = s.kind === 'survie' ? genSurvival() : genCourse(s.sections);
  const alive = s.racers.filter(r => !r.out);
  const surv = s.kind === 'survie', tiles = surv ? U.shuffle(s.course.tiles.filter(t => Math.hypot(t.x + 50 - WIDTH / 2, t.y + 60 - s.course.start) > 200)) : null;
  U.shuffle(alive).forEach((r, i) => Object.assign(r, { elim: false, x: surv ? tiles[i % tiles.length].x + 46 : 60 + (i % 12) * 75, y: surv ? tiles[i % tiles.length].y + 55 : s.course.start + Math.floor(i / 12) * 60, vx: 0, vy: 0, air: 0, fall: 0, cp: 0, done: false, place: 0, dive: 0, stun: 0, input: r.bot ? {} : r.input, botT: 0, tx: null }));
  s.phase = 'countdown'; s.timer = 4; s.t = 0; s.qualified = 0;
  const n = alive.length;
  s.quota = s.round >= s.rounds ? 1 : Math.max(1, Math.round(n * (s.rounds - s.round === 1 ? 0.5 : 0.65)));
  s.raceTime = 0;
}

const COSTUMES = { aucun: '', haut: '🎩', paille: '👒', casquette: '🧢', diplome: '🎓', casque: '⛑️', militaire: '🪖', noeud: '🎀', fleur: '🌸', licorne: '🦄', grenouille: '🐸', banane: '🍌', citrouille: '🎃', etoile: '🌟', poulpe: '🐙', couronne: '👑' };
module.exports = {
  id: 'fallrace',
  name: 'Fall Race',
  description: 'Course d’obstacles au-dessus du vide ! Évitez les pièges, qualifiez-vous manche après manche.',
  category: 'Course', icon: '🏃', color: '#f472b6', order: 5,
  tags: ['🤸 Fun', '👑 Éliminatoire'],
  rules: `<ul><li><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> courir · <kbd>Espace</kbd> sauter (au-dessus du vide et des barres) · <kbd>Maj</kbd> ou clic : plongeon</li>
    <li>Évitez les barres tournantes, les pousseurs, les bumpers… et ne tombez pas dans le vide !</li>
    <li>Certaines portes sont <b>fausses</b> : foncez dedans pour les découvrir.</li>
    <li>11 types d’obstacles dont le <b>couloir turbo</b> ⚡, les <b>boules géantes</b> et les <b>dalles qui s’effondrent</b> !</li>
    <li>Seuls les premiers arrivés se qualifient pour la manche suivante. Le gagnant de la finale remporte la couronne 👑</li></ul>`,
  settings: [
    { key: 'rounds', label: 'Manches', type: 'select', default: 3, options: [{ v: 1, l: '1 (course simple)' }, { v: 2, l: '2' }, { v: 3, l: '3' }] },
    { key: 'sections', label: 'Longueur du parcours', type: 'select', default: 5, options: [{ v: 3, l: 'Courte' }, { v: 5, l: 'Moyenne' }, { v: 7, l: 'Longue' }, { v: 10, l: 'Marathon' }] },
    { key: 'bots', label: 'Bots', type: 'select', default: 12, options: [{ v: 0, l: 'Aucun' }, { v: 6, l: '6' }, { v: 12, l: '12' }, { v: 20, l: '20' }] },
    { key: 'mode', label: 'Type de manches', type: 'select', default: 'mix', options: [{ v: 'course', l: '🏁 Courses uniquement' }, { v: 'mix', l: '🎲 Course + une manche survie' }, { v: 'survie', l: '🧊 Survie (sauf la finale)' }], help: 'Survie : restez sur les dalles qui s’effondrent et esquivez les barres. Les derniers debout se qualifient.' },
    { key: 'chaos', label: 'Obstacles', type: 'select', default: 1, options: [{ v: 0.7, l: 'Calmes' }, { v: 1, l: 'Normaux' }, { v: 1.5, l: 'Chaos' }] },
  ],
  minPlayers: 1, maxPlayers: 16, tickRate: TICK,

  create(players, ctx, o) {
    const s = { rounds: o.rounds || 3, sections: o.sections || 5, chaos: o.chaos || 1, round: 0, racers: [], over: false, winner: null, log: [], mode: o.mode || 'mix' };
    s.survRound = (o.rounds || 3) >= 2 ? U.randInt(1, Math.max(1, (o.rounds || 3) - 1)) : 0;
    players.forEach(p => { const sv = ctx.load?.(p.id) || {}; s.racers.push({ id: p.id, name: p.name, color: p.color, bot: false, out: false, r: 16, input: {}, wins: 0, prog: { crowns: 0, races: 0, ...sv }, costume: COSTUMES[sv.costume] && (sv.costume !== 'couronne' || sv.crowns) ? sv.costume : 'aucun' }); });
    for (let i = 0; i < (o.bots ?? 12); i++) s.racers.push({ id: 'bot' + i, name: BOT_NAMES[i % BOT_NAMES.length], color: PASTEL[i % PASTEL.length], bot: true, out: false, r: 16, input: {}, skill: U.rand(0.6, 1), costume: U.pick(Object.keys(COSTUMES).filter(k => k !== 'couronne')) });
    startRace(s);
    return s;
  },
  onJoin() {},
  persist(s, id) { const r = s.racers.find(x => x.id === id); return r?.prog ? { ...r.prog, costume: r.costume } : null; },
  onLeave(s, id) { const r = s.racers.find(x => x.id === id); if (r) { r.out = true; r.left = true; } },

  onAction(s, id, a) {
    if (a.type === 'costume') { const r = s.racers.find(x => x.id === id); if (!r || !COSTUMES[a.k]) return; if (a.k === 'couronne' && !r.prog?.crowns) return { error: 'Gagnez une finale pour débloquer la couronne 👑' }; r.costume = a.k; return; }
    if (a.type === 'sync') { if (s._sentRound) delete s._sentRound[id]; return; }
    const r = s.racers.find(x => x.id === id); if (!r) return;
    if (a.type === 'in') { const prev = r.input || {}; r.input = { ...U.readInput(a), jump: !!a.jump, dive: !!a.dive }; r.jumpPress = r.jumpPress || (a.jump && !prev.jump); r.divePress = r.divePress || (a.dive && !prev.dive); }
  },

  tick(s, dt, ctx) {
    if (s.over) return;
    const C = s.course;
    if (s.phase === 'countdown') { const b = Math.ceil(s.timer); s.timer -= dt; if (Math.ceil(s.timer) !== b && s.timer > 0 && s.timer < 3.5) ctx.emit({ type: 'count', n: Math.ceil(s.timer) }); if (s.timer <= 0) { s.phase = 'race'; ctx.emit({ type: 'go' }); } }
    if (s.phase === 'results') { s.timer -= dt; if (s.timer <= 0) { if (s.round >= s.rounds || s.racers.filter(r => !r.out).length <= 1) { s.over = true; s.winner = s.racers.find(r => !r.out)?.id || null; ctx.emit({ type: 'crown', id: s.winner }); for (const r of s.racers) if (r.prog) { r.prog.races++; if (r.id === s.winner) { r.prog.crowns++; ctx.emit({ type: 'info', text: '👑 Couronne débloquée : équipez-la dans les costumes !' }, r.id); } ctx.save?.(r.id, { ...r.prog, costume: r.costume }); } } else startRace(s); } return; }
    s.t += dt * s.chaos;
    const T = s.t;
    for (const p of C.plats) p.x = plat(p, T);
    for (const pu of C.pushers) pu.x = pusherX(pu, T);
    for (const sw of C.sweepers) sw.a += sw.w * dt * s.chaos;
    for (const b of C.balls) b.y = ballY(b, T);
    for (const ti of C.tiles) { if (ti.st === 1 && (ti.t -= dt) <= 0) { ti.st = 2; ti.t = 4; } else if (ti.st === 2 && !C.survival && (ti.t -= dt) <= 0) ti.st = 0; }
    if (C.survival && s.phase === 'race') for (const sw of C.sweepers) sw.w *= 1 + dt * 0.03;
    const racing = s.phase === 'race';
    if (racing) s.raceTime += dt;
    for (const r of s.racers) {
      if (r.out || r.done) continue;
      if (r.bot) botRun(s, r, dt);
      const inp = r.input || {};
      if (r.elim) continue;
      if (r.fall > 0) { r.fall -= dt; if (r.fall <= 0) { const cy = C.checkpoints[r.cp]; Object.assign(r, { x: U.rand(100, WIDTH - 100), y: cy, vx: 0, vy: 0, air: 0, stun: 0.4 }); } continue; }
      const mv = U.moveVec(inp);
      const slimy = C.slime.some(z => U.circleRect({ x: r.x, y: r.y, r: 1 }, z));
      const sp = (r.dive > 0 ? 0 : 300) * (slimy ? 0.45 : 1);
      r.stun -= dt;
      if (racing && r.stun <= 0) {
        const ax = r.air > 0 ? 3 : 12;
        r.vx += (mv.x * sp - r.vx) * Math.min(1, ax * dt);
        r.vy += (mv.y * sp - r.vy) * Math.min(1, ax * dt);
        if (r.jumpPress && r.air <= 0) { r.air = 0.55; ctx.emit({ type: 'jump', id: r.id }, r.id); }
        if (r.divePress && r.dive <= 0 && r.air <= 0) { r.dive = 0.7; const dx = mv.x || mv.y ? mv.x : 0, dy = mv.x || mv.y ? mv.y : -1; r.vx = dx * 520; r.vy = dy * 520; ctx.emit({ type: 'dive', id: r.id }, r.id); }
      } else { r.vx *= Math.pow(0.1, dt); r.vy *= Math.pow(0.1, dt); }
      r.jumpPress = false; r.divePress = false;
      if (r.dive > 0) { r.dive -= dt; r.vx *= Math.pow(0.3, dt); r.vy *= Math.pow(0.3, dt); }
      if (r.air > 0) r.air -= dt;
      // tapis roulants
      if (r.air <= 0) for (const b of C.belts) if (U.circleRect({ x: r.x, y: r.y, r: 1 }, b)) { r.x += b.vx * dt * s.chaos; r.y += b.vy * dt * s.chaos; }
      // plateformes mobiles (on est transporté)
      let onPlat = null;
      for (const p of C.plats) if (r.x > p.x && r.x < p.x + p.w && r.y > p.y && r.y < p.y + p.h) { onPlat = p; break; }
      if (!onPlat) for (const ti of C.tiles) if (ti.st < 2 && r.x > ti.x - 4 && r.x < ti.x + ti.w + 4 && r.y > ti.y - 4 && r.y < ti.y + ti.h + 4) { onPlat = ti; if (ti.st === 0 && r.air <= 0 && racing && !(C.survival && s.raceTime < 3)) { ti.st = 1; ti.t = C.survival ? 2.4 : 0.75; } break; }
      if (onPlat && onPlat.x0 != null && r.air <= 0) { const nx = plat(onPlat, T + dt * s.chaos); r.x += nx - onPlat.x; }
      r.x += r.vx * dt; r.y += r.vy * dt;
      // murs, portes, pousseurs
      for (const w of C.walls) U.pushOutRect(r, w);
      for (const d of C.doors) if (!d.open && U.circleRect(r, d)) { if (d.real && Math.hypot(r.vx, r.vy) > 120) { d.open = true; ctx.emit({ type: 'door', x: d.x + d.w / 2, y: d.y + d.h / 2 }); } else { U.pushOutRect(r, d); if (!d.real && !d.shown) { d.shown = true; } } }
      for (const pu of C.pushers) { const L = { x: -10, y: pu.y, w: pu.x + 10, h: pu.h }, R = { x: pu.x + pu.gap, y: pu.y, w: WIDTH - pu.x - pu.gap + 10, h: pu.h }; for (const z of [L, R]) if (U.pushOutRect(r, z)) { r.stun = Math.max(r.stun, 0.1); } }
      // barres tournantes (on les saute)
      if (r.air <= 0) for (const sw of C.sweepers) {
        const dx = Math.cos(sw.a), dy = Math.sin(sw.a), rx = r.x - sw.x, ry = r.y - sw.y;
        const t = U.clamp(rx * dx + ry * dy, -sw.len, sw.len), px = sw.x + dx * t, py = sw.y + dy * t, d = Math.hypot(r.x - px, r.y - py);
        if (d < r.r + 10) { const nx = (r.x - px) / (d || 1), ny = (r.y - py) / (d || 1), push = 500 + Math.abs(sw.w * t) * 2.2; r.vx = nx * push; r.vy = ny * push; r.stun = 0.45; r.x = px + nx * (r.r + 11); r.y = py + ny * (r.r + 11); ctx.emit({ type: 'whack', x: r.x, y: r.y }); }
      }
      if (r.air <= 0) for (const b of C.balls) { const d = Math.hypot(r.x - b.x, r.y - b.y); if (d < b.r + r.r) { const nx = (r.x - b.x) / (d || 1); r.x = b.x + nx * (b.r + r.r); r.y = Math.max(r.y, b.y + 10); r.vx = nx * 300; r.vy = 650; r.stun = 0.5; ctx.emit({ type: 'whack', x: r.x, y: r.y }); } }
      for (const b of C.bumpers) { const d = Math.hypot(r.x - b.x, r.y - b.y); if (d < b.r + r.r) { const nx = (r.x - b.x) / (d || 1), ny = (r.y - b.y) / (d || 1); r.x = b.x + nx * (b.r + r.r); r.y = b.y + ny * (b.r + r.r); r.vx = nx * 560; r.vy = ny * 560; r.stun = 0.25; b.hit = 0.2; ctx.emit({ type: 'boing', x: b.x, y: b.y }); } }
      // collisions entre coureurs
      // chute dans le vide
      if (r.air <= 0 && !onPlat && C.voids.some(v => r.x > v.x && r.x < v.x + v.w && r.y > v.y + 6 && r.y < v.y + v.h - 6)) { r.fall = 1.2; if (C.survival && racing) { r.elim = true; r.elimAt = s.raceTime; ctx.emit({ type: 'info', text: `💥 ${r.name} est tombé ! (${s.racers.filter(q => !q.out && !q.elim).length} encore debout)` }); } ctx.emit({ type: 'fall', id: r.id, x: r.x, y: r.y }); continue; }
      // points de passage
      while (r.cp + 1 < C.checkpoints.length && r.y < C.checkpoints[r.cp + 1]) r.cp++;
      // arrivée
      if (r.y < C.finish && racing) { r.done = true; r.place = ++s.qualified; ctx.emit({ type: 'finish', id: r.id, place: r.place, name: r.name }); }
    }
    for (const b of C.bumpers) if (b.hit > 0) b.hit -= dt;
    const live = s.racers.filter(r => !r.out && !r.done && r.fall <= 0);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) if (Math.abs(live[i].y - live[j].y) < 40) U.separate(live[i], live[j]);
    // fin de manche
    const alive = s.racers.filter(r => !r.out);
    if (racing && C.survival) {
      const standing = alive.filter(r => !r.elim);
      if (standing.length <= Math.max(1, Math.ceil(s.quota / 2)) || s.raceTime > 60) {
        // les survivants se qualifient, puis les derniers tombés si besoin
        const order = [...standing, ...alive.filter(r => r.elim).sort((a, b) => b.elimAt - a.elimAt)];
        order.forEach((r, i) => { r.done = true; r.place = i + 1; }); s.qualified = Math.min(s.quota, order.length);
        for (const r of alive) if (r.place > s.quota) r.out = true; else r.wins++;
        for (const r of alive) r.fall = 0;
        s.phase = 'results'; s.timer = 6; ctx.emit({ type: 'roundEnd', round: s.round, quota: s.quota });
      }
      return;
    }
    if (racing && (s.qualified >= s.quota || alive.every(r => r.done) || s.raceTime > 150)) {
      // temps écoulé : on complète le quota avec ceux qui sont allés le plus loin
      if (s.qualified < s.quota) for (const r of alive.filter(r => !r.done).sort((a, b) => a.y - b.y)) { if (s.qualified >= s.quota) break; r.done = true; r.place = ++s.qualified; }
      for (const r of alive) if (!r.done || r.place > s.quota) r.out = true;
      for (const r of alive) if (r.done && r.place <= s.quota) r.wins++;
      s.phase = 'results'; s.timer = 6;
      ctx.emit({ type: 'roundEnd', round: s.round, quota: s.quota });
    }
  },

  results(s) {
    if (!s.over) return null;
    return { key: 'over', players: U.rank(s.racers.filter(r => !r.left).map(r => ({ id: r.id, score: r.wins, win: r.id === s.winner }))) };
  },
  view(s, id) {
    const C = s.course;
    return {
      kind: s.kind, survival: s.kind === 'survie', standing: s.kind === 'survie' ? s.racers.filter(r => !r.out && !r.elim).length : null, costumes: COSTUMES, myCrowns: s.racers.find(r => r.id === id)?.prog?.crowns || 0,
      phase: s.phase, timer: Math.ceil(s.timer), round: s.round, rounds: s.rounds, quota: s.quota, qualified: s.qualified, over: s.over, winner: s.winner, raceTime: Math.round(s.raceTime),
      racers: s.racers.filter(r => !r.left).map(r => ({ id: r.id, name: r.name, color: r.color, bot: r.bot, cos: COSTUMES[r.costume] || '', elim: !!r.elim, out: r.out, done: r.done, place: r.place, x: U.r1(r.x ?? 0), y: U.r1(r.y ?? 0), air: r.air > 0 ? U.r2(r.air) : 0, fall: r.fall > 0 ? 1 : 0, dive: r.dive > 0 ? 1 : 0, stun: r.stun > 0 ? 1 : 0, vx: Math.round(r.vx || 0), vy: Math.round(r.vy || 0) })),
      dyn: { plats: C.plats.map(p => Math.round(p.x)), pushers: C.pushers.map(p => Math.round(p.x)), sweepers: C.sweepers.map(w => U.r2(w.a)), doors: C.doors.map(d => (d.open ? 1 : 0)), bumps: C.bumpers.map(b => (b.hit > 0 ? 1 : 0)), balls: C.balls.map(b => Math.round(b.y)), tiles: C.tiles.map(t => t.st) },
      course: s.round !== s._sentRound?.[id] ? (((s._sentRound ||= {})[id] = s.round), { walls: C.walls, voids: C.voids, plats: C.plats.map(p => ({ y: p.y, w: p.w, h: p.h })), sweepers: C.sweepers.map(w => ({ x: w.x, y: w.y, len: w.len })), bumpers: C.bumpers.map(b => ({ x: b.x, y: b.y, r: b.r })), pushers: C.pushers.map(p => ({ y: p.y, h: p.h, gap: p.gap })), belts: C.belts, doors: C.doors.map(d => ({ x: d.x, y: d.y, w: d.w, h: d.h })), slime: C.slime, balls: C.balls.map(b => ({ x: b.x, r: b.r })), tiles: C.tiles.map(t => ({ x: t.x, y: t.y, w: t.w, h: t.h })), start: C.start, finish: C.finish, survival: !!C.survival, length: C.length, checkpoints: C.checkpoints, types: C.types }) : undefined,
    };
  },
};

// ---------- IA des bots ----------
function botRun(s, r, dt) {
  const C = s.course, inp = { u: true, d: false, l: false, r: false };
  if (C.survival) {
    r.botT -= dt;
    if (r.botT <= 0 || !r.goal || r.goal.st > 0) { r.botT = U.rand(0.4, 1); const ok = C.tiles.filter(t => t.st === 0); r.goal = ok.sort((a, b) => Math.hypot(a.x - r.x, a.y - r.y) - Math.hypot(b.x - r.x, b.y - r.y))[U.randInt(0, Math.min(3, ok.length - 1))] || null; }
    if (r.goal) { const gx = r.goal.x + r.goal.w / 2, gy = r.goal.y + r.goal.h / 2; inp.u = gy < r.y - 15; inp.d = gy > r.y + 15; inp.l = gx < r.x - 15; inp.r = gx > r.x + 15; }
    { const mv = U.moveVec(inp), ax = r.x + mv.x * 45, ay = r.y + mv.y * 45; if ((mv.x || mv.y) && r.air <= 0 && !C.tiles.some(t => t.st < 2 && ax > t.x - 4 && ax < t.x + t.w + 4 && ay > t.y - 4 && ay < t.y + t.h + 4) && Math.random() < r.skill + 0.2) r.jumpPress = true; }
    for (const sw of C.sweepers) { const dx = Math.cos(sw.a), dy = Math.sin(sw.a), rx = r.x - sw.x, ry = r.y - sw.y, t = U.clamp(rx * dx + ry * dy, -sw.len, sw.len); if (Math.hypot(r.x - sw.x - dx * t, r.y - sw.y - dy * t) < 60 && Math.random() < r.skill * 0.5) r.jumpPress = true; }
    r.input = inp; return;
  }
  r.botT -= dt;
  // cible horizontale selon l'obstacle devant
  const ahead = r.y - 160;
  let tx = r.tx ?? r.x;
  const door = C.doors.filter(d => d.y > ahead - 60 && d.y < r.y && (d.open || !d.tried?.includes(r.id)));
  if (door.length) {
    const open = door.filter(d => d.open);
    const pick = (open.length ? open : door).sort((a, b) => Math.abs(a.x + a.w / 2 - r.x) - Math.abs(b.x + b.w / 2 - r.x))[0];
    tx = pick.x + pick.w / 2;
    if (!pick.open && Math.abs(r.y - (pick.y + pick.h)) < 30 && Math.abs(r.vy) < 40 && r.botT <= 0) { (pick.tried ||= []).push(r.id); r.botT = 0.6; }
  }
  for (const pu of C.pushers) if (pu.y < r.y && pu.y > r.y - 260) tx = pu.x + pu.gap / 2;
  const gate = (C.gates || []).filter(g => g.y < r.y + 10 && g.y > r.y - 260).sort((a, b) => b.y - a.y)[0]; if (gate) tx = gate.x; // vise le passage de la prochaine chicane
  const v = C.voids.find(v => r.y > v.y && r.y < v.y + v.h + 60);
  if (v) {
    const p = C.plats.find(p => p.y >= v.y - 5 && p.y <= v.y + 20);
    if (p) tx = p.x + p.w / 2;
    if (r.y < v.y + v.h + 40 && r.y > v.y + v.h && (v.h <= 130 || Math.random() < 0.02) && Math.random() < r.skill) r.jumpPress = true;
    // attend la plateforme au bord
    const onP = C.plats.some(q => r.x > q.x && r.x < q.x + q.w && r.y > q.y && r.y < q.y + q.h);
    if (v.h > 130 && !onP && r.y > v.y + v.h && Math.abs(tx - r.x) > 60) inp.u = false;
  }
  for (const sw of C.sweepers) { const d = Math.hypot(sw.x - r.x, sw.y - r.y); if (d < sw.len + 40 && Math.random() < r.skill * 0.08) r.jumpPress = true; }
  for (const b of C.balls) if (Math.abs(b.x - r.x) < b.r + 20 && b.y < r.y && b.y > r.y - 110 && Math.random() < r.skill * 0.5) r.jumpPress = true;
  const tb = C.belts.find(b => b.vy < 0 && b.y > r.y - 300 && b.y < r.y); if (tb && !door.length) tx = tb.x + tb.w / 2;
  if (!gate && Math.random() < dt * 0.2) r.tx = U.rand(80, WIDTH - 80); else r.tx = tx;
  inp.l = tx < r.x - 20; inp.r = tx > r.x + 20;
  if (Math.random() > r.skill + 0.25) inp.u = false;
  r.input = inp;
}

// ---------------- Bonus d'administration (panneau admin → Comptes) ----------------
module.exports.admin = {
  saved: true,
  fields: [{ k: 'crowns', label: '👑 Couronnes (victoires en finale)', type: 'num' }],
  fresh: () => ({ crowns: 0, races: 0 }),
  live: (s, id) => s.racers?.find(r => r.id === id)?.prog || null,
  apply(o, v) { const n = Math.max(0, Math.floor(+v.crowns || 0)); if (n) { o.crowns = (o.crowns || 0) + n; return [`+${n} couronnes (costume 👑 débloqué)`]; } return []; },
};

module.exports._genCourse = genCourse;

module.exports.admin.takeFields = [{ k: 'crowns', label: '👑 Couronnes', type: 'num' }, { k: 'costume', label: 'Retirer le costume porté', type: 'bool' }];
module.exports.admin.take = function (o, v) { const out = []; const n = k => Math.max(0, +v[k] || 0), sub = (o, k, l, out) => { const x = n(k); if (!x) return; const before = o[k] || 0; o[k] = Math.max(0, before - x); out.push(`−${Math.round(before - o[k])} ${l}`); }; sub(o, 'crowns', 'couronnes', out); if (v.costume) { o.costume = 'aucun'; out.push('costume retiré'); } return out; };
