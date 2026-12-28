// =====================================================================
//  AETHORIA — MMORPG 3D (serveur autoritaire)
//  Le navigateur n'envoie que des intentions (direction, compétence,
//  cible…). Le serveur vérifie portée, recharge, ressource, pente et
//  collisions, calcule les dégâts, le butin et les quêtes.
//  Sections : personnages · déplacement · combat · monstres & boss ·
//             butin · quêtes & PNJ · donjons · réseau
// =====================================================================
const W = require('../public/games/aethoria/world.mjs');
const D = require('./aethoria/data');
const X = require('./aethoria/ext');
const RU = require('../public/games/aethoria/rules.mjs');

const TICK = 20, VIEW = 150, GCD = 0.8, MAX_CHARS = 4, BAG = 40, SAVE_EVERY = 60;
const NAME_RE = /^[A-Za-zÀ-ÖØ-öø-ÿ]{3,14}$/;
let NOW = null; // horloge figée pour les tests
const now = () => NOW ?? Date.now() / 1000;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (r, a) => a[Math.floor(r() * a.length)];
const R = Math.random;
const ALLMOBS = { ...D.MOBS, ...D.BOSSES };
const MOUNT = Object.fromEntries(D.MOUNTS.map(m => [m.id, m]));
const GRAV = 22, FLY_MAX = 90, BAG_LIFE = 120;
let WALLS = []; // murs magiques du salon en cours de calcul (lus par step)

// ---------------------------------------------------------------- personnages
const VERSION = 2;
const BAR_SIMPLE = ['mount', 'torch', 'dash', 'dodge', 'pets', ''];
const defaultBar = (c, old) => { const sk = (D.CLASSES[c.cls]?.skills || []).map(k => k.id), keep = Array.isArray(old) ? old.filter(x => sk.includes(x)) : [];
  const five = [...new Set([...keep, ...sk])].slice(0, 5); while (five.length < 5) five.push(''); return [...five.map(id => id && 'sk:' + id), 'pot:potion_vie', 'pot:potion_mana', 'mount', 'torch', 'dash']; };
// v2 : cheval de départ pour tous, matériaux, outils, rangs de sorts, barre de 10 cases, durabilité
function migrateChar(c) {
  c.mounts ||= []; if (!c.mounts.includes('cheval')) c.mounts.unshift('cheval'); if (!c.mounts.includes(c.mount)) c.mount = 'cheval';
  c.mountLook = c.mountLook | 0; c.mats ||= {}; c.tools ||= { pioche: 1 }; c.sr ||= {}; c.dashes ||= ['pas']; c.dashV ||= 'pas'; c.opt ||= { autoMats: true }; c.torch = true;
  for (const it of [...(c.inv || []), ...Object.values(c.equip || {})]) if (it && it.dur == null) it.dur = 100;
  if (!Array.isArray(c.bar) || c.bar.length !== 10) c.bar = defaultBar(c, c.bar);
  return c;
}
function migrate(save) { const s = save && typeof save === 'object' ? save : {}; s.chars ||= []; s.last ||= 0; s.chars.forEach(migrateChar); s.v = VERSION; return s; }
function newChar(a) {
  const K = D.CLASSES[a.cls], Ra = D.RACES[a.race];
  const look = { hair: clamp(a.look?.hair | 0, 0, 5), hairColor: /^#[0-9a-f]{6}$/i.test(a.look?.hairColor) ? a.look.hairColor : '#3b2a20', skin: clamp(a.look?.skin | 0, 0, Ra.skins.length - 1), eyes: /^#[0-9a-f]{6}$/i.test(a.look?.eyes) ? a.look.eyes : '#2563eb' };
  const ch = { id: Math.random().toString(36).slice(2, 10), name: a.name, race: a.race, cls: a.cls, sex: a.sex === 'f' ? 'f' : 'm', look, lvl: 1, xp: 0, gold: 30,
    x: 30 + R() * 10, z: 312 + R() * 6, inv: [], equip: {}, pots: { potion_vie: 5, potion_mana: 3, parchemin: 1 }, mounts: ['cheval'], mount: 'cheval', quests: { active: {}, done: [] }, explored: [], kills: 0, played: 0 };
  ch.equip.arme = item(1, 'commun', a.cls, 'arme'); ch.equip.torse = item(1, 'commun', a.cls, 'torse');
  return migrateChar(ch);
}
const charSummary = c => ({ name: c.name, race: c.race, cls: c.cls, sex: c.sex, lvl: c.lvl, rank: D.rankOf(c.lvl), look: c.look, region: W.regionAt(c.x, c.z).name, equip: visGear(c) });
const visGear = c => Object.fromEntries(Object.entries(c.equip).map(([k, it]) => [k, it && { r: it.rarity, w: it.weapon, fx: it.fx, lv: it.lv }]));
function refresh(P) { const ch = P.ch; P.st = D.stats(ch, Object.values(ch.equip)); P.hp = Math.min(P.hp ?? P.st.maxHp, P.st.maxHp); P.res = Math.min(P.res ?? (D.CLASSES[ch.cls].res === 'rage' ? 0 : P.st.maxRes), P.st.maxRes); }
const eff = (P, k) => P.effects.find(e => e.k === k && e.until > now());

// ---------------------------------------------------------------- objets
let UID = 1;
const rarityIdx = id => D.RARITIES.findIndex(r => r.id === id);
function rollRarity(min = 0, luck = 1) {
  const pool = D.RARITIES.slice(min); let t = pool.reduce((a, r, i) => a + r.w * (i ? luck : 1), 0), x = R() * t;
  for (let i = 0; i < pool.length; i++) { x -= pool[i].w * (i ? luck : 1); if (x <= 0) return pool[i].id; } return pool[0].id;
}
function item(lv, rarity, cls, slot) {
  const K = D.CLASSES[cls], ri = rarityIdx(rarity), Rr = D.RARITIES[ri];
  slot ||= R() < 0.3 ? 'arme' : pick(R, ['tete', 'torse', 'mains', 'jambes', 'pieds', 'anneau', 'amulette', ...(K.shield ? ['bouclier'] : [])]);
  const mat = [...D.MATERIALS].reverse().find(m => lv >= m[0])[1], it = { uid: 'i' + (UID++).toString(36) + Math.random().toString(36).slice(2, 6), slot, rarity, lv, stats: {}, plus: 0, dur: 100 };
  const main = K.phys ? (K.base.agi > K.base.str ? 'agi' : 'str') : K.base.spi > K.base.int ? 'spi' : 'int';
  if (slot === 'arme') { it.weapon = K.weapon; it.stats.dmg = Math.round((4 + lv * 2.3) * Rr.mult); it.name = `${D.WEAPONS[K.weapon]} ${mat}`; }
  else { it.stats.armor = Math.round((2 + lv * 1.1) * Rr.mult * ({ torse: 1.6, jambes: 1.3, tete: 1, mains: 0.8, pieds: 0.9, anneau: 0.3, amulette: 0.4, bouclier: 1.2 }[slot])); it.name = `${D.ARMOR_NAMES[slot]} ${mat}`; }
  it.stats[main] = Math.round((1 + lv * 0.5) * Rr.mult);
  for (let k = 1; k < ri + 1; k++) { const st = pick(R, ['str', 'agi', 'int', 'vit', 'spi']); it.stats[st] = (it.stats[st] || 0) + Math.round((1 + lv * 0.35) * Rr.mult * 0.6); }
  if (ri >= 1) it.name += ' ' + pick(R, D.AFFIXES);
  if (slot === 'arme' && ri >= 4) { const L = D.LEGENDARY.find(l => l.weapon === K.weapon); if (L) { it.name = L.name + (ri >= 6 ? ' (Divin)' : ri === 5 ? ' (Mythique)' : ''); it.el = L.el; it.fx = L.fx; it.stats.dmg = Math.round(it.stats.dmg * 1.15); } }
  it.price = Math.round((3 + lv * 2) * Rr.mult ** 2);
  return it;
}

// ---------------------------------------------------------------- monstres
function spawnPos(cx, cz, rad, size) {
  for (let i = 0; i < 40; i++) {
    const a = R() * 6.283, d = Math.sqrt(R()) * rad, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d;
    if (W.dungeonAt(x, z)) return [x, z];
    if (W.height(x, z) > 0.2 && W.slope(x, z) < 0.9 && !W.isLava(x, z)) { const [px, pz] = W.pushOut(x, z, size); if (Math.hypot(px - x, pz - z) < 0.01) return [x, z]; }
  }
  return [cx, cz];
}
function addMob(s, type, cx, cz, rad, o = {}) {
  const def = ALLMOBS[type], lv = o.lv || def.lv, [x, z] = spawnPos(cx, cz, rad, def.size * 0.6);
  const st = D.mobStats(def, lv), m = { id: s.mid++, type, def, lv, x, z, hx: x, hz: z, rad, cx, cz, a: R() * 6.28, hp: st.maxHp, ...st, state: 'idle', target: null, atkAt: 0, wanderAt: 0, tags: new Map(), effects: [], dead: false, atk: 0, ...o };
  s.mobs.set(m.id, m); return m;
}
const mobFx = (m, k) => m.effects.find(e => e.k === k && e.until > now());

// ---------------------------------------------------------------- module
module.exports = {
  id: 'aethoria',
  name: 'Aethoria',
  description: 'MMORPG 3D en monde ouvert : 6 races, 10 classes, niveaux 1 à 200, rangs F → DIVIN, 7 régions, 3 donjons, boss à phases, butin du commun au mythique, montures.',
  category: 'Aventure', icon: '🏰', color: '#0ea5e9', order: 0, joinInProgress: true,
  tags: ['🌍 Monde ouvert 3D', '💾 Sauvegardé', '👥 Jusqu’à 50'],
  rules: `<ul><li><b>ZQSD / WASD</b> se déplacer (relatif à la caméra) · <b>Maj</b> courir · <b>Espace</b> sauter · <b>F</b> esquive (invulnérable un court instant) · <b>X</b> (maintenir) parer.</li>
    <li><b>Clic gauche</b> sur un monstre : cible + attaque automatique · <b>Tab</b> cible suivante · <b>1 à 5</b> compétences · <b>H</b> potion de vie · <b>J</b> potion de mana.</li>
    <li><b>Clic droit maintenu</b> (ou glisser) : tourner la caméra · <b>molette</b> : zoom · <b>E</b> parler / entrer · <b>G</b> monture.</li>
    <li>Fenêtres : <b>I</b> sac et équipement · <b>C</b> personnage · <b>L</b> quêtes · <b>M</b> carte · <b>Entrée</b> discussion. Les touches se changent avec ⌨️.</li>
    <li>Évitez les zones rouges des boss (esquive !). Suivez la quête du Capitaine Aldric à Valoria.</li></ul>`,
  settings: [{ key: 'test', label: 'Monde de test (outils développeur, rien n’est sauvegardé)', type: 'toggle', default: false, help: 'Menu K pour les comptes administrateurs uniquement' }], minPlayers: 1, maxPlayers: 50, tickRate: TICK,

  create(players, ctx, settings) {
    const s = { players: new Map(), mobs: new Map(), mid: 1, hits: [], tele: [], tid: 1, dun: {}, saveAt: now() + SAVE_EVERY, t0: now(), test: !!settings?.test,
      nodes: new Map(), bags: new Map(), bid: 1, projs: [], prid: 1, pets: new Map(), petid: 1, zones: [], walls: [], zid: 1, weather: { k: 'clair', until: now() + 600 }, perf: { ms: 0 } };
    for (const [type, n, cx, cz, rad] of D.SPAWNS) for (let i = 0; i < n; i++) addMob(s, type, cx, cz, rad);
    for (const p of players) this.onJoin(s, p, ctx);
    return s;
  },
  onJoin(s, p, ctx) {
    const save = migrate(ctx?.load?.(p.id) || null);
    // monde de test : rien n'est jamais sauvegardé (personnages clonés)
    s.players.set(p.id, { pid: p.id, acc: p.name, guest: !!ctx?.isGuest?.(p.id) || s.test, test: s.test, dev: !!(s.test && ctx?.isDev?.(p.id)), save, ch: null, effects: [], cds: {}, gcd: 0, input: { x: 0, z: 0, y: 0, run: 0, block: 0, glide: 0 }, target: null, dead: false, autoAt: 0, face: 0, mount: false,
      air: 0, vy: 0, jumps: 0, alt: 0, fly: false, sta: 100, msta: null, cur: 0, torch: false, txn: new Map(), combo: 0, petOrder: 'attack' });
  },
  onLeave(s, id, ctx) { const P = s.players.get(id); if (!P) return; this.persistChar(P); if (!P.guest) ctx?.save?.(id, P.save); for (const q of [...s.pets.values()]) if (q.owner === id) s.pets.delete(q.id); s.players.delete(id); },
  persistChar(P) {
    if (!P.ch || P.test) return; const c = P.ch, keep = { x: c.x, z: c.z };
    if (W.inDungeon(c.x)) { const Dg = W.dungeonAt(c.x, c.z); [c.x, c.z] = Dg ? Dg.back : [0, 0]; }
    P.save.chars[P.save.last] = JSON.parse(JSON.stringify(c)); c.x = keep.x; c.z = keep.z;
  },
  persist(s, id) { const P = s.players.get(id); if (!P || P.guest) return null; this.persistChar(P); return P.save; },
  results() { return null; },

  // ------------------------------------------------------------ boucle
  tick(s, dt, ctx) {
    const t = now(), t0 = performance.now(); WALLS = s.walls;
    for (const P of s.players.values()) if (P.ch) tickPlayer(s, P, dt, t, ctx);
    tickProjs(s, dt, ctx); tickPets(s, dt, t, ctx); tickWorld(s, t, ctx);
    for (const m of s.mobs.values()) tickMob(s, m, dt, t, ctx);
    // impacts différés (projectiles en vol)
    for (let i = s.hits.length - 1; i >= 0; i--) { const h = s.hits[i]; if (t >= h.at) { s.hits.splice(i, 1); h.fn(); } }
    // attaques télégraphiées des boss
    for (let i = s.tele.length - 1; i >= 0; i--) { const T = s.tele[i]; if (t >= T.at) { s.tele.splice(i, 1); resolveTele(s, T, ctx); } }
    if (t > s.saveAt) { s.saveAt = t + SAVE_EVERY; for (const P of s.players.values()) if (P.ch && !P.guest) { this.persistChar(P); ctx?.save?.(P.pid, P.save); } }
    s.perf.ms = s.perf.ms * 0.95 + (performance.now() - t0) * 0.05;
  },

  // ------------------------------------------------------------ actions du navigateur (non fiables)
  onAction(s, id, a, ctx) {
    const P = s.players.get(id); if (!P || !a || typeof a !== 'object') return;
    const t = now(), nope = text => ctx.emit({ type: 'nope', text }, id);
    if (!P.ch) {
      if (a.type === 'create') {
        const name = String(a.name || '').trim();
        if (!NAME_RE.test(name)) return nope('Nom : 3 à 14 lettres');
        if (!D.RACES[a.race] || !D.CLASSES[a.cls]) return nope('Race ou classe inconnue');
        if (P.save.chars.length >= MAX_CHARS) return nope(`${MAX_CHARS} personnages maximum`);
        if (P.save.chars.some(c => c.name.toLowerCase() === name.toLowerCase())) return nope('Nom déjà utilisé');
        P.save.chars.push(newChar({ ...a, name })); if (!P.guest) ctx.save?.(id, P.save); return;
      }
      if (a.type === 'delete') { const i = a.i | 0; if (P.save.chars[i]) { P.save.chars.splice(i, 1); if (!P.guest) ctx.save?.(id, P.save); } return; }
      if (a.type === 'play') { const i = a.i | 0, c = P.save.chars[i]; if (!c) return; P.save.last = i; P.ch = P.test ? JSON.parse(JSON.stringify(c)) : c; P.hp = null; P.res = null; refresh(P); P.hp = P.st.maxHp; P.region = null; ctx.emit({ type: 'banner', text: 'Bienvenue en Aethoria', sub: c.name + ' · rang ' + D.rankOf(c.lvl) }, id); return; }
      return;
    }
    const ch = P.ch;
    switch (a.type) {
      case 'in': { let x = +a.x || 0, z = +a.z || 0; const L = Math.hypot(x, z); if (!(L <= 1)) { x = L > 1 ? x / L : 0; z = L > 1 ? z / L : 0; } P.input = { x, z, y: clamp(+a.y || 0, -1, 1), run: a.run ? 1 : 0, block: a.block ? 1 : 0, glide: a.glide ? 1 : 0 }; if (Number.isFinite(+a.f)) P.face = +a.f; return; }
      case 'jump': return jump(s, P, a, ctx);
      case 'dash': return dashAct(s, P, a, ctx);
      case 'dashv': if (ch.dashes.includes(a.id)) ch.dashV = a.id; return;
      case 'mab': return mountAbility(s, P, a.i | 0, ctx);
      case 'setmount': { if (!ch.mounts.includes(a.id)) return; if (P.mount) return nope('Descendez d’abord'); ch.mount = a.id; if (a.id === 'cheval') ch.mountLook = clamp(a.look | 0, 0, MOUNT.cheval.looks.length - 1); return; }
      case 'torch': if (!P.dead) { P.torch = !P.torch; ctx.emit({ type: 'torch', id, on: P.torch ? 1 : 0 }, near(s, ch)); } return;
      case 'mine': return mine(s, P, a, ctx);
      case 'loot': return lootBag(s, P, a, ctx);
      case 'opt': ch.opt.autoMats = !!a.autoMats; return;
      case 'forge': return forge(s, P, a, ctx);
      case 'shop': return shopBuy(s, P, a, ctx);
      case 'pet': { if (a.o === 'dismiss') { for (const q of [...s.pets.values()]) if (q.owner === id) s.pets.delete(q.id); return; } if (['attack', 'follow', 'stay'].includes(a.o)) { P.petOrder = a.o; for (const q of s.pets.values()) if (q.owner === id) { q.order = a.o; q.hx = q.x; q.hz = q.z; } } return; }
      case 'dev': return devCmd(this, s, P, a, ctx);
      case 'target': { const m = s.mobs.get(a.id | 0); P.target = m && !m.dead && dist(m, ch) < 60 ? m.id : null; return; }
      case 'dodge': return dodge(s, P, a, ctx);
      case 'skill': return cast(s, P, a, ctx);
      case 'mount': {
        if (P.mount) { if (P.fly && P.alt > 2) return nope('Atterrissez avant de descendre'); dismount(s, P, ctx); return; }
        if (!ch.mounts.length) return nope('Aucune monture (écuries de Valoria)');
        if (t - (P.combatAt || 0) < 4 || W.inDungeon(ch.x) || P.air > 0) return nope('Impossible en combat, en l’air ou en donjon');
        const id2 = ch.mounts.includes(ch.mount) ? ch.mount : ch.mounts[0], Mt = MOUNT[id2];
        if (Mt.magic && D.CLASSES[ch.cls].res !== 'mana') return nope('Le balai ne répond qu’aux lanceurs de sorts');
        P.mount = id2; P.msta ??= Mt.stamina; P.cur = 0; ctx.emit({ type: 'mount', id, m: id2 }, near(s, ch)); return;
      }
      case 'pot': {
        const k = a.k === 'potion_mana' ? 'potion_mana' : a.k === 'parchemin' ? 'parchemin' : 'potion_vie', C = D.CONSUMABLES[k];
        if (!(ch.pots[k] > 0) || P.dead) return nope('Plus de ' + C.name.toLowerCase());
        if ((P.cds['pot:' + k] || 0) > t) return nope('Pas encore prêt');
        ch.pots[k]--; P.cds['pot:' + k] = t + (C.recall ? 30 : 10);
        if (C.heal) { P.hp = Math.min(P.st.maxHp, P.hp + P.st.maxHp * C.heal); ctx.emit({ type: 'dmg', x: ch.x, z: ch.z, n: Math.round(P.st.maxHp * C.heal), heal: 1, to: 'p' }, near(s, ch)); }
        if (C.mana) P.res = Math.min(P.st.maxRes, P.res + P.st.maxRes * C.mana);
        if (C.recall) { P.recallAt = t + 3; ctx.emit({ type: 'info', text: 'Retour à Valoria dans 3 s…' }, id); }
        return;
      }
      case 'talk': return talk(s, P, a.npc, ctx);
      case 'accept': { const q = D.QUESTS.find(q => q.id === a.id); if (!q || !canTake(ch, q) || !npcNear(ch, q.giver)) return; ch.quests.active[q.id] = 0; ctx.emit({ type: 'quest', name: q.name, text: q.text }, id); checkTalk(s, P, ctx); return talk(s, P, q.giver, ctx); }
      case 'turnin': return turnIn(s, P, a.id, ctx);
      case 'abandon': delete ch.quests.active[a.id]; return;
      case 'buy': {
        const n = npcNear(ch, a.npc); if (!n || !['shop', 'mounts'].includes(n.role)) return;
        if (n.role === 'shop') { const C = D.CONSUMABLES[a.k]; if (!C) return; const q = clamp(a.n | 0 || 1, 1, 20); if (ch.gold < C.price * q) return nope('Pas assez d’or'); ch.gold -= C.price * q; ch.pots[a.k] = (ch.pots[a.k] || 0) + q; }
        else { const Mt = MOUNT[a.k]; if (!Mt || !Mt.price || ch.mounts.includes(Mt.id)) return; if (ch.lvl < Mt.lv) return nope('Niveau ' + Mt.lv + ' requis'); if (Mt.magic && D.CLASSES[ch.cls].res !== 'mana') return nope('Réservé aux personnages à mana'); if (ch.gold < Mt.price) return nope('Pas assez d’or'); ch.gold -= Mt.price; ch.mounts.push(Mt.id); ch.mount = Mt.id; ctx.emit({ type: 'banner', text: 'Nouvelle monture', sub: Mt.name + ' — touche G' }, id); }
        return talk(s, P, a.npc, ctx);
      }
      case 'sell': { const n = npcNear(ch, a.npc); if (!n || n.role !== 'shop') return; const i = ch.inv.findIndex(x => x.uid === a.uid); if (i < 0) return; ch.gold += ch.inv[i].price; ch.inv.splice(i, 1); return; }
      case 'equip': {
        const i = ch.inv.findIndex(x => x.uid === a.uid); if (i < 0) return; const it = ch.inv[i];
        if (it.lv > ch.lvl) return nope('Niveau ' + it.lv + ' requis');
        if (it.slot === 'arme' && !D.CLASSES[ch.cls].weapons.includes(it.weapon)) return nope('Arme d’une autre classe');
        if (it.slot === 'bouclier' && !D.CLASSES[ch.cls].shield) return nope('Votre classe ne porte pas de bouclier');
        ch.inv.splice(i, 1); if (ch.equip[it.slot]) ch.inv.push(ch.equip[it.slot]); ch.equip[it.slot] = it; refresh(P); return;
      }
      case 'unequip': { const it = ch.equip[a.slot]; if (!it || a.slot === 'arme') return; if (ch.inv.length >= BAG) return nope('Sac plein'); ch.inv.push(it); delete ch.equip[a.slot]; refresh(P); return; }
      case 'upgrade': return forge(s, P, { op: 'up', npc: a.npc, slot: a.slot }, ctx);
      case 'enter': {
        const pl = W.PLACES.find(p => p.kind === 'donjon' && dist(p, ch) < 14), Dg = pl && W.DUNGEONS[pl.id]; if (!Dg) return;
        if (ch.lvl < Dg.lv - 12) return nope('Niveau ' + (Dg.lv - 12) + ' conseillé au minimum');
        enterDungeon(s, Dg); dismount(s, P, ctx); ch.x = Dg.entry.x + 3; ch.z = Dg.entry.z; ctx.emit({ type: 'banner', text: Dg.name, sub: 'Donjon · niveau ' + Dg.lv }, id); return;
      }
      case 'leave': { const Dg = W.dungeonAt(ch.x, ch.z); if (!Dg || Math.hypot(ch.x - Dg.exit.x, ch.z - Dg.exit.z) > 8) return; [ch.x, ch.z] = Dg.back; return; }
      case 'chat': { const text = String(a.text || '').slice(0, 200).trim(); if (!text) return; if (t - (P.chatAt || 0) < 0.7) return; P.chatAt = t; ctx.emit({ type: 'chat', from: ch.name, cls: ch.cls, text }); return; }
      case 'tp': if (process.env.AE_DEBUG === '1' || P.test && ctx.isDev?.(id)) { ch.x = +a.x || 0; ch.z = +a.z || 0; if (a.lvl) { ch.lvl = clamp(a.lvl | 0, 1, D.MAX_LEVEL); refresh(P); } if (a.tod != null) s.t0 = now() - ((+a.tod - 0.3 + 1) % 1) * 1200; } return; // réservé aux tests (désactivé en production)
      case 'emote': if (['victoire', 'salut', 'danse'].includes(a.e)) ctx.emit({ type: 'emote', id, e: a.e }, near(s, ch)); return;
      case 'bar': if (Array.isArray(a.bar) && a.bar.length === 10 && a.bar.every(x => barOk(ch, x))) ch.bar = a.bar.map(String); return;
    }
  },

  // ------------------------------------------------------------ vue envoyée à chaque joueur
  view(s, id) {
    const P = s.players.get(id); if (!P) return null;
    if (!P.ch) return { screen: 'chars', chars: P.save.chars.map(charSummary), guest: P.guest };
    const ch = P.ch, t = now(), players = [], mobs = [];
    for (const Q of s.players.values()) if (Q.ch && Q !== P && dist(Q.ch, ch) < VIEW && !eff(Q, 'stealth')) // invisible : vraiment absent de la vue des autres
      players.push({ id: Q.pid, n: Q.ch.name, x: +Q.ch.x.toFixed(2), z: +Q.ch.z.toFixed(2), y: +(Q.air + Q.alt).toFixed(2), fl: Q.fly ? 1 : 0, f: +Q.face.toFixed(2), c: Q.ch.cls, ra: Q.ch.race, sx: Q.ch.sex, lk: Q.ch.look, l: Q.ch.lvl, hp: Math.round(Q.hp / Q.st.maxHp * 100), d: Q.dead ? 1 : 0, mt: Q.mount || 0, ml: Q.ch.mountLook, b: Q.input.block, g: visGear(Q.ch), tr: Q.torch ? 1 : 0, tf: eff(Q, 'ours') ? 1 : 0 });
    for (const m of s.mobs.values()) if (!m.dead && Math.abs(m.x - ch.x) < VIEW && Math.abs(m.z - ch.z) < VIEW && dist(m, ch) < VIEW)
      mobs.push({ id: m.id, t: m.type, x: +m.x.toFixed(2), z: +m.z.toFixed(2), a: +m.a.toFixed(2), hp: Math.round(m.hp / m.maxHp * 1000) / 10, l: m.lv, s: m.state === 'chase' || m.state === 'attack' ? 1 : 0 });
    const tg = P.target && s.mobs.get(P.target), Mt = P.mount && MOUNT[P.mount], near2 = o => Math.abs(o.x - ch.x) < 120 && Math.abs(o.z - ch.z) < 120;
    const nodes = []; for (const [nid, st] of s.nodes) { const n = RU.NODES[nid]; if (near2(n)) nodes.push([nid, Math.round(st.hp / nodeHp(n) * 100), st.dead ? 1 : 0]); }
    const known = [...D.CLASSES[ch.cls].skills.filter(k => k.lv <= ch.lvl).map(k => k.id), ...Object.keys(ch.sr).filter(k => X.SPELLS[k])];
    return {
      screen: 'world', pid: id, tod: ((t - s.t0) / 1200 + 0.3) % 1,
      me: { name: ch.name, cls: ch.cls, race: ch.race, sex: ch.sex, look: ch.look, lvl: ch.lvl, xp: ch.xp, need: D.xpNeed(ch.lvl), rank: D.rankOf(ch.lvl), gold: ch.gold, x: +ch.x.toFixed(2), z: +ch.z.toFixed(2),
        hp: Math.round(P.hp), maxHp: P.st.maxHp, res: Math.round(P.res), maxRes: P.st.maxRes, st: { power: Math.round(P.st.power), heal: Math.round(P.st.heal), def: Math.round(P.st.def), crit: +P.st.crit.toFixed(1), speed: +P.st.speed.toFixed(2), str: Math.round(P.st.str), agi: Math.round(P.st.agi), int: Math.round(P.st.int), vit: Math.round(P.st.vit), spi: Math.round(P.st.spi) },
        dead: P.dead ? Math.max(0, Math.ceil(P.respawnAt - t)) || 1 : 0, mount: P.mount || 0, mounts: ch.mounts, active: ch.mount, mountLook: ch.mountLook, inv: ch.inv, equip: ch.equip, pots: ch.pots, quests: ch.quests, bar: ch.bar,
        cds: Object.fromEntries([...known, ...(Mt ? Mt.abilities.map(b => 'mab:' + b.id) : []), 'dash', 'dodge'].map(k => [k, Math.max(0, +((P.cds[k] || 0) - t).toFixed(1))])), gcd: Math.max(0, +(P.gcd - t).toFixed(2)), dodge: Math.max(0, +((P.cds.dodge || 0) - t).toFixed(1)),
        air: +P.air.toFixed(2), vy: +P.vy.toFixed(2), alt: +P.alt.toFixed(2), fly: P.fly ? 1 : 0, jumps: P.jumps, sta: Math.round(P.sta), msta: Mt ? Math.round(P.msta) : 0, mstaMax: Mt ? Mt.stamina : 0, cur: +P.cur.toFixed(2),
        mats: ch.mats, tools: ch.tools, sr: ch.sr, known, dashV: ch.dashV, dashes: ch.dashes, torch: P.torch ? 1 : 0, combo: P.combo, opt: ch.opt, dev: P.dev ? 1 : 0, test: P.test ? 1 : 0, explored: ch.explored.length,
        st2: { sp: P.st.sp || 0, mana: P.st.mana || 0, haste: P.st.haste || 0, set: P.st.set || 0 },
        fx: P.effects.filter(e => e.until > t).map(e => ({ k: e.k, n: e.name, r: Math.ceil(e.until - t) })), region: P.region, block: P.input.block },
      target: tg && !tg.dead ? { id: tg.id, t: tg.type, l: tg.lv, hp: Math.round(tg.hp), max: tg.maxHp, fx: tg.effects.filter(e => e.until > t).map(e => e.k) } : null,
      players, mobs, nodes, weather: s.weather.k,
      bags: [...s.bags.values()].filter(b => b.owner === id && near2(b)).map(b => ({ id: b.id, x: b.x, z: b.z, items: b.items, mats: b.mats, r: Math.ceil(b.until - t) })),
      pets: [...s.pets.values()].filter(near2).map(q => ({ id: q.id, k: q.kind, o: q.owner, x: +q.x.toFixed(2), z: +q.z.toFixed(2), a: +q.a.toFixed(2), hp: Math.round(q.hp / q.maxHp * 100), m: q.mv ? 1 : 0, r: q.until ? Math.ceil(q.until - t) : 0, or: q.order })),
      zones: [...s.zones, ...s.walls].filter(near2).map(z => ({ id: z.id, k: z.ax != null ? 'wall' : 'zone', x: +z.x.toFixed(1), z: +z.z.toFixed(1), rad: z.rad || 0, ax: z.ax ?? 0, az: z.az ?? 0, el: z.el, b: z.block ? 1 : 0 })),
      tele: s.tele.filter(T => Math.abs(T.x - ch.x) < VIEW && Math.abs(T.z - ch.z) < VIEW).map(T => ({ id: T.id, k: T.k, x: +T.x.toFixed(1), z: +T.z.toFixed(1), r: T.r, r0: T.r0 || 0, a: T.a || 0, w: T.w || 0, p: +clamp(1 - (T.at - t) / T.dur, 0, 1).toFixed(2) })),
    };
  },
  staticData() {
    return { races: D.RACES, classes: D.CLASSES, secret: D.SECRET_CLASSES, mobs: ALLMOBS, rarities: D.RARITIES, slots: D.SLOTS, weapons: D.WEAPONS, legendary: D.LEGENDARY, consumables: D.CONSUMABLES, mounts: D.MOUNTS, npcs: D.NPCS, quests: D.QUESTS, ranks: D.RANKS, maxLevel: D.MAX_LEVEL, bag: BAG,
      spells: X.SPELLS, schools: X.SCHOOLS, pets: X.PETS, mats: X.MATS, ores: RU.ORES, pickaxes: RU.PICKAXES, recipes: X.RECIPES, setNames: X.SET_NAMES, wands: X.WANDS, dashes: X.DASHES, elixirs: X.ELIXIRS, capes: X.CAPES, weather: X.WEATHER, elements: D.ELEMENTS };
  },
};

// ---------------------------------------------------------------- joueurs
const near = (s, p, r = VIEW) => [...s.players.values()].filter(Q => Q.ch && dist(Q.ch, p) < r).map(Q => Q.pid);
function tickPlayer(s, P, dt, t, ctx) {
  const ch = P.ch; ch.played += dt;
  if (P.dead) {
    if (t >= P.respawnAt) { P.dead = false; refresh(P); P.hp = Math.round(P.st.maxHp * 0.6); const Dg = W.dungeonAt(ch.x, ch.z); if (Dg) { ch.x = Dg.entry.x + 3; ch.z = Dg.entry.z; } else { const pl = nearestTown(ch); ch.x = pl.x + 4; ch.z = pl.z + 4; } P.effects = []; ctx.emit({ type: 'info', text: 'Vous revenez à la vie' }, P.pid); }
    return;
  }
  // régénération, ressource et effets
  const K = D.CLASSES[ch.cls], inCombat = t - (P.combatAt || 0) < 5;
  P.hp = Math.min(P.st.maxHp, P.hp + (inCombat ? P.st.regen : P.st.regen * 6 + P.st.maxHp * 0.01) * dt);
  P.res = K.res === 'rage' ? Math.max(0, P.res - (inCombat ? 0 : 6 * dt)) : Math.min(P.st.maxRes, P.res + (K.res === 'energie' ? 14 : 1.2 + P.st.spi * 0.08) * dt * (inCombat ? 1 : 2.5) * (eff(P, 'focus') ? 2 : 1));
  for (const e of P.effects) if (e.k === 'hot' && e.until > t && t >= e.next) { e.next = t + 1; heal(s, P, P, e.v, ctx); }
  if (P.effects.length && P.effects.some(e => e.until <= t)) { P.effects = P.effects.filter(e => e.until > t); }
  if (P.recallAt && t >= P.recallAt) { P.recallAt = 0; ch.x = 0; ch.z = 4; P.mount = false; }
  // déplacement : vitesse, endurance, saut, vol et obstacles sont décidés ici
  movePlayer(s, P, dt, t, ctx);
  // régions et exploration
  if (!W.inDungeon(ch.x)) {
    const rg = W.regionAt(ch.x, ch.z); if (rg.id !== P.region) { P.region = rg.id; ctx.emit({ type: 'zone', name: rg.name, lv: rg.lv, safe: !!rg.safe, id: rg.id }, P.pid); }
    for (const pl of W.PLACES) if (!ch.explored.includes(pl.id) && dist(pl, ch) < 28) { ch.explored.push(pl.id); ctx.emit({ type: 'info', text: 'Lieu découvert : ' + pl.name }, P.pid); for (const Mt of D.MOUNTS) if (Mt.explore && ch.explored.length >= Mt.explore && !ch.mounts.includes(Mt.id)) grantMount(P, Mt.id, ctx); progress(s, P, 'explore', pl.id, ctx); }
  } else if (P.region !== 'donjon') P.region = 'donjon';
  // attaque automatique sur la cible
  const m = P.target && s.mobs.get(P.target);
  if (m && (m.dead || dist(m, ch) > 60)) P.target = null;
  else if (m && t >= P.autoAt && !P.input.block && !P.mount) {
    const bear = eff(P, 'ours'), reach = (bear ? 3.2 : K.range) + m.def.size * 0.6;
    if (dist(m, ch) <= reach) {
      P.autoAt = t + (K.range > 10 ? 1.6 : 1.3); P.face = Math.atan2(m.x - ch.x, m.z - ch.z);
      const el = ch.equip.arme?.el || 'physique';
      if (K.range > 10 && !bear) fireProj(s, P, m, { pw: P.st.power * 0.6, el, r: K.range + 4, auto: 1 }, ctx);
      else { ctx.emit({ type: 'swing', id: P.pid }, near(s, ch)); hitMob(s, P, m, P.st.power * 0.6, el, ctx); }
      if (K.res === 'rage') P.res = Math.min(100, P.res + 6);
    }
  }
}
function nearestTown(ch) { let b = null; for (const pl of W.PLACES) if (pl.kind === 'village' || pl.kind === 'ville') if (!b || dist(pl, ch) < dist(b, ch)) b = pl; return b; }
function dodge(s, P, a, ctx) {
  const t = now(), ch = P.ch; if (P.dead || (P.cds.dodge || 0) > t || eff(P, 'stun')) return;
  let x = +a.x || P.input.x, z = +a.z || P.input.z; const L = Math.hypot(x, z); if (L < 0.1) { x = -Math.sin(P.face); z = -Math.cos(P.face); } else { x /= L; z /= L; }
  P.cds.dodge = t + 2.2; P.iframe = t + 0.45; P.mount = false; P.dash = { t0: t, d: 0.25, x0: ch.x, z0: ch.z, dx: x * 6, dz: z * 6 };
  ctx.emit({ type: 'dodge', id: P.pid, x, z }, near(s, ch));
}
function hurtPlayer(s, P, dmg, el, ctx, src) {
  const t = now(); if (P.dead || !P.ch) return;
  if (P.iframe > t) { ctx.emit({ type: 'dmg', x: P.ch.x, z: P.ch.z, n: 'Esquive', to: 'p' }, P.pid); return; }
  if (eff(P, 'evasion') && R() < 0.5) { ctx.emit({ type: 'dmg', x: P.ch.x, z: P.ch.z, n: 'Raté', to: 'p' }, P.pid); return; }
  let d = D.mitigate(dmg, P.st.def) * (el !== 'physique' ? 1 - (D.RACES[P.ch.race].res || 0) / 100 : 1);
  if (P.input.block) { d *= 0.35; if (D.CLASSES[P.ch.cls].res === 'rage') P.res = Math.min(100, P.res + 4); }
  const Mt = P.mount && MOUNT[P.mount]; if (Mt) d *= 1 - Mt.resist; if (eff(P, 'ours')) d *= 0.7; const sto = eff(P, 'stone'); if (sto) d *= 1 - sto.v;
  const sh = eff(P, 'shield'); if (sh) { const ab = Math.min(sh.v, d); sh.v -= ab; d -= ab; if (sh.v <= 0) sh.until = 0; }
  d = Math.round(d); P.hp -= d; P.combatAt = t; P.recallAt = 0;
  if (Mt && !P.fly && Mt.resist < 0.3) dismount(s, P, ctx); // les montures robustes (rhinocéros, dragon) ne désarçonnent pas
  if (D.CLASSES[P.ch.cls].res === 'rage') P.res = Math.min(100, P.res + d / P.st.maxHp * 60);
  ctx.emit({ type: 'dmg', x: P.ch.x, z: P.ch.z, n: d, to: 'p', id: P.pid, b: P.input.block ? 1 : 0 }, near(s, P.ch, 60));
  if (P.hp <= 0) { P.hp = 0; P.dead = true; P.respawnAt = t + 6; P.target = null; P.dash = null; dismount(s, P, ctx); P.air = P.vy = 0; P.torch = false;
    for (const it of Object.values(P.ch.equip)) if (it) it.dur = Math.max(0, (it.dur ?? 100) - 10); // usure : à réparer chez un forgeron
    ctx.emit({ type: 'died', id: P.pid, by: src }, near(s, P.ch)); }
}
function heal(s, from, P, v, ctx) { if (P.dead) return; const n = Math.round(Math.min(v, P.st.maxHp - P.hp)); P.hp += n; if (n > 0) ctx.emit({ type: 'dmg', x: P.ch.x, z: P.ch.z, n, heal: 1, to: 'p' }, near(s, P.ch, 60)); }

// ---------------------------------------------------------------- compétences
// une compétence de classe (débloquée au niveau) ou un sort d'école appris (ch.sr), avec son rang 1 à 5
function skillOf(ch, id) {
  const K = D.CLASSES[ch.cls]; let sk = K.skills.find(x => x.id === id), school = false;
  if (!sk) { sk = X.SPELLS[id]; if (!sk || !(id in ch.sr) || !K.schools.includes(sk.school)) return null; school = true; }
  return { sk, rank: clamp(ch.sr[id] || 1, 1, 5), school };
}
const isBehind = (P, m) => { let da = Math.atan2(P.ch.x - m.x, P.ch.z - m.z) - m.a; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) > 1.9; };
function cast(s, P, a, ctx) {
  const t = now(), ch = P.ch, K = D.CLASSES[ch.cls], so = skillOf(ch, a.id), st = P.st;
  const nope = text => ctx.emit({ type: 'nope', text }, P.pid);
  if (!so || P.dead) return; const { sk, rank } = so, kind = sk.kind || 'dmg';
  if (ch.lvl < sk.lv) return nope('Niveau ' + sk.lv + ' requis');
  if (eff(P, 'stun')) return nope('Étourdi');
  // modificateurs : rang du sort, arme magique (puissance, coût, recharge, élément)
  const haste = 1 - Math.min(0.5, (st.haste || 0) / 100), cd = sk.cd * (1 - 0.05 * (rank - 1)) * haste, cost = Math.round(sk.cost * (1 + 0.05 * (rank - 1)) * (1 - Math.min(0.5, (st.mana || 0) / 100)));
  const free = P.nocd && P.test;
  if (!free && (P.gcd > t || (P.cds[sk.id] || 0) > t)) return nope('Pas encore prêt');
  if (!free && P.res < cost) return nope(K.res === 'mana' ? 'Pas assez de mana' : K.res === 'rage' ? 'Pas assez de rage' : 'Pas assez d’énergie');
  const tg = P.target && s.mobs.get(P.target), live = tg && !tg.dead ? tg : null;
  const needT = ['dmg', 'proj', 'prison', 'curse', 'behind', 'combo'].includes(kind), r = sk.r ?? 26;
  if (needT && !live) return nope('Aucune cible');
  if (needT && dist(live, ch) > r + live.def.size * 0.6) return nope('Trop loin');
  if (kind === 'combo' && !P.combo) return nope('Aucun enchaînement (utilisez d’abord vos frappes)');
  if (kind === 'multi' && !(live || mobsIn(s, ch.x, ch.z, r)[0])) return nope('Aucune cible');
  let px = ch.x, pz = ch.z; // point visé, ramené dans la portée (on ne fait pas confiance au navigateur)
  if (['point', 'zone', 'wall'].includes(kind) && (sk.r ?? 0) > 0) { if (live && a.x == null) { px = live.x; pz = live.z; } else if (a.x != null) { px = +a.x; pz = +a.z; if (!Number.isFinite(px) || !Number.isFinite(pz)) return; } else { px = ch.x + Math.sin(P.face) * 8; pz = ch.z + Math.cos(P.face) * 8; } const d = Math.hypot(px - ch.x, pz - ch.z); if (d > r) { px = ch.x + (px - ch.x) / d * r; pz = ch.z + (pz - ch.z) / d * r; } }
  if (!free) { P.res -= cost; P.cds[sk.id] = t + cd; P.gcd = t + GCD * haste; }
  dismount(s, P, ctx); P.combatAt = t;
  if (kind !== 'stealth') { const sv = eff(P, 'stealth'); if (sv && !['buff', 'shield', 'heal'].includes(kind)) sv.until = t + 0.05; }
  if (live) P.face = Math.atan2(live.x - ch.x, live.z - ch.z);
  const el = sk.el !== 'physique' ? sk.el : ch.equip.arme?.el || 'physique', to = near(s, ch);
  const pw = st.power * sk.pw * (1 + 0.12 * (rank - 1)) * (K.phys && !so.school ? 1 : 1 + (st.sp || 0) / 100) * (1 + (st['b_' + el] || 0) / 100);
  const fa = live ? Math.atan2(live.x - ch.x, live.z - ch.z) : P.face;
  ctx.emit({ type: 'cast', id: P.pid, sk: sk.id, cls: ch.cls, kind, el, x: ch.x, z: ch.z, tx: live?.x ?? px, tz: live?.z ?? pz, rad: sk.rad || sk.r || 0, a: fa, w: sk.w || 0, school: sk.school || null }, to);
  const onHit = m => { if (sk.stun) addMobFx(m, 'stun', sk.stun); if (sk.slow) addMobFx(m, 'slow', 4); if (sk.root) addMobFx(m, 'root', sk.root); if (sk.dot || sk.bleed) addMobFx(m, 'dot', 6, { v: st.power * (sk.dot || sk.bleed) * 0.35, by: P, el }); if (sk.combo) P.combo = Math.min(5, P.combo + 1);
    if (sk.push) { const L = Math.max(0.1, dist(m, ch)); [m.x, m.z] = W.move(m.x, m.z, m.x + (m.x - ch.x) / L * sk.push, m.z + (m.z - ch.z) / L * sk.push, m.def.size * 0.5); } };
  const allies = rad => [...s.players.values()].filter(Q => Q.ch && !Q.dead && dist(Q.ch, ch) <= rad);
  switch (kind) {
    case 'dmg': {
      const bonus = sk.backstab && isBehind(P, live) ? 1.8 : 1; if (bonus > 1) ctx.emit({ type: 'dmg', x: live.x, z: live.z, n: 'Dans le dos !', to: 'm' }, P.pid);
      hitMob(s, P, live, pw * bonus, el, ctx, sk.drain); onHit(live);
      if (sk.chain) { let last = live; const done = new Set([live.id]); for (let k = 1; k < sk.chain; k++) { const nx = mobsIn(s, last.x, last.z, 9).find(m => !done.has(m.id)); if (!nx) break; done.add(nx.id); ctx.emit({ type: 'arc', x: last.x, z: last.z, tx: nx.x, tz: nx.z, el }, to); hitMob(s, P, nx, pw * 0.7 ** k, el, ctx); last = nx; } }
      break;
    }
    case 'proj': fireProj(s, P, live, { pw, el, r, pierce: sk.pierce, splash: sk.splash, big: 1, onHit }, ctx); break;
    case 'multi': { const list = [live, ...mobsIn(s, ch.x, ch.z, r).filter(m => m !== live)].filter(Boolean).slice(0, sk.n || 3); for (const m of list) fireProj(s, P, m, { pw, el, r, onHit }, ctx); break; }
    case 'aoe': for (const m of mobsIn(s, ch.x, ch.z, sk.rad)) { hitMob(s, P, m, pw, el, ctx, sk.drain); onHit(m); } break;
    case 'point': s.hits.push({ at: t + 0.45, fn: () => { for (const m of mobsIn(s, px, pz, sk.rad)) { hitMob(s, P, m, pw, el, ctx); onHit(m); } } }); break;
    case 'cone': for (const m of mobsIn(s, ch.x, ch.z, sk.r)) { let da = Math.atan2(m.x - ch.x, m.z - ch.z) - fa; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < sk.w) { hitMob(s, P, m, pw, el, ctx); onHit(m); } } break;
    case 'line': { const dx = Math.sin(fa), dz = Math.cos(fa); for (const m of s.mobs.values()) { if (m.dead) continue; const u = (m.x - ch.x) * dx + (m.z - ch.z) * dz, v = Math.abs((m.x - ch.x) * dz - (m.z - ch.z) * dx); if (u > 0 && u < sk.r && v < 1.5 + m.def.size * 0.5) { hitMob(s, P, m, pw, el, ctx); onHit(m); } } break; }
    case 'zone': s.zones.push({ id: s.zid++, x: px, z: pz, rad: sk.rad, until: t + sk.dur, next: t + 0.3, pw, el, by: P, slow: sk.slow, pull: sk.pull }); break;
    case 'wall': { const ax = Math.cos(fa) * sk.len / 2, az = -Math.sin(fa) * sk.len / 2; s.walls.push({ id: s.zid++, x: px, z: pz, ax, az, until: t + sk.dur, next: t + 0.5, pw, el, by: P, block: !!sk.block }); break; }
    case 'prison': hitMob(s, P, live, pw, el, ctx); addMobFx(live, 'root', sk.dur); addMobFx(live, 'stun', sk.dur); break;
    case 'curse': addMobFx(live, 'curse', sk.dur); if (sk.pw) addMobFx(live, 'dot', sk.dur, { v: pw * 0.35, by: P, el }); break;
    case 'fear': for (const m of mobsIn(s, ch.x, ch.z, sk.rad)) { addMobFx(m, 'weak', sk.dur); addMobFx(m, 'slow', sk.dur); } break;
    case 'combo': hitMob(s, P, live, pw * (1 + 0.5 * P.combo), el, ctx); P.combo = 0; break;
    case 'fusion': { const mine = [...s.pets.values()].filter(q => q.owner === P.pid); if (!mine.length) { P.res += cost; P.cds[sk.id] = 0; return nope('Aucune invocation à fusionner'); }
      for (const q of mine) s.pets.delete(q.id); for (const m of mobsIn(s, ch.x, ch.z, sk.rad)) hitMob(s, P, m, pw * (1 + mine.length * 0.6), el, ctx); ctx.emit({ type: 'boom', x: ch.x, z: ch.z, r: sk.rad, el }, to); break; }
    case 'summon': summon(s, P, sk, rank, ctx); break;
    case 'heal': {
      const al = allies(sk.rad || sk.r), list = sk.rad ? al : [al.sort((a, b) => a.hp / a.st.maxHp - b.hp / b.st.maxHp)[0] || P];
      for (const Q of list) { if (sk.hot) Q.effects.push({ k: 'hot', name: sk.name, until: t + 8, next: t + 1, v: st.heal * sk.pw * 0.25 }); else heal(s, P, Q, st.heal * sk.pw * (1 + 0.12 * (rank - 1)), ctx); }
      break;
    }
    case 'shield': P.effects.push({ k: 'shield', name: sk.name, until: t + sk.dur, v: st.maxHp * sk.pw }); break;
    case 'aura': for (const Q of allies(sk.rad)) Q.effects.push({ k: 'shield', name: sk.name, until: t + sk.dur, v: Q.st.maxHp * sk.pw }); break;
    case 'bless': for (const Q of allies(sk.rad)) { Q.effects = Q.effects.filter(e => e.name !== sk.name); Q.effects.push({ k: 'fury', name: sk.name, until: t + sk.dur, v: sk.pw }); } break;
    case 'buff': P.effects.push({ k: sk.buff || (sk.dodge ? 'evasion' : 'fury'), name: sk.name, until: t + sk.dur, v: sk.pw }); break;
    case 'stealth': P.effects.push({ k: 'stealth', name: sk.name, until: t + sk.dur }); for (const m of s.mobs.values()) if (m.target === P.pid) { m.state = 'return'; m.target = null; } break;
    case 'transform': P.effects.push({ k: 'ours', name: sk.name, until: t + sk.dur, v: sk.pw }); break;
    case 'behind': { const bx = live.x - Math.sin(live.a) * (1.4 + live.def.size * 0.5), bz = live.z - Math.cos(live.a) * (1.4 + live.def.size * 0.5); const [nx, nz] = W.move(live.x, live.z, bx, bz); ch.x = nx; ch.z = nz; P.face = Math.atan2(live.x - nx, live.z - nz); P.effects.push({ k: 'ambush', name: sk.name, until: t + 4 }); break; }
    case 'leap': { const ax = P.input.x || Math.sin(P.face), az = P.input.z || Math.cos(P.face), L = Math.hypot(ax, az) || 1; if (P.air <= 0) { P.vy = 13; P.air = 0.01; P.jumps = 1; } P.dash = { t0: t, d: 0.6, x0: ch.x, z0: ch.z, dx: ax / L * sk.r, dz: az / L * sk.r, air: true }; break; }
    case 'dash': {
      let dx, dz;
      if (sk.r > 0 && live && dist(live, ch) <= sk.r + 2) { const L = Math.max(0.01, dist(live, ch)); dx = (live.x - ch.x) / L; dz = (live.z - ch.z) / L; const go = Math.max(0, L - 1.6); P.dash = { t0: t, d: 0.3, x0: ch.x, z0: ch.z, dx: dx * go, dz: dz * go, done: () => { if (!live.dead && sk.pw) { hitMob(s, P, live, pw, el, ctx); onHit(live); } } }; }
      else { const f = sk.r > 0 ? 1 : -1, ax = P.input.x || Math.sin(P.face), az = P.input.z || Math.cos(P.face), L = Math.hypot(ax, az) || 1; dx = ax / L * f; dz = az / L * f; P.dash = { t0: t, d: sk.pw ? 0.3 : 0.15, x0: ch.x, z0: ch.z, dx: dx * Math.abs(sk.r), dz: dz * Math.abs(sk.r) }; }
      P.iframe = t + 0.3; break;
    }
  }
}
const mobsIn = (s, x, z, r) => [...s.mobs.values()].filter(m => !m.dead && Math.hypot(m.x - x, m.z - z) < r + m.def.size * 0.6);
function addMobFx(m, k, d, o = {}) { if (m.def.boss && (k === 'stun' || k === 'root')) d *= 0.3; m.effects = m.effects.filter(e => e.k !== k); m.effects.push({ k, until: now() + d, next: now() + 1, ...o }); }
function hitMob(s, P, m, base, el, ctx, drain) {
  if (!m || m.dead || !P.ch) return; const t = now();
  const fury = eff(P, 'fury'), sv = eff(P, 'stealth'), amb = eff(P, 'ambush'), crit = sv || amb || R() * 100 < P.st.crit + (eff(P, 'focus')?.v || 0), Ra = D.RACES[P.ch.race];
  let d = base * (0.92 + R() * 0.16) * D.elemMult(el, m.def.el) * (crit ? 1.75 : 1) * (1 + (fury?.v || 0)) * (D.CLASSES[P.ch.cls].phys ? 1 + (Ra.phys || 0) / 100 : 1)
    * (sv ? 2 : 1) * (eff(P, 'ours') ? 1.3 : 1) * (mobFx(m, 'curse') ? 1.25 : 1);
  if (sv) sv.until = t; if (amb) amb.until = t; // la furtivité et l'embuscade se consomment au premier coup
  d = Math.max(1, Math.round(D.mitigate(d, m.armor) * (1 - Math.min(0.5, (m.lv - P.ch.lvl) * 0.03))));
  m.hp -= d; m.tags.set(P.pid, (m.tags.get(P.pid) || 0) + d); P.combatAt = t;
  if (m.state !== 'return') { if (!m.target || m.state === 'idle') m.target = P.pid; m.state = 'chase'; }
  if (drain) heal(s, P, P, d * drain, ctx);
  ctx.emit({ type: 'dmg', x: m.x, z: m.z, n: d, crit: crit ? 1 : 0, to: 'm', id: m.id, el, by: P.pid }, near(s, m, 80));
  if (m.hp <= 0) killMob(s, m, ctx);
}

// ---------------------------------------------------------------- monstres et boss
function tickMob(s, m, dt, t, ctx) {
  if (m.dead) { if (t >= m.respawnAt && !m.noRespawn) { const st = D.mobStats(m.def, m.lv); Object.assign(m, { dead: false, hp: st.maxHp, state: 'idle', target: null, tags: new Map(), effects: [], phase: 0, summons: 0 }); [m.x, m.z] = spawnPos(m.cx, m.cz, m.rad, m.def.size * 0.6); m.hx = m.x; m.hz = m.z; } return; }
  for (const e of m.effects) if (e.k === 'dot' && e.until > t && t >= e.next) { e.next = t + 1; if (e.by?.ch) hitMob(s, e.by, m, e.v, e.el, ctx); if (m.dead) return; }
  if (m.effects.length && m.effects.some(e => e.until <= t)) m.effects = m.effects.filter(e => e.until > t);
  const T = m.target != null && s.players.get(m.target);
  if (m.state === 'idle') {
    if (t > (m.lookAt || 0)) { m.lookAt = t + 0.5; // recherche de cibles 2 fois par seconde
      if (m.def.aggro) for (const P of s.players.values()) if (P.ch && !P.dead && !eff(P, 'stealth') && P.alt < 6 && Math.abs(P.ch.x - m.x) < 30 && dist(P.ch, m) < m.def.aggro * (P.ch.lvl > m.lv + 8 ? 0.4 : 1) && !W.REG[P.region]?.safe) { m.target = P.pid; m.state = 'chase'; if (m.def.boss) ctx.emit({ type: 'say', name: m.def.name, text: 'Qui ose me défier ?' }, near(s, m)); break; }
      if (t > m.wanderAt) { m.wanderAt = t + 4 + R() * 6; const a = R() * 6.28, r = R() * Math.min(8, m.rad); m.wx = m.hx + Math.sin(a) * r; m.wz = m.hz + Math.cos(a) * r; }
    }
    if (m.wx != null && !mobFx(m, 'root') && !mobFx(m, 'stun')) step(m, m.wx, m.wz, m.def.speed * 0.35, dt, 0.5);
    return;
  }
  if (m.state === 'return') { if (step(m, m.hx, m.hz, m.def.speed * 1.6, dt, 1)) { m.state = 'idle'; m.hp = m.maxHp; m.tags.clear(); m.wx = null; } return; }
  // une invocation qui provoque (élémentaire, guerrier mort-vivant) attire les coups
  if (m.pet != null && petFight(s, m, dt, t, ctx)) return;
  // poursuite / attaque (une cible invisible ou en vol haut est perdue)
  if (!T || !T.ch || T.dead || eff(T, 'stealth') || T.alt > 6 && !m.def.ranged || Math.hypot(m.x - m.hx, m.z - m.hz) > (m.def.boss ? 60 : 42) || W.inDungeon(T.ch.x) !== W.inDungeon(m.x)) {
    const other = [...m.tags.keys()].map(id => s.players.get(id)).find(Q => Q?.ch && !Q.dead && dist(Q.ch, m) < 30);
    if (other) { m.target = other.pid; return; }
    m.state = 'return'; m.target = null; s.tele = s.tele.filter(x => x.mob !== m.id); return;
  }
  if (mobFx(m, 'stun')) return;
  const d = dist(T.ch, m), reach = m.def.range + m.def.size * 0.5 + 0.4;
  m.a = Math.atan2(T.ch.x - m.x, T.ch.z - m.z);
  if (m.def.boss) bossBrain(s, m, T, t, ctx);
  if (d > reach * 0.9 && !mobFx(m, 'root') && !m.casting) step(m, T.ch.x, T.ch.z, m.def.speed * (mobFx(m, 'slow') ? 0.5 : 1) * (m.def.boss ? 0.9 : 1.05), dt, reach * 0.8);
  if (d <= reach && t >= m.atkAt && !m.casting) {
    m.atkAt = t + m.def.cd * (m.enraged ? 0.7 : 1);
    const md = m.dmg * (mobFx(m, 'weak') ? 0.6 : 1);
    if (m.def.ranged) { const fl = d / 30; ctx.emit({ type: 'mproj', id: m.id, x: m.x, z: m.z, tx: T.ch.x, tz: T.ch.z, el: m.def.el, d: fl }, near(s, m)); s.hits.push({ at: t + fl, fn: () => hurtPlayer(s, T, md, m.def.el, ctx, m.def.name) }); }
    else { ctx.emit({ type: 'matk', id: m.id }, near(s, m)); s.hits.push({ at: t + 0.25, fn: () => { if (!m.dead && T.ch && dist(T.ch, m) <= reach + 1.2 && T.air + T.alt < 3) hurtPlayer(s, T, md, m.def.el, ctx, m.def.name); } }); }
  }
}
function step(m, tx, tz, sp, dt, stop) {
  const dx = tx - m.x, dz = tz - m.z, L = Math.hypot(dx, dz); if (L <= stop) return true;
  const k = Math.min(L - stop, sp * dt) / L, [nx, nz] = W.move(m.x, m.z, m.x + dx * k, m.z + dz * k, m.def.size * 0.5); m.a = Math.atan2(dx, dz);
  if (!m.def.boss && WALLS.some(w => w.block && segDist(w, nx, nz) < 1 + m.def.size * 0.5 && segDist(w, m.x, m.z) >= segDist(w, nx, nz))) return false; // mur de glace / pierre : infranchissable
  m.x = nx; m.z = nz; return false;
}
// cerveau des boss : attaques télégraphiées choisies selon la phase
function bossBrain(s, m, T, t, ctx) {
  const hpK = m.hp / m.maxHp;
  if (!m.phase && hpK < 0.5) { m.phase = 1; ctx.emit({ type: 'say', name: m.def.name, text: 'Vous ne me vaincrez pas si facilement !' }, near(s, m)); }
  if (!m.enraged && hpK < 0.25) { m.enraged = true; ctx.emit({ type: 'say', name: m.def.name, text: 'ASSEZ ! (enragé)' }, near(s, m)); }
  if (m.casting && t >= m.casting) m.casting = 0;
  if (t < (m.specialAt || 0) || m.casting) { if (!m.specialAt) m.specialAt = t + 4; return; }
  const list = m.def.attacks.slice(0, m.phase ? undefined : Math.max(1, m.def.attacks.length - 1)), k = pick(R, list);
  m.specialAt = t + (m.enraged ? 4.5 : 7) + R() * 2; m.casting = t + 1.4;
  const add = (o, dur = 1.6) => s.tele.push({ id: s.tid++, mob: m.id, at: t + dur, dur, dmg: m.dmg * 2.2, el: m.def.el, ...o });
  const S = m.def.size;
  switch (k) {
    case 'seisme': add({ k: 'circle', x: m.x, z: m.z, r: 7 + S * 1.5 }); break;
    case 'nova': add({ k: 'ring', x: m.x, z: m.z, r0: 4 + S, r: 16 + S * 2 }, 2); break;
    case 'charge': add({ k: 'circle', x: T.ch.x, z: T.ch.z, r: 5, charge: 1 }, 1.3); break;
    case 'ronces': case 'meteores': for (const Q of s.players.values()) if (Q.ch && !Q.dead && dist(Q.ch, m) < 40) for (let i = 0; i < (k === 'meteores' ? 3 : 1); i++) add({ k: 'circle', x: Q.ch.x + (i ? (R() - 0.5) * 10 : 0), z: Q.ch.z + (i ? (R() - 0.5) * 10 : 0), r: 4.5 }, 1.8 + i * 0.3); break;
    case 'rayon': case 'souffle': add({ k: 'cone', x: m.x, z: m.z, a: m.a, r: 20 + S * 2, w: k === 'souffle' ? 0.75 : 0.35 }, 1.7); break;
    case 'invocation': {
      if ((m.summons || 0) >= 3) { add({ k: 'circle', x: m.x, z: m.z, r: 7 + S * 1.5 }); break; } m.summons = (m.summons || 0) + 1;
      const Dg = W.dungeonAt(m.x, m.z), type = Dg ? D.DUNGEON_MOBS[Dg.id][0] : Object.values(D.MOBS).filter(x => Math.abs(x.lv - m.lv) < 12 && !x.elite)[0]?.id || 'loup';
      for (let i = 0; i < 3; i++) { const a = addMob(s, type, m.x, m.z, 6, { lv: Math.max(1, m.lv - 4), noRespawn: true }); a.state = 'chase'; a.target = T.pid; }
      ctx.emit({ type: 'say', name: m.def.name, text: 'À moi, mes serviteurs !' }, near(s, m)); m.casting = t + 0.6; break;
    }
  }
}
function inTele(T, x, z) {
  const d = Math.hypot(x - T.x, z - T.z);
  if (T.k === 'circle') return d < T.r; if (T.k === 'ring') return d < T.r && d > T.r0;
  if (T.k === 'cone') { let da = Math.atan2(x - T.x, z - T.z) - T.a; da = Math.atan2(Math.sin(da), Math.cos(da)); return d < T.r && Math.abs(da) < T.w; }
  return false;
}
function resolveTele(s, T, ctx) {
  const m = s.mobs.get(T.mob); if (!m || m.dead) return;
  if (T.charge) { [m.x, m.z] = W.move(m.x, m.z, T.x, T.z, m.def.size * 0.5); }
  ctx.emit({ type: 'boom', k: T.k, x: T.x, z: T.z, r: T.r, el: T.el }, near(s, T));
  for (const P of s.players.values()) if (P.ch && !P.dead && inTele(T, P.ch.x, P.ch.z)) hurtPlayer(s, P, T.dmg, T.el, ctx, m.def.name);
}

// ---------------------------------------------------------------- mort, expérience et butin
function killMob(s, m, ctx) {
  m.dead = true; m.respawnAt = now() + (m.def.boss ? 240 : m.def.elite ? 90 : 30); s.tele = s.tele.filter(x => x.mob !== m.id);
  ctx.emit({ type: 'kill', id: m.id, x: m.x, z: m.z, boss: m.def.boss ? 1 : 0, t: m.type }, near(s, m));
  if (m.def.boss) ctx.emit({ type: 'banner', text: m.def.name + ' est vaincu !', sub: 'Victoire' }, near(s, m, 200));
  const Dg = W.dungeonAt(m.x, m.z);
  for (const [pid] of m.tags) {
    const P = s.players.get(pid); if (!P?.ch || dist(P.ch, m) > 90) continue; const ch = P.ch;
    const diff = ch.lvl - m.lv, k = diff > 8 ? 0.15 : diff > 4 ? 0.6 : diff < -4 ? 1.3 : 1;
    gainXp(s, P, Math.round((14 + m.lv * 9 + m.lv ** 1.5) * k * (m.def.elite ? 3 : 1) * (m.def.boss ? 25 : 1) * (D.RACES[ch.race].xp || 1)), ctx);
    const gold = Math.round((2 + m.lv * 1.5) * (0.6 + R() * 0.8) * (m.def.boss ? 15 : m.def.elite ? 3 : 1)); ch.gold += gold; ch.kills++;
    const drop = rollLoot(m, ch, m.tags.size, !!Dg), items = drop.items;
    if (R() < 0.08) ch.pots.potion_vie = (ch.pots.potion_vie || 0) + 1;
    if (ch.opt.autoMats) { addMats(ch, drop.mats); drop.mats = {}; } // ramassage automatique des matériaux (option)
    const bagId = items.length || Object.keys(drop.mats).length ? dropBag(s, pid, m.x, m.z, items, drop.mats) : 0;
    ctx.emit({ type: 'loot', gold, items: items.map(i => ({ n: i.name, r: i.rarity })), mats: drop.all, x: m.x, z: m.z, bag: bagId, full: ch.inv.length >= BAG }, pid);
    // montures rares sur les boss
    for (const Mt of D.MOUNTS) if (Mt.boss === m.type && !ch.mounts.includes(Mt.id) && R() < Mt.chance) grantMount(P, Mt.id, ctx);
    progress(s, P, 'kill', m.type, ctx);
    if (Dg && m.def.boss) progress(s, P, 'dungeon', Dg.id, ctx);
  }
  if (m.noRespawn) s.mobs.delete(m.id);
}
function gainXp(s, P, n, ctx) {
  const ch = P.ch; if (ch.lvl >= D.MAX_LEVEL) return; ch.xp += n; ctx.emit({ type: 'xp', n }, P.pid);
  while (ch.lvl < D.MAX_LEVEL && ch.xp >= D.xpNeed(ch.lvl)) {
    ch.xp -= D.xpNeed(ch.lvl); const old = D.rankOf(ch.lvl); ch.lvl++; refresh(P); P.hp = P.st.maxHp;
    const nsk = D.CLASSES[ch.cls].skills.filter(k => k.lv === ch.lvl).map(k => k.name), rk = D.rankOf(ch.lvl);
    ctx.emit({ type: 'level', id: P.pid, lvl: ch.lvl, x: ch.x, z: ch.z, skills: nsk, rank: rk !== old ? rk : null }, near(s, ch));
  }
  if (ch.lvl >= D.MAX_LEVEL) ch.xp = 0;
}

// ---------------------------------------------------------------- quêtes et PNJ
const npcNear = (ch, id) => { const n = D.NPCS[id]; return n && Math.hypot(n.x - ch.x, n.z - ch.z) < 9 ? { id, ...n } : null; };
const canTake = (ch, q) => !ch.quests.done.includes(q.id) && !(q.id in ch.quests.active) && ch.lvl >= q.lv - 3 && (!q.after || ch.quests.done.includes(q.after));
const need = q => q.obj.n || 1;
function talk(s, P, id, ctx) {
  const ch = P.ch, n = npcNear(ch, id); if (!n) return;
  checkTalk(s, P, ctx, id);
  const offer = D.QUESTS.filter(q => q.giver === id && canTake(ch, q)).map(q => q.id);
  const ready = Object.keys(ch.quests.active).filter(qid => { const q = D.QUESTS.find(x => x.id === qid); return q && q.giver === id && ch.quests.active[qid] >= need(q); });
  const shop = n.role === 'shop' ? Object.keys(D.CONSUMABLES) : null, mounts = n.role === 'mounts' ? D.MOUNTS.filter(m => m.price).map(m => m.id) : null;
  ctx.emit({ type: 'dialog', npc: id, offer, ready, shop, catalog: n.role === 'shop' ? catalog(ch) : null, mounts, forge: n.role === 'forge' }, P.pid);
}
function checkTalk(s, P, ctx, npc) { for (const q of D.QUESTS) if (q.obj.type === 'talk' && q.id in P.ch.quests.active && (npc ? q.obj.npc === npc : npcNear(P.ch, q.obj.npc))) { P.ch.quests.active[q.id] = 1; turnIn(s, P, q.id, ctx, true); } }
function progress(s, P, type, key, ctx) {
  const ch = P.ch;
  for (const [qid, v] of Object.entries(ch.quests.active)) {
    const q = D.QUESTS.find(x => x.id === qid); if (!q || v >= need(q)) continue; const o = q.obj;
    const hit = (o.type === type && (o.mob === key || o.place === key || o.dungeon === key)) || (type === 'kill' && o.type === 'boss' && o.mob === key) || (type === 'kill' && o.type === 'collect' && o.mob === key && R() < o.chance);
    if (!hit) continue; ch.quests.active[qid] = v + 1;
    ctx.emit({ type: 'qprog', name: q.name, n: v + 1, of: need(q), item: o.type === 'collect' ? o.item : null }, P.pid);
  }
}
function turnIn(s, P, qid, ctx, auto) {
  const ch = P.ch, q = D.QUESTS.find(x => x.id === qid); if (!q || !(qid in ch.quests.active) || ch.quests.active[qid] < need(q)) return;
  if (!auto && !npcNear(ch, q.giver)) return;
  delete ch.quests.active[qid]; ch.quests.done.push(qid); ch.gold += q.gold;
  let it = null; if (q.item && ch.inv.length < BAG) { it = item(q.lv, q.item, ch.cls); ch.inv.push(it); }
  ctx.emit({ type: 'questDone', name: q.name, xp: q.xp, gold: q.gold, item: it && { n: it.name, r: it.rarity } }, P.pid);
  gainXp(s, P, q.xp, ctx);
  for (const Mt of D.MOUNTS) if (Mt.quest === qid && !ch.mounts.includes(Mt.id)) grantMount(P, Mt.id, ctx);
  if (!auto) talk(s, P, q.giver, ctx);
}

// ---------------------------------------------------------------- donjons (instance partagée du salon)
function enterDungeon(s, Dg) {
  const st = s.dun[Dg.id] ||= { boss: null };
  const alive = [...s.mobs.values()].some(m => m.dun === Dg.id && !m.dead);
  if (alive && st.boss && !s.mobs.get(st.boss)?.dead) return; // déjà en cours
  for (const [id, m] of s.mobs) if (m.dun === Dg.id) s.mobs.delete(id);
  const list = D.DUNGEON_MOBS[Dg.id];
  Dg.rooms.forEach((rm, i) => {
    if (i === 0) return;
    if (i === Dg.rooms.length - 1) { st.boss = addMob(s, list[3], rm.x, rm.z, 2, { dun: Dg.id, noRespawn: true }).id; return; }
    const n = 3 + Math.min(3, i); for (let k = 0; k < n; k++) addMob(s, list[(i + k) % 3], rm.x, rm.z, Math.min(rm.w, rm.d) / 2 - 3, { dun: Dg.id, lv: Dg.lv - 2 + (i >> 1), noRespawn: true });
  });
}


// ---------------------------------------------------------------- déplacement : marche, endurance, saut, vol, dash
const landOk = (x, z) => W.inDungeon(x) ? W.walkable(x, z) : W.height(x, z) > W.SEA - 1.3 && !W.isLava(x, z);
function dismount(s, P, ctx) { if (!P.mount) return; P.mount = false; P.fly = false; P.alt = 0; P.cur = 0; ctx?.emit?.({ type: 'mount', id: P.pid, m: 0 }, near(s, P.ch)); }
function movePlayer(s, P, dt, t, ctx) {
  const ch = P.ch, K = D.CLASSES[ch.cls], Mt = P.mount && MOUNT[P.mount], { x: ix, z: iz } = P.input, moving = (ix || iz) && !eff(P, 'stun');
  const sprint = P.input.run && !P.input.block && moving;
  // endurance : course à pied, galop et vol l'épuisent ; elle revient au repos
  if (Mt) { P.msta ??= Mt.stamina; const use = (sprint ? 12 : 0) + (P.fly ? 5 + Math.max(0, P.input.y) * 4 : 0); P.msta = clamp(P.msta + (use ? -use : 10) * dt, 0, Mt.stamina); }
  else P.sta = clamp(P.sta + (sprint && P.sta > 0 ? -15 : 18) * dt, 0, 100);
  // vertical : gravité, double saut, planeur (certaines classes), vol des montures ailées
  if (P.fly) {
    P.alt += (P.msta > 0 ? P.input.y * 9 : -5) * dt; P.alt = clamp(P.alt, 0, FLY_MAX);
    if (P.alt <= 0) { P.fly = false; ctx.emit({ type: 'land', id: P.pid }, near(s, ch)); }
  } else if (P.air > 0 || P.vy) {
    P.vy -= GRAV * dt; if (P.input.glide && K.move?.glide && !Mt && P.vy < -2.5) P.vy = -2.5;
    P.air += P.vy * dt; if (P.air <= 0) { P.air = 0; P.vy = 0; P.jumps = 0; }
  }
  if (P.dash) {
    const k = Math.min(1, (t - P.dash.t0) / P.dash.d), tx = P.dash.x0 + P.dash.dx * k, tz = P.dash.z0 + P.dash.dz * k;
    let [nx, nz] = P.dash.air && P.air > 0.5 ? W.moveAir(ch.x, ch.z, tx, tz, W.groundY(ch.x, ch.z) + P.air) : W.move(ch.x, ch.z, tx, tz, Mt ? 0.9 : 0.45);
    if (!landOk(nx, nz)) [nx, nz] = [ch.x, ch.z]; ch.x = nx; ch.z = nz;
    if (P.dash.charge) { for (const m of mobsIn(s, ch.x, ch.z, 2.2)) if (!P.dash.hit.has(m.id)) { P.dash.hit.add(m.id); hitMob(s, P, m, P.dash.charge, 'physique', ctx); addMobFx(m, 'stun', 1); }
      for (const n of RU.NODES) if (Math.abs(n.x - ch.x) < 3 && Math.abs(n.z - ch.z) < 3 && !P.dash.hit.has('n' + n.id)) { P.dash.hit.add('n' + n.id); hitNode(s, P, n, 80, ctx); } } // la charge brise les rochers
    if (k >= 1) { P.dash.done?.(); P.dash = null; }
    return;
  }
  if (!moving) { P.cur = 0; return; }
  // vitesse visée, puis accélération propre à la monture
  let sp = P.st.speed;
  if (Mt) { sp *= Mt.speed * (sprint && P.msta > 0 ? 1.3 : 1) * (eff(P, 'boost')?.v || 1); P.cur = Math.min(sp, P.cur + Mt.accel * dt); if (P.cur < sp * 0.35) P.cur = sp * 0.35; sp = P.cur; }
  else { if (sprint && P.sta > 0) sp *= 1.35; if (P.input.block) sp *= 0.45; P.cur = sp; }
  if (eff(P, 'slow')) sp *= 0.6;
  const tx = ch.x + ix * sp * dt, tz = ch.z + iz * sp * dt;
  let [nx, nz] = P.fly ? W.moveAir(ch.x, ch.z, tx, tz, W.groundY(ch.x, ch.z) + P.alt) : W.move(ch.x, ch.z, tx, tz, Mt ? 0.9 : 0.45);
  if (P.fly && !landOk(nx, nz) && P.alt < 1) [nx, nz] = [ch.x, ch.z];
  ch.x = nx; ch.z = nz; P.face = Math.atan2(ix, iz); P.recallAt = 0;
}
function jump(s, P, a, ctx) {
  const ch = P.ch, K = D.CLASSES[ch.cls], Mt = P.mount && MOUNT[P.mount]; if (P.dead || eff(P, 'stun')) return;
  if (Mt?.fly) { if (!P.fly) { if (P.msta < 10) return ctx.emit({ type: 'nope', text: 'Monture épuisée' }, P.pid); P.fly = true; P.alt = Math.max(P.alt, 2.5); ctx.emit({ type: 'jump', id: P.pid, fly: 1 }, near(s, ch)); } return; } // en vol, Espace maintenu = monter
  const max = Mt ? 1 : K.move?.jumps || 2, c = clamp(+a.c || 0, 0, 1);
  if (P.air <= 0) { P.vy = Mt ? 9 : 8 + 4 * c; P.air = 0.01; P.jumps = 1; }
  else if (P.jumps < max) { P.vy = 7.5; P.jumps++; }
  else return;
  ctx.emit({ type: 'jump', id: P.pid, n: P.jumps, c: P.jumps === 1 ? +c.toFixed(2) : 0 }, near(s, ch));
}
function dashAct(s, P, a, ctx) {
  const t = now(), ch = P.ch, K = D.CLASSES[ch.cls], V = X.DASHES[ch.dashV] || X.DASHES.pas, nope = text => ctx.emit({ type: 'nope', text }, P.pid);
  if (P.dead || eff(P, 'stun') || P.dash) return; if (P.mount) return nope('Pas de dash à cheval');
  if ((P.cds.dash || 0) > t) return nope('Dash en recharge');
  if (P.air > 0 && !K.move?.airDash) return nope('Dash aérien réservé à certaines classes');
  if (P.sta < 20) return nope('Pas assez d’endurance');
  let x = +a.x || P.input.x, z = +a.z || P.input.z; const L = Math.hypot(x, z); if (!(L >= 0.1)) { x = Math.sin(P.face); z = Math.cos(P.face); } else { x /= L; z /= L; }
  P.sta -= 20; P.cds.dash = t + V.cd; P.dash = { t0: t, d: 0.22, x0: ch.x, z0: ch.z, dx: x * V.d, dz: z * V.d, air: P.air > 0 };
  if (P.air > 0) P.vy = Math.max(P.vy, 1); if (V.ghost) P.iframe = t + 0.3;
  ctx.emit({ type: 'dash', id: P.pid, x, z, v: ch.dashV, air: P.air > 0 ? 1 : 0 }, near(s, ch));
}
function grantMount(P, id, ctx) { const ch = P.ch; if (ch.mounts.includes(id)) return; ch.mounts.push(id); ctx.emit({ type: 'banner', text: 'Nouvelle monture !', sub: MOUNT[id].name + ' — collection : touche N' }, P.pid); }
function mountAbility(s, P, i, ctx) {
  const t = now(), ch = P.ch, Mt = P.mount && MOUNT[P.mount], ab = Mt?.abilities[i], nope = text => ctx.emit({ type: 'nope', text }, P.pid);
  if (!ab || P.dead) return; const key = 'mab:' + ab.id; if ((P.cds[key] || 0) > t) return nope('Capacité en recharge');
  const pw = P.st.power * (ab.pw || 0), el = ab.el || 'physique', fx = Math.sin(P.face), fz = Math.cos(P.face);
  switch (ab.k) {
    case 'leap': if (P.air > 0 || P.fly) return; P.vy = ab.vy; P.air = 0.01; P.jumps = 1; P.dash = { t0: t, d: 0.7, x0: ch.x, z0: ch.z, dx: fx * ab.fwd, dz: fz * ab.fwd, air: !!ab.over }; break;
    case 'cone': for (const m of mobsIn(s, ch.x, ch.z, ab.r)) { let da = Math.atan2(m.x - ch.x, m.z - ch.z) - P.face; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < ab.w) hitMob(s, P, m, pw, el, ctx); } break;
    case 'charge': if (P.fly) return; P.dash = { t0: t, d: 0.5, x0: ch.x, z0: ch.z, dx: fx * ab.d, dz: fz * ab.d, charge: pw, hit: new Set() }; break;
    case 'boost': P.effects.push({ k: 'boost', name: ab.name, until: t + ab.dur, v: ab.mult }); break;
    case 'dive': if (!P.fly || P.alt < 3) return nope('À utiliser en vol'); P.alt = 0; P.fly = false; for (const m of mobsIn(s, ch.x, ch.z, ab.rad)) hitMob(s, P, m, pw, el, ctx); ctx.emit({ type: 'boom', x: ch.x, z: ch.z, r: ab.rad, el }, near(s, ch)); break;
    case 'roar': for (const m of mobsIn(s, ch.x, ch.z, ab.rad)) addMobFx(m, 'stun', ab.stun); break;
  }
  P.cds[key] = t + ab.cd; P.combatAt = ab.k === 'boost' || ab.k === 'leap' ? P.combatAt : t;
  ctx.emit({ type: 'mab', id: P.pid, ab: ab.id, k: ab.k, x: ch.x, z: ch.z, a: P.face, r: ab.r || ab.rad || ab.d || 0, w: ab.w || 0, el }, near(s, ch));
}

// ---------------------------------------------------------------- projectiles réels (collision serveur)
function fireProj(s, P, tgt, o, ctx) {
  const ch = P.ch, L = Math.max(0.01, dist(tgt, ch)), p = { id: s.prid++, by: P, x: ch.x, z: ch.z, dx: (tgt.x - ch.x) / L, dz: (tgt.z - ch.z) / L, sp: 45, left: (o.r || 30) + 4, tgt: tgt.id, hit: new Set(), ...o };
  s.projs.push(p); ctx.emit({ type: 'proj', id: P.pid, x: ch.x, z: ch.z, tx: tgt.x, tz: tgt.z, el: o.el, d: L / p.sp, big: o.big, auto: o.auto }, near(s, ch));
  return p;
}
function tickProjs(s, dt, ctx) {
  for (let i = s.projs.length - 1; i >= 0; i--) {
    const p = s.projs[i], T = s.mobs.get(p.tgt); let end = false;
    if (T && !T.dead && !p.pierce) { // guidage léger vers la cible
      let da = Math.atan2(T.x - p.x, T.z - p.z) - Math.atan2(p.dx, p.dz); da = Math.atan2(Math.sin(da), Math.cos(da));
      const a = Math.atan2(p.dx, p.dz) + clamp(da, -10 * dt, 10 * dt); p.dx = Math.sin(a); p.dz = Math.cos(a);
    }
    const n = Math.max(1, Math.ceil(p.sp * dt)), st = p.sp * dt / n;
    for (let k = 0; k < n && !end; k++) {
      p.x += p.dx * st; p.z += p.dz * st; p.left -= st;
      if (W.inDungeon(p.x) ? !W.walkable(p.x, p.z) : W.solidAt(p.x, W.groundY(p.x, p.z) + 1.3, p.z)) { end = true; ctx.emit({ type: 'pimpact', x: p.x, z: p.z, el: p.el, wall: 1 }, near(s, p)); break; }
      for (const m of s.mobs.values()) {
        if (m.dead || p.hit.has(m.id) || Math.abs(m.x - p.x) > 4 || Math.abs(m.z - p.z) > 4 || Math.hypot(m.x - p.x, m.z - p.z) > 0.7 + m.def.size * 0.6) continue;
        p.hit.add(m.id); if (p.by.ch) { hitMob(s, p.by, m, p.pw, p.el, ctx); p.onHit?.(m); if (p.splash) for (const o of mobsIn(s, p.x, p.z, p.splash)) if (o !== m) hitMob(s, p.by, o, p.pw * 0.6, p.el, ctx); }
        ctx.emit({ type: 'pimpact', x: p.x, z: p.z, el: p.el, r: p.splash || 0 }, near(s, p));
        if (!p.pierce) { end = true; break; }
      }
      if (p.left <= 0) end = true;
    }
    if (end) s.projs.splice(i, 1);
  }
}

// ---------------------------------------------------------------- invocations (synchronisées pour tous)
function summon(s, P, sk, rank, ctx) {
  const t = now(), ch = P.ch, def = X.PETS[sk.pet], lim = D.CLASSES[ch.cls].pets || 2, mine = [...s.pets.values()].filter(q => q.owner === P.pid);
  if (!sk.dur) for (const q of mine.filter(q => q.kind === sk.pet)) { s.pets.delete(q.id); mine.splice(mine.indexOf(q), 1); } // un seul familier permanent de chaque sorte
  mine.sort((a, b) => (a.until || 1e12) - (b.until || 1e12));
  for (let ex = mine.length + sk.n - lim; ex > 0 && mine.length; ex--) s.pets.delete(mine.shift().id); // limite d'invocations simultanées
  for (let i = 0; i < Math.min(sk.n, lim); i++) {
    const a = P.face + Math.PI + (i - (sk.n - 1) / 2) * 0.7, [x, z] = W.move(ch.x, ch.z, ch.x + Math.sin(a) * 2.5, ch.z + Math.cos(a) * 2.5, 0.4), up = 1 + 0.12 * (rank - 1);
    const q = { id: s.petid++, owner: P.pid, kind: sk.pet, def, x, z, a: P.face, hp: Math.round(P.st.maxHp * def.hp * up), maxHp: Math.round(P.st.maxHp * def.hp * up), dmg: P.st.power * def.dmg * up, until: sk.dur ? t + sk.dur : 0, order: P.petOrder, atkAt: t + 0.5, auxAt: t + 2, slot: s.petid % 6, hx: x, hz: z, mv: 0 };
    s.pets.set(q.id, q);
  }
  ctx.emit({ type: 'summon', id: P.pid, k: sk.pet, n: sk.n, x: ch.x, z: ch.z }, near(s, ch));
}
function tickPets(s, dt, t, ctx) {
  for (const q of [...s.pets.values()]) {
    const O = s.players.get(q.owner);
    if (!O?.ch || O.dead || q.hp <= 0 || q.until && t > q.until) { s.pets.delete(q.id); ctx.emit({ type: 'unsummon', id: q.id, x: q.x, z: q.z }, near(s, q)); continue; }
    const ch = O.ch, def = q.def; q.mv = 0;
    if (dist(q, ch) > 45 || W.inDungeon(q.x) !== W.inDungeon(ch.x)) { q.x = ch.x; q.z = ch.z; }
    if (t >= q.auxAt) { q.auxAt = t + (def.guard ? 6 : 2); if (def.heal && O.hp < O.st.maxHp) heal(s, O, O, O.st.maxHp * def.heal, ctx); if (def.guard) { O.effects = O.effects.filter(e => e.name !== def.name); O.effects.push({ k: 'shield', name: def.name, until: t + 6, v: O.st.maxHp * def.guard }); } }
    // choix de la cible selon l'ordre : attaquer (cible du maître ou ses agresseurs), suivre (cible du maître), rester (ce qui passe à portée)
    let m = null; const ot = O.target != null && s.mobs.get(O.target);
    if (def.dmg) {
      if (q.order !== 'stay' && ot && !ot.dead && dist(ot, q) < 30) m = ot;
      else if (q.order === 'attack') m = [...s.mobs.values()].find(x => !x.dead && x.target === O.pid && x.state !== 'idle' && dist(x, q) < 18) || null;
      else if (q.order === 'stay') m = mobsIn(s, q.hx, q.hz, def.range + 5)[0] || null;
    }
    if (m) {
      const reach = def.range + m.def.size * 0.6; q.a = Math.atan2(m.x - q.x, m.z - q.z);
      if (dist(m, q) > reach) { petStep(q, m.x, m.z, def.speed, dt, reach * 0.9); q.mv = 1; }
      else if (t >= q.atkAt) { q.atkAt = t + 1.4; const el = def.el || 'physique';
        if (def.ranged) { const d = dist(m, q) / 30; ctx.emit({ type: 'pproj', id: q.id, x: q.x, z: q.z, tx: m.x, tz: m.z, el, d }, near(s, q)); s.hits.push({ at: t + d, fn: () => { if (O.ch) hitMob(s, O, m, q.dmg, el, ctx); } }); }
        else { ctx.emit({ type: 'patk', id: q.id }, near(s, q)); hitMob(s, O, m, q.dmg, el, ctx); }
        if (def.taunt && !m.def.boss && !m.dead) m.pet = q.id; }
      continue;
    }
    if (q.order === 'stay') { if (dist(q, { x: q.hx, z: q.hz }) > 1) { petStep(q, q.hx, q.hz, def.speed, dt, 0.5); q.mv = 1; } continue; }
    // suivre le maître en formation derrière lui
    const a = O.face + Math.PI + (q.slot - 2.5) * 0.45, gx = ch.x + Math.sin(a) * (2.5 + (q.slot % 2) * 1.5), gz = ch.z + Math.cos(a) * (2.5 + (q.slot % 2) * 1.5);
    const d = Math.hypot(gx - q.x, gz - q.z); if (d > 1) { petStep(q, gx, gz, def.speed * (d > 8 ? 1.7 : 1.05), dt, 0.5); q.mv = 1; } else q.a = O.face;
  }
}
function petStep(q, tx, tz, sp, dt, stop) { const dx = tx - q.x, dz = tz - q.z, L = Math.hypot(dx, dz); if (L <= stop) return; const k = Math.min(L - stop, sp * dt) / L; [q.x, q.z] = W.move(q.x, q.z, q.x + dx * k, q.z + dz * k, 0.4); q.a = Math.atan2(dx, dz); }
// un monstre provoqué par une invocation la frappe tant qu'elle vit
function petFight(s, m, dt, t, ctx) {
  const q = s.pets.get(m.pet); if (!q || q.hp <= 0 || dist(q, m) > 30) { m.pet = null; return false; }
  if (mobFx(m, 'stun')) return true; const reach = m.def.range + m.def.size * 0.5 + 0.6, d = dist(q, m); m.a = Math.atan2(q.x - m.x, q.z - m.z);
  if (d > reach * 0.9 && !mobFx(m, 'root')) step(m, q.x, q.z, m.def.speed, dt, reach * 0.8);
  if (d <= reach && t >= m.atkAt) { m.atkAt = t + m.def.cd; ctx.emit({ type: 'matk', id: m.id }, near(s, m)); const n = Math.round(D.mitigate(m.dmg * (mobFx(m, 'weak') ? 0.6 : 1), m.lv * 2)); q.hp -= n; ctx.emit({ type: 'dmg', x: q.x, z: q.z, n, to: 'pet', id: q.id }, near(s, q, 60)); }
  return true;
}

// ---------------------------------------------------------------- monde : zones de sorts, murs, gisements, butin au sol, météo
const segDist = (w, x, z) => { const L = w.ax * w.ax + w.az * w.az || 1, k = clamp(((x - w.x + w.ax) * 2 * w.ax + (z - w.z + w.az) * 2 * w.az) / (4 * L), 0, 1); return Math.hypot(x - (w.x - w.ax + 2 * w.ax * k), z - (w.z - w.az + 2 * w.az * k)); };
function tickWorld(s, t, ctx) {
  for (const L of [s.zones, s.walls]) for (let i = L.length - 1; i >= 0; i--) {
    const z = L[i]; if (t >= z.until || !z.by.ch) { L.splice(i, 1); continue; } if (t < z.next) continue; z.next = t + 1;
    if (z.ax != null) { if (z.pw) for (const m of mobsIn(s, z.x, z.z, Math.hypot(z.ax, z.az) + 2)) if (segDist(z, m.x, m.z) < 1.6 + m.def.size * 0.5) hitMob(s, z.by, m, z.pw, z.el, ctx); continue; }
    for (const m of mobsIn(s, z.x, z.z, z.rad)) { hitMob(s, z.by, m, z.pw, z.el, ctx); if (z.slow) addMobFx(m, 'slow', 1.5); if (z.pull) { const L2 = Math.max(0.1, Math.hypot(z.x - m.x, z.z - m.z)); [m.x, m.z] = W.move(m.x, m.z, m.x + (z.x - m.x) / L2 * Math.min(2, L2), m.z + (z.z - m.z) / L2 * Math.min(2, L2), m.def.size * 0.5); } }
  }
  for (const [id, st] of s.nodes) { // les gisements épuisés reviennent après 3 à 5 minutes ; un gisement entamé se referme après 60 s
    if (st.dead ? t >= st.until : t - st.at > 60) { s.nodes.delete(id); if (st.dead) ctx.emit({ type: 'node', id, hp: 100, back: 1 }, near(s, RU.NODES[id])); }
  }
  for (const [id, b] of s.bags) if (t >= b.until) s.bags.delete(id);
  if (t >= s.weather.until) { const r = R(); s.weather = { k: r < 0.5 ? 'clair' : r < 0.75 ? 'pluie' : r < 0.9 ? 'brume' : 'orage', until: t + 480 + R() * 420 }; }
}
const nodeHp = n => Math.round(RU.ORES[n.ore].hp * n.s);
function mine(s, P, a, ctx) {
  const t = now(), ch = P.ch, n = RU.NODES[a.id | 0], nope = text => ctx.emit({ type: 'nope', text }, P.pid); if (!n || P.dead) return;
  const O = RU.ORES[n.ore], st = s.nodes.get(n.id), pk = RU.PICKAXES[clamp((ch.tools.pioche || 1) - 1, 0, RU.PICKAXES.length - 1)];
  if (P.mount) return nope('Descendez de votre monture');
  if (W.inDungeon(ch.x) !== W.inDungeon(n.x) || Math.hypot(n.x - ch.x, n.z - ch.z) > 4.5) return nope('Trop loin du gisement');
  if (st?.dead) return nope('Gisement épuisé, il reviendra');
  if (pk.tier < O.tier) return nope('Il faut : ' + RU.PICKAXES[O.tier - 1].name);
  if ((P.cds.mine || 0) > t) return; P.cds.mine = t + pk.cd; P.face = Math.atan2(n.x - ch.x, n.z - ch.z);
  hitNode(s, P, n, pk.power, ctx);
}
function hitNode(s, P, n, dmg, ctx) {
  const t = now(), O = RU.ORES[n.ore], max = nodeHp(n), st = s.nodes.get(n.id) || { hp: max, dead: false, at: t };
  if (st.dead) return; st.hp = Math.max(0, st.hp - dmg); st.at = t; s.nodes.set(n.id, st);
  if (st.hp > 0) return ctx.emit({ type: 'node', id: n.id, hp: Math.round(st.hp / max * 100), by: P.pid }, near(s, n));
  st.dead = true; st.until = t + RU.RESPAWN[0] + R() * (RU.RESPAWN[1] - RU.RESPAWN[0]);
  const k = O.yield[0] + Math.floor(R() * (O.yield[1] - O.yield[0] + 1)); addMats(P.ch, { [n.ore]: k });
  ctx.emit({ type: 'node', id: n.id, hp: 0, dead: 1, by: P.pid, ore: n.ore, n: k }, near(s, n)); gainXp(s, P, O.tier * 6 + 4, ctx);
}

// ---------------------------------------------------------------- butin : tables, sacs au sol personnels
const addMats = (ch, m) => { for (const [k, n] of Object.entries(m)) ch.mats[k] = (ch.mats[k] || 0) + n; };
function rollLoot(m, ch, group, inDun) {
  const T = m.def.boss ? X.LOOT.boss : m.def.elite ? X.LOOT.elite : X.LOOT.normal, luck = T.luck * (inDun ? X.LOOT.dungeonLuck : 1) * (1 + X.LOOT.groupLuck * Math.min(3, group - 1));
  const items = [], mats = {}, lv = () => clamp(m.lv + Math.round((R() - 0.5) * 3), 1, D.MAX_LEVEL);
  const n = T.items || (R() < T.item ? 1 : 0);
  for (let i = 0; i < n; i++) items.push(item(lv(), rollRarity(T.minR || 0, luck), ch.cls));
  if (T.set && R() < T.set) { const r = X.RECIPES.filter(x => x.tier === 'diamant' && (x.slot !== 'bouclier' || D.CLASSES[ch.cls].shield)); items.push(setItem(pick(R, r), ch.cls, Math.max(m.lv, 50))); }
  if (T.divin && R() < T.divin) items.push(item(lv(), 'divin', ch.cls, 'arme'));
  const reg = W.inDungeon(m.x) ? 'cristal_givre' : X.REGION_MAT[W.regionAt(m.x, m.z).id] || 'cuir';
  for (const [k, p, a, b] of T.mats) if (R() < p) { const key = k === 'region' ? reg : k; mats[key] = (mats[key] || 0) + a + Math.floor(R() * (b - a + 1)); }
  return { items, mats, all: { ...mats } };
}
function dropBag(s, pid, x, z, items, mats) { const id = s.bid++; s.bags.set(id, { id, owner: pid, x: +(x + (R() - 0.5) * 2).toFixed(2), z: +(z + (R() - 0.5) * 2).toFixed(2), items, mats, until: now() + BAG_LIFE }); return id; }
function lootBag(s, P, a, ctx) {
  const ch = P.ch, b = s.bags.get(a.id | 0); if (!b || b.owner !== P.pid) return;
  if (Math.hypot(b.x - ch.x, b.z - ch.z) > 6) return ctx.emit({ type: 'nope', text: 'Approchez-vous du butin' }, P.pid);
  const took = [];
  for (const it of [...b.items]) { if (a.uid && a.uid !== it.uid) continue; if (ch.inv.length >= BAG) { ctx.emit({ type: 'nope', text: 'Sac plein' }, P.pid); break; } ch.inv.push(it); b.items.splice(b.items.indexOf(it), 1); took.push({ n: it.name, r: it.rarity }); }
  if (!a.uid) { addMats(ch, b.mats); b.mats = {}; }
  if (!b.items.length && !Object.keys(b.mats).length) s.bags.delete(b.id);
  ctx.emit({ type: 'looted', items: took }, P.pid);
}

// ---------------------------------------------------------------- forge : améliorer, fabriquer, enchanter, réparer, recycler
function setItem(rc, cls, lv = rc.lv) {
  const K = D.CLASSES[cls], it = item(lv, rc.rarity, cls, rc.slot);
  it.name = rc.slot === 'arme' ? `${D.WEAPONS[K.weapon]} ${rc.of}` : `${X.SET_NAMES[rc.slot]} ${rc.of}`; it.set = rc.set; if (rc.fx) it.fx = rc.fx;
  it.desc = rc.set === 'diamant' ? 'Panoplie de diamant : 3 pièces = +10 % défense, 6 pièces = +12 % puissance' : 'Fabriqué à la forge';
  return it;
}
const takeMats = (ch, m) => { for (const [k, n] of Object.entries(m)) ch.mats[k] -= n; };
function forge(s, P, a, ctx) {
  const ch = P.ch, n = npcNear(ch, a.npc), nope = text => ctx.emit({ type: 'nope', text }, P.pid); if (!n || n.role !== 'forge' || P.dead) return;
  const it = a.slot ? ch.equip[a.slot] : ch.inv.find(x => x.uid === a.uid) || Object.values(ch.equip).find(x => x?.uid === a.uid);
  const pay = (c) => { if (!RU.hasMats(ch.mats, c.mats)) { nope('Matériaux manquants'); return false; } if (ch.gold < c.gold) { nope('Il faut ' + c.gold + ' or'); return false; } takeMats(ch, c.mats); ch.gold -= c.gold; return true; };
  let res = null;
  switch (a.op) {
    case 'up': {
      if (!it) return; if (it.plus >= RU.MAX_PLUS) return nope('Amélioration maximale');
      const c = RU.upgradeCost(it), stone = !!a.stone && (ch.mats.pierre_amel || 0) > 0; if (!pay(c)) return; if (stone) ch.mats.pierre_amel--;
      if (R() < RU.upgradeChance(it, stone)) { it.plus++; it.stats = RU.upgradedStats(it.stats); res = { ok: 1, text: `${it.name} +${it.plus} : réussite !` }; }
      else res = { ok: 0, text: 'Échec de l’amélioration (l’objet est intact, les matériaux sont perdus)' };
      break;
    }
    case 'craft': {
      if (String(a.id).startsWith('pick:')) { const tier = (ch.tools.pioche || 1) + 1, pk = RU.PICKAXES[tier - 1]; if (!pk || +a.id.slice(5) !== tier) return nope('Pioche inconnue'); if (!pay(pk)) return; ch.tools.pioche = tier; res = { ok: 1, text: pk.name + ' forgée !' }; break; }
      const rc = X.RECIPES.find(x => x.id === a.id); if (!rc) return; if (ch.lvl < rc.lv) return nope('Niveau ' + rc.lv + ' requis');
      if (rc.slot === 'bouclier' && !D.CLASSES[ch.cls].shield) return nope('Votre classe ne porte pas de bouclier'); if (ch.inv.length >= BAG) return nope('Sac plein');
      if (!pay(rc)) return; const ni = setItem(rc, ch.cls); ch.inv.push(ni); res = { ok: 1, text: ni.name + ' fabriqué !', item: { n: ni.name, r: ni.rarity } }; break;
    }
    case 'ench': {
      if (!it) return; const el = a.el; if (it.slot === 'arme' && (!D.ELEMENTS.includes(el) || el === 'physique')) return nope('Élément inconnu');
      if (it.slot !== 'arme' && it.ench) return nope('Déjà enchanté'); if (!pay(RU.enchantCost(it))) return;
      if (it.slot === 'arme') { if (it.ench) delete it.stats['b_' + it.ench]; it.el = el; it.ench = el; it.stats['b_' + el] = 10; } else { it.ench = 'vit'; it.stats.vit = (it.stats.vit || 0) + Math.round(2 + it.lv * 0.3); }
      res = { ok: 1, text: it.name + ' est enchanté' }; break;
    }
    case 'repair': {
      const list = a.all ? Object.values(ch.equip).filter(x => x && (x.dur ?? 100) < 100) : it ? [it] : []; if (!list.length) return nope('Rien à réparer');
      const c = list.reduce((acc, x) => { const r = RU.repairCost(x); acc.gold += r.gold; for (const [k, v] of Object.entries(r.mats)) acc.mats[k] = (acc.mats[k] || 0) + v; return acc; }, { gold: 0, mats: {} });
      if (!pay(c)) return; for (const x of list) x.dur = 100; res = { ok: 1, text: list.length + ' objet(s) réparé(s)' }; break;
    }
    case 'recycle': {
      const i = ch.inv.findIndex(x => x.uid === a.uid); if (i < 0) return; const [x] = ch.inv.splice(i, 1), m = RU.recycleYield(x, rarityIdx(x.rarity)); addMats(ch, m);
      res = { ok: 1, text: x.name + ' recyclé', mats: m }; break;
    }
    default: return;
  }
  refresh(P); ctx.emit({ type: 'forge', op: a.op, npc: a.npc, ...res }, near(s, ch, 30)); talk(s, P, a.npc, ctx);
}

// ---------------------------------------------------------------- boutique (catalogue calculé par le serveur pour ce personnage)
const GEAR_PRICE = (slot, lv) => Math.round((20 + lv * 12) * (slot === 'arme' ? 1.6 : slot === 'torse' ? 1.3 : 1));
function catalog(ch) {
  const K = D.CLASSES[ch.cls], out = [], E = (o) => out.push({ ok: true, why: '', ...o });
  for (const lv of X.GEAR_TIERS) if (lv <= ch.lvl + 10) for (const slot of ['arme', 'bouclier', 'tete', 'torse', 'mains', 'jambes', 'pieds']) {
    if (slot === 'bouclier' && !K.shield) continue;
    E({ id: `gear:${slot}:${lv}`, cat: 'Équipement', name: (slot === 'arme' ? D.WEAPONS[K.weapon] : D.ARMOR_NAMES[slot]) + ' de marchand', slot, weapon: slot === 'arme' ? K.weapon : null, lv, price: GEAR_PRICE(slot, lv), desc: `Objet Peu commun de niveau ${lv}`, ok: ch.lvl >= lv, why: ch.lvl >= lv ? '' : 'Niveau ' + lv });
  }
  for (const w of X.WANDS) if (K.weapons.includes(w.weapon)) E({ id: 'wand:' + w.id, cat: 'Magie', name: w.name, weapon: w.weapon, lv: w.lv, price: w.price, rarity: w.rarity, mods: w.mods, desc: 'Arme magique', ok: ch.lvl >= w.lv, why: ch.lvl >= w.lv ? '' : 'Niveau ' + w.lv });
  for (const sp of Object.values(X.SPELLS)) if (K.schools.includes(sp.school) && !(sp.id in ch.sr)) E({ id: 'spell:' + sp.id, cat: 'Magie', name: 'Grimoire : ' + sp.name, icon: sp.icon, lv: sp.lv, price: 100 + sp.lv * 60, desc: `${X.SCHOOLS[sp.school]} — ${sp.desc}`, spell: sp.id, ok: ch.lvl >= sp.lv, why: ch.lvl >= sp.lv ? '' : 'Niveau ' + sp.lv });
  for (const id of [...K.skills.filter(k => k.lv <= ch.lvl).map(k => k.id), ...Object.keys(ch.sr).filter(k => X.SPELLS[k])]) {
    const r = ch.sr[id] || 1, sk = K.skills.find(k => k.id === id) || X.SPELLS[id]; if (r >= 5) continue; const need = sk.lv + r * 5;
    E({ id: 'rank:' + id, cat: 'Compétences', name: `${sk.name} — rang ${r + 1}`, icon: sk.icon, lv: need, price: (r + 1) ** 2 * (50 + sk.lv * 20), desc: '+12 % de puissance, −5 % de recharge par rang', ok: ch.lvl >= need, why: ch.lvl >= need ? '' : 'Niveau ' + need });
  }
  for (const [id, V] of Object.entries(X.DASHES)) if (!ch.dashes.includes(id)) E({ id: 'dash:' + id, cat: 'Compétences', name: 'Technique : ' + V.name, icon: '💨', lv: V.lv, price: V.price, desc: `Dash de ${V.d} m, recharge ${V.cd} s${V.ghost ? ', invulnérable' : ''}`, ok: ch.lvl >= V.lv, why: ch.lvl >= V.lv ? '' : 'Niveau ' + V.lv });
  for (const [id, C] of Object.entries(D.CONSUMABLES)) E({ id: 'pot:' + id, cat: 'Consommables', name: C.name, icon: C.icon, lv: 1, price: C.price, desc: C.heal ? 'Rend 40 % de la vie' : C.mana ? 'Rend 40 % de la ressource' : 'Retour à Valoria' });
  for (const [id, C] of Object.entries(X.ELIXIRS)) E({ id: 'elx:' + id, cat: 'Consommables', name: C.name, icon: C.icon, lv: 1, price: C.price, desc: C.desc });
  E({ id: 'mat:pierre_amel', cat: 'Consommables', name: X.MATS.pierre_amel.name, icon: '💎', lv: 1, price: 150, desc: X.MATS.pierre_amel.desc });
  for (const [hex, name] of Object.entries(X.CAPES)) E({ id: 'cape:' + hex, cat: 'Cosmétique', name, icon: '🧥', color: hex, lv: 1, price: 500, desc: 'Change la couleur de votre cape', ok: ch.look.cape !== hex, why: ch.look.cape === hex ? 'Déjà portée' : '' });
  return out;
}
function shopBuy(s, P, a, ctx) {
  const ch = P.ch, t = now(), n = npcNear(ch, a.npc), nope = text => ctx.emit({ type: 'nope', text }, P.pid); if (!n || n.role !== 'shop' || P.dead) return;
  const txn = String(a.txn || '').slice(0, 32); if (!txn) return; if (P.txn.has(txn)) return; // achat déjà traité (double clic, renvoi réseau)
  P.txn.set(txn, t); if (P.txn.size > 100) P.txn.delete(P.txn.keys().next().value);
  const e = catalog(ch).find(x => x.id === a.id); if (!e) return nope('Article indisponible'); if (!e.ok) return nope(e.why || 'Conditions non remplies');
  const q = e.cat === 'Consommables' ? clamp(a.n | 0 || 1, 1, 20) : 1, price = e.price * q; if (ch.gold < price) return nope('Pas assez d’or');
  const [kind, key] = [e.id.slice(0, e.id.indexOf(':')), e.id.slice(e.id.indexOf(':') + 1)], resale = it => { it.price = Math.round(e.price * 0.25); return it; };
  if ((kind === 'gear' || kind === 'wand') && ch.inv.length >= BAG) return nope('Sac plein');
  ch.gold -= price;
  if (kind === 'gear') { const [slot, lv] = key.split(':'); ch.inv.push(resale(item(+lv, 'inhabituel', ch.cls, slot))); }
  else if (kind === 'wand') { const w = X.WANDS.find(x => x.id === key), it = item(w.lv, w.rarity, ch.cls, 'arme'); Object.assign(it, { weapon: w.weapon, name: w.name, fx: w.fx, el: w.el }); Object.assign(it.stats, w.mods); ch.inv.push(resale(it)); }
  else if (kind === 'spell') { ch.sr[key] = 1; }
  else if (kind === 'rank') ch.sr[key] = (ch.sr[key] || 1) + 1;
  else if (kind === 'dash') { ch.dashes.push(key); ch.dashV = key; }
  else if (kind === 'pot') ch.pots[key] = (ch.pots[key] || 0) + q;
  else if (kind === 'elx') { const C = X.ELIXIRS[key]; for (let i = 0; i < q; i++) { P.effects = P.effects.filter(x => x.name !== C.name); P.effects.push({ k: C.buff, name: C.name, until: t + C.dur, v: C.v }); } }
  else if (kind === 'mat') addMats(ch, { [key]: q });
  else if (kind === 'cape') ch.look.cape = key;
  refresh(P); ctx.emit({ type: 'buy', id: e.id, name: e.name, q, gold: ch.gold }, P.pid); talk(s, P, a.npc, ctx);
}
// la barre d'actions n'accepte que ce que le personnage possède vraiment
const barOk = (ch, x) => typeof x === 'string' && x.length < 40 && (BAR_SIMPLE.includes(x) || (x.startsWith('sk:') && !!skillOf(ch, x.slice(3))) || (x.startsWith('sk:') && D.CLASSES[ch.cls].skills.some(k => k.id === x.slice(3)))
  || (x.startsWith('pot:') && !!D.CONSUMABLES[x.slice(4)]) || /^mab:[0-2]$/.test(x));

// ---------------------------------------------------------------- menu développeur (touche K) : monde de test + compte administrateur, vérifié à CHAQUE commande
function devCmd(mod, s, P, a, ctx) {
  const ch = P.ch, nope = text => ctx.emit({ type: 'nope', text }, P.pid), cmd = String(a.cmd || '').slice(0, 20);
  if (!s.test) { ctx.devLog?.(P.pid, 'refus', 'hors monde de test : ' + cmd); return nope('Outils réservés au monde de test'); }
  if (!ctx.isDev?.(P.pid)) { ctx.devLog?.(P.pid, 'refus', 'compte non autorisé : ' + cmd); return nope('Réservé aux comptes développeurs'); }
  ctx.devLog?.(P.pid, cmd, JSON.stringify(a).slice(0, 200));
  const K = D.CLASSES[ch.cls], n = v => Number.isFinite(+v) ? +v : 0, done = text => ctx.emit({ type: 'info', text: '[dev] ' + text }, P.pid);
  switch (cmd) {
    case 'level': ch.lvl = clamp(n(a.n) | 0, 1, D.MAX_LEVEL); ch.xp = 0; refresh(P); P.hp = P.st.maxHp; return done('niveau ' + ch.lvl + ' · rang ' + D.rankOf(ch.lvl));
    case 'xp': gainXp(s, P, clamp(n(a.n), 0, 1e8), ctx); return;
    case 'class': if (!D.CLASSES[a.cls]) return; ch.cls = a.cls; ch.bar = defaultBar(ch); ch.equip.arme = item(ch.lvl, 'rare', a.cls, 'arme'); if (!D.CLASSES[a.cls].shield) delete ch.equip.bouclier; P.res = 0; refresh(P); return done('classe ' + D.CLASSES[a.cls].name);
    case 'skills': for (const k of K.skills) ch.sr[k.id] = 5; for (const sp of Object.values(X.SPELLS)) if (K.schools.includes(sp.school)) ch.sr[sp.id] = 5; ch.dashes = Object.keys(X.DASHES); return done('tous les pouvoirs au rang 5');
    case 'spells': for (const sp of Object.values(X.SPELLS)) if (K.schools.includes(sp.school)) ch.sr[sp.id] ||= 1; return done('sorts des écoles débloqués');
    case 'gear': { const r = D.RARITIES.some(x => x.id === a.r) ? a.r : 'epique'; for (const slot of Object.keys(D.SLOTS)) { if (slot === 'bouclier' && !K.shield) continue; ch.equip[slot] = item(ch.lvl, r, ch.cls, slot); } refresh(P); return done('équipement ' + r); }
    case 'legend': for (const r of ['legendaire', 'mythique', 'divin', 'unique']) if (ch.inv.length < BAG) ch.inv.push(item(ch.lvl, r, ch.cls, 'arme')); for (const rc of X.RECIPES.filter(x => x.tier === 'diamant')) if (ch.inv.length < BAG && (rc.slot !== 'bouclier' || K.shield)) ch.inv.push(setItem(rc, ch.cls, Math.max(ch.lvl, 50))); return done('légendaires + panoplie de diamant dans le sac');
    case 'plus': for (const it of Object.values(ch.equip)) if (it) { const want = clamp(n(a.n) | 0, 0, RU.MAX_PLUS); while (it.plus < want) { it.plus++; it.stats = RU.upgradedStats(it.stats); } } refresh(P); return done('améliorations appliquées');
    case 'spawn': case 'boss': { const type = a.t in ALLMOBS ? a.t : null; if (!type) return; const k = clamp(n(a.n) | 0 || 1, 1, 20), lv = clamp(n(a.lv) | 0 || ALLMOBS[type].lv, 1, 200); for (let i = 0; i < k; i++) addMob(s, type, ch.x + Math.sin(P.face) * 8, ch.z + Math.cos(P.face) * 8, 5, { lv, noRespawn: true, dev: true }); return done(k + ' × ' + ALLMOBS[type].name + ' niv. ' + lv); }
    case 'clear': { let k = 0; for (const [id, m] of s.mobs) if (m.dev) { s.mobs.delete(id); k++; } return done(k + ' monstres de test supprimés'); }
    case 'mounts': ch.mounts = D.MOUNTS.map(m => m.id); return done('toutes les montures');
    case 'ride': if (!MOUNT[a.id]) return; if (!ch.mounts.includes(a.id)) ch.mounts.push(a.id); dismount(s, P, ctx); ch.mount = a.id; P.mount = a.id; P.msta = MOUNT[a.id].stamina; P.combatAt = 0; return;
    case 'gold': ch.gold = Math.max(0, ch.gold + clamp(n(a.n), -1e9, 1e9) | 0); return done('or : ' + ch.gold);
    case 'ores': addMats(ch, Object.fromEntries([...Object.keys(RU.ORES), ...Object.keys(X.MATS)].map(k => [k, clamp(n(a.n) | 0 || 50, 1, 9999)]))); ch.tools.pioche = RU.PICKAXES.length; return done('minerais, matériaux et pioche runique');
    case 'nodes': s.nodes.clear(); ctx.emit({ type: 'nodesReset' }); return done('gisements réinitialisés');
    case 'mana': P.res = a.n == null ? P.st.maxRes : clamp(n(a.n), 0, P.st.maxRes); return;
    case 'nocd': P.nocd = !P.nocd; return done('recharges et coûts ' + (P.nocd ? 'désactivés' : 'normaux'));
    case 'time': s.t0 = now() - ((n(a.tod) - 0.3 + 1) % 1) * 1200; return;
    case 'weather': if (X.WEATHER[a.k]) s.weather = { k: a.k, until: now() + 900 }; return;
    case 'tp': ch.x = clamp(n(a.x), -3500, 3500); ch.z = clamp(n(a.z), -3500, 3500); return;
    case 'drop': dropBag(s, P.pid, ch.x + 2, ch.z + 2, [item(ch.lvl, rollRarity(2, 3), ch.cls), item(ch.lvl, 'commun', ch.cls)], { fer: 3, pierre_amel: 1 }); return done('sac de butin posé');
    case 'fx': ctx.emit({ type: 'boom', x: ch.x + Math.sin(P.face) * 6, z: ch.z + Math.cos(P.face) * 6, r: 6, el: D.ELEMENTS.includes(a.el) ? a.el : 'feu' }, near(s, ch)); return;
    case 'info': {
      const v = mod.view(s, P.pid);
      return ctx.emit({ type: 'devinfo', zone: W.inDungeon(ch.x) ? 'donjon' : W.regionAt(ch.x, ch.z).name, x: Math.round(ch.x), z: Math.round(ch.z), players: [...s.players.values()].map(Q => ({ n: Q.ch?.name || Q.acc, l: Q.ch?.lvl || 0, d: Q.ch ? Math.round(dist(Q.ch, ch)) : null })),
        mobs: s.mobs.size, pets: s.pets.size, projs: s.projs.length, nodes: s.nodes.size, bags: s.bags.size, zones: s.zones.length + s.walls.length, tickMs: +s.perf.ms.toFixed(2), viewKb: +(JSON.stringify(v).length / 1024).toFixed(1), weather: s.weather.k }, P.pid);
    }
  }
}

module.exports._test = { setNow: v => { NOW = v; }, W, D, X, RU, item, rollRarity, hitMob, hurtPlayer, cast, gainXp, killMob, progress, migrate, newChar, inTele, ALLMOBS, catalog, skillOf, segDist, nodeHp, barOk };
