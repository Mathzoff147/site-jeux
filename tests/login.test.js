// Connexion : bloque après 5 échecs ; une sauvegarde trop grosse ne remplace pas l'ancienne.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sdj-login-'));
const P = require('../server/platform');

test('force brute bloquée puis bon mot de passe refusé pendant le blocage', () => {
  P.register('Brutus', 'secret123');
  assert.ok(P.login('Brutus', 'secret123').token);
  for (let i = 0; i < 5; i++) assert.throws(() => P.login('Brutus', 'faux'), /incorrect/);
  assert.throws(() => P.login('Brutus', 'secret123'), /Trop/);
});

test('sauvegarde trop grosse : ancienne gardée', () => {
  const uid = P.register('Sauveur', 'secret123').user.id;
  assert.ok(P.writeSave(uid, 'jeu', { a: 1 }));
  assert.strictEqual(P.writeSave(uid, 'jeu', { s: 'x'.repeat(1100000) }), false);
  assert.deepStrictEqual(P.loadSave(uid, 'jeu'), { a: 1 });
});
