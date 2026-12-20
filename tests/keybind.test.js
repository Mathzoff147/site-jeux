const test = require('node:test'), assert = require('node:assert');
const KB = require('../public/lib/keybind.js');
const acts = [['KeyW', 'haut'], ['KeyS', 'bas'], ['KeyE', 'capacité']];
test('touches perso : remplacement, échange, ancienne touche libérée', () => {
  let b = KB.rebind(acts, {}, 'KeyW', 'KeyZ');
  assert.deepEqual(b, { KeyW: 'KeyZ' });
  assert.deepEqual(KB.buildMap(acts, b), { KeyZ: 'KeyW', KeyW: null }); // Z fait « haut », W ne fait plus rien
  b = KB.rebind(acts, b, 'KeyE', 'KeyZ'); // Z déjà pris par « haut » → échange
  assert.deepEqual(b, { KeyW: 'KeyE', KeyE: 'KeyZ' });
  assert.deepEqual(KB.buildMap(acts, b), { KeyE: 'KeyW', KeyZ: 'KeyE', KeyW: null });
  assert.deepEqual(KB.rebind(acts, b, 'KeyW', 'KeyW'), { KeyE: 'KeyZ' }); // retour à la touche d'origine
  for (const g in KB.ACTIONS) assert.equal(new Set(KB.ACTIONS[g].map(a => a[0])).size, KB.ACTIONS[g].length, g + ' : touche en double');
});
