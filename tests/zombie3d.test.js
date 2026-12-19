const test = require('node:test'), assert = require('node:assert');
const G = require('../games/zombie3d.js');
const ctx = { emit() {}, load: () => null, save() {}, isGuest: () => true, shared: {} };
test('Zombie 3D : une vague tuée en entier passe à la pause puis à la vague suivante', () => {
  const s = G.create([{ id: 'h', name: 'H', color: '#fff' }], ctx, {});
  s.hw.pauseUntil = 1; G.tick(s, 0.05, ctx); // lance la vague 1
  assert.strictEqual(s.hw.n, 1);
  for (let i = 0; i < 400 && (s.hw.queue.length || s.players.some(p => p.zt)); i++) { for (const p of s.players) if (p.zt) { p.alive = false; p.respawnAt = Infinity; } s.hw.spawnT = 0; G.tick(s, 0.05, ctx); }
  assert.ok(s.hw.pauseUntil > 0, 'la vague aurait dû être repoussée');
  s.hw.pauseUntil = 1; G.tick(s, 0.05, ctx);
  assert.strictEqual(s.hw.n, 2);
});
test('Zombie 3D : tous les humains morts = fin de partie et record', () => {
  const s = G.create([{ id: 'h', name: 'H', color: '#fff' }], ctx, {});
  s.hw.pauseUntil = 1; G.tick(s, 0.05, ctx);
  Object.assign(s.players.find(p => p.id === "h"), { alive: false, respawnAt: Infinity }); G.tick(s, 0.05, ctx);
  assert.strictEqual(s.phase, 'end');
  assert.strictEqual(G.results(s).records[0].value, 1);
});
