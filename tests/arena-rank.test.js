const test = require('node:test'), assert = require('node:assert');
const R = require('../games/lib/arena-rank');
test('rangs et points du classé solo', () => {
  assert.equal(R.tierOf(1000).id, 'bronze');
  assert.equal(R.tierOf(1250).id, 'or');
  assert.equal(R.tierOf(5000).id, 'maitre');
  assert.equal(R.nextTier(1000).id, 'argent');
  assert.equal(R.nextTier(9000), null);
  assert.ok(R.delta(1, 8, 20, 5) > 20);           // 1er gagne beaucoup
  assert.ok(R.delta(8, 8, 2, 15) < -20);          // dernier perd beaucoup
  assert.equal(R.delta(1, 1, 0, 0), 0);
  assert.ok(R.botSkillFor(1000) < R.botSkillFor(1600));
  assert.ok(R.botSkillFor(99999) <= 1.25);
});
