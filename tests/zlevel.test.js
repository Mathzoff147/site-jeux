const test = require('node:test'), assert = require('node:assert');
const ZL = require('../public/lib/zlevel.js'), U = require('../games/lib/util');
const T = { x: 0, y: 0, w: 290, h: 270, st: { x: 18, y: 62, w: 56, h: 126 } }, towers = [T];
const walk = (e, dx, dy, n) => { for (let i = 0; i < n; i++) { e.x += dx; e.y += dy; ZL.stepLevel(e, towers); } return e; };
test('escalier : on monte par le bas, on redescend par le haut, pas par les côtés', () => {
  const e = walk({ x: 46, y: 230, r: 16, lv: 0 }, 0, -4, 60); // monte
  assert.strictEqual(e.lv, 1); assert.ok(e.onSt == null); assert.strictEqual(e.tw, 0);
  assert.strictEqual(ZL.heightOf(e, towers), ZL.FLOOR);
  walk(e, 0, 4, 60); assert.strictEqual(e.lv, 0, 'redescend'); assert.ok(e.onSt == null);
  const side = walk({ x: 150, y: 125, r: 16, lv: 0 }, -4, 0, 40); // arrive de côté au milieu de l'escalier
  assert.ok(side.onSt == null); assert.strictEqual(side.lv, 0); assert.ok(side.x >= 74 + 15, 'repoussé par la rampe');
  const up = walk({ x: 200, y: 150, r: 16, lv: 1, tw: 0 }, 6, 6, 80); // à l'étage : reste sur la terrasse
  assert.ok(up.x <= T.w - ZL.TWALL - 16 + 1e-9 && up.y <= T.h - ZL.TWALL - 16 + 1e-9 && up.lv === 1);
  const big = walk({ x: 46, y: 240, r: 40, lv: 0 }, 0, -4, 60); assert.strictEqual(big.lv, 0, 'trop gros pour l’escalier');
});
test('un zombie monte l’escalier pour atteindre un joueur sur la terrasse, et l’étage protège des tirs au sol', () => {
  const Z = require('../games/zombie.js'), ctx = { emit() {}, load: () => null, save() {}, isGuest: () => true };
  const s = Z.create([{ id: 'a', name: 'A', color: '#fff' }], ctx, { mode: 'survie', map: 'city' });
  assert.ok(s._towers.length >= 2, 'des bâtiments à étage');
  const t = s._towers[0], p = s.players[0];
  Object.assign(p, { x: t.x + t.w - 60, y: t.y + 60, lv: 1, tw: 0, onSt: null, inv: 999 }); p.input = U.readInput({});
  s.phase = 'wave'; s.queue = []; s.timer = 999;
  const zx = t.st.x + t.st.w / 2, zy = t.y + t.h + 120;
  s.zombies.push({ id: 999, type: 'normal', x: zx, y: zy, r: 16, hp: 1e6, maxHp: 1e6, speed: 120, atk: 0, a: 0, lv: 0, onSt: null, tw: null, _h: 0, burn: 0, slowT: 0, frozen: 0, cryo: 0, special: 9, sp2: 9, sp3: 9, stun: 0, buffT: 0, under: false, shield: 0, phase: 1, leapT: 0, bph: 1 });
  const z = s.zombies[0]; let max = 0;
  for (let i = 0; i < 30 * 25 && z.lv !== 1; i++) { Z.tick(s, 1 / 30, ctx); max = Math.max(max, z._h || 0); }
  assert.strictEqual(z.lv, 1, `le zombie atteint la terrasse (hauteur max ${max}, pos ${Math.round(z.x)},${Math.round(z.y)})`);
  for (const q of [s.zombies, s.players]) for (const e of q) assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y));
});

test('vue 3D : depuis le sol, viser un toit touche le zombie de la terrasse (et pas à travers le mur sinon)', () => {
  const Z = require('../games/zombie.js'), ctx = { emit() {}, load: () => null, save() {}, isGuest: () => true };
  const shoot = ah => {
    const s = Z.create([{ id: 'a', name: 'A', color: '#fff' }], ctx, { mode: 'survie', map: 'city' });
    const t = s._towers[0], p = s.players[0];
    s.phase = 'wave'; s.queue = []; s.timer = 999; s.xb = []; s.bx = [];
    const zx = t.x + t.w / 2 + 40, zy = t.y + t.h / 2;
    s.zombies = [{ id: 999, type: 'normal', x: zx, y: zy, r: 16, hp: 1e6, maxHp: 1e6, speed: 0, atk: 0, a: 0, lv: 1, onSt: null, tw: 0, _h: 110, burn: 0, slowT: 0, frozen: 0, cryo: 0, special: 9, sp2: 9, sp3: 9, stun: 99, buffT: 0, under: false, shield: 0, phase: 1, leapT: 0, bph: 1 }];
    Object.assign(p, { x: zx, y: t.y + t.h + 160, lv: 0, tw: null, onSt: null, inv: 999 });
    const a = Math.atan2(zy - p.y, zx - p.x);
    p.input = U.readInput({ f: 1, a, ad: Math.hypot(zx - p.x, zy - p.y) + 45, ah });
    for (let i = 0; i < 20; i++) { Z.tick(s, 1 / 30, ctx); p.x = zx; p.y = t.y + t.h + 160; }
    return 1e6 - s.zombies[0].hp;
  };
  assert.ok(shoot(150) > 0, 'le tir vers le toit touche');
  assert.strictEqual(shoot(0), 0, 'le tir à hauteur d’homme s’arrête sur le mur');
});

test('véhicules : 4 modèles aux caractéristiques différentes', () => {
  const Z = require('../games/zombie.js'), ctx = { emit() {}, load: () => null, save() {}, isGuest: () => true };
  const s = Z.create([{ id: 'a', name: 'A', color: '#fff' }], ctx, { mode: 'survie', map: 'port' });
  assert.deepStrictEqual(s.cars.map(c => c.type).sort(), ['camion', 'pickup', 'quad', 'voiture']);
  const hp = Object.fromEntries(s.cars.map(c => [c.type, c.max]));
  assert.ok(hp.camion > hp.pickup && hp.pickup > hp.voiture && hp.voiture > hp.quad);
});
