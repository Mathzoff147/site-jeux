const test = require('node:test'), assert = require('node:assert');
const U = require('../games/lib/util');
const Z3 = require('../games/zombie3d.js');
const ctx = { emit() {}, load: () => null, save() {}, isGuest: () => true };

test('entrée analogique (vue 3D) : bornée à une longueur de 1, ignorée si invalide', () => {
  assert.deepStrictEqual(U.moveVec(U.readInput({ mx: 3, my: 4 })), { x: 0.6, y: 0.8 });
  assert.deepStrictEqual(U.moveVec(U.readInput({ mx: 0.5, my: 0 })), { x: 0.5, y: 0 });
  assert.deepStrictEqual(U.moveVec(U.readInput({ mx: 'x', my: 1, r: 1 })), { x: 1, y: 0 }); // valeur invalide → touches
});
test('Zombie 3D : même jeu que la version 2D, record et sauvegarde propres', () => {
  assert.strictEqual(Z3.id, 'zombie3d'); assert.strictEqual(Z3.saveKey, 'zombie');
  const s = Z3.create([{ id: 'a', name: 'A', color: '#fff' }], ctx, { mode: 'survie', map: 'forest' });
  const p = s.players[0]; p.input = U.readInput({ mx: 1, my: 0, a: 0 }); const x0 = p.x;
  for (let i = 0; i < 30; i++) Z3.tick(s, 1 / 30, ctx);
  assert.ok(p.x > x0 + 20, 'le joueur avance avec l’entrée analogique');
  s.over = true; assert.strictEqual(Z3.results(s).records[0].key, 'zombie3d:wave');
});
test('posture : sprint plus rapide (endurance), accroupi plus lent, saut limité', () => {
  const run = inp => { const s = Z3.create([{ id: 'a', name: 'A', color: '#fff' }], ctx, { mode: 'survie', map: 'forest' }), p = s.players[0]; p.input = U.readInput({ mx: 1, my: 0, ...inp }); const x0 = p.x; for (let i = 0; i < 15; i++) Z3.tick(s, 1 / 30, ctx); return { d: p.x - x0, p }; };
  const n = run({}), sp = run({ sp: 1 }), cr = run({ cr: 1 }), j = run({ j: 1 });
  assert.ok(sp.d > n.d * 1.2 && sp.p.stam < 1, 'le sprint va plus vite et consomme l’endurance');
  assert.ok(cr.d < n.d * 0.7 && cr.p.crouch, 'accroupi = plus lent');
  assert.ok(j.p.jcd > 0, 'le saut a un temps de recharge');
  assert.strictEqual(U.readInput({ ad: -5 }).ad, undefined); assert.strictEqual(U.readInput({ ad: 3 }).ad, 40);
});
test('barils explosifs : un tir les fait exploser, portée des balles limitée au point visé', () => {
  const s = Z3.create([{ id: 'a', name: 'A', color: '#fff' }], ctx, { mode: 'survie', map: 'city' }), p = s.players[0];
  assert.ok(s.xb.length > 0, 'des barils sont placés');
  const b = s.xb[0]; b.hp = 0; for (let i = 0; i < 10; i++) Z3.tick(s, 1 / 30, ctx);
  assert.ok(!s.xb.includes(b), 'le baril a explosé');
  p.input = U.readInput({ a: 0, f: 1, ad: 100 }); p.weapon = 'pistolet'; p.shotT = 0; Z3.tick(s, 1 / 30, ctx);
  const bl = s.bullets.find(x => x.owner === 'a'); assert.ok(bl && bl.life * 1500 <= 101, 'la balle s’arrête au point visé');
});
test('endurance : chaque carte et mode, entrées aléatoires, aucun plantage ni NaN', () => {
  const Z = require('../games/zombie.js'), maps = ['city', 'forest', 'lab', 'hospital', 'military', 'snow', 'port', 'fire', 'zero'], modes = ['survie', 'horde', 'defense', 'bossrush', 'campagne'];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  maps.forEach((map, mi) => {
    const s = Z.create([{ id: 'a', name: 'A', color: '#fff' }, { id: 'b', name: 'B', color: '#f00' }], ctx, { mode: modes[mi % modes.length], map, money: 2000 });
    for (const id of ['a', 'b']) { Z.onAction(s, id, { type: 'class', cls: 'ingenieur' }, ctx); Z.onAction(s, id, { type: 'buy', item: 'tourelle' }, ctx); }
    for (let i = 0; i < 450; i++) {
      for (const p of s.players) p.input = U.readInput({ mx: rnd() * 2 - 1, my: rnd() * 2 - 1, a: rnd() * 6.3, f: rnd() < 0.6, sp: rnd() < 0.3, cr: rnd() < 0.2, j: rnd() < 0.1, ad: rnd() < 0.5 ? rnd() * 900 : 'x' });
      if (i % 60 === 7) { Z.onAction(s, 'a', { type: 'turret' }, ctx); Z.onAction(s, 'b', { type: 'grenade', x: rnd() * 2600, y: rnd() * 1800 }, ctx); Z.onAction(s, 'a', { type: 'skip' }, ctx); }
      Z.tick(s, 1 / 30, ctx);
    }
    for (const p of s.players) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.stam), map);
    for (const z of s.zombies) assert.ok(Number.isFinite(z.x) && Number.isFinite(z.y), map + ' zombie');
    assert.ok(JSON.stringify(Z.view(s, 'a')).length > 100);
  });
});
