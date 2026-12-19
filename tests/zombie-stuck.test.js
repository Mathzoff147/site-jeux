const test = require('node:test'), assert = require('node:assert');
const Z = require('../games/zombie.js');
test('un zombie coincé loin des joueurs réapparaît ailleurs (la vague peut finir)', () => {
  const ctx = { emit() {}, load: () => null, save() {}, isGuest: () => true };
  const s = Z.create([{ id: 'a', name: 'A', color: '#fff' }], ctx, { mode: 'survie', map: 'city' });
  s.phase = 'wave'; s.wave = 1; s.queue = []; s.timer = 99;
  const p = s.players[0]; p.inv = 1e9; // reste à son point de départ (centre, hors des murs)
  const z = Z._t.spawn(s, 'normal', { x: 150, y: 150 }); z.stun = 1e9; // ne bouge plus
  const x0 = z.x, y0 = z.y;
  for (let i = 0; i < 30 * 8; i++) { z.stun = 1e9; Z.tick(s, 1 / 30, ctx); }
  assert.ok(Math.hypot(z.x - x0, z.y - y0) > 50, 'le zombie aurait dû être déplacé');
});
