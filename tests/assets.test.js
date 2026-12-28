// Pipeline d'assets GLB : lecture, budgets, licence, liste Aethoria
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const T = require('../tools/assets.js');
const rig = fs.readFileSync(path.join(__dirname, '..', 'public', 'assets', '_dev', 'pipeline-test.glb'));

test('lecture du GLB de test : squelette, triangles et animations', () => {
  const st = T.stats(T.parseGLB(rig));
  assert.ok(st.tris > 0); assert.ok(st.skins >= 1); assert.ok(st.clips.includes('idle'));
});
test('un asset sans licence est refusé, avec licence il passe', () => {
  const base = { budget: 'character', clips: [] };
  assert.ok(T.checkAsset(base, rig).errors.some(e => e.includes('licence')));
  assert.deepEqual(T.checkAsset({ ...base, license: 'CC0', author: 'test' }, rig).errors, []);
});
test('un fichier qui n’est pas un GLB est refusé', () => {
  assert.ok(T.checkAsset({ budget: 'weapon', license: 'CC0' }, Buffer.from('pas un glb')).errors.length);
});
test('la liste Aethoria couvre chaque race et chaque sexe, et sync garde les champs remplis à la main', () => {
  const D = require('../games/aethoria/data.js'), ids = T.aethoriaAssets(D).map(a => a.id);
  for (const r of Object.keys(D.RACES)) for (const s of ['f', 'm']) assert.ok(ids.includes(`characters/${r}_${s}`));
  const C = require('../games/mmo/content.js').load().data;
  const man = T.sync(C, { assets: [{ id: 'characters/elfe_f', license: 'CC0', approved: true }] }, D);
  const a = man.assets.find(a => a.id === 'characters/elfe_f'); assert.equal(a.license, 'CC0'); assert.equal(a.approved, true);
});
