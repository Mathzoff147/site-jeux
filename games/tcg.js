// =====================================================================
//  ARCANES — jeu de cartes à collectionner (serveur)
//  Collection sauvegardée dans le compte, boosters, artisanat, decks,
//  duels entre joueurs (classés) ou contre l'IA (3 niveaux).
//  Règles : 30 PV, cristaux de mana 1 → 10, plateau de 7 serviteurs,
//  provocation, charge, bouclier, vol de vie, poison, gel, cris de
//  guerre, râles d'agonie, pouvoir héroïque par faction.
// =====================================================================
const U = require('./lib/util');

// ---------------- Factions ----------------
const FACTIONS = {
  feu:    { name: 'Feu', icon: '🔥', color: '#f97316', power: { name: 'Trait de feu', desc: 'Inflige 1 dégât', target: 'any', eff: [{ t: 'dmg', n: 1, to: 'target' }] } },
  givre:  { name: 'Givre', icon: '❄️', color: '#38bdf8', power: { name: 'Carapace de givre', desc: 'Gagnez 3 points d’armure', eff: [{ t: 'armor', n: 3 }] } },
  nature: { name: 'Nature', icon: '🌿', color: '#22c55e', power: { name: 'Bourgeon', desc: 'Invoque une Pousse 1/1', eff: [{ t: 'summon', card: 'pousse', n: 1 }] } },
  ombre:  { name: 'Ombre', icon: '🌑', color: '#a855f7', power: { name: 'Pacte de sang', desc: 'Subissez 2 dégâts, piochez une carte', eff: [{ t: 'selfdmg', n: 2 }, { t: 'draw', n: 1 }] } },
};
const RAR = { c: { name: 'Commune', color: '#d6d3d1', dust: 5, craft: 40 }, r: { name: 'Rare', color: '#60a5fa', dust: 20, craft: 100 }, e: { name: 'Épique', color: '#c084fc', dust: 100, craft: 400 }, l: { name: 'Légendaire', color: '#fb923c', dust: 400, craft: 1600 } };
const KW = { taunt: 'Provocation', charge: 'Charge', shield: 'Bouclier divin', lifesteal: 'Vol de vie', poison: 'Toxique' };

// ---------------- Cartes ----------------
// m = serviteur, s = sort. cry = cri de guerre, death = râle d'agonie, eff = effet du sort.
// cibles : any (tout personnage), minion, enemyMinion, friendlyMinion, enemy (personnage ennemi)
const M = (id, f, r, cost, name, icon, atk, hp, extra = {}) => ({ id, f, r, cost, name, icon, type: 'm', atk, hp, kw: [], ...extra });
const S = (id, f, r, cost, name, icon, eff, extra = {}) => ({ id, f, r, cost, name, icon, type: 's', eff, ...extra });
const CARDS = [
  // --- Neutres ---
  M('ecuyer', 'neutre', 'c', 1, 'Écuyer', '🛡️', 1, 2),
  M('loup', 'neutre', 'c', 2, 'Loup des plaines', '🐺', 3, 2),
  M('garde', 'neutre', 'c', 2, 'Garde du rempart', '💂', 2, 3, { kw: ['taunt'] }),
  M('eclaireur', 'neutre', 'c', 2, 'Éclaireur rapide', '🏇', 2, 1, { kw: ['charge'] }),
  M('apprenti', 'neutre', 'c', 2, 'Apprenti sorcier', '🧙', 2, 2, { cry: [{ t: 'dmg', n: 1, to: 'target' }], target: 'any', text: 'Cri de guerre : inflige 1 dégât.' }),
  M('golem', 'neutre', 'c', 3, 'Golem de pierre', '🗿', 2, 5, { kw: ['taunt'] }),
  M('chevalier', 'neutre', 'c', 3, 'Chevalier errant', '🤺', 3, 3, { kw: ['shield'] }),
  M('marchand', 'neutre', 'c', 3, 'Marchand ambulant', '🧳', 2, 3, { cry: [{ t: 'draw', n: 1 }], text: 'Cri de guerre : piochez une carte.' }),
  M('ogre', 'neutre', 'c', 4, 'Ogre affamé', '👹', 5, 4),
  M('guerisseuse', 'neutre', 'c', 4, 'Guérisseuse', '👩‍⚕️', 3, 4, { cry: [{ t: 'heal', n: 4, to: 'target' }], target: 'any', text: 'Cri de guerre : rend 4 PV.' }),
  M('berserker', 'neutre', 'r', 4, 'Berserker', '🪓', 4, 3, { kw: ['charge'] }),
  M('automate', 'neutre', 'r', 5, 'Automate', '🤖', 4, 4, { death: [{ t: 'summon', card: 'rouage', n: 2 }], text: 'Râle d’agonie : invoque deux Rouages 1/1.' }),
  M('dragonneau', 'neutre', 'r', 5, 'Dragonneau', '🐲', 4, 5, { kw: ['lifesteal'] }),
  M('geant', 'neutre', 'r', 6, 'Géant des collines', '⛰️', 6, 7, { kw: ['taunt'] }),
  M('titan', 'neutre', 'e', 8, 'Titan ancestral', '🗽', 8, 8, { cry: [{ t: 'dmg', n: 2, to: 'allOtherMinions' }], text: 'Cri de guerre : inflige 2 dégâts à tous les autres serviteurs.' }),
  M('roi', 'neutre', 'l', 9, 'Roi des Ruines', '👑', 7, 7, { cry: [{ t: 'summon', card: 'garderoyal', n: 2 }], text: 'Cri de guerre : invoque deux Gardes royaux 3/3 avec Provocation.' }),
  M('voleur', 'neutre', 'e', 3, 'Voleuse d’ombres', '🦹', 3, 2, { cry: [{ t: 'draw', n: 1 }, { t: 'dmg', n: 1, to: 'enemyHero' }], text: 'Cri de guerre : piochez une carte et infligez 1 dégât au héros adverse.' }),
  M('sentinelle', 'neutre', 'c', 5, 'Sentinelle', '🗼', 4, 6, { kw: ['taunt'] }),
  // --- Feu ---
  S('etincelle', 'feu', 'c', 1, 'Étincelle', '✨', [{ t: 'dmg', n: 2, to: 'target' }], { target: 'any', text: 'Inflige 2 dégâts.' }),
  M('diablotin', 'feu', 'c', 1, 'Diablotin', '😈', 2, 1),
  M('gardebraise', 'feu', 'c', 2, 'Gardien des braises', '🔥', 2, 3),
  M('pyromancienne', 'feu', 'r', 2, 'Pyromancienne', '👩‍🚒', 1, 3, { sp: 1, text: 'Dégâts des sorts +1.' }),
  M('salamandre', 'feu', 'r', 3, 'Salamandre', '🦎', 3, 2, { cry: [{ t: 'dmg', n: 1, to: 'allEnemies' }], text: 'Cri de guerre : inflige 1 dégât à tous les ennemis.' }),
  S('rage', 'feu', 'c', 1, 'Rage ardente', '💢', [{ t: 'buff', atk: 3, hp: 0, to: 'target', kw: 'charge' }], { target: 'friendlyMinion', text: 'Donne +3 en attaque et Charge à un serviteur allié.' }),
  M('phenix', 'feu', 'c', 4, 'Oiseau de feu', '🐦‍🔥', 4, 3, { kw: ['charge'] }),
  S('bouledefeu', 'feu', 'c', 4, 'Boule de feu', '☄️', [{ t: 'dmg', n: 6, to: 'target' }], { target: 'any', text: 'Inflige 6 dégâts.' }),
  S('vague', 'feu', 'r', 4, 'Vague de flammes', '🌋', [{ t: 'dmg', n: 2, to: 'allEnemyMinions' }], { text: 'Inflige 2 dégâts à tous les serviteurs ennemis.' }),
  M('lave', 'feu', 'c', 5, 'Élémentaire de lave', '🌋', 5, 5, { cry: [{ t: 'dmg', n: 2, to: 'target' }], target: 'any', text: 'Cri de guerre : inflige 2 dégâts.' }),
  S('meteore', 'feu', 'e', 6, 'Météore', '🌠', [{ t: 'dmg', n: 8, to: 'target' }, { t: 'dmg', n: 2, to: 'enemyHero' }], { target: 'enemyMinion', text: 'Inflige 8 dégâts à un serviteur ennemi et 2 au héros adverse.' }),
  M('dragonfeu', 'feu', 'l', 8, 'Dragon infernal', '🐉', 7, 7, { cry: [{ t: 'dmg', n: 3, to: 'allEnemies' }], text: 'Cri de guerre : inflige 3 dégâts à tous les ennemis.' }),
  // --- Givre ---
  S('eclatglace', 'givre', 'c', 1, 'Éclat de glace', '🧊', [{ t: 'dmg', n: 1, to: 'target' }, { t: 'freeze', to: 'target' }], { target: 'enemy', text: 'Inflige 1 dégât et gèle un ennemi.' }),
  M('crabe', 'givre', 'c', 1, 'Crabe des récifs', '🦀', 1, 3, { kw: ['taunt'] }),
  M('nymphe', 'givre', 'c', 2, 'Nymphe des eaux', '🧜‍♀️', 2, 2, { cry: [{ t: 'heal', n: 3, to: 'myHero' }], text: 'Cri de guerre : rend 3 PV à votre héros.' }),
  S('barriere', 'givre', 'c', 2, 'Barrière de glace', '🛡️', [{ t: 'armor', n: 6 }], { text: 'Gagnez 6 points d’armure.' }),
  S('intuition', 'givre', 'c', 3, 'Intuition', '🔮', [{ t: 'draw', n: 2 }], { text: 'Piochez 2 cartes.' }),
  M('sirene', 'givre', 'r', 3, 'Sirène', '🧜', 3, 3, { cry: [{ t: 'freeze', to: 'target' }], target: 'enemyMinion', text: 'Cri de guerre : gèle un serviteur ennemi.' }),
  S('nova', 'givre', 'r', 3, 'Nova de givre', '❄️', [{ t: 'freeze', to: 'allEnemyMinions' }], { text: 'Gèle tous les serviteurs ennemis.' }),
  M('golemglace', 'givre', 'c', 4, 'Golem de glace', '☃️', 3, 7, { kw: ['taunt'] }),
  M('serpent', 'givre', 'c', 5, 'Serpent de mer', '🐍', 5, 7),
  M('tortue', 'givre', 'r', 6, 'Tortue ancienne', '🐢', 4, 8, { kw: ['taunt'] }),
  S('blizzard', 'givre', 'e', 6, 'Blizzard', '🌨️', [{ t: 'dmg', n: 2, to: 'allEnemyMinions' }, { t: 'freeze', to: 'allEnemyMinions' }], { text: 'Inflige 2 dégâts à tous les serviteurs ennemis et les gèle.' }),
  M('leviathan', 'givre', 'l', 9, 'Léviathan', '🐋', 8, 10, { cry: [{ t: 'freeze', to: 'allEnemies' }], text: 'Cri de guerre : gèle tous les ennemis.' }),
  // --- Nature ---
  S('graine', 'nature', 'c', 1, 'Graine de vie', '🌱', [{ t: 'buff', atk: 1, hp: 2, to: 'target' }], { target: 'friendlyMinion', text: 'Donne +1/+2 à un serviteur allié.' }),
  M('lapin', 'nature', 'c', 1, 'Lapin bondissant', '🐇', 1, 1, { kw: ['charge'] }),
  M('druidesse', 'nature', 'c', 2, 'Druidesse', '🧝‍♀️', 2, 2, { cry: [{ t: 'buff', atk: 1, hp: 1, to: 'target' }], target: 'friendlyMinion', text: 'Cri de guerre : donne +1/+1 à un serviteur allié.' }),
  S('benediction', 'nature', 'c', 2, 'Bénédiction de la forêt', '🍃', [{ t: 'heal', n: 8, to: 'target' }], { target: 'any', text: 'Rend 8 PV.' }),
  M('ours', 'nature', 'c', 3, 'Ours brun', '🐻', 3, 4, { kw: ['taunt'] }),
  S('meute', 'nature', 'c', 3, 'Appel de la meute', '🐾', [{ t: 'summon', card: 'louveteau', n: 3 }], { text: 'Invoque trois Louveteaux 1/1.' }),
  S('croissance', 'nature', 'r', 3, 'Croissance sauvage', '🌳', [{ t: 'buff', atk: 1, hp: 2, to: 'allFriendly' }], { text: 'Donne +1/+2 à tous vos serviteurs.' }),
  M('esprit', 'nature', 'c', 4, 'Esprit de la forêt', '🦌', 3, 4, { kw: ['lifesteal'] }),
  M('ent', 'nature', 'c', 5, 'Ent sylvestre', '🌲', 4, 6, { kw: ['taunt'], death: [{ t: 'summon', card: 'pousse2', n: 1 }], text: 'Râle d’agonie : invoque une Pousse 2/2.' }),
  M('tigre', 'nature', 'r', 5, 'Tigre des jungles', '🐅', 5, 3, { kw: ['charge'] }),
  M('hydre', 'nature', 'e', 7, 'Hydre', '🐲', 6, 6, { death: [{ t: 'summon', card: 'tete', n: 2 }], text: 'Râle d’agonie : invoque deux Têtes d’hydre 3/3.' }),
  M('gardien', 'nature', 'l', 8, 'Gardien éternel', '🌳', 8, 8, { kw: ['taunt'], cry: [{ t: 'heal', n: 10, to: 'myHero' }], text: 'Cri de guerre : rend 10 PV à votre héros.' }),
  // --- Ombre ---
  M('rat', 'ombre', 'c', 1, 'Rat pestiféré', '🐀', 1, 1, { kw: ['poison'] }),
  S('pacte', 'ombre', 'c', 0, 'Pacte sombre', '📜', [{ t: 'selfdmg', n: 3 }, { t: 'draw', n: 2 }], { text: 'Votre héros subit 3 dégâts. Piochez 2 cartes.' }),
  M('spectre', 'ombre', 'c', 2, 'Spectre', '👻', 3, 1, { kw: ['shield'] }),
  M('squelette', 'ombre', 'c', 2, 'Squelette', '💀', 2, 2, { death: [{ t: 'draw', n: 1 }], text: 'Râle d’agonie : piochez une carte.' }),
  S('dague', 'ombre', 'c', 2, 'Dague maudite', '🗡️', [{ t: 'dmg', n: 3, to: 'target' }], { target: 'minion', text: 'Inflige 3 dégâts à un serviteur.' }),
  M('vampire', 'ombre', 'c', 3, 'Vampire', '🧛', 3, 3, { kw: ['lifesteal'] }),
  S('drain', 'ombre', 'c', 3, 'Drain de vie', '🩸', [{ t: 'dmg', n: 3, to: 'target' }, { t: 'heal', n: 3, to: 'myHero' }], { target: 'any', text: 'Inflige 3 dégâts. Rend 3 PV à votre héros.' }),
  M('assassin', 'ombre', 'r', 4, 'Assassin', '🥷', 3, 3, { kw: ['poison', 'charge'] }),
  S('execution', 'ombre', 'e', 4, 'Exécution', '⚰️', [{ t: 'destroy', to: 'target' }], { target: 'enemyMinion', text: 'Détruit un serviteur ennemi.' }),
  M('necro', 'ombre', 'r', 5, 'Nécromancienne', '🧟‍♀️', 4, 5, { cry: [{ t: 'summon', card: 'squelet', n: 2 }], text: 'Cri de guerre : invoque deux Squelettes 1/1.' }),
  S('peste', 'ombre', 'r', 5, 'Peste', '☠️', [{ t: 'dmg', n: 3, to: 'allMinions' }], { text: 'Inflige 3 dégâts à TOUS les serviteurs.' }),
  M('liche', 'ombre', 'l', 9, 'Seigneur liche', '🦴', 6, 9, { cry: [{ t: 'dmg', n: 4, to: 'allEnemyMinions' }], text: 'Cri de guerre : inflige 4 dégâts à tous les serviteurs ennemis.' }),
  // --- Jetons (non collectionnables) ---
  M('rouage', 'neutre', 'c', 1, 'Rouage', '⚙️', 1, 1, { token: true }),
  M('garderoyal', 'neutre', 'c', 3, 'Garde royal', '💂‍♂️', 3, 3, { kw: ['taunt'], token: true }),
  M('pousse', 'nature', 'c', 1, 'Pousse', '🌱', 1, 1, { token: true }),
  M('pousse2', 'nature', 'c', 2, 'Grande pousse', '🌿', 2, 2, { token: true }),
  M('louveteau', 'nature', 'c', 1, 'Louveteau', '🐺', 1, 1, { token: true }),
  M('tete', 'nature', 'c', 3, 'Tête d’hydre', '🐍', 3, 3, { token: true }),
  M('squelet', 'ombre', 'c', 1, 'Squelette', '💀', 1, 1, { token: true }),
  S('piece', 'neutre', 'c', 0, 'La Pièce', '🪙', [{ t: 'mana', n: 1 }], { token: true, text: 'Gagnez 1 cristal de mana pour ce tour.' }),
];
const CARD = Object.fromEntries(CARDS.map(c => [c.id, c]));
const COLLECTIBLE = CARDS.filter(c => !c.token);
const maxCopies = c => (c.r === 'l' ? 1 : 2);
const DECK_SIZE = 20, HAND_MAX = 10, BOARD_MAX = 7, TURN_TIME = 75000;

// ---------------- Collection (sauvegardée) ----------------
function autoDeck(col, faction) {
  const pool = COLLECTIBLE.filter(c => (c.f === faction || c.f === 'neutre') && (col[c.id] || 0) > 0)
    .sort((a, b) => (b.f === faction) - (a.f === faction) || ({ l: 0, e: 1, r: 2, c: 3 }[a.r] - { l: 0, e: 1, r: 2, c: 3 }[b.r]) || a.cost - b.cost);
  const cards = [];
  // courbe de mana équilibrée : on prend d'abord les cartes de la faction puis des neutres
  for (const c of pool) for (let k = 0; k < Math.min(maxCopies(c), col[c.id]); k++) if (cards.length < DECK_SIZE && cards.filter(x => CARD[x].cost >= 6).length < 4 + (c.cost < 6 ? 99 : 0)) cards.push(c.id);
  return cards.slice(0, DECK_SIZE);
}
function newSave() {
  const col = {}; for (const c of COLLECTIBLE) if (c.r === 'c') col[c.id] = 2;
  const sv = { v: 1, col, decks: [], eclats: 100, dust: 0, packs: 3, rating: 1000, wins: 0, losses: 0, aiWins: 0, lastDaily: '', opened: 0 };
  for (const f of Object.keys(FACTIONS)) sv.decks.push({ name: `Deck ${FACTIONS[f].name}`, f, cards: autoDeck(col, f) });
  return sv;
}
function validDeck(sv, d) {
  if (!d || !FACTIONS[d.f] || !Array.isArray(d.cards) || d.cards.length !== DECK_SIZE) return 'Un deck contient exactement 20 cartes';
  const cnt = {};
  for (const id of d.cards) { const c = CARD[id]; if (!c || c.token) return 'Carte inconnue'; if (c.f !== 'neutre' && c.f !== d.f) return `${c.name} n’est pas de la faction ${FACTIONS[d.f].name}`; cnt[id] = (cnt[id] || 0) + 1; if (cnt[id] > maxCopies(c)) return `Trop d’exemplaires de ${c.name}`; if (cnt[id] > (sv.col[id] || 0)) return `Vous n’avez pas assez de ${c.name}`; }
  return null;
}
function openPack() {
  const out = [];
  for (let k = 0; k < 5; k++) {
    const x = Math.random(); let r = x < 0.03 ? 'l' : x < 0.12 ? 'e' : x < 0.37 ? 'r' : 'c';
    if (k === 4 && r === 'c' && !out.some(c => CARD[c].r !== 'c')) r = 'r';
    out.push(U.pick(COLLECTIBLE.filter(c => c.r === r)).id);
  }
  return out;
}
const today = () => new Date().toISOString().slice(0, 10);

// ---------------- Moteur de duel ----------------
let MUID = 1;
function mkMinion(id, owner) { const c = CARD[id]; return { uid: MUID++, id, owner, atk: c.atk, hp: c.hp, maxHp: c.hp, kw: Object.fromEntries((c.kw || []).map(k => [k, true])), sick: true, attacks: 0, frozen: 0, sp: c.sp || 0 }; }
function mkPlayer(info, deck, faction) {
  return { id: info.id, name: info.name, color: info.color || '#94a3b8', ai: info.ai || 0, faction, hero: { hp: 30, max: 30, armor: 0, frozen: 0, atk: 0 }, mana: 0, maxMana: 0, deck: U.shuffle(deck.slice()), hand: [], board: [], fatigue: 0, powerUsed: false, mull: false };
}
function newMatch(s, a, b, ranked) {
  const m = { id: s.nextMatch++, p: [a, b], turn: Math.random() < 0.5 ? 0 : 1, turnNo: 0, phase: 'mulligan', until: Date.now() + 25000, log: [], winner: null, ranked, fx: [], fxN: 0, aiAt: 0, done: false };
  const first = m.p[m.turn], second = m.p[1 - m.turn];
  draw(m, first, 3); draw(m, second, 4); second.hand.push({ uid: MUID++, id: 'piece' });
  for (const p of m.p) if (p.ai) p.mull = true;
  s.matches.push(m); return m;
}
const opp = (m, p) => m.p[0] === p ? m.p[1] : m.p[0];
const L = (m, t) => { m.log.push(t); if (m.log.length > 40) m.log.shift(); };
const FX = (m, e) => { e.n = ++m.fxN; m.fx.push(e); if (m.fx.length > 30) m.fx.shift(); };
function draw(m, p, n) {
  for (let k = 0; k < n; k++) {
    if (!p.deck.length) { p.fatigue++; damageHero(m, p, p.fatigue); L(m, `💀 ${p.name} n’a plus de cartes : fatigue (${p.fatigue}).`); continue; }
    const id = p.deck.shift();
    if (p.hand.length >= HAND_MAX) { L(m, `🔥 ${p.name} a la main pleine : ${CARD[id].name} est brûlée.`); continue; }
    p.hand.push({ uid: MUID++, id });
  }
}
function damageHero(m, p, n) { const a = Math.min(p.hero.armor, n); p.hero.armor -= a; p.hero.hp -= n - a; FX(m, { k: 'dmg', to: 'h' + m.p.indexOf(p), n }); }
function findTarget(m, ref) {
  if (ref === 'h0' || ref === 'h1') return { hero: true, p: m.p[+ref[1]] };
  for (const p of m.p) { const mi = p.board.find(x => x.uid === +ref); if (mi) return { minion: mi, p }; }
  return null;
}
function dealDamage(m, tgt, n, src) {
  if (!tgt || n <= 0) return 0;
  if (tgt.hero) { damageHero(m, tgt.p, n); if (src?.kw?.lifesteal) heal(m, { hero: true, p: m.p[src.owner] }, n); return n; }
  const mi = tgt.minion;
  if (mi.kw.shield) { mi.kw.shield = false; FX(m, { k: 'shield', to: mi.uid }); return 0; }
  mi.hp -= n; FX(m, { k: 'dmg', to: mi.uid, n });
  if (src?.kw?.poison) mi.hp = Math.min(mi.hp, 0);
  if (src?.kw?.lifesteal) heal(m, { hero: true, p: m.p[src.owner] }, n);
  return n;
}
function heal(m, tgt, n) {
  if (!tgt) return;
  if (tgt.hero) { tgt.p.hero.hp = Math.min(tgt.p.hero.max, tgt.p.hero.hp + n); FX(m, { k: 'heal', to: 'h' + m.p.indexOf(tgt.p), n }); }
  else { tgt.minion.hp = Math.min(tgt.minion.maxHp, tgt.minion.hp + n); FX(m, { k: 'heal', to: tgt.minion.uid, n }); }
}
function summon(m, p, id, n = 1) { for (let k = 0; k < n && p.board.length < BOARD_MAX; k++) { const mi = mkMinion(id, m.p.indexOf(p)); p.board.push(mi); FX(m, { k: 'summon', to: mi.uid }); } }
const spellPower = p => p.board.reduce((a, x) => a + (x.sp || 0), 0);
function runEffects(m, p, effs, target, isSpell, srcMinion) {
  const e = opp(m, p), sp = isSpell ? spellPower(p) : 0;
  const listFor = to => {
    if (to === 'target') return target ? [target] : [];
    if (to === 'myHero') return [{ hero: true, p }];
    if (to === 'enemyHero') return [{ hero: true, p: e }];
    if (to === 'allEnemyMinions') return e.board.map(mi => ({ minion: mi, p: e }));
    if (to === 'allMinions') return [...p.board, ...e.board].map(mi => ({ minion: mi, p: m.p[mi.owner] }));
    if (to === 'allOtherMinions') return [...p.board, ...e.board].filter(mi => mi !== srcMinion).map(mi => ({ minion: mi, p: m.p[mi.owner] }));
    if (to === 'allEnemies') return [{ hero: true, p: e }, ...e.board.map(mi => ({ minion: mi, p: e }))];
    if (to === 'allFriendly') return p.board.filter(mi => mi !== srcMinion).map(mi => ({ minion: mi, p }));
    return [];
  };
  for (const ef of effs) {
    if (ef.t === 'dmg') for (const t of listFor(ef.to)) dealDamage(m, t, ef.n + sp, srcMinion ? { kw: {}, owner: srcMinion.owner } : null);
    if (ef.t === 'heal') for (const t of listFor(ef.to)) heal(m, t, ef.n);
    if (ef.t === 'draw') draw(m, p, ef.n);
    if (ef.t === 'armor') { p.hero.armor += ef.n; FX(m, { k: 'armor', to: 'h' + m.p.indexOf(p), n: ef.n }); }
    if (ef.t === 'selfdmg') damageHero(m, p, ef.n);
    if (ef.t === 'mana') p.mana = Math.min(10, p.mana + ef.n);
    if (ef.t === 'summon') summon(m, p, ef.card, ef.n);
    if (ef.t === 'buff') for (const t of listFor(ef.to)) if (t.minion) { t.minion.atk += ef.atk; t.minion.hp += ef.hp; t.minion.maxHp += ef.hp; if (ef.kw) { t.minion.kw[ef.kw] = true; if (ef.kw === 'charge') t.minion.sick = false; } FX(m, { k: 'buff', to: t.minion.uid }); }
    if (ef.t === 'freeze') for (const t of listFor(ef.to)) { (t.hero ? t.p.hero : t.minion).frozen = 1; FX(m, { k: 'freeze', to: t.hero ? 'h' + m.p.indexOf(t.p) : t.minion.uid }); }
    if (ef.t === 'destroy') for (const t of listFor(ef.to)) if (t.minion) { t.minion.hp = 0; FX(m, { k: 'destroy', to: t.minion.uid }); }
  }
}
// cible valide pour une carte / un pouvoir ?
function validTarget(m, p, kind, ref) {
  const t = findTarget(m, ref); if (!t) return null;
  const mine = t.p === p;
  if (kind === 'any') return t;
  if (kind === 'minion') return t.minion ? t : null;
  if (kind === 'enemyMinion') return t.minion && !mine ? t : null;
  if (kind === 'friendlyMinion') return t.minion && mine ? t : null;
  if (kind === 'enemy') return !mine ? t : null;
  return null;
}
function hasTargets(m, p, kind) {
  const e = opp(m, p);
  if (kind === 'enemyMinion') return e.board.length > 0;
  if (kind === 'friendlyMinion') return p.board.length > 0;
  if (kind === 'minion') return p.board.length + e.board.length > 0;
  return true;
}
function cleanup(m) {
  for (let pass = 0; pass < 6; pass++) {
    let dead = [];
    for (const p of m.p) { const d = p.board.filter(x => x.hp <= 0); p.board = p.board.filter(x => x.hp > 0); dead.push(...d.map(x => [p, x])); }
    if (!dead.length) break;
    for (const [p, x] of dead) { FX(m, { k: 'die', to: x.uid }); const c = CARD[x.id]; if (c.death) { L(m, `💀 Râle d’agonie : ${c.name}`); runEffects(m, p, c.death, null, false, x); } }
  }
  const dead = m.p.filter(p => p.hero.hp <= 0);
  if (dead.length && m.phase !== 'over') { m.phase = 'over'; m.winner = dead.length === 2 ? null : m.p.indexOf(m.p.find(p => p.hero.hp > 0)); L(m, m.winner == null ? '🤝 Match nul !' : `🏆 ${m.p[m.winner].name} remporte le duel !`); }
}
function startTurn(m) {
  m.turnNo++;
  const p = m.p[m.turn];
  p.maxMana = Math.min(10, p.maxMana + 1); p.mana = p.maxMana; p.powerUsed = false; p.hero.atk = 0;
  for (const mi of p.board) { mi.sick = false; mi.attacks = 0; }
  draw(m, p, 1); cleanup(m);
  m.until = Date.now() + TURN_TIME; m.aiAt = Date.now() + 1300;
  L(m, `— Tour de ${p.name} (${p.maxMana} mana) —`);
}
function endTurn(m) {
  const p = m.p[m.turn];
  for (const mi of p.board) if (mi.frozen) mi.frozen = mi.attacks || !mi.sick ? 0 : mi.frozen;
  for (const mi of p.board) mi.frozen = 0;
  p.hero.frozen = 0;
  m.turn = 1 - m.turn; startTurn(m);
}
function playCard(m, p, uid, target) {
  const i = p.hand.findIndex(h => h.uid === uid); if (i < 0) return 'Carte introuvable';
  const c = CARD[p.hand[i].id];
  if (c.cost > p.mana) return 'Pas assez de mana';
  let t = null;
  if (c.type === 's' && c.target) { if (!hasTargets(m, p, c.target)) return 'Aucune cible valable'; t = validTarget(m, p, c.target, target); if (!t) return 'Choisissez une cible valable'; }
  if (c.type === 'm') { if (p.board.length >= BOARD_MAX) return 'Votre plateau est plein'; if (c.target && hasTargets(m, p, c.target) && target != null) { t = validTarget(m, p, c.target, target); if (!t) return 'Cible invalide'; } }
  p.mana -= c.cost; p.hand.splice(i, 1);
  FX(m, { k: 'play', by: m.p.indexOf(p), id: c.id });
  if (c.type === 's') { L(m, `✨ ${p.name} lance ${c.name}`); runEffects(m, p, c.eff, t, true, null); }
  else {
    const mi = mkMinion(c.id, m.p.indexOf(p)); if (mi.kw.charge) mi.sick = false; p.board.push(mi);
    L(m, `🃏 ${p.name} invoque ${c.name}`);
    if (c.cry) runEffects(m, p, c.cry, t, false, mi);
  }
  cleanup(m); return null;
}
function canAttack(mi) { return mi.atk > 0 && !mi.frozen && mi.attacks < 1 && (!mi.sick || mi.kw.charge); }
function attack(m, p, from, to) {
  const a = p.board.find(x => x.uid === from); if (!a) return 'Serviteur introuvable';
  if (!canAttack(a)) return a.frozen ? 'Ce serviteur est gelé' : a.attacks ? 'Il a déjà attaqué' : 'Il vient d’arriver (pas de Charge)';
  const e = opp(m, p), t = findTarget(m, to); if (!t || t.p !== e) return 'Cible invalide';
  const taunts = e.board.filter(x => x.kw.taunt);
  if (taunts.length && !(t.minion && t.minion.kw.taunt)) return 'Un serviteur avec Provocation vous bloque';
  a.attacks++; a.kw.stealth = false;
  FX(m, { k: 'attack', from: a.uid, to: t.hero ? 'h' + m.p.indexOf(e) : t.minion.uid });
  dealDamage(m, t, a.atk, a);
  if (t.minion) dealDamage(m, { minion: a, p }, t.minion.atk, t.minion);
  cleanup(m); return null;
}
function usePower(m, p, target) {
  if (p.powerUsed) return 'Pouvoir déjà utilisé ce tour';
  if (p.mana < 2) return 'Il faut 2 mana';
  const P = FACTIONS[p.faction].power;
  let t = null; if (P.target) { t = validTarget(m, p, P.target, target); if (!t) return 'Choisissez une cible'; }
  if (P.eff.some(e => e.t === 'summon') && p.board.length >= BOARD_MAX) return 'Votre plateau est plein';
  p.mana -= 2; p.powerUsed = true; L(m, `⚡ ${p.name} utilise ${P.name}`); FX(m, { k: 'power', by: m.p.indexOf(p) });
  runEffects(m, p, P.eff, t, false, null); cleanup(m); return null;
}

// ---------------- IA ----------------
const val = mi => mi.atk * 1.2 + mi.hp + (mi.kw.taunt ? 2 : 0) + (mi.kw.shield ? 2 : 0) + (mi.kw.poison ? 3 : 0);
function aiTarget(m, p, kind, eff) {
  const e = opp(m, p), ei = m.p.indexOf(e), pi = m.p.indexOf(p);
  const dmg = eff?.find(x => x.t === 'dmg' && x.to === 'target')?.n;
  if (eff?.some(x => x.t === 'heal' && x.to === 'target')) { if (kind === 'any' || kind === 'enemy') return p.hero.hp < p.hero.max - 4 ? 'h' + pi : null; }
  if (eff?.some(x => x.t === 'buff' || x.t === 'freeze' && kind === 'friendlyMinion')) { const b = p.board.slice().sort((a, b) => val(b) - val(a))[0]; return b ? b.uid : null; }
  if (eff?.some(x => x.t === 'destroy')) { const b = e.board.slice().sort((a, b) => val(b) - val(a))[0]; return b ? b.uid : null; }
  if (eff?.some(x => x.t === 'freeze') && !dmg) { const b = e.board.filter(x => !x.frozen).sort((a, b) => b.atk - a.atk)[0]; return b ? b.uid : (kind === 'enemy' ? 'h' + ei : null); }
  if (dmg) {
    const n = dmg + spellPower(p);
    const kill = e.board.filter(x => x.hp <= n && !x.kw.shield && (kind !== 'friendlyMinion')).sort((a, b) => val(b) - val(a))[0];
    if (kill && kind !== 'friendlyMinion') return kill.uid;
    if ((kind === 'any' || kind === 'enemy') && (e.hero.hp + e.hero.armor <= n || !e.board.length || Math.random() < 0.5)) return 'h' + ei;
    const big = e.board.slice().sort((a, b) => val(b) - val(a))[0];
    if (big && kind !== 'friendlyMinion') return big.uid;
    return kind === 'any' || kind === 'enemy' ? 'h' + ei : null;
  }
  return null;
}
function aiStep(m, p, level) {
  const e = opp(m, p), ei = m.p.indexOf(e);
  // 1. jouer une carte (la plus chère jouable)
  const playable = p.hand.map(h => ({ h, c: CARD[h.id] })).filter(({ c }) => c.cost <= p.mana && !(c.type === 'm' && p.board.length >= BOARD_MAX) && !(c.id === 'piece' && !p.hand.some(h2 => CARD[h2.id].cost === p.mana + 1)) && !(c.id === 'pacte' && p.hero.hp < 12));
  if (level === 1) U.shuffle(playable); else playable.sort((a, b) => b.c.cost - a.c.cost);
  for (const { h, c } of playable) {
    if (c.eff?.some(x => x.to === 'allEnemyMinions' || x.to === 'allMinions') && e.board.length < 2) continue; // gardez les sorts de zone
    if (c.id === 'peste' && p.board.reduce((a, x) => a + val(x), 0) > e.board.reduce((a, x) => a + val(x), 0)) continue;
    let target = null;
    if (c.target) { target = aiTarget(m, p, c.target, c.eff || c.cry); if (c.type === 's' && target == null) continue; }
    if (!playCard(m, p, h.uid, target)) return true;
  }
  // 2. pouvoir héroïque
  if (!p.powerUsed && p.mana >= 2 && level >= 2) { const P = FACTIONS[p.faction].power; const t = P.target ? aiTarget(m, p, P.target, P.eff) : null; if (!(p.faction === 'ombre' && p.hero.hp < 10) && !usePower(m, p, t)) return true; }
  // 3. attaques
  const attackers = p.board.filter(canAttack);
  if (attackers.length) {
    const taunts = e.board.filter(x => x.kw.taunt);
    const face = 'h' + ei;
    const lethal = !taunts.length && attackers.reduce((s, x) => s + x.atk, 0) >= e.hero.hp + e.hero.armor;
    const a = attackers.sort((x, y) => y.atk - x.atk)[0];
    if (lethal) return !attack(m, p, a.uid, face) || true;
    if (taunts.length) { const t = taunts.sort((x, y) => (x.hp <= a.atk ? -1 : 1) - (y.hp <= a.atk ? -1 : 1) || x.hp - y.hp)[0]; attack(m, p, a.uid, t.uid); return true; }
    if (level >= 2) {
      // échange favorable : tuer un serviteur plus fort sans mourir, ou tuer une menace
      const good = e.board.filter(t => (t.hp <= a.atk || a.kw.poison) && !t.kw.shield && (t.atk < a.hp || val(t) > val(a) + 1)).sort((x, y) => val(y) - val(x))[0];
      if (good && (level === 3 || Math.random() < 0.7)) { attack(m, p, a.uid, good.uid); return true; }
    }
    attack(m, p, a.uid, face); return true;
  }
  return false;
}

// ---------------- Module ----------------
function saveOf(s, id) { return s.users[id]?.save; }
function persistUser(s, id, ctx) { const u = s.users[id]; if (u && !u.guest) ctx?.save?.(id, u.save); }
function finishMatch(s, m, ctx) {
  if (m.done) return; m.done = true;
  const res = { key: 'm' + m.id, players: [] };
  m.p.forEach((p, i) => {
    if (p.ai) return;
    const sv = saveOf(s, p.id); if (!sv) return;
    const win = m.winner === i, foe = m.p[1 - i];
    let gain = foe.ai ? (win ? [0, 20, 35, 55][foe.ai] : 5) : (win ? 50 : 15);
    if (win && sv.lastDaily !== today()) { sv.lastDaily = today(); gain += 100; m.daily = true; }
    sv.eclats += gain; win ? (foe.ai ? sv.aiWins++ : sv.wins++) : (foe.ai ? 0 : sv.losses++);
    let delta = 0;
    if (m.ranked && !foe.ai) { const fs = saveOf(s, foe.id); const fr = fs?.rating || 1000; delta = Math.round(32 * ((win ? 1 : m.winner == null ? 0.5 : 0) - 1 / (1 + Math.pow(10, (fr - sv.rating) / 400)))); p.newRating = sv.rating + delta; }
    p.reward = { eclats: gain, delta };
    res.players.push({ id: p.id, place: win ? 1 : 2, win, score: win ? 'Victoire' : 'Défaite' });
    ctx?.emit({ type: 'reward', eclats: gain, daily: !!m.daily && win, delta }, p.id);
  });
  for (const p of m.p) if (p.newRating) { saveOf(s, p.id).rating = p.newRating; delete p.newRating; }
  for (const p of m.p) if (!p.ai) { persistUser(s, p.id, ctx); if (s.users[p.id]) { s.users[p.id].status = 'menu'; s.users[p.id].matchId = m.id; } }
  if (res.players.length) { res.records = res.players.map(x => ({ id: x.id, key: 'tcg:rating', value: saveOf(s, x.id).rating })); s.lastRes = res; }
}
function matchOf(s, id) { return s.matches.find(m => !m.done && m.p.some(p => p.id === id)); }
function deckOf(sv, i) { return sv.decks[i] || sv.decks[0]; }

module.exports = {
  id: 'tcg',
  name: 'Arcanes',
  description: 'Jeu de cartes à collectionner : ouvrez des boosters, construisez vos decks et affrontez vos amis ou l’IA.',
  category: 'Cartes', icon: '🃏', color: '#7c3aed', order: 2, joinInProgress: true, broadcastOnAction: true,
  tags: ['🎴 Collection', '⚔️ Duels'],
  rules: `<ul><li>Construisez un deck de <b>20 cartes</b> d’une faction (🔥 Feu, ❄️ Givre, 🌿 Nature, 🌑 Ombre) + des cartes neutres. 2 exemplaires max (1 pour les légendaires).</li>
    <li>Chaque tour vous gagnez un cristal de <b>mana</b> (jusqu’à 10). Posez des serviteurs, lancez des sorts, attaquez. Le premier héros à 0 PV perd.</li>
    <li><b>Provocation</b> : doit être attaqué en premier · <b>Charge</b> : attaque tout de suite · <b>Bouclier divin</b> : ignore les premiers dégâts · <b>Vol de vie</b> : soigne votre héros · <b>Toxique</b> : tue tout serviteur blessé · <b>Gel</b> : ne peut pas attaquer au prochain tour.</li>
    <li>Pouvoir héroïque (2 mana) une fois par tour, différent pour chaque faction.</li>
    <li>Gagnez des <b>éclats</b> en jouant (bonus de 100 pour la première victoire du jour), achetez des <b>boosters</b>, transformez vos doublons en <b>poussière</b> pour fabriquer les cartes qui vous manquent. Votre collection est sauvegardée dans votre compte.</li></ul>`,
  settings: [
    { key: 'turnTime', label: 'Temps par tour', type: 'select', default: 75, options: [{ v: 45, l: '45 s' }, { v: 75, l: '75 s' }, { v: 120, l: '2 min' }] },
  ],
  minPlayers: 1, maxPlayers: 10, tickRate: 4,
  _t: { CARDS, CARD, newSave, autoDeck, newMatch, mkPlayer, playCard, attack, usePower, endTurn, startTurn, aiStep, validDeck, openPack, COLLECTIBLE },

  create(players, ctx, o) {
    const s = { users: {}, matches: [], nextMatch: 1, queue: [], turnTime: (o.turnTime || 75) * 1000, lastRes: null };
    for (const p of players) this.onJoin(s, p, ctx);
    return s;
  },
  onJoin(s, p, ctx) {
    const guest = !!ctx?.isGuest?.(p.id);
    let sv = ctx?.load?.(p.id);
    if (!sv || sv.v !== 1) sv = newSave();
    s.users[p.id] = { id: p.id, name: p.name, color: p.color, guest, save: sv, status: 'menu', matchId: null };
  },
  onLeave(s, id, ctx) {
    s.queue = s.queue.filter(q => q.id !== id);
    const m = matchOf(s, id);
    if (m) { const i = m.p.findIndex(p => p.id === id); m.phase = 'over'; m.winner = 1 - i; L(m, `🚪 ${m.p[i].name} a quitté le duel.`); finishMatch(s, m, ctx); }
    delete s.users[id];
  },
  persist(s, id) { const u = s.users[id]; return u && !u.guest ? u.save : null; },
  records(s) { return Object.values(s.users).filter(u => !u.guest).map(u => ({ id: u.id, key: 'tcg:rating', value: u.save.rating })); },
  results(s) { return s.lastRes; },

  onAction(s, id, a, ctx) {
    const u = s.users[id]; if (!u) return;
    const sv = u.save, m = matchOf(s, id);
    // ----- en duel -----
    if (m && ['play', 'attack', 'power', 'end', 'mull', 'concede'].includes(a.type)) {
      const pi = m.p.findIndex(p => p.id === id), p = m.p[pi];
      if (a.type === 'concede') { m.phase = 'over'; m.winner = 1 - pi; L(m, `🏳️ ${p.name} abandonne.`); finishMatch(s, m, ctx); return; }
      if (m.phase === 'mulligan') {
        if (a.type !== 'mull' || p.mull) return;
        const swap = p.hand.filter(h => (a.swap || []).includes(h.uid) && h.id !== 'piece');
        p.hand = p.hand.filter(h => !swap.includes(h)); p.deck.push(...swap.map(h => h.id)); U.shuffle(p.deck); draw(m, p, swap.length); p.mull = true;
        if (m.p.every(q => q.mull)) { m.phase = 'play'; startTurn(m); }
        return;
      }
      if (m.phase !== 'play') return;
      if (m.turn !== pi) return { error: 'Ce n’est pas votre tour' };
      let err = null;
      if (a.type === 'play') err = playCard(m, p, +a.uid, a.target ?? null);
      if (a.type === 'attack') err = attack(m, p, +a.from, String(a.to));
      if (a.type === 'power') err = usePower(m, p, a.target ?? null);
      if (a.type === 'end') endTurn(m);
      if (m.phase === 'over') finishMatch(s, m, ctx);
      return err ? { error: err } : undefined;
    }
    // ----- menu, collection, boutique -----
    switch (a.type) {
      case 'ai': case 'queue': {
        if (m) return;
        const d = deckOf(sv, +a.deck || 0), err = validDeck(sv, d); if (err) return { error: `Deck invalide : ${err}` };
        if (a.type === 'ai') {
          const lvl = [1, 2, 3].includes(+a.level) ? +a.level : 2, f = U.pick(Object.keys(FACTIONS));
          const aiCol = Object.fromEntries(COLLECTIBLE.map(c => [c.id, maxCopies(c)]));
          const aiDeck = lvl === 1 ? autoDeck(Object.fromEntries(COLLECTIBLE.filter(c => c.r === 'c').map(c => [c.id, 2])), f) : autoDeck(aiCol, f);
          const A = mkPlayer({ id: 'ia', name: `🤖 ${['', 'Apprenti', 'Mage', 'Archimage'][lvl]} ${FACTIONS[f].name}`, ai: lvl }, aiDeck, f);
          newMatch(s, mkPlayer(u, d.cards, d.f), A, false); u.status = 'match';
          return;
        }
        s.queue = s.queue.filter(q => q.id !== id);
        const other = s.queue.find(q => q.id !== id && s.users[q.id] && !matchOf(s, q.id));
        if (other) {
          s.queue = s.queue.filter(q => q !== other);
          const ou = s.users[other.id], od = deckOf(ou.save, other.deck);
          newMatch(s, mkPlayer(ou, od.cards, od.f), mkPlayer(u, d.cards, d.f), true); u.status = ou.status = 'match';
          ctx.emit({ type: 'matched' }, other.id); ctx.emit({ type: 'matched' }, id);
        } else { s.queue.push({ id, deck: +a.deck || 0 }); u.status = 'queue'; }
        return;
      }
      case 'cancel': s.queue = s.queue.filter(q => q.id !== id); u.status = 'menu'; u.matchId = null; return;
      case 'saveDeck': {
        const d = { name: String(a.name || 'Mon deck').slice(0, 30), f: a.f, cards: (a.cards || []).map(String) };
        const err = validDeck(sv, d); if (err) return { error: err };
        const i = Number.isInteger(a.i) && a.i >= 0 && a.i < sv.decks.length ? a.i : sv.decks.length;
        if (i >= 9) return { error: '9 decks maximum' };
        sv.decks[i] = d; persistUser(s, id, ctx); ctx.emit({ type: 'saved', i }, id); return;
      }
      case 'deleteDeck': if (sv.decks.length > 1 && sv.decks[a.i]) { sv.decks.splice(a.i, 1); persistUser(s, id, ctx); } return;
      case 'buyPack': { const n = a.n === 5 ? 5 : 1, cost = n === 5 ? 450 : 100; if (sv.eclats < cost) return { error: 'Pas assez d’éclats' }; sv.eclats -= cost; sv.packs += n; persistUser(s, id, ctx); return; }
      case 'openPack': {
        if (sv.packs <= 0) return { error: 'Aucun booster à ouvrir' };
        sv.packs--; sv.opened++;
        const cards = openPack(), out = [];
        for (const cid of cards) { const c = CARD[cid], have = sv.col[cid] || 0; if (have >= maxCopies(c)) { sv.dust += RAR[c.r].dust; out.push({ id: cid, dust: RAR[c.r].dust }); } else { sv.col[cid] = have + 1; out.push({ id: cid, isNew: have === 0 }); } }
        persistUser(s, id, ctx); ctx.emit({ type: 'pack', cards: out }, id); return;
      }
      case 'craft': { const c = CARD[a.id]; if (!c || c.token) return; if ((sv.col[c.id] || 0) >= maxCopies(c)) return { error: 'Vous avez déjà le maximum' }; if (sv.dust < RAR[c.r].craft) return { error: 'Pas assez de poussière' }; sv.dust -= RAR[c.r].craft; sv.col[c.id] = (sv.col[c.id] || 0) + 1; persistUser(s, id, ctx); ctx.emit({ type: 'crafted', id: c.id }, id); return; }
      case 'disenchant': {
        const c = CARD[a.id]; if (!c || !sv.col[c.id]) return;
        const used = Math.max(0, ...sv.decks.map(d => d.cards.filter(x => x === c.id).length));
        if (sv.col[c.id] <= used) return { error: 'Cette carte est utilisée dans un deck' };
        sv.col[c.id]--; sv.dust += RAR[c.r].dust; persistUser(s, id, ctx); return;
      }
      case 'dustExtras': { // désenchante tous les exemplaires en trop
        let n = 0; for (const c of COLLECTIBLE) { const x = (sv.col[c.id] || 0) - maxCopies(c); if (x > 0) { sv.col[c.id] -= x; sv.dust += x * RAR[c.r].dust; n += x; } }
        persistUser(s, id, ctx); return;
      }
    }
  },

  tick(s, dt, ctx) {
    const now = Date.now();
    for (const m of s.matches) {
      if (m.done) continue;
      if (m.phase === 'mulligan' && now > m.until) { for (const p of m.p) p.mull = true; m.phase = 'play'; startTurn(m); }
      if (m.phase !== 'play') { if (m.phase === 'over') finishMatch(s, m, ctx); continue; }
      const p = m.p[m.turn];
      if (p.ai) {
        if (now >= m.aiAt) { m.aiAt = now + 900; if (!aiStep(m, p, p.ai)) endTurn(m); }
      } else if (now > m.until) { L(m, `⏱ Temps écoulé pour ${p.name}.`); endTurn(m); }
      if (m.phase === 'over') finishMatch(s, m, ctx);
    }
    // on garde les 6 derniers duels terminés
    const done = s.matches.filter(m => m.done); if (done.length > 6) s.matches = s.matches.filter(m => !m.done || done.slice(-6).includes(m));
  },

  view(s, id) {
    const u = s.users[id];
    const m = matchOf(s, id) || (u && s.matches.find(x => x.id === u.matchId && x.done && x.p.some(p => p.id === id)));
    const v = {
      me: u && { status: u.status, guest: u.guest, eclats: u.save.eclats, dust: u.save.dust, packs: u.save.packs, rating: u.save.rating, wins: u.save.wins, losses: u.save.losses, aiWins: u.save.aiWins, col: u.save.col, decks: u.save.decks, daily: u.save.lastDaily !== today() },
      lobby: Object.values(s.users).map(x => ({ id: x.id, name: x.name, color: x.color, status: x.status, rating: x.save.rating })),
      live: s.matches.filter(x => !x.done).map(x => ({ id: x.id, names: x.p.map(p => p.name) })),
    };
    const show = m;
    if (show) {
      const meI = show.p.findIndex(p => p.id === id), persp = meI < 0 ? 0 : meI;
      const pv = (p, i) => ({ name: p.name, color: p.color, faction: p.faction, ai: p.ai, hero: p.hero, mana: p.mana, maxMana: p.maxMana, deck: p.deck.length, fatigue: p.fatigue, powerUsed: p.powerUsed, mull: p.mull,
        board: p.board.map(mi => ({ uid: mi.uid, id: mi.id, atk: mi.atk, hp: mi.hp, maxHp: mi.maxHp, kw: mi.kw, sick: mi.sick, frozen: mi.frozen, can: m && i === meI && show.turn === i && canAttack(mi), sp: mi.sp })),
        hand: i === meI ? p.hand.map(h => ({ uid: h.uid, id: h.id })) : p.hand.length, reward: i === meI ? p.reward : undefined });
      v.match = { id: show.id, me: meI, persp, phase: show.phase, turn: show.turn, turnNo: show.turnNo, left: Math.max(0, show.until - Date.now()), winner: show.winner, ranked: show.ranked, done: show.done, log: show.log.slice(-14), fx: show.fx.slice(-14),
        p: show.p.map(pv) };
    }
    return v;
  },
  staticData() { return { cards: CARDS, factions: FACTIONS, rar: RAR, kw: KW, deckSize: DECK_SIZE }; },
};
