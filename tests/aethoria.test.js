// Tests d'Aethoria (serveur faisant autorité) : lancer avec « npm test »
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../games/aethoria.js');
const { W, D, migrate, inTele, setNow } = G._test;

const ctxOf = () => { const out = []; return { out, emit: (e, to) => out.push({ e, to }), load: () => null, save: () => {}, isGuest: () => false }; };
function world(cls = 'mage') {
  let t = 1000; setNow(t); const ctx = ctxOf(), s = G.create([{ id: 'p1', name: 'Test' }], ctx);
  G.onAction(s, 'p1', { type: 'create', name: 'Lyanna', race: 'elfe', cls, sex: 'f', look: {} }, ctx);
  G.onAction(s, 'p1', { type: 'play', i: 0 }, ctx);
  const P = s.players.get('p1'); return { s, ctx, P, adv: dt => { t += dt; setNow(t); } };
}

test('le monde est déterministe et le départ est praticable', () => {
  assert.equal(W.height(123, -45), W.height(123, -45));
  const [x, z] = W.move(30, 330, 31, 330, 0.5); assert.ok(Math.hypot(x - 31, z - 330) < 0.01, 'on peut marcher à Clairval');
  assert.ok(W.isLava(W.VOLCANO.x, W.VOLCANO.z), 'le cratère est de la lave');
});

test('création : nom validé, personnage placé près de Clairval', () => {
  const { P, s, ctx } = world();
  assert.equal(P.ch.name, 'Lyanna'); assert.equal(P.ch.lvl, 1); assert.equal(D.rankOf(P.ch.lvl), 'F');
  G.onAction(s, 'p1', { type: 'create', name: '<b>', race: 'elfe', cls: 'mage' }, ctx);
  assert.equal(P.save.chars.length, 1, 'un nom invalide est refusé');
});

test('compétence : refusée sans cible, trop loin ou en recharge ; dégâts calculés par le serveur', () => {
  const { s, ctx, P, adv } = world('guerrier');
  const sk = D.CLASSES.guerrier.skills[0];
  P.res = 100; G.onAction(s, 'p1', { type: 'skill', id: sk.id, dmg: 99999 }, ctx);
  assert.ok(ctx.out.some(o => o.e.type === 'nope' && o.e.text === 'Aucune cible'));
  const m = [...s.mobs.values()].find(m => !m.def.boss); m.x = P.ch.x + 40; m.z = P.ch.z; P.target = m.id;
  G.onAction(s, 'p1', { type: 'skill', id: sk.id }, ctx);
  assert.ok(ctx.out.some(o => o.e.text === 'Trop loin'));
  m.x = P.ch.x + 1.5; const hp0 = m.hp; P.res = 100;
  G.onAction(s, 'p1', { type: 'skill', id: sk.id, dmg: 99999 }, ctx);
  assert.ok(m.hp < hp0 || m.dead, 'la cible prend des dégâts');
  assert.ok(hp0 - Math.max(0, m.hp) < 5000, 'la valeur envoyée par le navigateur est ignorée');
  ctx.out.length = 0; P.res = 100; adv(0.1); G.onAction(s, 'p1', { type: 'skill', id: sk.id }, ctx);
  assert.ok(ctx.out.some(o => o.e.text === 'Pas encore prêt'));
});

test('sort de zone visé : le point est ramené dans la portée', () => {
  const { s, ctx, P } = world('mage');
  const sk = D.CLASSES.mage.skills.find(k => k.kind === 'point'); P.ch.lvl = sk.lv; P.res = 999;
  G.onAction(s, 'p1', { type: 'skill', id: sk.id, x: P.ch.x + 5000, z: P.ch.z }, ctx);
  const c = ctx.out.find(o => o.e.type === 'cast'); assert.ok(c, 'le sort part');
  assert.ok(Math.hypot(c.e.tx - P.ch.x, c.e.tz - P.ch.z) <= sk.r + 0.01);
});

test('expérience : montée de niveau et changement de rang', () => {
  const { s, ctx, P } = world();
  G._test.gainXp(s, P, D.xpNeed(1) + 1, ctx); assert.equal(P.ch.lvl, 2);
  P.ch.lvl = 9; P.ch.xp = 0; G._test.gainXp(s, P, D.xpNeed(9), ctx);
  assert.equal(P.ch.lvl, 10); assert.equal(D.rankOf(P.ch.lvl), 'E');
  assert.equal(D.rankOf(200), 'DIVIN');
});

test('butin : rareté valide, arme adaptée à la classe', () => {
  for (let i = 0; i < 200; i++) { const id = G._test.rollRarity(); assert.ok(D.RARITIES.some(r => r.id === id)); }
  const it = G._test.item(20, 'rare', 'archer', 'arme'); assert.equal(it.weapon, D.CLASSES.archer.weapon); assert.equal(it.rarity, 'rare');
});

test('quêtes : la progression « tuer » compte et s’arrête au maximum', () => {
  const { s, ctx, P } = world();
  const q = D.QUESTS.find(q => q.obj.type === 'kill'); P.ch.quests.active[q.id] = 0;
  for (let i = 0; i < q.obj.n + 3; i++) G._test.progress(s, P, 'kill', q.obj.mob, ctx);
  assert.equal(P.ch.quests.active[q.id], q.obj.n);
});

test('sauvegarde : migration d’une sauvegarde vide ou ancienne', () => {
  const m = migrate(null); assert.deepEqual(m.chars, []); assert.ok(m.v >= 1);
  assert.deepEqual(migrate({ chars: [{ name: 'A' }] }).chars[0].name, 'A');
});

test('télégraphes des boss : cercle, anneau, cône', () => {
  assert.ok(inTele({ k: 'circle', x: 0, z: 0, r: 5 }, 3, 0)); assert.ok(!inTele({ k: 'circle', x: 0, z: 0, r: 5 }, 6, 0));
  assert.ok(inTele({ k: 'ring', x: 0, z: 0, r: 10, r0: 5 }, 7, 0)); assert.ok(!inTele({ k: 'ring', x: 0, z: 0, r: 10, r0: 5 }, 2, 0));
  assert.ok(inTele({ k: 'cone', x: 0, z: 0, r: 10, a: 0, w: 0.5 }, 0, 5)); assert.ok(!inTele({ k: 'cone', x: 0, z: 0, r: 10, a: 0, w: 0.5 }, 0, -5));
});
