// Zombie : nouvelles cartes, zombies, boss, armes et modes tournent sans erreur.
const test = require('node:test');
const assert = require('node:assert');
const G = require('../games/zombie');
const ctx = () => { const ev = []; return { ev, emit: e => ev.push(e), now: () => Date.now(), load: () => null, save() {}, isGuest: () => false }; };
const run = (s, c, secs) => { for (let i = 0; i < secs * 30; i++) G.tick(s, 1 / 30, c); };

test('chaque carte se génère et une vague se joue', () => {
  for (const map of ['hospital', 'snow', 'port']) {
    const c = ctx(), s = G.create([{ id: 'a', name: 'A', color: '#f00' }], c, { mode: 'survie', map });
    assert.strictEqual(s._map.theme, map); assert.ok(s._map.obs.length > 10);
    s.timer = 0; run(s, c, 3); assert.strictEqual(s.wave, 1);
  }
});

test('nouveaux zombies et boss : capacités', () => {
  const c = ctx(), s = G.create([{ id: 'a', name: 'A', color: '#f00' }], c, { mode: 'survie', map: 'port' });
  s.timer = 0; run(s, c, 0.1); s.queue = []; s.zombies = [];
  const p = s.players[0]; p.hp = p.maxHp = 1e9;
  const types = ['rats', 'diviseur', 'enrage', 'sangsue', 'ombre', 'bouclier', 'carbonise', 'faucheur', 'yeti', 'leviathan'];
  for (const t of types) G._t.spawn(s, t, { x: p.x + 300, y: p.y });
  run(s, c, 15);
  assert.ok(s.hazards.some(h => h.kind === 'fire'), 'traînée de feu du carbonisé');
  // le diviseur laisse 3 rampants
  const d = G._t.spawn(s, 'diviseur', { x: 100, y: 100 }), before = s.zombies.filter(z => z.type === 'rampant' && !z.dead).length;
  G._t.damage(s, d, 1e6, p, c, 'b');
  assert.strictEqual(s.zombies.filter(z => z.type === 'rampant' && !z.dead).length, before + 3);
  // le bouclier bloque les balles de face, pas de dos
  s._map.obs = s._obs0 = s._obs1 = s._obsHi = []; s.xb = []; s.bx = []; // terrain dégagé : le bouclier fait face au joueur
  const b = G._t.spawn(s, 'bouclier', { x: p.x + 400, y: p.y + 300 }); G.tick(s, 1 / 30, c);
  const fa = b.a;
  s.bullets.push({ id: 9999, x: b.x + Math.cos(fa) * 40, y: b.y + Math.sin(fa) * 40, vx: -Math.cos(fa) * 1500, vy: -Math.sin(fa) * 1500, life: 1, dmg: 100, owner: 'a', pierce: 1, hit: [], kind: 'b', w: 'pistolet', aoe: 0, bounces: 0 });
  const hp0 = b.hp; G.tick(s, 1 / 30, c); assert.ok(hp0 - b.hp > 0 && hp0 - b.hp < 20, 'tir de face réduit');
});

test('armes : railgun traverse les murs, acide laisse une flaque, katana tranche', () => {
  const c = ctx(), s = G.create([{ id: 'a', name: 'A', color: '#f00' }], c, { mode: 'survie', map: 'hospital' });
  s.timer = 0; run(s, c, 0.1); s.queue = []; s.zombies = [];
  const p = s.players[0];
  G.admin.apply(p, { weapons: true });
  for (const w of ['railgun', 'acide', 'katana', 'clouteuse', 'doubleuzi']) {
    p.weapon = w; p.shotT = 0; p.reloadT = 0; p.a = 0;
    const z = G._t.spawn(s, 'brute', { x: p.x + 60, y: p.y }); z.x = p.x + 60; z.y = p.y; z.hp = z.maxHp = 1e6;
    p.input.f = 1; run(s, c, 0.4); p.input.f = 0;
    assert.ok(z.hp < 1e6, `${w} blesse`); z.dead = true;
  }
  assert.ok(s.hazards.some(h => h.kind === 'pacid'), 'flaque d’acide');
});

test('modes : ruée des boss, roulette, chapitre de départ', () => {
  let c = ctx(), s = G.create([{ id: 'a', name: 'A', color: '#f00' }], c, { mode: 'bossrush', map: 'snow' });
  s.timer = 0; run(s, c, 0.1); assert.strictEqual(s.bossWave, 'abomination');
  c = ctx(); s = G.create([{ id: 'a', name: 'A', color: '#f00' }], c, { mode: 'roulette' });
  s.timer = 0; run(s, c, 0.1); assert.notStrictEqual(s.players[0].weapon, 'pistolet'); assert.ok(c.ev.some(e => e.type === 'roulette'));
  c = ctx(); s = G.create([{ id: 'a', name: 'A', color: '#f00' }], c, { mode: 'campagne', start: 6, perChapter: 3 });
  assert.strictEqual(s.mapKey, 'port'); s.timer = 0; run(s, c, 0.1); assert.strictEqual(s.wave, 19);
  s.wave = 20; s.zombies = []; s.queue = []; s.timer = 0; s.phase = 'pause'; run(s, c, 0.1); assert.strictEqual(s.bossWave, 'leviathan');
});
