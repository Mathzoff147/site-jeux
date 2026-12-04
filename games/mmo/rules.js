// =====================================================================
//  Règles du jeu (fonctions pures, testées dans tests/mmo.test.js)
//  statistiques, dégâts, soins, expérience, butin, inventaire, quêtes
// =====================================================================
const MAX_LEVEL = 30, BAG = 30, CRIT_MUL = 1.75;
const xpToNext = lvl => Math.round(100 * Math.pow(lvl, 1.6));

// Bonus en pourcentage (race + talents + effets en cours)
function modsOf(ch, C) {
  const m = {}, add = o => { for (const [k, v] of Object.entries(o || {})) m[k] = (m[k] || 0) + v; };
  add(C.races[ch.race]?.ability.mods);
  const cls = C.classes[ch.cls];
  for (const tree of cls?.talents || []) for (const n of tree.nodes) { const pts = ch.talents?.[n.id] || 0; if (pts) for (const [k, v] of Object.entries(n.per)) m[k] = (m[k] || 0) + v * pts; }
  for (const e of ch.effects || []) if (e.type === 'buff') m[e.stat] = (m[e.stat] || 0) + e.value;
  return m;
}
// Statistiques complètes d'un personnage (niveau, classe, race, équipement, talents)
function stats(ch, C) {
  const cls = C.classes[ch.cls], race = C.races[ch.race], m = modsOf(ch, C), s = {};
  for (const k of ['str', 'agi', 'int', 'sta', 'spi']) s[k] = (cls.base[k] || 0) + (cls.growth[k] || 0) * (ch.lvl - 1) + (race?.stats[k] || 0) + (m[k] || 0);
  let armor = 0, dmg = 3;
  for (const id of Object.values(ch.equip || {})) { const it = C.items[id]; if (!it?.stats) continue; for (const [k, v] of Object.entries(it.stats)) { if (k === 'armor') armor += v; else if (k === 'dmg') dmg = Math.max(dmg, v); else if (s[k] != null) s[k] += v; } }
  for (const k of ['str', 'agi', 'int', 'sta', 'spi']) s[k] = Math.max(1, Math.round(s[k]));
  const maxHp = Math.round((40 + s.sta * 9 + ch.lvl * 12) * (1 + (m.hpPct || 0) / 100));
  const maxRes = cls.resource === 'mana' ? Math.round(50 + s.int * 6 + ch.lvl * 8) : 100;
  return {
    ...s, maxHp, maxRes, resource: cls.resource, weaponDmg: dmg, armor: Math.round((armor + s.agi * 0.5) * (1 + (m.armorPct || 0) / 100)),
    power: s[cls.primary] * 1.6, spell: s.int * 1.7, crit: Math.min(75, 5 + s.agi * 0.12 + (m.critPct || 0)), dodge: Math.min(60, 3 + (m.dodgePct || 0)),
    speed: 190 * (1 + (m.speedPct || 0) / 100), dmgPct: m.dmgPct || 0, healPct: m.healPct || 0, resist: Math.min(60, m.resistPct || 0), xpPct: m.xpPct || 0, goldPct: m.goldPct || 0,
    regen: (1 + (m.regenPct || 0) / 100), invuln: !!m.invuln, attackRange: cls.attack === 'ranged' ? 320 : 70,
  };
}
// Réduction des dégâts physiques par l'armure (plafonnée à 75 %)
const armorReduction = (armor, attackerLvl) => Math.min(0.75, armor / (armor + 85 * attackerLvl + 400));
// Dégâts : base + ratio × puissance (+ arme), critiques, armure ou résistance magique
function damage({ base, ratio, power, weapon = 0, dmgPct = 0, crit = 0, alwaysCrit = false, school = 'physical', armor = 0, resist = 0, attackerLvl = 1, rand = Math.random }) {
  let d = (base + ratio * power + weapon) * (1 + dmgPct / 100);
  const isCrit = alwaysCrit || rand() * 100 < crit;
  if (isCrit) d *= CRIT_MUL;
  d *= school === 'physical' ? 1 - armorReduction(armor, attackerLvl) : 1 - resist / 100;
  return { amount: Math.max(1, Math.round(d)), crit: isCrit };
}
const heal = ({ base, ratio, spell, healPct = 0, crit = 0, rand = Math.random }) => { const c = rand() * 100 < crit; return { amount: Math.round((base + ratio * spell) * (1 + healPct / 100) * (c ? 1.5 : 1)), crit: c }; };
// Expérience d'un monstre selon l'écart de niveau (gris = 0 si 6 niveaux ou plus en dessous)
function killXp(mobXp, mobLvl, playerLvl, xpPct = 0) {
  const diff = mobLvl - playerLvl; if (diff <= -6) return 0;
  return Math.round(mobXp * Math.max(0.2, Math.min(1.4, 1 + diff * 0.12)) * (1 + xpPct / 100));
}
// Ajoute de l'XP ; renvoie le nombre de niveaux gagnés
function gainXp(ch, n) {
  let ups = 0; if (ch.lvl >= MAX_LEVEL) return 0; ch.xp += Math.max(0, Math.round(n));
  while (ch.lvl < MAX_LEVEL && ch.xp >= xpToNext(ch.lvl)) { ch.xp -= xpToNext(ch.lvl); ch.lvl++; ups++; }
  if (ch.lvl >= MAX_LEVEL) ch.xp = 0;
  return ups;
}
const talentPoints = ch => Math.max(0, ch.lvl - 2) - Object.values(ch.talents || {}).reduce((a, b) => a + b, 0);
function rollLoot(table, rand = Math.random) { return table.filter(e => rand() < e.chance).map(e => e.item); }
// ---------- inventaire : liste de { id, n } (n > 1 pour les objets empilables) ----------
const countItem = (inv, id) => inv.reduce((a, s) => a + (s.id === id ? s.n : 0), 0);
function addItem(inv, id, n, C) {
  const it = C.items[id]; if (!it) return 0; const max = it.stack || 1; let left = n;
  for (const s of inv) if (s.id === id && s.n < max && left) { const k = Math.min(max - s.n, left); s.n += k; left -= k; }
  while (left > 0 && inv.length < BAG) { const k = Math.min(max, left); inv.push({ id, n: k }); left -= k; }
  return n - left; // quantité réellement ajoutée
}
function removeItem(inv, id, n) {
  if (countItem(inv, id) < n) return false;
  for (let i = inv.length - 1; i >= 0 && n > 0; i--) if (inv[i].id === id) { const k = Math.min(inv[i].n, n); inv[i].n -= k; n -= k; if (!inv[i].n) inv.splice(i, 1); }
  return true;
}
// ---------- quêtes ----------
const today = () => new Date().toISOString().slice(0, 10);
function canTake(ch, q) {
  const Q = ch.quests; if (Q.active[q.id]) return false;
  if (q.type === 'daily') { if (Q.daily?.day === today() && Q.daily.done.includes(q.id)) return false; }
  else if (Q.done.includes(q.id)) return false;
  return ch.lvl >= q.level - 2 && (q.requires || []).every(r => Q.done.includes(r));
}
// Avance un objectif ; renvoie true si quelque chose a changé
function progress(ch, C, type, target, n = 1) {
  let changed = false;
  for (const [qid, st] of Object.entries(ch.quests.active)) {
    const q = C.quests[qid]; if (!q) continue;
    q.objectives.forEach((o, i) => { if (o.type === type && o.target === target && st.prog[i] < o.count) { st.prog[i] = Math.min(o.count, st.prog[i] + n); changed = true; } });
  }
  return changed;
}
// Une quête est-elle terminée ? (les objets à récolter/livrer sont comptés dans le sac)
function complete(ch, C, qid, atNpc) {
  const q = C.quests[qid], st = ch.quests.active[qid]; if (!q || !st) return false;
  return q.objectives.every((o, i) => o.type === 'collect' ? countItem(ch.inv, o.target) >= o.count : o.type === 'deliver' ? countItem(ch.inv, o.target) >= o.count && atNpc === o.npc : st.prog[i] >= o.count);
}
// Rend la quête : retire les objets demandés, donne les récompenses
function turnIn(ch, C, qid) {
  const q = C.quests[qid];
  for (const o of q.objectives) if (o.type === 'collect' || o.type === 'deliver') removeItem(ch.inv, o.target, o.count);
  delete ch.quests.active[qid];
  if (q.type === 'daily') { if (ch.quests.daily?.day !== today()) ch.quests.daily = { day: today(), done: [] }; ch.quests.daily.done.push(qid); }
  else ch.quests.done.push(qid);
  const r = q.rewards, ups = gainXp(ch, r.xp || 0); ch.gold += r.gold || 0;
  const items = []; for (const id of r.items || []) if (addItem(ch.inv, id, 1, C)) items.push(id);
  return { xp: r.xp || 0, gold: r.gold || 0, items, ups };
}
module.exports = { MAX_LEVEL, BAG, CRIT_MUL, xpToNext, modsOf, stats, armorReduction, damage, heal, killXp, gainXp, talentPoints, rollLoot, countItem, addItem, removeItem, canTake, progress, complete, turnIn, today };
