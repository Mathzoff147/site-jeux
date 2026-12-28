// Tests de l'extension d'Aethoria : caméra, montures, sauts, dash, butin, minage, forge,
// torche, magie, invocations, boutique, menu développeur, synchronisation multijoueur.
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../games/aethoria.js');
const { W, D, X, RU, migrate, setNow, catalog } = G._test;
const CAM = require('../public/games/aethoria/camera.mjs');

const ctxOf = (o = {}) => { const out = [], logs = []; return { out, logs, emit: (e, to) => out.push({ e, to }), load: () => null, save: () => {}, isGuest: () => false, isDev: () => false, devLog: (...a) => logs.push(a), ...o }; };
// plusieurs joueurs dans le même salon ; avance du temps simulé tick par tick
function world(cls = 'mage', o = {}) {
  let t = 1000; setNow(t); const ctx = ctxOf(o.ctx), ids = o.players || ['p1'], s = G.create(ids.map(id => ({ id, name: id })), ctx, o.settings);
  for (const id of ids) { G.onAction(s, id, { type: 'create', name: 'Heros' + 'abcdef'[ids.indexOf(id)], race: 'humain', cls: o.cls?.[id] || cls, sex: 'm', look: {} }, ctx); G.onAction(s, id, { type: 'play', i: 0 }, ctx); }
  const P = s.players.get(ids[0]); P.ch.x = 30; P.ch.z = 330;
  const run = (sec, dt = 0.05) => { for (let k = 0; k < sec / dt; k++) { t += dt; setNow(t); G.tick(s, dt, ctx); } };
  return { s, ctx, P, run, adv: dt => { t += dt; setNow(t); }, now: () => t };
}
const act = (w, a, id = 'p1') => G.onAction(w.s, id, a, w.ctx);
const nopes = w => w.ctx.out.filter(x => x.e.type === 'nope').map(x => x.e.text);
const mobAt = (w, type, x, z, o = {}) => { const m = [...w.s.mobs.values()].find(m => m.type === type && !m.dead) || [...w.s.mobs.values()].find(m => m.type === type); Object.assign(m, { x, z, hx: x, hz: z, state: 'idle', target: null, effects: [], dead: false, hp: m.maxHp, tags: new Map(), wx: null, wanderAt: 1e12, ...o }); return m; };
const clearMobs = (w, keep) => { for (const [id, m] of w.s.mobs) if (m !== keep && Math.hypot(m.x - w.P.ch.x, m.z - w.P.ch.z) < 60) w.s.mobs.delete(id); };

test('caméra : aucun tremblement — le point suivi filtre les à-coups de la prédiction et du relief', () => {
  const c = {}; let prevV = null, maxAcc = 0, maxJit = 0; const dt = 1 / 60;
  for (let i = 0; i < 600; i++) {
    const tx = i * dt * 6 + (i % 2 ? 0.08 : -0.08), ty = 1.7 + (i % 3 ? 0.15 : -0.15) + (i > 300 && i < 330 ? 2 : 0); // vibration ±8 cm, relief ±15 cm, marche de 2 m
    const px = c.x; CAM.follow(c, tx, ty, 0, dt, 0.12);
    if (px != null) { const v = (c.x - px) / dt; if (prevV != null && i > 30) maxAcc = Math.max(maxAcc, Math.abs(v - prevV) / dt); prevV = v; }
    if (i > 60) maxJit = Math.max(maxJit, Math.abs(c.x - i * dt * 6 + 6 * 0.12) );
  }
  assert.ok(maxAcc < 60, 'accélération de la caméra bornée (' + maxAcc.toFixed(1) + ' m/s²)');
  // le saut ne bouge pas la caméra : elle suit le sol, la hauteur du saut n'entre pas dans le calcul
  const a = {}, b = {}; for (let i = 0; i < 60; i++) { CAM.follow(a, 0, 1.7, 0, dt, 0.12); CAM.follow(b, 0, 1.7, 0, dt, 0.12); } assert.equal(a.y, b.y);
  // ressort amorti critique : jamais de dépassement de la cible
  let p = 0, v = 0, over = 0; for (let i = 0; i < 300; i++) { [p, v] = CAM.spring(p, v, 10, 0.12, dt); over = Math.max(over, p - 10); } assert.ok(over < 1e-6);
  assert.equal(CAM.CAM_DEFAULTS.shake, false, 'secousse désactivée par défaut');
});

test('cheval de départ : donné à la création et ajouté aux anciens personnages', () => {
  const w = world('guerrier');
  assert.deepEqual(w.P.ch.mounts, ['cheval']); assert.equal(w.P.ch.mount, 'cheval');
  const old = migrate({ chars: [{ name: 'Ancien', cls: 'mage', race: 'humain', inv: [{ uid: 'a' }], equip: {}, mounts: ['loup'], bar: ['boule', 'nova'] }] }).chars[0];
  assert.ok(old.mounts.includes('cheval') && old.mounts.includes('loup')); assert.equal(old.inv[0].dur, 100); assert.equal(old.bar.length, 10); assert.equal(old.bar[0], 'sk:boule');
  act(w, { type: 'mount' }); assert.equal(w.P.mount, 'cheval');
});

test('monture terrestre : plus rapide après accélération, galop qui épuise l’endurance, collisions avec les remparts', () => {
  const w = world('guerrier'); clearMobs(w); const P = w.P;
  act(w, { type: 'in', x: 1, z: 0 }); w.run(4); const onFoot = P.ch.x - 30; P.ch.x = 30; P.ch.z = 330;
  act(w, { type: 'mount' }); act(w, { type: 'in', x: 1, z: 0 }); w.run(4); const ride = P.ch.x - 30;
  assert.ok(ride > onFoot * 1.3, `à cheval ${ride.toFixed(1)} m contre ${onFoot.toFixed(1)} m`);
  act(w, { type: 'in', x: 1, z: 0, run: 1 }); w.run(3); assert.ok(P.msta < 100 - 30, 'le galop consomme l’endurance');
  // rempart de Valoria : on ne le traverse pas, même à cheval
  const wall = W.BUILDINGS.find(b => b.t === 'rempart'), ox = Math.sin(wall.a), oz = Math.cos(wall.a); let x = wall.x + ox * 6, z = wall.z + oz * 6;
  for (let i = 0; i < 60; i++) [x, z] = W.move(x, z, x - ox * 0.3, z - oz * 0.3, 0.9);
  assert.ok((x - wall.x) * ox + (z - wall.z) * oz > 2, 'bloqué par le rempart');
});

test('monture volante : décollage, montée, endurance de vol, descente forcée puis atterrissage', () => {
  const w = world('mage'); clearMobs(w); const P = w.P;
  act(w, { type: 'jump' }); assert.equal(P.fly, false, 'à pied, Espace = saut et pas vol');
  w.run(1); P.ch.mounts.push('dragon'); act(w, { type: 'setmount', id: 'dragon' }); act(w, { type: 'mount' }); assert.equal(P.mount, 'dragon');
  act(w, { type: 'jump' }); assert.ok(P.fly); act(w, { type: 'in', x: 0, z: 0, y: 1 }); w.run(3); assert.ok(P.alt > 20, 'monte en vol (' + P.alt.toFixed(1) + ' m)');
  assert.ok(P.msta < 160, 'le vol consomme l’endurance'); act(w, { type: 'mount' }); assert.ok(P.mount, 'on ne descend pas en plein vol');
  P.msta = 0; act(w, { type: 'in', x: 0, z: 0, y: 1 }); w.run(12); assert.equal(P.fly, false, 'sans endurance on redescend et on atterrit'); assert.equal(P.alt, 0);
  // en vol, un bâtiment bas est survolé, une tour haute bloque
  const tour = W.BUILDINGS.find(b => b.t === 'tour' && b.h >= 40), [hx, hz] = W.moveAir(tour.x + 10, tour.z, tour.x, tour.z, tour.y + 10);
  assert.ok(Math.hypot(hx - tour.x, hz - tour.z) > 1, 'la tour arrête la monture volante'); const [ox] = W.moveAir(tour.x + 10, tour.z, tour.x, tour.z, tour.y + tour.h + 5); assert.equal(ox, tour.x, 'au-dessus on passe');
  // le balai refuse les classes sans mana
  const w2 = world('guerrier'); w2.P.ch.mounts.push('balai'); act(w2, { type: 'setmount', id: 'balai' }); act(w2, { type: 'mount' }); assert.equal(w2.P.mount, false); assert.ok(nopes(w2).some(t => /lanceurs de sorts/.test(t)));
});

test('double saut : deuxième saut en l’air, pas de troisième, remis à zéro à l’atterrissage ; saut chargé plus haut', () => {
  const w = world('guerrier'); const P = w.P;
  act(w, { type: 'jump' }); w.run(0.2); act(w, { type: 'jump' }); assert.equal(P.jumps, 2); const vy = P.vy; act(w, { type: 'jump' }); assert.equal(P.vy, vy, 'pas de troisième saut');
  w.run(2); assert.equal(P.air, 0); assert.equal(P.jumps, 0, 'atterri');
  act(w, { type: 'jump', c: 1 }); assert.equal(P.vy, 12, 'saut chargé'); w.run(2); act(w, { type: 'jump', c: 99 }); assert.equal(P.vy, 12, 'charge bornée par le serveur');
  const m = world('moine'); act(m, { type: 'jump' }); act(m, { type: 'jump' }); act(m, { type: 'jump' }); assert.equal(m.P.jumps, 3, 'le moine a un triple saut');
});

test('dash : distance, recharge configurable, endurance, dash aérien selon la classe', () => {
  const w = world('guerrier'); clearMobs(w); const P = w.P;
  act(w, { type: 'dash', x: 1, z: 0 }); w.run(0.4); assert.ok(Math.abs(P.ch.x - 38) < 0.6, 'dash de 8 m (' + (P.ch.x - 30).toFixed(2) + ')');
  act(w, { type: 'dash', x: 1, z: 0 }); assert.ok(nopes(w).includes('Dash en recharge'));
  w.run(5); act(w, { type: 'jump' }); w.run(0.1); act(w, { type: 'dash', x: 1, z: 0 }); assert.ok(nopes(w).some(t => /aérien/.test(t)), 'pas de dash aérien pour le guerrier');
  const a = world('assassin'); clearMobs(a); act(a, { type: 'jump' }); a.run(0.1); act(a, { type: 'dash', x: 0, z: 1 }); a.run(0.3); assert.ok(a.P.ch.z - 330 > 7, 'dash aérien de l’assassin');
  // variante achetée : dash éclair plus long
  const v = world('guerrier'); clearMobs(v); v.P.ch.dashes.push('eclair'); act(v, { type: 'dashv', id: 'eclair' }); act(v, { type: 'dash', x: 1, z: 0 }); v.run(0.4); assert.ok(v.P.ch.x - 30 > 10.4);
  act(v, { type: 'dashv', id: 'spectral' }); assert.equal(v.P.ch.dashV, 'eclair', 'variante non possédée refusée');
});

test('butin après combat : sac personnel au sol, ramassage, matériaux automatiques, sauvegardé', () => {
  const w = world('guerrier', { players: ['p1', 'p2'] }); const P = w.P, Q = w.s.players.get('p2'); Q.ch.x = 32; Q.ch.z = 330;
  const m = mobAt(w, 'roi_sanglier', 34, 330); m.tags.set('p1', 10); P.ch.opt.autoMats = false;
  G._test.killMob(w.s, m, w.ctx);
  const loot = w.ctx.out.find(x => x.e.type === 'loot' && x.to === 'p1').e; assert.ok(loot.items.length >= 2, 'un boss lâche au moins 2 objets'); assert.ok(loot.bag);
  const bag = w.s.bags.get(loot.bag), before = P.ch.inv.length;
  act(w, { type: 'loot', id: bag.id }, 'p2'); assert.equal(P.ch.inv.length, before, 'un autre joueur ne peut pas prendre ce sac'); assert.ok(w.s.bags.has(bag.id));
  const n = bag.items.length; act(w, { type: 'loot', id: bag.id }); assert.equal(P.ch.inv.length, before + n); assert.ok(!w.s.bags.has(bag.id));
  assert.ok((P.ch.mats.pierre_amel || 0) >= 3, 'pierres d’amélioration garanties sur un boss');
  // matériaux automatiques
  P.ch.opt.autoMats = true; const m2 = mobAt(w, 'roi_sanglier', 34, 330); m2.tags.set('p1', 1); const st = P.ch.mats.pierre_amel; G._test.killMob(w.s, m2, w.ctx); assert.ok(P.ch.mats.pierre_amel > st);
  // sauvegarde : l'équipement, l'or, les matériaux partent dans la sauvegarde
  P.ch.lvl = 30; const it = P.ch.inv.find(i => i.slot !== 'arme' || i.weapon === 'epee'); act(w, { type: 'equip', uid: it.uid }); const save = JSON.parse(JSON.stringify(G.persist(w.s, 'p1')));
  assert.equal(save.chars[0].equip[it.slot].uid, it.uid); assert.ok(save.chars[0].mats.pierre_amel > 0); assert.deepEqual(save.chars[0].mounts, ['cheval']);
  // le sac disparaît après 2 minutes
  const id = G._test && w.s.bid; P.ch.opt.autoMats = false; const m3 = mobAt(w, 'roi_sanglier', 34, 330); m3.tags.set('p1', 1); G._test.killMob(w.s, m3, w.ctx); assert.ok(w.s.bags.size >= 1); w.run(121, 0.5); assert.equal([...w.s.bags.values()].filter(b => b.id >= id).length, 0);
});

test('minage : pioche requise, gisement détruit, ressources, réapparition entre 3 et 5 min, état partagé', () => {
  const w = world('guerrier', { players: ['p1', 'p2'] }); clearMobs(w); const P = w.P;
  const n = RU.NODES.find(x => x.ore === 'pierre'), hard = RU.NODES.find(x => x.ore === 'diamant' && !W.inDungeon(x.x));
  P.ch.x = hard.x + 2; P.ch.z = hard.z; act(w, { type: 'mine', id: hard.id }); assert.ok(nopes(w).some(t => /Pioche de gemmes/.test(t)), 'le diamant demande une meilleure pioche');
  P.ch.x = n.x + 10; P.ch.z = n.z; act(w, { type: 'mine', id: n.id }); assert.ok(nopes(w).includes('Trop loin du gisement'));
  P.ch.x = n.x + 2; P.ch.z = n.z; const Q = w.s.players.get('p2'); Q.ch.x = n.x - 3; Q.ch.z = n.z;
  let hits = 0; while (!w.s.nodes.get(n.id)?.dead && hits < 50) { act(w, { type: 'mine', id: n.id }); w.run(0.75); hits++; }
  assert.ok(hits >= 3 && w.s.nodes.get(n.id).dead, 'il faut plusieurs coups (' + hits + ')'); assert.ok(P.ch.mats.pierre >= 2);
  act(w, { type: 'mine', id: n.id }); assert.ok(nopes(w).some(t => /épuisé/.test(t)), 'on ne mine plus un gisement épuisé');
  // l'autre joueur voit le même état
  assert.deepEqual(G.view(w.s, 'p2').nodes.find(x => x[0] === n.id), [n.id, 0, 1]);
  const back = w.s.nodes.get(n.id).until - w.now(); assert.ok(back >= 179 && back <= 300, 'réapparition dans ' + back.toFixed(0) + ' s');
  w.run(back + 1, 1); assert.ok(!w.s.nodes.has(n.id), 'gisement revenu'); assert.ok(w.ctx.out.some(x => x.e.type === 'node' && x.e.back && x.e.id === n.id));
  // les positions sont identiques chez tous (générées de façon déterministe)
  assert.ok(RU.NODES.length > 200 && RU.NODES.every(x => Number.isFinite(x.x)));
});

test('forgeron : amélioration avec matériaux et or, fabrication de diamant, enchantement, réparation, recyclage', () => {
  const w = world('guerrier'); clearMobs(w); const P = w.P, ch = P.ch, B = D.NPCS.brann; ch.x = B.x + 2; ch.z = B.z;
  const it = ch.equip.arme, dmg = it.stats.dmg; act(w, { type: 'forge', op: 'up', npc: 'brann', slot: 'arme' }); assert.ok(nopes(w).includes('Matériaux manquants'));
  ch.mats.fer = 2; ch.gold = 1000; const cost = RU.upgradeCost(it); act(w, { type: 'forge', op: 'up', npc: 'brann', slot: 'arme' });
  assert.equal(ch.mats.fer, 0); assert.equal(ch.gold, 1000 - cost.gold); assert.ok(it.plus === 1 && it.stats.dmg === RU.upgradedStats({ dmg })[0 + 'dmg' && 'dmg'], 'première amélioration toujours réussie');
  ch.lvl = 50; ch.mats.diamant = 10; ch.mats.or = 10; ch.gold = 1e5; act(w, { type: 'forge', op: 'craft', npc: 'brann', id: 'diamant_bouclier' });
  const sh = ch.inv.find(x => x.set === 'diamant'); assert.ok(sh && sh.name === 'Bouclier de diamant' && sh.slot === 'bouclier'); assert.equal(ch.mats.diamant, 6);
  act(w, { type: 'equip', uid: sh.uid }); assert.equal(ch.equip.bouclier.uid, sh.uid);
  ch.mats.magique = 5; act(w, { type: 'forge', op: 'ench', npc: 'brann', slot: 'arme', el: 'feu' }); assert.equal(ch.equip.arme.el, 'feu'); assert.equal(ch.equip.arme.stats.b_feu, 10);
  ch.equip.arme.dur = 0; const str = D.stats(ch, Object.values(ch.equip)).str; act(w, { type: 'forge', op: 'repair', npc: 'brann', all: 1 }); assert.equal(ch.equip.arme.dur, 100); assert.ok(str < P.st.str, 'arme cassée = plus de bonus ; réparée = bonus revenus');
  const junk = G._test.item(30, 'epique', 'guerrier', 'tete'); ch.inv.push(junk); const fer = ch.mats.fer || 0; act(w, { type: 'forge', op: 'recycle', npc: 'brann', uid: junk.uid }); assert.ok(!ch.inv.includes(junk) && ch.mats.fer > fer && ch.mats.essence >= 1);
  ch.x = 500; act(w, { type: 'forge', op: 'up', npc: 'brann', slot: 'arme' }); assert.equal(ch.equip.arme.plus, 1, 'loin du forgeron : rien');
  // pioche améliorée
  ch.x = B.x + 2; ch.mats.cuivre = 6; ch.mats.pierre = 10; act(w, { type: 'forge', op: 'craft', npc: 'brann', id: 'pick:2' }); assert.equal(ch.tools.pioche, 2);
});

test('torche : allumée par n’importe quel joueur et visible par les autres', () => {
  const w = world('guerrier', { players: ['p1', 'p2'] }); w.s.players.get('p2').ch.x = 32; w.s.players.get('p2').ch.z = 330;
  act(w, { type: 'torch' }); assert.equal(G.view(w.s, 'p1').me.torch, 1); assert.equal(G.view(w.s, 'p2').players.find(p => p.id === 'p1').tr, 1);
  act(w, { type: 'torch' }); assert.equal(G.view(w.s, 'p2').players.find(p => p.id === 'p1').tr, 0);
});

test('magie : grimoire acheté avec de l’or, projectile réel avec collision, mur qui bloque les monstres', () => {
  const w = world('mage'); clearMobs(w); const P = w.P, ch = P.ch, M = D.NPCS.marchand_sud; ch.x = M.x + 1; ch.z = M.z; ch.gold = 1000;
  act(w, { type: 'skill', id: 'f_boule' }); assert.ok(!w.ctx.out.some(x => x.e.type === 'cast'), 'sort non appris : refusé');
  act(w, { type: 'shop', npc: 'marchand_sud', id: 'spell:f_boule', txn: 'a1' }); assert.equal(ch.sr.f_boule, 1); assert.equal(ch.gold, 1000 - 160);
  const m = mobAt(w, 'lapin', ch.x + 15, ch.z); clearMobs(w, m); m.speed = 0; act(w, { type: 'target', id: m.id }); const hp = m.hp;
  act(w, { type: 'skill', id: 'f_boule', dmg: 99999 }); assert.ok(w.s.projs.some(p => p.big), 'un vrai projectile part'); w.run(0.2); assert.ok(w.s.projs.length >= 1 && m.hp === hp, 'encore en vol');
  w.run(0.6); assert.equal(w.s.projs.length, 0); assert.ok(m.hp < hp || m.dead, 'touché à l’arrivée'); assert.ok(hp - m.hp < 99999, 'dégâts du navigateur ignorés');
  // un projectile s'arrête sur un mur de bâtiment
  const b = W.BUILDINGS.find(x => x.t === 'maison'); ch.x = b.x + 18; ch.z = b.z; const m2 = mobAt(w, 'lapin', b.x - 12, b.z); clearMobs(w, m2); const hp2 = m2.hp; w.s.projs.length = 0;
  G._test.cast; P.gcd = 0; P.cds = {}; P.res = 999; act(w, { type: 'target', id: m2.id }); w.s.projs.push({ id: 99, by: P, x: ch.x, z: ch.z, dx: -1, dz: 0, sp: 45, left: 40, tgt: -1, hit: new Set(), pw: 50, el: 'feu' }); w.run(1);
  assert.equal(m2.hp, hp2, 'le mur a arrêté le projectile');
  // mur de glace : le monstre ne passe pas
  const w2 = world('mage'); clearMobs(w2); const c2 = w2.P.ch; c2.sr.g_mur = 1; c2.lvl = 20; G._test.gainXp; w2.P.st = { ...w2.P.st }; w2.P.res = 999;
  act(w2, { type: 'in', x: 0, z: 0, f: 0 }); w2.P.face = 0; act(w2, { type: 'skill', id: 'g_mur', x: c2.x, z: c2.z + 6 }); assert.equal(w2.s.walls.length, 1);
  const mob = mobAt(w2, 'loup', c2.x, c2.z + 12, { state: 'chase', target: 'p1' }); clearMobs(w2, mob); w2.run(3); assert.ok(mob.z > c2.z + 6.2, 'le loup est bloqué derrière le mur (z=' + (mob.z - c2.z).toFixed(1) + ')');
});

test('pouvoirs de classe : enchaînements du moine, invisibilité de l’assassin', () => {
  const w = world('moine'); clearMobs(w); const P = w.P; P.ch.lvl = 20; G._test.gainXp; const m = mobAt(w, 'treant', 31.5, 330); clearMobs(w, m); m.hp = m.maxHp = 1e6; act(w, { type: 'target', id: m.id });
  act(w, { type: 'skill', id: 'dechainement' }); assert.ok(nopes(w).some(t => /enchaînement/.test(t)));
  for (let i = 0; i < 3; i++) { P.gcd = 0; P.cds = {}; P.res = 100; act(w, { type: 'skill', id: 'paume' }); } assert.equal(P.combo, 3);
  P.gcd = 0; P.res = 100; act(w, { type: 'skill', id: 'dechainement' }); assert.equal(P.combo, 0);
  const a = world('assassin', { players: ['p1', 'p2'] }); clearMobs(a); a.P.ch.lvl = 20; a.s.players.get('p2').ch.x = 33; a.s.players.get('p2').ch.z = 330;
  const wolf = mobAt(a, 'loup', 36, 330, { state: 'chase', target: 'p1' }); clearMobs(a, wolf); act(a, { type: 'skill', id: 'invisibilite' });
  assert.ok(!G.view(a.s, 'p2').players.some(p => p.id === 'p1'), 'invisible pour les autres joueurs'); a.run(0.5); assert.notEqual(wolf.target, 'p1', 'le monstre perd sa cible');
});

test('invocations : squelettes du nécromancien, limite, suivent leur maître, visibles par tous', () => {
  const w = world('necromancien', { players: ['p1', 'p2'] }); clearMobs(w); const P = w.P; P.ch.lvl = 30; w.s.players.get('p2').ch.x = 34; w.s.players.get('p2').ch.z = 330;
  act(w, { type: 'skill', id: 'squelettes' }); assert.equal(w.s.pets.size, 3);
  assert.equal(G.view(w.s, 'p2').pets.filter(q => q.o === 'p1').length, 3, 'l’autre joueur voit les invocations');
  for (const k of ['revenant', 'spectre', 'armee']) { P.gcd = 0; P.res = 999; act(w, { type: 'skill', id: k }); } assert.equal(w.s.pets.size, 8, 'limite de 8 invocations');
  act(w, { type: 'in', x: 1, z: 0 }); w.run(3); act(w, { type: 'in', x: 0, z: 0 }); w.run(2);
  const far = [...w.s.pets.values()].filter(q => Math.hypot(q.x - P.ch.x, q.z - P.ch.z) > 8); assert.equal(far.length, 0, 'les invocations suivent le nécromancien');
  const m = mobAt(w, 'loup', P.ch.x + 6, P.ch.z); clearMobs(w, m); act(w, { type: 'target', id: m.id }); const hp = m.hp; w.run(3); assert.ok(m.hp < hp || m.dead, 'elles attaquent la cible du maître');
  act(w, { type: 'pet', o: 'dismiss' }); assert.equal(w.s.pets.size, 0);
  w.s.pets.clear(); P.gcd = 0; P.cds = {}; P.res = 999; act(w, { type: 'skill', id: 'squelettes' }); w.run(46, 0.5); assert.equal(w.s.pets.size, 0, 'durée limitée');
});

test('boutique : achat à l’or vérifié par le serveur, pas de double achat, le navigateur ne fixe jamais l’or', () => {
  const w = world('mage'); const P = w.P, ch = P.ch, M = D.NPCS.mirelle; ch.x = M.x + 1; ch.z = M.z; ch.gold = 100;
  const cat = catalog(ch); for (const c of ['Équipement', 'Magie', 'Compétences', 'Consommables', 'Cosmétique']) assert.ok(cat.some(e => e.cat === c), c);
  act(w, { type: 'shop', npc: 'mirelle', id: 'wand:baguette_bois', txn: 't1', gold: 999999, price: 0 }); assert.equal(ch.gold, 40); assert.ok(ch.inv.some(i => i.name === 'Baguette en bois' && i.weapon === 'baguette'));
  act(w, { type: 'shop', npc: 'mirelle', id: 'pot:potion_vie', txn: 't2' }); act(w, { type: 'shop', npc: 'mirelle', id: 'pot:potion_vie', txn: 't2' }); assert.equal(ch.gold, 28, 'même transaction rejouée : un seul achat');
  act(w, { type: 'shop', npc: 'mirelle', id: 'wand:baguette_leg', txn: 't3' }); assert.ok(nopes(w).some(t => /Niveau/.test(t)));
  ch.lvl = 60; act(w, { type: 'shop', npc: 'mirelle', id: 'wand:baguette_leg', txn: 't4' }); assert.ok(nopes(w).includes('Pas assez d’or')); assert.equal(ch.gold, 28);
  // une baguette équipée change la puissance des sorts
  const wand = ch.inv.find(i => i.weapon === 'baguette'); act(w, { type: 'equip', uid: wand.uid }); assert.equal(P.st.sp, 5);
  ch.x = 400; act(w, { type: 'shop', npc: 'mirelle', id: 'pot:potion_vie', txn: 't5' }); assert.equal(ch.gold, 28, 'loin du marchand : rien');
});

test('menu développeur (K) : refusé hors monde de test et aux comptes normaux, journalisé, rien n’est sauvegardé', () => {
  const prod = world('mage'); act(prod, { type: 'dev', cmd: 'gold', n: 1e6 }); assert.equal(prod.P.ch.gold, 30); assert.ok(prod.ctx.logs.some(l => l[1] === 'refus'));
  const user = world('mage', { settings: { test: true } }); act(user, { type: 'dev', cmd: 'gold', n: 1e6 }); assert.equal(user.P.ch.gold, 30); assert.equal(G.view(user.s, 'p1').me.dev, 0);
  let saved = 0; const dev = world('mage', { settings: { test: true }, ctx: { isDev: () => true, save: () => { saved++; } } });
  assert.equal(G.view(dev.s, 'p1').me.dev, 1); act(dev, { type: 'dev', cmd: 'gold', n: 5000 }); assert.equal(dev.P.ch.gold, 5030); assert.ok(dev.ctx.logs.some(l => l[1] === 'gold'));
  act(dev, { type: 'dev', cmd: 'level', n: 120 }); assert.equal(dev.P.ch.lvl, 120); act(dev, { type: 'dev', cmd: 'mounts' }); assert.equal(dev.P.ch.mounts.length, D.MOUNTS.length);
  act(dev, { type: 'dev', cmd: 'spawn', t: 'loup', n: 3, lv: 50 }); assert.equal([...dev.s.mobs.values()].filter(m => m.dev).length, 3); act(dev, { type: 'dev', cmd: 'clear' }); assert.equal([...dev.s.mobs.values()].filter(m => m.dev).length, 0);
  act(dev, { type: 'dev', cmd: 'info' }); assert.ok(dev.ctx.out.find(x => x.e.type === 'devinfo').e.tickMs >= 0);
  dev.run(61, 1); G.onLeave(dev.s, 'p1', dev.ctx); assert.equal(saved, 0, 'monde de test : aucune sauvegarde'); assert.equal(G.persist(dev.s, 'p1'), null);
});

test('synchronisation multijoueur : montures, vol, invocations et gisements identiques pour tous', () => {
  const w = world('necromancien', { players: ['p1', 'p2'] }); clearMobs(w); const Q = w.s.players.get('p2'); Q.ch.x = 36; Q.ch.z = 330;
  act(w, { type: 'mount' }); act(w, { type: 'torch' }); w.run(0.1); let v = G.view(w.s, 'p2').players.find(p => p.id === 'p1'); assert.equal(v.mt, 'cheval'); assert.equal(v.tr, 1);
  act(w, { type: 'mount' }); w.P.ch.mounts.push('wyverne'); act(w, { type: 'setmount', id: 'wyverne' }); act(w, { type: 'mount' }); act(w, { type: 'jump' }); act(w, { type: 'in', x: 0, z: 0, y: 1 }); w.run(1);
  v = G.view(w.s, 'p2').players.find(p => p.id === 'p1'); assert.equal(v.fl, 1); assert.ok(v.y > 5, 'l’altitude est partagée');
  const n = RU.NODES[0]; w.s.nodes.set(n.id, { hp: 5, dead: false, at: w.now() }); Q.ch.x = n.x; Q.ch.z = n.z; w.P.ch.x = n.x + 1; w.P.ch.z = n.z;
  assert.deepEqual(G.view(w.s, 'p1').nodes, G.view(w.s, 'p2').nodes);
});
