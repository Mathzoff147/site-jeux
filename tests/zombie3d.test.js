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
