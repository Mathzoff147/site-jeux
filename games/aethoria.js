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

const TICK = 20, VIEW = 150, GCD = 0.8, MAX_CHARS = 4, BAG = 40, SAVE_EVERY = 60;
const NAME_RE = /^[A-Za-zÀ-ÖØ-öø-ÿ]{3,14}$/;
let NOW = null; // horloge figée pour les tests
const now = () => NOW ?? Date.now() / 1000;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (r, a) => a[Math.floor(r() * a.length)];
const R = Math.random;
const ALLMOBS = { ...D.MOBS, ...D.BOSSES };
const SKILLS = {}; for (const [c, K] of Object.entries(D.CLASSES)) for (const sk of K.skills) SKILLS[c + ':' + sk.id] = sk;

// ---------------------------------------------------------------- personnages
const VERSION = 1;
function migrate(save) { const s = save && typeof save === 'object' ? save : {}; s.chars ||= []; s.last ||= 0; s.v = VERSION; return s; }
function newChar(a) {
  const K = D.CLASSES[a.cls], Ra = D.RACES[a.race];
  const look = { hair: clamp(a.look?.hair | 0, 0, 5), hairColor: /^#[0-9a-f]{6}$/i.test(a.look?.hairColor) ? a.look.hairColor : '#3b2a20', skin: clamp(a.look?.skin | 0, 0, Ra.skins.length - 1), eyes: /^#[0-9a-f]{6}$/i.test(a.look?.eyes) ? a.look.eyes : '#2563eb' };
  const ch = { id: Math.random().toString(36).slice(2, 10), name: a.name, race: a.race, cls: a.cls, sex: a.sex === 'f' ? 'f' : 'm', look, lvl: 1, xp: 0, gold: 30,
    x: 30 + R() * 10, z: 312 + R() * 6, inv: [], equip: {}, pots: { potion_vie: 5, potion_mana: 3, parchemin: 1 }, mounts: [], quests: { active: {}, done: [] }, explored: [], kills: 0, played: 0, bar: K.skills.map(s => s.id) };
  ch.equip.arme = item(1, 'commun', a.cls, 'arme'); ch.equip.torse = item(1, 'commun', a.cls, 'torse');
  return ch;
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
  slot ||= R() < 0.3 ? 'arme' : pick(R, ['tete', 'torse', 'mains', 'jambes', 'pieds', 'anneau', 'amulette']);
  const mat = [...D.MATERIALS].reverse().find(m => lv >= m[0])[1], it = { uid: 'i' + (UID++).toString(36) + Math.random().toString(36).slice(2, 6), slot, rarity, lv, stats: {}, plus: 0 };
  const main = K.phys ? (K.base.agi > K.base.str ? 'agi' : 'str') : K.base.spi > K.base.int ? 'spi' : 'int';
  if (slot === 'arme') { it.weapon = K.weapon; it.stats.dmg = Math.round((4 + lv * 2.3) * Rr.mult); it.name = `${D.WEAPONS[K.weapon]} ${mat}`; }
  else { it.stats.armor = Math.round((2 + lv * 1.1) * Rr.mult * ({ torse: 1.6, jambes: 1.3, tete: 1, mains: 0.8, pieds: 0.9, anneau: 0.3, amulette: 0.4 }[slot])); it.name = `${D.ARMOR_NAMES[slot]} ${mat}`; }
  it.stats[main] = Math.round((1 + lv * 0.5) * Rr.mult);
  for (let k = 1; k < ri + 1; k++) { const st = pick(R, ['str', 'agi', 'int', 'vit', 'spi']); it.stats[st] = (it.stats[st] || 0) + Math.round((1 + lv * 0.35) * Rr.mult * 0.6); }
  if (ri >= 1) it.name += ' ' + pick(R, D.AFFIXES);
  if (slot === 'arme' && ri >= 4) { const L = D.LEGENDARY.find(l => l.weapon === K.weapon); if (L) { it.name = L.name + (ri === 5 ? ' (Mythique)' : ''); it.el = L.el; it.fx = L.fx; it.stats.dmg = Math.round(it.stats.dmg * 1.15); } }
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
  settings: [], minPlayers: 1, maxPlayers: 50, tickRate: TICK,

  create(players, ctx) {
    const s = { players: new Map(), mobs: new Map(), mid: 1, hits: [], tele: [], tid: 1, dun: {}, saveAt: now() + SAVE_EVERY, t0: now() };
    for (const [type, n, cx, cz, rad] of D.SPAWNS) for (let i = 0; i < n; i++) addMob(s, type, cx, cz, rad);
    for (const p of players) this.onJoin(s, p, ctx);
    return s;
  },
  onJoin(s, p, ctx) {
    const save = migrate(ctx?.load?.(p.id) || null);
    s.players.set(p.id, { pid: p.id, acc: p.name, guest: !!ctx?.isGuest?.(p.id), save, ch: null, effects: [], cds: {}, gcd: 0, input: { x: 0, z: 0, run: 0, block: 0 }, target: null, dead: false, autoAt: 0, face: 0, mount: false, jumpAt: 0 });
  },
  onLeave(s, id, ctx) { const P = s.players.get(id); if (!P) return; this.persistChar(P); if (!P.guest) ctx?.save?.(id, P.save); s.players.delete(id); },
  persistChar(P) {
    if (!P.ch) return; const c = P.ch, keep = { x: c.x, z: c.z };
    if (W.inDungeon(c.x)) { const Dg = W.dungeonAt(c.x, c.z); [c.x, c.z] = Dg ? Dg.back : [0, 0]; }
    P.save.chars[P.save.last] = JSON.parse(JSON.stringify(c)); c.x = keep.x; c.z = keep.z;
  },
  persist(s, id) { const P = s.players.get(id); if (!P || P.guest) return null; this.persistChar(P); return P.save; },
  results() { return null; },

  // ------------------------------------------------------------ boucle
  tick(s, dt, ctx) {
    const t = now();
    for (const P of s.players.values()) if (P.ch) tickPlayer(s, P, dt, t, ctx);
    for (const m of s.mobs.values()) tickMob(s, m, dt, t, ctx);
    // impacts différés (projectiles en vol)
    for (let i = s.hits.length - 1; i >= 0; i--) { const h = s.hits[i]; if (t >= h.at) { s.hits.splice(i, 1); h.fn(); } }
    // attaques télégraphiées des boss
    for (let i = s.tele.length - 1; i >= 0; i--) { const T = s.tele[i]; if (t >= T.at) { s.tele.splice(i, 1); resolveTele(s, T, ctx); } }
    if (t > s.saveAt) { s.saveAt = t + SAVE_EVERY; for (const P of s.players.values()) if (P.ch && !P.guest) { this.persistChar(P); ctx?.save?.(P.pid, P.save); } }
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
      if (a.type === 'play') { const i = a.i | 0, c = P.save.chars[i]; if (!c) return; P.save.last = i; P.ch = c; P.hp = null; P.res = null; refresh(P); P.hp = P.st.maxHp; P.region = null; ctx.emit({ type: 'banner', text: 'Bienvenue en Aethoria', sub: c.name + ' · rang ' + D.rankOf(c.lvl) }, id); return; }
      return;
    }
    const ch = P.ch;
    switch (a.type) {
      case 'in': { let x = +a.x || 0, z = +a.z || 0; const L = Math.hypot(x, z); if (L > 1) { x /= L; z /= L; } P.input = { x, z, run: a.run ? 1 : 0, block: a.block ? 1 : 0 }; if (Number.isFinite(+a.f)) P.face = +a.f; return; }
      case 'jump': if (t - P.jumpAt > 0.7 && !P.dead) { P.jumpAt = t; ctx.emit({ type: 'jump', id }, near(s, ch)); } return;
      case 'target': { const m = s.mobs.get(a.id | 0); P.target = m && !m.dead && dist(m, ch) < 60 ? m.id : null; return; }
      case 'dodge': return dodge(s, P, a, ctx);
      case 'skill': return cast(s, P, a, ctx);
      case 'mount': {
        if (P.mount) { P.mount = false; return; }
        if (!ch.mounts.length) return nope('Aucune monture (écuries de Valoria)');
        if (t - (P.combatAt || 0) < 4 || W.inDungeon(ch.x)) return nope('Impossible en combat ou en donjon');
        P.mount = ch.mount && ch.mounts.includes(ch.mount) ? ch.mount : ch.mounts[0]; return;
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
        else { const Mt = D.MOUNTS.find(m => m.id === a.k); if (!Mt || ch.mounts.includes(Mt.id)) return; if (ch.lvl < Mt.lv) return nope('Niveau ' + Mt.lv + ' requis'); if (ch.gold < Mt.price) return nope('Pas assez d’or'); ch.gold -= Mt.price; ch.mounts.push(Mt.id); ch.mount = Mt.id; ctx.emit({ type: 'banner', text: 'Nouvelle monture', sub: Mt.name + ' — touche G' }, id); }
        return talk(s, P, a.npc, ctx);
      }
      case 'sell': { const n = npcNear(ch, a.npc); if (!n || n.role !== 'shop') return; const i = ch.inv.findIndex(x => x.uid === a.uid); if (i < 0) return; ch.gold += ch.inv[i].price; ch.inv.splice(i, 1); return; }
      case 'equip': {
        const i = ch.inv.findIndex(x => x.uid === a.uid); if (i < 0) return; const it = ch.inv[i];
        if (it.lv > ch.lvl) return nope('Niveau ' + it.lv + ' requis');
        if (it.slot === 'arme' && it.weapon !== D.CLASSES[ch.cls].weapon) return nope('Arme d’une autre classe');
        ch.inv.splice(i, 1); if (ch.equip[it.slot]) ch.inv.push(ch.equip[it.slot]); ch.equip[it.slot] = it; refresh(P); return;
      }
      case 'unequip': { const it = ch.equip[a.slot]; if (!it || a.slot === 'arme') return; if (ch.inv.length >= BAG) return nope('Sac plein'); ch.inv.push(it); delete ch.equip[a.slot]; refresh(P); return; }
      case 'upgrade': {
        const n = npcNear(ch, a.npc); if (!n || n.role !== 'forge') return; const it = ch.equip[a.slot]; if (!it) return;
        if (it.plus >= 10) return nope('Amélioration maximale'); const cost = Math.round((20 + it.lv * 8) * (it.plus + 1) ** 1.5);
        if (ch.gold < cost) return nope('Il faut ' + cost + ' or'); ch.gold -= cost;
        if (R() < 1 - it.plus * 0.07) { it.plus++; for (const k in it.stats) it.stats[k] = Math.round(it.stats[k] * 1.08 + 1); ctx.emit({ type: 'info', text: `${it.name} +${it.plus} : réussite !` }, id); }
        else ctx.emit({ type: 'info', text: 'Échec de l’amélioration (l’objet est intact)' }, id);
        refresh(P); return talk(s, P, a.npc, ctx);
      }
      case 'enter': {
        const pl = W.PLACES.find(p => p.kind === 'donjon' && dist(p, ch) < 14), Dg = pl && W.DUNGEONS[pl.id]; if (!Dg) return;
        if (ch.lvl < Dg.lv - 12) return nope('Niveau ' + (Dg.lv - 12) + ' conseillé au minimum');
        enterDungeon(s, Dg); P.mount = false; ch.x = Dg.entry.x + 3; ch.z = Dg.entry.z; ctx.emit({ type: 'banner', text: Dg.name, sub: 'Donjon · niveau ' + Dg.lv }, id); return;
      }
      case 'leave': { const Dg = W.dungeonAt(ch.x, ch.z); if (!Dg || Math.hypot(ch.x - Dg.exit.x, ch.z - Dg.exit.z) > 8) return; [ch.x, ch.z] = Dg.back; return; }
      case 'chat': { const text = String(a.text || '').slice(0, 200).trim(); if (!text) return; if (t - (P.chatAt || 0) < 0.7) return; P.chatAt = t; ctx.emit({ type: 'chat', from: ch.name, cls: ch.cls, text }); return; }
      case 'tp': if (process.env.AE_DEBUG === '1') { ch.x = +a.x || 0; ch.z = +a.z || 0; if (a.lvl) { ch.lvl = clamp(a.lvl | 0, 1, D.MAX_LEVEL); refresh(P); } if (a.tod != null) s.t0 = now() - ((+a.tod - 0.3 + 1) % 1) * 1200; } return; // réservé aux tests (désactivé en production)
      case 'emote': if (['victoire', 'salut', 'danse'].includes(a.e)) ctx.emit({ type: 'emote', id, e: a.e }, near(s, ch)); return;
      case 'bar': if (Array.isArray(a.bar) && a.bar.length === 5 && a.bar.every(x => D.CLASSES[ch.cls].skills.some(sk => sk.id === x))) ch.bar = a.bar; return;
    }
  },

  // ------------------------------------------------------------ vue envoyée à chaque joueur
  view(s, id) {
    const P = s.players.get(id); if (!P) return null;
    if (!P.ch) return { screen: 'chars', chars: P.save.chars.map(charSummary), guest: P.guest };
    const ch = P.ch, t = now(), players = [], mobs = [];
    for (const Q of s.players.values()) if (Q.ch && Q !== P && dist(Q.ch, ch) < VIEW)
      players.push({ id: Q.pid, n: Q.ch.name, x: +Q.ch.x.toFixed(2), z: +Q.ch.z.toFixed(2), f: +Q.face.toFixed(2), c: Q.ch.cls, ra: Q.ch.race, sx: Q.ch.sex, lk: Q.ch.look, l: Q.ch.lvl, hp: Math.round(Q.hp / Q.st.maxHp * 100), d: Q.dead ? 1 : 0, mt: Q.mount || 0, b: Q.input.block, g: visGear(Q.ch) });
    for (const m of s.mobs.values()) if (!m.dead && Math.abs(m.x - ch.x) < VIEW && Math.abs(m.z - ch.z) < VIEW && dist(m, ch) < VIEW)
      mobs.push({ id: m.id, t: m.type, x: +m.x.toFixed(2), z: +m.z.toFixed(2), a: +m.a.toFixed(2), hp: Math.round(m.hp / m.maxHp * 1000) / 10, l: m.lv, s: m.state === 'chase' || m.state === 'attack' ? 1 : 0 });
    const tg = P.target && s.mobs.get(P.target);
    return {
      screen: 'world', pid: id, tod: ((t - s.t0) / 1200 + 0.3) % 1,
      me: { name: ch.name, cls: ch.cls, race: ch.race, sex: ch.sex, look: ch.look, lvl: ch.lvl, xp: ch.xp, need: D.xpNeed(ch.lvl), rank: D.rankOf(ch.lvl), gold: ch.gold, x: +ch.x.toFixed(2), z: +ch.z.toFixed(2),
        hp: Math.round(P.hp), maxHp: P.st.maxHp, res: Math.round(P.res), maxRes: P.st.maxRes, st: { power: Math.round(P.st.power), heal: Math.round(P.st.heal), def: Math.round(P.st.def), crit: +P.st.crit.toFixed(1), speed: +P.st.speed.toFixed(2), str: Math.round(P.st.str), agi: Math.round(P.st.agi), int: Math.round(P.st.int), vit: Math.round(P.st.vit), spi: Math.round(P.st.spi) },
        dead: P.dead ? Math.max(0, Math.ceil(P.respawnAt - t)) || 1 : 0, mount: P.mount || 0, mounts: ch.mounts, inv: ch.inv, equip: ch.equip, pots: ch.pots, quests: ch.quests, bar: ch.bar,
        cds: Object.fromEntries(ch.bar.map(k => [k, Math.max(0, +((P.cds[k] || 0) - t).toFixed(1))])), gcd: Math.max(0, +(P.gcd - t).toFixed(2)), dodge: Math.max(0, +((P.cds.dodge || 0) - t).toFixed(1)),
        fx: P.effects.filter(e => e.until > t).map(e => ({ k: e.k, n: e.name, r: Math.ceil(e.until - t) })), region: P.region, block: P.input.block },
      target: tg && !tg.dead ? { id: tg.id, t: tg.type, l: tg.lv, hp: Math.round(tg.hp), max: tg.maxHp, fx: tg.effects.filter(e => e.until > t).map(e => e.k) } : null,
      players, mobs,
      tele: s.tele.filter(T => Math.abs(T.x - ch.x) < VIEW && Math.abs(T.z - ch.z) < VIEW).map(T => ({ id: T.id, k: T.k, x: +T.x.toFixed(1), z: +T.z.toFixed(1), r: T.r, r0: T.r0 || 0, a: T.a || 0, w: T.w || 0, p: +clamp(1 - (T.at - t) / T.dur, 0, 1).toFixed(2) })),
    };
  },
  staticData() {
    return { races: D.RACES, classes: D.CLASSES, secret: D.SECRET_CLASSES, mobs: ALLMOBS, rarities: D.RARITIES, slots: D.SLOTS, weapons: D.WEAPONS, legendary: D.LEGENDARY, consumables: D.CONSUMABLES, mounts: D.MOUNTS, npcs: D.NPCS, quests: D.QUESTS, ranks: D.RANKS, maxLevel: D.MAX_LEVEL, bag: BAG };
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
  P.res = K.res === 'rage' ? Math.max(0, P.res - (inCombat ? 0 : 6 * dt)) : Math.min(P.st.maxRes, P.res + (K.res === 'energie' ? 14 : 1.2 + P.st.spi * 0.08) * dt * (inCombat ? 1 : 2.5));
  for (const e of P.effects) if (e.k === 'hot' && e.until > t && t >= e.next) { e.next = t + 1; heal(s, P, P, e.v, ctx); }
  if (P.effects.length && P.effects.some(e => e.until <= t)) { P.effects = P.effects.filter(e => e.until > t); }
  if (P.recallAt && t >= P.recallAt) { P.recallAt = 0; ch.x = 0; ch.z = 4; P.mount = false; }
  // déplacement : la vitesse et les obstacles sont décidés ici
  let { x: ix, z: iz } = P.input, sp = P.st.speed;
  if (P.dash) { const k = Math.min(1, (t - P.dash.t0) / P.dash.d); const tx = P.dash.x0 + P.dash.dx * k, tz = P.dash.z0 + P.dash.dz * k; [ch.x, ch.z] = W.move(ch.x, ch.z, tx, tz); if (k >= 1) { P.dash.done?.(); P.dash = null; } }
  else if ((ix || iz) && !eff(P, 'stun')) {
    if (P.mount) sp *= D.MOUNTS.find(m => m.id === P.mount)?.speed || 1.6; else if (P.input.run && !P.input.block) sp *= 1.35;
    if (P.input.block) sp *= 0.45; if (eff(P, 'slow')) sp *= 0.6;
    [ch.x, ch.z] = W.move(ch.x, ch.z, ch.x + ix * sp * dt, ch.z + iz * sp * dt); P.face = Math.atan2(ix, iz);
    P.recallAt = 0;
  }
  // régions et exploration
  if (!W.inDungeon(ch.x)) {
    const rg = W.regionAt(ch.x, ch.z); if (rg.id !== P.region) { P.region = rg.id; ctx.emit({ type: 'zone', name: rg.name, lv: rg.lv, safe: !!rg.safe, id: rg.id }, P.pid); }
    for (const pl of W.PLACES) if (!ch.explored.includes(pl.id) && dist(pl, ch) < 28) { ch.explored.push(pl.id); ctx.emit({ type: 'info', text: 'Lieu découvert : ' + pl.name }, P.pid); progress(s, P, 'explore', pl.id, ctx); }
  } else if (P.region !== 'donjon') P.region = 'donjon';
  // attaque automatique sur la cible
  const m = P.target && s.mobs.get(P.target);
  if (m && (m.dead || dist(m, ch) > 60)) P.target = null;
  else if (m && t >= P.autoAt && !P.input.block && !P.mount) {
    const reach = K.range + m.def.size * 0.6;
    if (dist(m, ch) <= reach) {
      P.autoAt = t + (K.range > 10 ? 1.6 : 1.3); P.face = Math.atan2(m.x - ch.x, m.z - ch.z);
      const el = ch.equip.arme?.el || 'physique';
      if (K.range > 10) { const d = dist(m, ch) / 45; ctx.emit({ type: 'proj', x: ch.x, z: ch.z, tx: m.x, tz: m.z, el, d, id: P.pid, auto: 1 }, near(s, ch)); s.hits.push({ at: t + d, fn: () => hitMob(s, P, m, P.st.power * 0.6, el, ctx) }); }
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
  const sh = eff(P, 'shield'); if (sh) { const ab = Math.min(sh.v, d); sh.v -= ab; d -= ab; if (sh.v <= 0) sh.until = 0; }
  d = Math.round(d); P.hp -= d; P.combatAt = t; P.mount = false; P.recallAt = 0;
  if (D.CLASSES[P.ch.cls].res === 'rage') P.res = Math.min(100, P.res + d / P.st.maxHp * 60);
  ctx.emit({ type: 'dmg', x: P.ch.x, z: P.ch.z, n: d, to: 'p', id: P.pid, b: P.input.block ? 1 : 0 }, near(s, P.ch, 60));
  if (P.hp <= 0) { P.hp = 0; P.dead = true; P.respawnAt = t + 6; P.target = null; P.dash = null; ctx.emit({ type: 'died', id: P.pid, by: src }, near(s, P.ch)); }
}
function heal(s, from, P, v, ctx) { if (P.dead) return; const n = Math.round(Math.min(v, P.st.maxHp - P.hp)); P.hp += n; if (n > 0) ctx.emit({ type: 'dmg', x: P.ch.x, z: P.ch.z, n, heal: 1, to: 'p' }, near(s, P.ch, 60)); }

// ---------------------------------------------------------------- compétences
function cast(s, P, a, ctx) {
  const t = now(), ch = P.ch, K = D.CLASSES[ch.cls], sk = K.skills.find(x => x.id === a.id);
  const nope = text => ctx.emit({ type: 'nope', text }, P.pid);
  if (!sk || P.dead) return; if (ch.lvl < sk.lv) return nope('Niveau ' + sk.lv + ' requis');
  if (eff(P, 'stun')) return nope('Étourdi'); if (P.gcd > t || (P.cds[sk.id] || 0) > t) return nope('Pas encore prêt');
  if (P.res < sk.cost) return nope(K.res === 'mana' ? 'Pas assez de mana' : K.res === 'rage' ? 'Pas assez de rage' : 'Pas assez d’énergie');
  const tg = P.target && s.mobs.get(P.target), live = tg && !tg.dead ? tg : null;
  const needT = ['dmg', 'proj'].includes(sk.kind || 'dmg');
  if (needT && !live) return nope('Aucune cible');
  if (needT && dist(live, ch) > sk.r + live.def.size * 0.6) return nope('Trop loin');
  let px = ch.x, pz = ch.z; // point visé, ramené dans la portée (on ne fait pas confiance au navigateur)
  if (sk.kind === 'point') { if (live && a.x == null) { px = live.x; pz = live.z; } else { px = +a.x; pz = +a.z; if (!Number.isFinite(px) || !Number.isFinite(pz)) return; } const d = Math.hypot(px - ch.x, pz - ch.z); if (d > sk.r) { px = ch.x + (px - ch.x) / d * sk.r; pz = ch.z + (pz - ch.z) / d * sk.r; } }
  P.res -= sk.cost; P.cds[sk.id] = t + sk.cd; P.gcd = t + GCD; P.mount = false; P.combatAt = t;
  if (live) P.face = Math.atan2(live.x - ch.x, live.z - ch.z);
  const pw = P.st.power * sk.pw, el = sk.el !== 'physique' ? sk.el : ch.equip.arme?.el || 'physique', to = near(s, ch);
  ctx.emit({ type: 'cast', id: P.pid, sk: sk.id, cls: ch.cls, kind: sk.kind || 'dmg', el, x: ch.x, z: ch.z, tx: live?.x ?? px, tz: live?.z ?? pz, rad: sk.rad || 0 }, to);
  const onHit = m => { if (sk.stun) addMobFx(m, 'stun', sk.stun); if (sk.slow) addMobFx(m, 'slow', 4); if (sk.root) addMobFx(m, 'root', sk.root); if (sk.dot || sk.bleed) addMobFx(m, 'dot', 6, { v: P.st.power * (sk.dot || sk.bleed) * 0.35, by: P, el }); };
  const mobsIn = (x, z, r) => [...s.mobs.values()].filter(m => !m.dead && Math.hypot(m.x - x, m.z - z) < r + m.def.size * 0.6);
  switch (sk.kind || 'dmg') {
    case 'dmg': {
      hitMob(s, P, live, pw, el, ctx, sk.drain); onHit(live);
      if (sk.chain) { let last = live; const done = new Set([live.id]); for (let k = 1; k < sk.chain; k++) { const nx = mobsIn(last.x, last.z, 9).find(m => !done.has(m.id)); if (!nx) break; done.add(nx.id); ctx.emit({ type: 'arc', x: last.x, z: last.z, tx: nx.x, tz: nx.z, el }, to); hitMob(s, P, nx, pw * 0.7 ** k, el, ctx); last = nx; } }
      break;
    }
    case 'proj': {
      const d = dist(live, ch) / 48;
      ctx.emit({ type: 'proj', x: ch.x, z: ch.z, tx: live.x, tz: live.z, el, d, id: P.pid, big: 1 }, to);
      s.hits.push({ at: t + d, fn: () => {
        if (sk.pierce) { const L = Math.max(1, dist(live, ch)), dx = (live.x - ch.x) / L, dz = (live.z - ch.z) / L; for (const m of s.mobs.values()) { if (m.dead) continue; const u = (m.x - ch.x) * dx + (m.z - ch.z) * dz, v = Math.abs((m.x - ch.x) * dz - (m.z - ch.z) * dx); if (u > 0 && u < sk.r && v < 1.6 + m.def.size * 0.5) { hitMob(s, P, m, pw, el, ctx); onHit(m); } } }
        else if (!live.dead) { hitMob(s, P, live, pw, el, ctx); onHit(live); }
      } });
      break;
    }
    case 'aoe': for (const m of mobsIn(ch.x, ch.z, sk.rad)) { hitMob(s, P, m, pw, el, ctx, sk.drain); onHit(m); } break;
    case 'point': s.hits.push({ at: t + 0.45, fn: () => { for (const m of mobsIn(px, pz, sk.rad)) { hitMob(s, P, m, pw, el, ctx); onHit(m); } } }); break;
    case 'heal': {
      const allies = [...s.players.values()].filter(Q => Q.ch && !Q.dead && dist(Q.ch, ch) <= (sk.rad || sk.r));
      const list = sk.rad ? allies : [allies.sort((a, b) => a.hp / a.st.maxHp - b.hp / b.st.maxHp)[0] || P];
      for (const Q of list) { if (sk.hot) Q.effects.push({ k: 'hot', name: sk.name, until: t + 8, next: t + 1, v: P.st.heal * sk.pw * 0.25 }); else heal(s, P, Q, P.st.heal * sk.pw, ctx); }
      break;
    }
    case 'shield': P.effects.push({ k: 'shield', name: sk.name, until: t + sk.dur, v: P.st.maxHp * sk.pw }); break;
    case 'buff': P.effects.push({ k: sk.dodge ? 'evasion' : 'fury', name: sk.name, until: t + sk.dur, v: sk.pw }); break;
    case 'dash': {
      let dx, dz;
      if (sk.r > 0 && live && dist(live, ch) <= sk.r + 2) { const L = Math.max(0.01, dist(live, ch)); dx = (live.x - ch.x) / L; dz = (live.z - ch.z) / L; const go = Math.max(0, L - 1.6); P.dash = { t0: t, d: 0.3, x0: ch.x, z0: ch.z, dx: dx * go, dz: dz * go, done: () => { if (!live.dead && sk.pw) { hitMob(s, P, live, pw, el, ctx); onHit(live); } } }; }
      else { const f = sk.r > 0 ? 1 : -1, ax = P.input.x || Math.sin(P.face), az = P.input.z || Math.cos(P.face), L = Math.hypot(ax, az) || 1; dx = ax / L * f; dz = az / L * f; P.dash = { t0: t, d: sk.pw ? 0.3 : 0.15, x0: ch.x, z0: ch.z, dx: dx * Math.abs(sk.r), dz: dz * Math.abs(sk.r) }; }
      P.iframe = t + 0.3; break;
    }
  }
}
function addMobFx(m, k, d, o = {}) { if (m.def.boss && (k === 'stun' || k === 'root')) d *= 0.3; m.effects = m.effects.filter(e => e.k !== k); m.effects.push({ k, until: now() + d, next: now() + 1, ...o }); }
function hitMob(s, P, m, base, el, ctx, drain) {
  if (!m || m.dead || !P.ch) return; const t = now();
  const fury = eff(P, 'fury'), crit = R() * 100 < P.st.crit, Ra = D.RACES[P.ch.race];
  let d = base * (0.92 + R() * 0.16) * D.elemMult(el, m.def.el) * (crit ? 1.75 : 1) * (1 + (fury?.v || 0)) * (D.CLASSES[P.ch.cls].phys ? 1 + (Ra.phys || 0) / 100 : 1);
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
      if (m.def.aggro) for (const P of s.players.values()) if (P.ch && !P.dead && Math.abs(P.ch.x - m.x) < 30 && dist(P.ch, m) < m.def.aggro * (P.ch.lvl > m.lv + 8 ? 0.4 : 1) && !W.REG[P.region]?.safe) { m.target = P.pid; m.state = 'chase'; if (m.def.boss) ctx.emit({ type: 'say', name: m.def.name, text: 'Qui ose me défier ?' }, near(s, m)); break; }
      if (t > m.wanderAt) { m.wanderAt = t + 4 + R() * 6; const a = R() * 6.28, r = R() * Math.min(8, m.rad); m.wx = m.hx + Math.sin(a) * r; m.wz = m.hz + Math.cos(a) * r; }
    }
    if (m.wx != null && !mobFx(m, 'root') && !mobFx(m, 'stun')) step(m, m.wx, m.wz, m.def.speed * 0.35, dt, 0.5);
    return;
  }
  if (m.state === 'return') { if (step(m, m.hx, m.hz, m.def.speed * 1.6, dt, 1)) { m.state = 'idle'; m.hp = m.maxHp; m.tags.clear(); m.wx = null; } return; }
  // poursuite / attaque
  if (!T || !T.ch || T.dead || Math.hypot(m.x - m.hx, m.z - m.hz) > (m.def.boss ? 60 : 42) || W.inDungeon(T.ch.x) !== W.inDungeon(m.x)) {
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
    if (m.def.ranged) { const fl = d / 30; ctx.emit({ type: 'mproj', id: m.id, x: m.x, z: m.z, tx: T.ch.x, tz: T.ch.z, el: m.def.el, d: fl }, near(s, m)); s.hits.push({ at: t + fl, fn: () => hurtPlayer(s, T, m.dmg, m.def.el, ctx, m.def.name) }); }
    else { ctx.emit({ type: 'matk', id: m.id }, near(s, m)); s.hits.push({ at: t + 0.25, fn: () => { if (!m.dead && T.ch && dist(T.ch, m) <= reach + 1.2) hurtPlayer(s, T, m.dmg, m.def.el, ctx, m.def.name); } }); }
  }
}
function step(m, tx, tz, sp, dt, stop) {
  const dx = tx - m.x, dz = tz - m.z, L = Math.hypot(dx, dz); if (L <= stop) return true;
  const k = Math.min(L - stop, sp * dt) / L; [m.x, m.z] = W.move(m.x, m.z, m.x + dx * k, m.z + dz * k, m.def.size * 0.5); m.a = Math.atan2(dx, dz); return false;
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
    const items = [], n = m.def.boss ? 2 : (R() < (m.def.elite ? 0.6 : 0.16) ? 1 : 0);
    for (let i = 0; i < n; i++) { const it = item(Math.max(1, Math.min(D.MAX_LEVEL, m.lv + Math.round((R() - 0.5) * 3))), rollRarity(m.def.boss ? 2 : 0, m.def.boss ? 3 : m.def.elite ? 1.8 : 1), ch.cls); if (ch.inv.length < BAG) { ch.inv.push(it); items.push(it); } }
    if (R() < 0.08) ch.pots.potion_vie = (ch.pots.potion_vie || 0) + 1;
    ctx.emit({ type: 'loot', gold, items: items.map(i => ({ n: i.name, r: i.rarity })), x: m.x, z: m.z, full: ch.inv.length >= BAG }, pid);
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
  const shop = n.role === 'shop' ? Object.keys(D.CONSUMABLES) : null, mounts = n.role === 'mounts' ? D.MOUNTS.map(m => m.id) : null;
  ctx.emit({ type: 'dialog', npc: id, offer, ready, shop, mounts, forge: n.role === 'forge' }, P.pid);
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

module.exports._test = { setNow: v => { NOW = v; }, W, D, item, rollRarity, hitMob, hurtPlayer, cast, gainXp, killMob, progress, migrate, newChar, inTele, ALLMOBS };
