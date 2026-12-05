// Tests des deltas d'état réseau
const test = require('node:test');
const assert = require('node:assert/strict');
const { diff, patch } = require('../server/delta.js');
const fs = require('node:fs'), path = require('node:path');

const roundtrip = (a, b) => { const d = diff(a, b); const r = d === undefined ? a : patch(a, JSON.parse(JSON.stringify(d))); assert.deepEqual(r, b); return d; };

test('aucun changement : pas de delta', () => assert.equal(diff({ a: 1, b: [1, 2] }, { a: 1, b: [1, 2] }), undefined));
test('valeurs, ajouts, suppressions, tableaux qui grandissent ou rétrécissent', () => {
  roundtrip({ a: 1, b: 2, c: { d: 3 } }, { a: 1, b: 5, e: 'x', c: { d: 3, f: null } });
  roundtrip({ l: [1, 2, 3] }, { l: [1, 9] });
  roundtrip({ l: [{ x: 1, y: 2 }, { x: 3 }] }, { l: [{ x: 1, y: 4 }, { x: 3 }, { x: 7 }] });
  roundtrip({ a: { b: 1 } }, { a: [1] }); roundtrip({ a: [1] }, { a: null }); roundtrip({ a: null }, { a: { z: 1 } });
});
test('le delta d’un petit changement est bien plus petit que l’état complet', () => {
  const big = { players: Array.from({ length: 30 }, (_, i) => ({ id: i, name: 'Joueur' + i, x: i * 10, y: 5, hp: 100 })) };
  const next = JSON.parse(JSON.stringify(big)); next.players[3].x += 4;
  assert.ok(JSON.stringify(roundtrip(big, next)).length < JSON.stringify(next).length / 10);
});
test('l’ancien état n’est pas modifié (le client peut comparer avant/après)', () => {
  const a = { s: { v: 1 }, keep: { k: 1 } }, b = patch(a, diff(a, { s: { v: 2 }, keep: { k: 1 } }));
  assert.equal(a.s.v, 1); assert.equal(b.s.v, 2); assert.equal(b.keep, a.keep);
});
test('le client applique exactement la même chose que le serveur', () => {
  const srv = fs.readFileSync(path.join(__dirname, '..', 'server', 'delta.js'), 'utf8').match(/function patch[\s\S]*?\n}\n/)[0].replace('function patch', 'export function patch');
  const cli = fs.readFileSync(path.join(__dirname, '..', 'public', 'lib', 'delta.js'), 'utf8');
  assert.ok(cli.includes(srv.trim()), 'public/lib/delta.js doit garder la même fonction patch que server/delta.js');
});
