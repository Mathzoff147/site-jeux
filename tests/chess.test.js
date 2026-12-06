// Échecs : bots (mat trouvé, coup légal via le thread moteur), revue (gaffe repérée), Elo par cadence (ancienne sauvegarde reprise)
const test = require('node:test');
const assert = require('node:assert');
const G = require('../games/chess.js'), A = G._ai;
const ctx = { emit() {}, load: () => null, save() {}, isGuest: () => false, shared: () => ({}), saveShared() {} };
const pos = (b, turn = 'w') => ({ board: b.split(''), turn, castling: '', ep: null, half: 0, reps: {}, variant: 'classique', moves: [] });

test('chaque bot trouve un mat en 1 (sauf les débutants qui jouent au hasard)', () => {
  const p = pos('r.bqkbnr' + 'pppp.ppp' + '..n.....' + '....p..Q' + '..B.P...' + '........' + 'PPPP.PPP' + 'RNB.K.NR');
  for (const k of ['basile', 'victor', 'sacha']) { const m = A.think(p, { ...A.BOTS[k], ms: 400, book: 0 }); assert.deepStrictEqual([m.from, m.to], [31, 13], k); }
});

test('le bot joue via le thread moteur sans bloquer, et la partie avance', async () => {
  const s = G.create([{ id: 'h', name: 'H' }], ctx, { opponent: 'gaston', time: '3+2', variant: 'classique', white: 'host' });
  assert.strictEqual(s.cat, 'blitz');
  G.onAction(s, 'h', { type: 'move', from: 52, to: 36 }, ctx); // e4
  s.aiAt = 0;
  for (let i = 0; i < 100 && s.moves.length < 2; i++) { G.tick(s, 0.25, ctx); await new Promise(r => setTimeout(r, 50)); }
  assert.strictEqual(s.moves.length, 2); assert.strictEqual(s.turn, 'w');
});

test('la revue repère une gaffe (dame offerte)', () => { // 1.e4 e5 2.Cf3 Dg5?? 3.Cxg5
  const s = G.create([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], ctx, { opponent: 'auto', time: '0', variant: 'classique', white: 'host' });
  const play = (from, to) => assert.strictEqual(G.onAction(s, s.turn === 'w' ? s.white.id : s.black.id, { type: 'move', from, to }, ctx), undefined);
  play(52, 36); play(12, 28); play(62, 45); play(3, 30); play(45, 30);
  const r = A.review(s.snaps, 'classique', s.moves);
  assert.strictEqual(r.list[3].cls, 'gaffe'); assert.strictEqual(r.list[4].cls, 'meilleur');
  assert.ok(r.sum.w.acc > r.sum.b.acc);
  assert.strictEqual(r.evals.length, s.snaps.length);
});

test('Elo : ancienne sauvegarde reprise en Rapide, la partie Blitz ne touche que le Blitz', () => {
  const saves = { h: { elo: 1500, peak: 1520, games: 30, w: 20, l: 8, d: 2 } };
  const c2 = { ...ctx, load: id => saves[id], save: (id, d) => { saves[id] = d; } };
  const s = G.create([{ id: 'h', name: 'H' }], c2, { opponent: 'kasimir', time: '5+0', variant: 'classique', white: 'host' });
  for (const [f, t] of [[52, 36], [12, 28], [62, 45], [1, 18]]) G.onAction(s, s.turn === 'w' ? 'h' : 'ai', { type: 'move', from: f, to: t }, c2);
  G.onAction(s, 'h', { type: 'resign' }, c2); G.tick(s, 0.25, c2);
  const P = saves.h;
  assert.strictEqual(P.cats.rapide.elo, 1500); assert.strictEqual(P.cats.blitz.games, 1);
  assert.ok(P.cats.blitz.elo <= 1200); assert.strictEqual(P.cats.blitz.hist.length, 1); // perdre contre 2250 ne coûte presque rien assert.deepStrictEqual(P.bots.kasimir, { w: 0, l: 1, d: 0 });
});
