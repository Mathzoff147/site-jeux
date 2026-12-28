// =====================================================================
//  AETHORIA — contenu de l'extension : écoles de magie, invocations,
//  matériaux, tables de butin, recettes de forge, armes magiques,
//  catalogue des boutiques, variantes de dash. Données pures.
// =====================================================================
const S = (id, school, name, icon, o) => ({ id, school, name, icon, cd: 6, cost: 15, r: 26, pw: 1.4, lv: 1, el: 'physique', ...o });
const SCHOOLS = { feu: 'Feu', glace: 'Glace', foudre: 'Foudre', terre: 'Terre', vent: 'Vent', lumiere: 'Lumière', tenebres: 'Ténèbres', invocation: 'Invocation' };
const SPELLS = Object.fromEntries([
  S('f_boule', 'feu', 'Boule de feu', '🔥', { kind: 'proj', cd: 3, cost: 14, pw: 1.8, el: 'feu', splash: 2, desc: 'Projectile qui explose à l’impact.' }),
  S('f_explosion', 'feu', 'Explosion', '💥', { kind: 'aoe', rad: 6, cd: 10, cost: 30, pw: 2.2, el: 'feu', lv: 8, desc: 'Déflagration autour de vous.' }),
  S('f_mur', 'feu', 'Mur de flammes', '🧱', { kind: 'wall', r: 18, len: 12, dur: 8, cd: 16, cost: 35, pw: 0.6, el: 'feu', lv: 14, desc: 'Mur ardent qui brûle ceux qui le traversent.' }),
  S('f_souffle', 'feu', 'Souffle ardent', '🌋', { kind: 'cone', r: 10, w: 0.6, cd: 12, cost: 35, pw: 2.4, el: 'feu', dot: 0.4, lv: 18, desc: 'Cône de flammes devant vous.' }),
  S('f_meteore', 'feu', 'Météore', '☄️', { kind: 'point', r: 30, rad: 8, cd: 30, cost: 60, pw: 4, el: 'feu', lv: 24, desc: 'Un météore s’abat sur la zone visée.' }),
  S('g_trait', 'glace', 'Éclat de glace', '❄️', { kind: 'proj', cd: 3, cost: 12, pw: 1.5, el: 'glace', slow: 0.5, desc: 'Projectile qui ralentit.' }),
  S('g_mur', 'glace', 'Mur de glace', '🧊', { kind: 'wall', r: 18, len: 10, dur: 10, block: true, cd: 20, cost: 30, pw: 0, el: 'glace', lv: 10, desc: 'Mur infranchissable pour les monstres.' }),
  S('g_blizzard', 'glace', 'Blizzard', '🌨️', { kind: 'zone', r: 28, rad: 8, dur: 6, cd: 20, cost: 45, pw: 0.5, el: 'glace', slow: 0.5, lv: 12, desc: 'Tempête de neige persistante.' }),
  S('g_prison', 'glace', 'Prison de glace', '🔒', { kind: 'prison', dur: 3, cd: 18, cost: 30, pw: 0.8, el: 'glace', lv: 16, desc: 'Emprisonne la cible.' }),
  S('g_gel', 'glace', 'Gel', '🥶', { kind: 'aoe', rad: 7, stun: 2, cd: 16, cost: 35, pw: 0.9, el: 'glace', lv: 20, desc: 'Gèle tout autour de vous.' }),
  S('e_eclair', 'foudre', 'Éclair', '⚡', { kind: 'dmg', cd: 4, cost: 16, pw: 2, el: 'foudre', desc: 'Foudroie la cible.' }),
  S('e_chaine', 'foudre', 'Chaîne d’éclairs', '🔗', { kind: 'dmg', chain: 4, cd: 9, cost: 28, pw: 1.7, el: 'foudre', lv: 8, desc: 'Rebondit sur 4 ennemis.' }),
  S('e_tempete', 'foudre', 'Tempête', '⛈️', { kind: 'zone', rad: 9, dur: 6, cd: 22, cost: 50, pw: 0.7, el: 'foudre', lv: 16, desc: 'Orage qui frappe la zone chaque seconde.' }),
  S('e_frappe', 'foudre', 'Frappe céleste', '🌩️', { kind: 'point', r: 28, rad: 4, stun: 1, cd: 25, cost: 55, pw: 4.2, el: 'foudre', lv: 24, desc: 'La foudre tombe du ciel.' }),
  S('t_roc', 'terre', 'Projectile rocheux', '🪨', { kind: 'proj', cd: 4, cost: 14, pw: 1.9, el: 'terre', stun: 0.5, desc: 'Rocher qui étourdit brièvement.' }),
  S('t_mur', 'terre', 'Mur de pierre', '🧱', { kind: 'wall', r: 18, len: 10, dur: 12, block: true, cd: 22, cost: 30, pw: 0, el: 'terre', lv: 10, desc: 'Bloque le passage des monstres.' }),
  S('t_armure', 'terre', 'Armure de pierre', '🛡️', { kind: 'shield', cd: 30, cost: 30, pw: 0.35, dur: 10, lv: 12, desc: 'Absorbe les dégâts.' }),
  S('t_seisme', 'terre', 'Séisme', '🌍', { kind: 'aoe', rad: 9, stun: 1.2, cd: 20, cost: 45, pw: 2.2, el: 'terre', lv: 16, desc: 'Le sol tremble autour de vous.' }),
  S('v_lame', 'vent', 'Lame de vent', '🌪️', { kind: 'proj', cd: 4, cost: 14, pw: 1.6, el: 'physique', pierce: true, desc: 'Traverse les ennemis.' }),
  S('v_bond', 'vent', 'Bond aérien', '🪽', { kind: 'leap', r: 10, cd: 12, cost: 15, pw: 0, lv: 8, desc: 'Un bond porté par le vent.' }),
  S('v_rafale', 'vent', 'Rafale', '💨', { kind: 'cone', r: 9, w: 0.7, push: 6, cd: 10, cost: 25, pw: 1.2, lv: 10, desc: 'Repousse les ennemis.' }),
  S('v_tornade', 'vent', 'Tornade', '🌀', { kind: 'zone', r: 22, rad: 5, dur: 5, pull: true, cd: 20, cost: 40, pw: 0.8, lv: 14, desc: 'Aspire et frappe les ennemis.' }),
  S('l_soin', 'lumiere', 'Soin lumineux', '💛', { kind: 'heal', cd: 4, cost: 18, pw: 2.2, desc: 'Soigne l’allié le plus blessé.' }),
  S('l_protection', 'lumiere', 'Protection', '🛡️', { kind: 'aura', rad: 15, cd: 30, cost: 30, pw: 0.2, dur: 8, lv: 8, desc: 'Bouclier sur les alliés proches.' }),
  S('l_rayon', 'lumiere', 'Rayon sacré', '🔆', { kind: 'line', r: 24, cd: 12, cost: 30, pw: 2.6, el: 'lumiere', lv: 12, desc: 'Rayon qui traverse tout.' }),
  S('l_benediction', 'lumiere', 'Bénédiction', '🕊️', { kind: 'bless', rad: 20, cd: 60, cost: 40, pw: 0.15, dur: 30, lv: 16, desc: '+15 % de dégâts aux alliés.' }),
  S('o_explosion', 'tenebres', 'Explosion obscure', '🟣', { kind: 'point', r: 26, rad: 6, cd: 10, cost: 30, pw: 2.4, el: 'ombre', desc: 'Déflagration d’ombre.' }),
  S('o_malediction', 'tenebres', 'Malédiction', '🕯️', { kind: 'curse', cd: 12, cost: 20, pw: 0.3, dur: 10, el: 'ombre', lv: 6, desc: 'La cible subit +25 % de dégâts.' }),
  S('o_drain', 'tenebres', 'Drain de vie', '🩸', { kind: 'dmg', drain: 0.6, cd: 9, cost: 25, pw: 1.6, el: 'ombre', lv: 10, desc: 'Vole la vie de la cible.' }),
  S('o_prison', 'tenebres', 'Prison d’ombre', '⛓️', { kind: 'prison', dur: 3, cd: 18, cost: 30, pw: 0.8, el: 'ombre', lv: 16, desc: 'Entrave la cible.' }),
  S('i_creature', 'invocation', 'Invocation de créatures', '🐺', { kind: 'summon', pet: 'loup_spectral', n: 2, dur: 40, cd: 30, cost: 40, lv: 6, desc: 'Deux loups spectraux.' }),
  S('i_familier', 'invocation', 'Familier', '🧚', { kind: 'summon', pet: 'fee', n: 1, cd: 30, cost: 30, lv: 10, desc: 'Une fée qui vous soigne (permanente).' }),
  S('i_esprit', 'invocation', 'Esprit protecteur', '👼', { kind: 'summon', pet: 'esprit', n: 1, dur: 60, cd: 45, cost: 40, lv: 14, desc: 'Vous protège d’un bouclier régulier.' }),
  S('i_elementaire', 'invocation', 'Élémentaire', '🔥', { kind: 'summon', pet: 'elementaire', n: 1, dur: 45, cd: 40, cost: 50, lv: 18, desc: 'Un élémentaire qui attire les coups.' }),
].map(s => [s.id, s]));

// invocations : vie et dégâts en part des statistiques du maître
const PETS = {
  squelette: { name: 'Squelette', shape: 'biped', color: '#e7e5e4', size: 0.9, hp: 0.3, dmg: 0.25, range: 2.4, speed: 6.5, undead: true, weapon: 'epee' },
  revenant: { name: 'Guerrier mort-vivant', shape: 'biped', color: '#64748b', size: 1.3, hp: 0.8, dmg: 0.3, range: 2.8, speed: 6, taunt: true, undead: true, weapon: 'epee' },
  spectre: { name: 'Mage spectral', shape: 'flotteur', color: '#a5b4fc', size: 0.8, hp: 0.25, dmg: 0.4, range: 16, ranged: true, speed: 6.5, el: 'ombre' },
  loup_druide: { name: 'Loup sauvage', shape: 'quadru', color: '#78716c', size: 0.9, hp: 0.4, dmg: 0.3, range: 2.4, speed: 7 },
  loup_spectral: { name: 'Loup spectral', shape: 'quadru', color: '#93c5fd', size: 0.9, hp: 0.35, dmg: 0.35, range: 2.4, speed: 7, el: 'glace', glow: '#93c5fd' },
  fee: { name: 'Fée', shape: 'flotteur', color: '#f9a8d4', size: 0.45, hp: 0.2, dmg: 0.1, range: 14, ranged: true, speed: 7, heal: 0.04, el: 'lumiere', glow: '#f9a8d4' },
  esprit: { name: 'Esprit protecteur', shape: 'flotteur', color: '#fef9c3', size: 0.6, hp: 0.3, dmg: 0, range: 0, speed: 7, guard: 0.08, glow: '#fef9c3' },
  elementaire: { name: 'Élémentaire de feu', shape: 'golem', color: '#7c2d12', size: 1.4, hp: 0.9, dmg: 0.35, range: 3, speed: 6, taunt: true, el: 'feu', glow: '#f97316' },
  feu_follet: { name: 'Feu follet', shape: 'flotteur', color: '#a3e635', size: 0.6, hp: 0.25, dmg: 0.3, range: 15, ranged: true, speed: 7, el: 'nature', glow: '#a3e635' },
};

// matériaux empilables (les minerais viennent de rules.mjs)
const MATS = { cuir: { name: 'Cuir', icon: '🟫', value: 2 }, bois_ancien: { name: 'Bois ancien', icon: '🪵', value: 4 }, ecaille: { name: 'Écaille de marais', icon: '🦎', value: 6 },
  sable_dore: { name: 'Sable doré', icon: '⏳', value: 8 }, cristal_givre: { name: 'Cristal de givre', icon: '💠', value: 12 }, braise_vive: { name: 'Braise vive', icon: '🔥', value: 16 },
  pierre_amel: { name: 'Pierre d’amélioration', icon: '💎', value: 40, desc: '+15 % de chance de réussite à la forge' }, essence: { name: 'Essence arcanique', icon: '🔮', value: 60 } };
const REGION_MAT = { aube: 'cuir', sylve: 'bois_ancien', brume: 'ecaille', ocre: 'sable_dore', givre: 'cristal_givre', braise: 'braise_vive' };

// tables de butin (probabilités décidées et tirées par le serveur)
// [matériau, chance, min, max] · items = nombre d'objets garantis · item = chance d'un objet
const LOOT = {
  normal: { item: 0.16, luck: 1, mats: [['region', 0.4, 1, 2], ['pierre_amel', 0.02, 1, 1]] },
  elite: { item: 0.6, luck: 1.8, mats: [['region', 0.8, 2, 3], ['pierre_amel', 0.25, 1, 2], ['essence', 0.08, 1, 1]] },
  boss: { items: 2, minR: 2, luck: 3, mats: [['region', 1, 3, 5], ['pierre_amel', 1, 3, 5], ['essence', 0.5, 1, 2], ['diamant', 0.35, 1, 3], ['legendaire', 0.05, 1, 1]], set: 0.15, divin: 0.01 },
  dungeonLuck: 1.3, groupLuck: 0.2, // +20 % de chance par membre du groupe en plus (3 max)
};

// recettes de forge : panoplies fer (niveau 10), or (30), diamant (50)
const SET_SLOTS = ['arme', 'bouclier', 'tete', 'torse', 'mains', 'jambes', 'pieds'];
const SET_NAMES = { arme: null, bouclier: 'Bouclier', tete: 'Casque', torse: 'Armure', mains: 'Gants', jambes: 'Jambières', pieds: 'Bottes' };
const TIERS = { fer: { lv: 10, rarity: 'inhabituel', of: 'de fer', mats: { fer: 8, charbon: 4 }, gold: 80 }, or: { lv: 30, rarity: 'rare', of: 'd’or', mats: { or: 6, fer: 6 }, gold: 400, fx: '#facc15' },
  diamant: { lv: 50, rarity: 'epique', of: 'de diamant', mats: { diamant: 4, or: 4 }, gold: 2000, fx: '#7dd3fc' } };
const RECIPES = [];
for (const [tier, T] of Object.entries(TIERS)) for (const slot of SET_SLOTS) RECIPES.push({ id: `${tier}_${slot}`, tier, slot, lv: T.lv, rarity: T.rarity, of: T.of, set: tier, fx: T.fx, gold: T.gold * (slot === 'arme' || slot === 'torse' ? 1.5 : 1) | 0, mats: Object.fromEntries(Object.entries(T.mats).map(([k, n]) => [k, slot === 'arme' || slot === 'torse' ? Math.ceil(n * 1.5) : n])) });

// armes magiques : sp = puissance des sorts %, mana = coût −%, haste = recharge −%, b_<élément> = bonus élémentaire %
const W = (id, name, weapon, lv, mods, rarity, price, o = {}) => ({ id, name, weapon, lv, mods, rarity, price, ...o });
const WANDS = [
  W('baguette_bois', 'Baguette en bois', 'baguette', 1, { sp: 5 }, 'commun', 60), W('baguette_ench', 'Baguette enchantée', 'baguette', 10, { sp: 10, mana: 5 }, 'inhabituel', 400, { fx: '#a78bfa' }),
  W('baguette_feu', 'Baguette de feu', 'baguette', 20, { sp: 12, b_feu: 20 }, 'rare', 1400, { fx: '#f97316', el: 'feu' }), W('baguette_glace', 'Baguette de glace', 'baguette', 20, { sp: 12, b_glace: 20 }, 'rare', 1400, { fx: '#7dd3fc', el: 'glace' }),
  W('baguette_foudre', 'Baguette de foudre', 'baguette', 20, { sp: 12, b_foudre: 20 }, 'rare', 1400, { fx: '#fde047', el: 'foudre' }), W('baguette_leg', 'Baguette légendaire', 'baguette', 60, { sp: 25, mana: 10, haste: 10 }, 'legendaire', 20000, { fx: '#f59e0b' }),
  W('baguette_div', 'Baguette divine', 'baguette', 120, { sp: 40, mana: 15, haste: 15, b_lumiere: 20 }, 'divin', 90000, { fx: '#fef08a', el: 'lumiere' }),
  W('baton_arcanes', 'Bâton des arcanes', 'baton', 15, { sp: 14 }, 'rare', 1200, { fx: '#c084fc' }), W('grimoire_novice', 'Grimoire du novice', 'grimoire', 5, { sp: 6, haste: 5 }, 'inhabituel', 250),
  W('grimoire_ombres', 'Grimoire des ombres', 'grimoire', 30, { sp: 16, b_ombre: 20 }, 'epique', 5000, { fx: '#a78bfa', el: 'ombre' }), W('orbe_cristal', 'Orbe de cristal', 'orbe', 12, { sp: 8, mana: 10 }, 'rare', 900, { fx: '#bae6fd' }),
  W('orbe_tempete', 'Orbe des tempêtes', 'orbe', 40, { sp: 18, b_foudre: 15, haste: 8 }, 'epique', 8000, { fx: '#38bdf8', el: 'foudre' }), W('sceptre_aube', 'Sceptre de l’aube', 'sceptre', 25, { sp: 14, b_lumiere: 15 }, 'rare', 2500, { fx: '#fef9c3', el: 'lumiere' }),
];

// variantes de dash (achetées dans « Compétences ») : distance, recharge, traversée
const DASHES = { pas: { name: 'Pas rapide', lv: 1, d: 8, cd: 5, price: 0 }, eclair: { name: 'Dash éclair', lv: 15, d: 11, cd: 4, price: 800 }, spectral: { name: 'Dash spectral', lv: 30, d: 13, cd: 3.5, ghost: true, price: 4000 } };
const ELIXIRS = { elixir_force: { name: 'Élixir de force', icon: '🍷', price: 120, buff: 'fury', v: 0.15, dur: 300, desc: '+15 % de dégâts pendant 5 min' }, elixir_pierre: { name: 'Élixir de pierre', icon: '🪨', price: 120, buff: 'stone', v: 0.15, dur: 300, desc: '−15 % de dégâts subis pendant 5 min' } };
const CAPES = { '#1e3a8a': 'Cape azur', '#7f1d1d': 'Cape pourpre', '#14532d': 'Cape forêt', '#111827': 'Cape nuit', '#facc15': 'Cape dorée' };
const GEAR_TIERS = [1, 10, 20, 30, 45, 60, 80, 100];
const WEATHER = { clair: 'Ciel clair', pluie: 'Pluie', brume: 'Brume', orage: 'Orage' };

module.exports = { SCHOOLS, SPELLS, PETS, MATS, REGION_MAT, LOOT, RECIPES, SET_NAMES, TIERS, WANDS, DASHES, ELIXIRS, CAPES, GEAR_TIERS, WEATHER };
