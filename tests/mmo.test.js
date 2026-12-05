// Tests du MMORPG (Royaumes d'Éther) : lancer avec « npm test »
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../games/mmo/rules.js');
const { migrate, VERSION } = require('../games/mmo/migrations.js');
const { validate } = require('../games/mmo/schema.js');
const { load } = require('../games/mmo/content.js');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');

const { data: C, errors } = load();
const never = () => 0.99, always = () => 0; // dés truqués : jamais / toujours critique

test('le contenu de /content se charge sans erreur', () => {
  assert.deepEqual(errors, []);
  assert.ok(Object.keys(C.races).length >= 5, 'au moins 5 races');
  assert.ok(Object.keys(C.classes).length >= 6, 'au moins 6 classes');
});

test('dégâts : formule de base, bonus et critique', () => {
  assert.equal(R.damage({ base: 10, ratio: 1, power: 20, school: 'magic', rand: never }).amount, 30);
  assert.equal(R.damage({ base: 10, ratio: 1, power: 20, dmgPct: 10, school: 'magic', rand: never }).amount, 33);
  const c = R.damage({ base: 10, ratio: 1, power: 20, school: 'magic', crit: 50, rand: always });
  assert.equal(c.crit, true); assert.equal(c.amount, Math.round(30 * R.CRIT_MUL));
  assert.equal(R.damage({ base: 0, ratio: 0, power: 0, school: 'magic', rand: never }).amount, 1, 'au moins 1 dégât');
});

test('dégâts : l’armure réduit le physique, la résistance la magie', () => {
  const nu = R.damage({ base: 100, ratio: 0, power: 0, armor: 0, rand: never }).amount;
  const arm = R.damage({ base: 100, ratio: 0, power: 0, armor: 500, rand: never }).amount;
  assert.ok(arm < nu);
  assert.ok(R.armorReduction(1e9, 1) <= 0.75, 'réduction plafonnée à 75 %');
  assert.equal(R.damage({ base: 100, ratio: 0, power: 0, school: 'magic', resist: 25, armor: 9999, rand: never }).amount, 75);
});

test('XP : niveaux, report du surplus et plafond', () => {
  const ch = { lvl: 1, xp: 0 };
  assert.equal(R.gainXp(ch, R.xpToNext(1) + 5), 1); assert.equal(ch.lvl, 2); assert.equal(ch.xp, 5);
  const big = { lvl: 1, xp: 0 }; R.gainXp(big, 1e9); assert.equal(big.lvl, R.MAX_LEVEL); assert.equal(big.xp, 0);
  assert.equal(R.killXp(100, 1, 10), 0, 'monstre gris : 0 XP');
  assert.ok(R.killXp(100, 12, 10) > R.killXp(100, 10, 10), 'monstre plus fort : plus d’XP');
});

test('inventaire : empilement et sac plein', () => {
  const inv = [];
  const stackId = Object.values(C.items).find(i => (i.stack || 1) > 1).id;
  const max = C.items[stackId].stack;
  assert.equal(R.addItem(inv, stackId, max + 2, C), max + 2); assert.equal(inv.length, 2);
  assert.equal(R.removeItem(inv, stackId, max + 3), false, 'pas assez');
  assert.equal(R.removeItem(inv, stackId, max + 2), true); assert.equal(inv.length, 0);
  const gear = Object.values(C.items).find(i => i.slot).id;
  for (let i = 0; i < R.BAG; i++) R.addItem(inv, gear, 1, C);
  assert.equal(R.addItem(inv, gear, 1, C), 0, 'sac plein');
});

test('quêtes : progression et récompenses', () => {
  const q = Object.values(C.quests).find(x => x.objectives.every(o => o.type === 'kill') && x.rewards.gold);
  const ch = { lvl: q.level, xp: 0, gold: 0, inv: [], quests: { active: { [q.id]: { prog: q.objectives.map(() => 0) } }, done: [], daily: null } };
  assert.equal(R.complete(ch, C, q.id), false);
  for (const o of q.objectives) R.progress(ch, C, 'kill', o.target, o.count + 5);
  assert.equal(R.complete(ch, C, q.id), true);
  const r = R.turnIn(ch, C, q.id);
  assert.equal(ch.gold, q.rewards.gold); assert.equal(r.xp, q.rewards.xp || 0);
  assert.ok(q.type === 'daily' ? ch.quests.daily.done.includes(q.id) : ch.quests.done.includes(q.id));
  assert.equal(ch.quests.active[q.id], undefined);
  assert.equal(R.canTake(ch, q), false, 'pas deux fois la même quête');
});

test('quêtes de collecte : les objets sont retirés du sac', () => {
  const q = Object.values(C.quests).find(x => x.objectives.some(o => o.type === 'collect'));
  const o = q.objectives.find(x => x.type === 'collect');
  const ch = { lvl: 30, xp: 0, gold: 0, inv: [], quests: { active: { [q.id]: { prog: q.objectives.map(x => x.count) } }, done: [], daily: null } };
  R.addItem(ch.inv, o.target, o.count, C); R.turnIn(ch, C, q.id);
  assert.equal(R.countItem(ch.inv, o.target), 0);
});

test('migrations : une vieille sauvegarde arrive à la dernière version', () => {
  const s = migrate({ chars: [{ name: 'Ancien', lvl: 3 }] });
  assert.equal(s.v, VERSION); assert.deepEqual(s.keys, {}); assert.deepEqual(s.friends, []);
  assert.deepEqual(s.chars[0].quests, { active: {}, done: [], daily: null });
  assert.equal(migrate(null).v, VERSION);
});

test('schéma : messages d’erreur clairs', () => {
  const { errs } = validate('races', { id: 'test', name: 'Test', statz: {} });
  assert.ok(errs.some(e => /manquant/.test(e)), errs.join('\n'));
  assert.ok(errs.some(e => /inconnu/.test(e)), errs.join('\n'));
});

test('chargeur : JSON invalide et référence cassée sont signalés', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mmo-'));
  fs.cpSync(path.join(__dirname, '..', 'content'), dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'races', 'casse.json'), '{ "id": "x", }');
  const r = load(dir);
  assert.ok(r.errors.some(e => /casse\.json/.test(e)), r.errors.join('\n'));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('monde agrandi : 12 zones, 6 boss, entrées de donjon dans leur zone', () => {
  assert.equal(Object.keys(C.zones).length, 12);
  assert.equal(Object.keys(C.bosses).length, 6);
  assert.ok(Object.keys(C.mobs).length >= 43);
  for (const d of Object.values(C.dungeons)) { const r = C.zones[d.entrance.zone].rect;
    assert.ok(d.entrance.x > r.x && d.entrance.x < r.x + r.w && d.entrance.y > r.y && d.entrance.y < r.y + r.h, d.id); }
  // chaque image référencée par le client existe
  for (const f of ['sol-herbe', 'sol-donjon', 'boss-demon-enfers', 'classe-pretre', 'icone-potion-bleue']) assert.ok(fs.existsSync(path.join(__dirname, '../public/img/mmo', f + '.webp')), f);
});
