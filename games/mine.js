// =====================================================================
//  MINE D'OR — jeu incrémental (idle) (serveur)
//  Puits → ascenseur → entrepôt. 16 mines dans 6 régions, managers à
//  raretés (jusqu'à Mythique), prestige, laboratoire (pépites 🔶),
//  expéditions et 16 reliques, créatures des profondeurs à combattre,
//  coffres, commandes, distorsions temporelles, casques à collectionner,
//  bonus quotidien en série, tournoi de la semaine et classement du site.
//  Gains hors ligne. Progression sauvegardée dans le compte.
// =====================================================================
const U = require('./lib/util');

// ---------------- Mines et régions ----------------
const BIOMES = {
  prairie: 'Vallée verdoyante', desert: 'Désert brûlant', neige: 'Pics enneigés',
  volcan: 'Terres volcaniques', cristal: 'Grottes de cristal', lune: 'Base lunaire',
  ocean: 'Fonds marins', celeste: 'Royaume céleste', enfer: 'Royaume infernal', neant: 'Néant cosmique',
};
const MINES = [
  { id: 'charbon', name: 'Mine de charbon', icon: '⚫', biome: 'prairie', ore: '#27272a', glow: '#71717a' },
  { id: 'cuivre', name: 'Mine de cuivre', icon: '🟤', biome: 'prairie', ore: '#c2410c', glow: '#fb923c' },
  { id: 'etain', name: 'Mine d’étain', icon: '🔘', biome: 'prairie', ore: '#a1a1aa', glow: '#e4e4e7' },
  { id: 'fer', name: 'Mine de fer', icon: '🔩', biome: 'desert', ore: '#7c2d12', glow: '#c2410c' },
  { id: 'argent', name: 'Mine d’argent', icon: '⚪', biome: 'desert', ore: '#cbd5e1', glow: '#f8fafc' },
  { id: 'or', name: 'Mine d’or', icon: '🪙', biome: 'desert', ore: '#eab308', glow: '#fde047' },
  { id: 'jade', name: 'Mine de jade', icon: '🟩', biome: 'neige', ore: '#16a34a', glow: '#86efac' },
  { id: 'saphir', name: 'Mine de saphirs', icon: '🔷', biome: 'neige', ore: '#2563eb', glow: '#93c5fd' },
  { id: 'platine', name: 'Mine de platine', icon: '💿', biome: 'neige', ore: '#e2e8f0', glow: '#ffffff' },
  { id: 'rubis', name: 'Mine de rubis', icon: '♦️', biome: 'volcan', ore: '#e11d48', glow: '#fda4af' },
  { id: 'obsidienne', name: 'Mine d’obsidienne', icon: '⬛', biome: 'volcan', ore: '#1e1b4b', glow: '#a78bfa' },
  { id: 'emeraude', name: 'Mine d’émeraudes', icon: '💚', biome: 'cristal', ore: '#059669', glow: '#6ee7b7' },
  { id: 'amethyste', name: 'Mine d’améthystes', icon: '🔮', biome: 'cristal', ore: '#9333ea', glow: '#d8b4fe' },
  { id: 'diamant', name: 'Mine de diamants', icon: '💎', biome: 'cristal', ore: '#67e8f9', glow: '#ecfeff' },
  { id: 'mithril', name: 'Gisement de mithril', icon: '✨', biome: 'lune', ore: '#7dd3fc', glow: '#e0f2fe' },
  { id: 'etoile', name: 'Cœur d’étoile', icon: '🌠', biome: 'lune', ore: '#f59e0b', glow: '#fef08a' },
  { id: 'perle', name: 'Récif de perles', icon: '🦪', biome: 'ocean', ore: '#f1f5f9', glow: '#ffffff' },
  { id: 'nacre', name: 'Grotte de nacre', icon: '🐚', biome: 'ocean', ore: '#fbcfe8', glow: '#fdf2f8' },
  { id: 'corail', name: 'Mine de corail rouge', icon: '🪸', biome: 'ocean', ore: '#f43f5e', glow: '#fecdd3' },
  { id: 'abyssal', name: 'Fosse abyssale', icon: '🐙', biome: 'ocean', ore: '#0e7490', glow: '#67e8f9' },
  { id: 'aurore', name: 'Carrière d’aurore', icon: '🌈', biome: 'celeste', ore: '#a78bfa', glow: '#f0abfc' },
  { id: 'eclair', name: 'Mine de foudre', icon: '⚡', biome: 'celeste', ore: '#facc15', glow: '#fef9c3' },
  { id: 'soleil', name: 'Forge solaire', icon: '☀️', biome: 'celeste', ore: '#fb923c', glow: '#fed7aa' },
  { id: 'eternite', name: 'Gisement d’éternité', icon: '♾️', biome: 'celeste', ore: '#e0e7ff', glow: '#ffffff' },
  { id: 'soufre', name: 'Mine de soufre', icon: '🟡', biome: 'enfer', ore: '#eab308', glow: '#fef08a' },
  { id: 'magma', name: 'Coulée de magma', icon: '🌋', biome: 'enfer', ore: '#ea580c', glow: '#fdba74' },
  { id: 'cendre', name: 'Carrière de cendres noires', icon: '🌑', biome: 'enfer', ore: '#292524', glow: '#f87171' },
  { id: 'demon', name: 'Forge démoniaque', icon: '😈', biome: 'enfer', ore: '#991b1b', glow: '#fca5a5' },
  { id: 'nebuleuse', name: 'Nébuleuse', icon: '🌌', biome: 'neant', ore: '#6366f1', glow: '#c7d2fe' },
  { id: 'antimatiere', name: 'Réacteur d’antimatière', icon: '⚛️', biome: 'neant', ore: '#06b6d4', glow: '#a5f3fc' },
  { id: 'trounoir', name: 'Horizon du trou noir', icon: '🕳️', biome: 'neant', ore: '#18181b', glow: '#a78bfa' },
  { id: 'bigbang', name: 'Éclat du Big Bang', icon: '💥', biome: 'neant', ore: '#fef3c7', glow: '#ffffff' },
];
const UNLOCK = [0, 1.5e5, 6e7, 2e10, 7e12, 2.5e15, 9e17, 3e20, 1e23, 3.5e25, 1.2e28, 4e30, 1.4e33, 5e35, 1.7e38, 6e40, 2e43, 7e45, 2.5e48, 9e50, 3e53, 1e56, 3.5e58, 1.2e61, 4e63, 1.4e66, 5e68, 1.7e71, 6e73, 2e76, 7e78, 2.5e81];
MINES.forEach((m, i) => { m.M = Math.pow(30, i); m.unlock = UNLOCK[i]; m.idx = i; });
const MINE = Object.fromEntries(MINES.map(m => [m.id, m]));
const MAX_SHAFTS = 20, WORK_TIME = 12, BOOST_CD = 600;

// ---------------- Managers à raretés ----------------
const MGR_R = [
  { id: 'c', name: 'Commun', color: '#d6d3d1', bonus: 0.1, boost: 2, w: 60 },
  { id: 'r', name: 'Rare', color: '#60a5fa', bonus: 0.25, boost: 3, w: 28 },
  { id: 'e', name: 'Épique', color: '#c084fc', bonus: 0.6, boost: 4, w: 9.5 },
  { id: 'l', name: 'Légendaire', color: '#fb923c', bonus: 1.5, boost: 6, w: 2.2 },
  { id: 'm', name: 'Mythique', color: '#f43f5e', bonus: 4, boost: 10, w: 0.3 },
];
const MGR_NAMES = ['Gaston', 'Lucie', 'Bertrand', 'Yvette', 'Marcel', 'Odette', 'Jules', 'Germaine', 'Hector', 'Simone', 'Firmin', 'Paulette', 'Edmond', 'Rosalie', 'Léon', 'Margot', 'Augustin', 'Colette', 'Raymond', 'Huguette', 'Fernand', 'Mireille', 'Barnabé', 'Ginette'];
function rollMgr(min = 0, luck = 0) {
  const w = MGR_R.map((q, i) => q.w * (i >= 2 ? 1 + 0.3 * luck : 1)), tot = w.reduce((a, b) => a + b, 0); let x = Math.random() * tot, r = 0;
  for (let i = 0; i < MGR_R.length; i++) { if (x < w[i]) { r = i; break; } x -= w[i]; }
  return { r: Math.max(min, r), name: U.pick(MGR_NAMES) };
}
const mgrBonus = mg => mg ? 1 + MGR_R[mg.r].bonus : 1;

// ---------------- Laboratoire (pépites 🔶) ----------------
const RESEARCH = {
  income:  { name: 'Négoce', icon: '💰', desc: '+10 % de revenu par niveau', max: 30, cost: l => Math.round(5 * Math.pow(1.5, l)) },
  offline: { name: 'Contremaîtres de nuit', icon: '🌙', desc: '+1 h de gains hors ligne par niveau (8 h de base)', max: 16, cost: l => Math.round(4 * Math.pow(1.5, l)) },
  tap:     { name: 'Pioche renforcée', icon: '⛏️', desc: 'Coup de pioche ×2 par niveau', max: 12, cost: l => Math.round(3 * Math.pow(1.6, l)) },
  cost:    { name: 'Ingénierie', icon: '📐', desc: '−3 % sur le prix des améliorations par niveau', max: 12, cost: l => Math.round(6 * Math.pow(1.6, l)) },
  boost:   { name: 'Motivation', icon: '📣', desc: 'Boosts des managers +15 s par niveau', max: 10, cost: l => Math.round(4 * Math.pow(1.5, l)) },
  auto:    { name: 'Foreuse automatique', icon: '🤖', desc: '1 coup de pioche automatique par seconde par niveau', max: 6, cost: l => Math.round(10 * Math.pow(2, l)) },
  luck:    { name: 'Géologie', icon: '🧭', desc: '+12 % de butin d’expédition par niveau', max: 10, cost: l => Math.round(6 * Math.pow(1.6, l)) },
  filon:   { name: 'Détecteur de filons', icon: '📡', desc: 'Filons d’or plus fréquents et plus riches', max: 6, cost: l => Math.round(8 * Math.pow(1.8, l)) },
  slots:   { name: 'Équipes d’explorateurs', icon: '🧗', desc: '+1 expédition simultanée par niveau', max: 3, cost: l => [30, 120, 400][l] },
  force:   { name: 'Arsenal du mineur', icon: '🗡️', desc: '+1 dégât contre les créatures par niveau', max: 10, cost: l => Math.round(5 * Math.pow(1.55, l)) },
  chest:   { name: 'Flair du chercheur', icon: '🧰', desc: '+8 % de chances de trouver des coffres par niveau', max: 8, cost: l => Math.round(8 * Math.pow(1.6, l)) },
  order:   { name: 'Logistique', icon: '📦', desc: '+20 % de récompenses de commandes par niveau', max: 8, cost: l => Math.round(6 * Math.pow(1.55, l)) },
  warp:    { name: 'Physique temporelle', icon: '⏱️', desc: 'Distorsions temporelles +25 % par niveau', max: 8, cost: l => Math.round(10 * Math.pow(1.6, l)) },
  autoboost: { name: 'Chefs d’équipe', icon: '🔁', desc: 'Relance seule les boosts des managers : niveau 1 dans la mine active, niveau 2 partout', max: 2, cost: l => [60, 250][l] },
  crit:    { name: 'Coup de maître', icon: '💥', desc: '+4 % de chances qu’un coup de pioche rapporte ×10, par niveau', max: 8, cost: l => Math.round(6 * Math.pow(1.6, l)) },
  gemluck: { name: 'Œil du joaillier', icon: '💎', desc: 'Trouvez plus souvent des gemmes en piochant', max: 6, cost: l => Math.round(9 * Math.pow(1.7, l)) },
  shaftx:  { name: 'Explosifs contrôlés', icon: '🧨', desc: '+10 % de production des puits par niveau', max: 20, cost: l => Math.round(12 * Math.pow(1.45, l)) },
  cables:  { name: 'Câbles en titane', icon: '⛓️', desc: '+10 % d’ascenseur et d’entrepôt par niveau', max: 20, cost: l => Math.round(12 * Math.pow(1.45, l)) },
  mgrluck: { name: 'Chasseur de têtes', icon: '🕵️', desc: 'Managers Épiques et mieux +30 % plus fréquents par niveau', max: 5, cost: l => Math.round(15 * Math.pow(1.8, l)) },
  heritage: { name: 'Héritage', icon: '🏛️', desc: '+15 % de pépites au prestige par niveau', max: 10, cost: l => Math.round(10 * Math.pow(1.6, l)) },
  critx:   { name: 'Frappe dévastatrice', icon: '☄️', desc: 'Coups de maître ×5 plus forts par niveau (×10 de base)', max: 6, cost: l => Math.round(10 * Math.pow(1.7, l)) },
  trophee: { name: 'Trophées de chasse', icon: '🏹', desc: '+25 % de butin des créatures par niveau', max: 6, cost: l => Math.round(8 * Math.pow(1.6, l)) },
  cartog:  { name: 'Cartographie', icon: '🗺️', desc: '−5 % de durée d’expédition par niveau', max: 8, cost: l => Math.round(9 * Math.pow(1.6, l)) },
};
const rl = (sv, k) => sv.lab[k] || 0;

// ---------------- Expéditions et reliques ----------------
const EXPED = [
  { id: 'grotte', name: 'Grotte voisine', icon: '🕳️', secs: 15 * 60, nug: [2, 4], gems: [0, 2], relic: 0.08, chest: 0.1 },
  { id: 'gouffre', name: 'Gouffre oublié', icon: '🌋', secs: 3600, nug: [5, 10], gems: [1, 3], relic: 0.25, chest: 0.2 },
  { id: 'abysses', name: 'Abysses', icon: '🐉', secs: 4 * 3600, nug: [15, 30], gems: [3, 8], relic: 0.6, chest: 0.35 },
  { id: 'noyau', name: 'Noyau de la Terre', icon: '🔥', secs: 10 * 3600, nug: [40, 80], gems: [8, 15], relic: 1, chest: 0.5 },
  { id: 'faille', name: 'Faille céleste', icon: '🌌', secs: 24 * 3600, nug: [100, 200], gems: [20, 40], relic: 1, chest: 1 },
  { id: 'fosse', name: 'Fosse des Mariannes', icon: '🌊', secs: 48 * 3600, nug: [250, 450], gems: [50, 90], relic: 1, chest: 1 },
  { id: 'enfers', name: 'Portes des Enfers', icon: '😈', secs: 72 * 3600, nug: [600, 1000], gems: [110, 180], relic: 1, chest: 1 },
  { id: 'bord', name: 'Bord du Néant', icon: '🌌', secs: 7 * 24 * 3600, nug: [1500, 2600], gems: [250, 400], relic: 1, chest: 1 },
];
const EXP_CHEST = { grotte: 'b', gouffre: 'b', abysses: 's', noyau: 's', faille: 'g', fosse: 'g', enfers: 'd', bord: 'm' };
const expTime = sv => Math.pow(0.92, rel(sv, 'carte')) * Math.pow(0.95, rl(sv, 'cartog')) * Math.pow(0.94, rel(sv, 'astrolabe'));
const RELICS = {
  lampe:    { name: 'Lampe ancienne', icon: '🪔', desc: '+6 % de revenu par niveau', r: 'c' },
  pioche:   { name: 'Pioche runique', icon: '⛏️', desc: '+10 % de production des puits par niveau', r: 'c' },
  wagon:    { name: 'Wagon doré', icon: '🛒', desc: '+10 % de vitesse d’ascenseur par niveau', r: 'c' },
  balance:  { name: 'Balance d’or', icon: '⚖️', desc: '+10 % de vente à l’entrepôt par niveau', r: 'c' },
  sablier:  { name: 'Sablier du temps', icon: '⏳', desc: '+30 min de gains hors ligne par niveau', r: 'r' },
  trefle:   { name: 'Trèfle à quatre feuilles', icon: '🍀', desc: '+10 % de butin d’expédition par niveau', r: 'r' },
  carte:    { name: 'Carte au trésor', icon: '🗺️', desc: '−8 % de durée d’expédition par niveau', r: 'r' },
  cor:      { name: 'Cor de chasse', icon: '📯', desc: 'Boosts des managers +10 s par niveau', r: 'r' },
  boussole: { name: 'Boussole du marchand', icon: '🧭', desc: '+10 % de récompenses de commandes par niveau', r: 'r' },
  clef:     { name: 'Clé des coffres', icon: '🗝️', desc: '+10 % de butin des coffres par niveau', r: 'r' },
  couronne: { name: 'Couronne du roi nain', icon: '👑', desc: '+3 % de revenu par mine possédée, par niveau', r: 'e' },
  aimant:   { name: 'Aimant à pépites', icon: '🧲', desc: '+1 pépite à chaque filon par niveau', r: 'e' },
  oeil:     { name: 'Œil du dragon', icon: '👁️', desc: 'Prestige : +10 % de pépites par niveau', r: 'e' },
  marteau:  { name: 'Marteau du tonnerre', icon: '🔨', desc: '+2 dégâts contre les créatures par niveau', r: 'e' },
  coeur:    { name: 'Cœur de la montagne', icon: '❤️‍🔥', desc: '+20 % de revenu par niveau', r: 'l' },
  fragment: { name: 'Fragment d’étoile', icon: '🌟', desc: '+25 % de production des puits par niveau', r: 'l' },
  trident:  { name: 'Trident des abysses', icon: '🔱', desc: '+12 % de vente à l’entrepôt et d’ascenseur par niveau', r: 'e' },
  plume:    { name: 'Plume du phénix', icon: '🪶', desc: '−6 % sur le prix des améliorations par niveau', r: 'e' },
  perlenoire: { name: 'Perle noire', icon: '⚫', desc: '+15 % de gains hors ligne par niveau', r: 'r' },
  sceptre:  { name: 'Sceptre céleste', icon: '🪄', desc: '+30 % de revenu par niveau', r: 'l' },
  enclume:  { name: 'Enclume naine', icon: '⚒️', desc: '+8 % de production des puits par niveau', r: 'c' },
  corne:    { name: 'Corne d’abondance', icon: '📯', desc: '+12 % de récompenses de commandes par niveau', r: 'c' },
  diamantbrut: { name: 'Diamant brut', icon: '💠', desc: '+10 % de gemmes dans les coffres par niveau', r: 'r' },
  lanterne: { name: 'Lanterne spectrale', icon: '🏮', desc: '+20 % de butin des créatures par niveau', r: 'r' },
  horloge:  { name: 'Horloge céleste', icon: '🕰️', desc: 'Boosts des managers +10 s par niveau', r: 'r' },
  oeufdragon: { name: 'Œuf de dragon', icon: '🥚', desc: '+3 dégâts contre les créatures par niveau', r: 'e' },
  astrolabe: { name: 'Astrolabe', icon: '🔭', desc: '−6 % de durée d’expédition par niveau', r: 'e' },
  graal:    { name: 'Graal d’or', icon: '🏆', desc: '+40 % de revenu par niveau', r: 'l' },
};
const rel = (sv, k) => sv.relics[k] || 0;
function rollRelic(bias = 0) { const x = Math.random() - bias, r = x < 0.06 ? 'l' : x < 0.25 ? 'e' : x < 0.55 ? 'r' : 'c'; return U.pick(Object.keys(RELICS).filter(k => RELICS[k].r === r)); }
function giveRelic(sv, bias = 0) { const k = rollRelic(bias); const lv = rel(sv, k); if (lv < 5) sv.relics[k] = lv + 1; else sv.nug += 10; return { ...RELICS[k], id: k, lvl: sv.relics[k] }; }

// ---------------- Casques (cosmétiques) ----------------
const HATS = {
  jaune: { name: 'Casque jaune', cost: 0 }, rouge: { name: 'Casque rouge', cost: 25 }, bleu: { name: 'Casque bleu', cost: 25 },
  vert: { name: 'Casque vert', cost: 25 }, dore: { name: 'Casque doré', cost: 120 }, fete: { name: 'Chapeau de fête', cost: 60 },
  cowboy: { name: 'Chapeau de cow-boy', cost: 100 }, pirate: { name: 'Tricorne de pirate', cost: 150 }, viking: { name: 'Casque viking', cost: 180 },
  sorcier: { name: 'Chapeau de sorcier', cost: 220 }, chef: { name: 'Toque de chef', cost: 90 }, lapin: { name: 'Oreilles de lapin', cost: 110 },
  couronne: { name: 'Couronne royale', cost: 400 }, astronaute: { name: 'Casque d’astronaute', cost: 350 },
  plongeur: { name: 'Casque de scaphandrier', cost: 300 }, ange: { name: 'Auréole', cost: 450 }, robot: { name: 'Tête de robot', cost: 260 }, citrouille: { name: 'Citrouille', cost: 140 },
  diable: { name: 'Cornes de diable', cost: 300 }, ninja: { name: 'Bandeau de ninja', cost: 160 }, pharaon: { name: 'Coiffe de pharaon', cost: 380 }, champignon: { name: 'Chapeau champignon', cost: 130 },
  alien: { name: 'Antennes d’alien', cost: 280 }, samourai: { name: 'Kabuto de samouraï', cost: 420 }, licorne: { name: 'Corne de licorne', cost: 500 }, cosmos: { name: 'Casque cosmique', cost: 800 },
};

// ---------------- Coffres et objets ----------------
const CHESTS = {
  b: { name: 'Coffre de bronze', icon: '🟫', cost: 25 },
  s: { name: 'Coffre d’argent', icon: '⬜', cost: 70 },
  g: { name: 'Coffre d’or', icon: '🟨', cost: 180 },
  d: { name: 'Coffre de diamant', icon: '💠', cost: 450 },
  m: { name: 'Coffre mythique', icon: '🟥', cost: 1100 },
};
const CHEST_KEYS = Object.keys(CHESTS);
const ITEMS = {
  warp1: { name: 'Distorsion temporelle (1 h)', icon: '⏱️', desc: 'Encaissez instantanément 1 h de revenu de toutes vos mines' },
  warp4: { name: 'Distorsion temporelle (4 h)', icon: '⌛', desc: 'Encaissez instantanément 4 h de revenu de toutes vos mines' },
  scroll: { name: 'Parchemin de promotion', icon: '📜', desc: 'Fait monter un manager d’une rareté (jusqu’à Mythique)' },
  dyn: { name: 'Dynamite', icon: '🧨', desc: 'Creuse 10 niveaux gratuits dans le puits le plus profond' },
  warp12: { name: 'Distorsion temporelle (12 h)', icon: '🌀', desc: 'Encaissez instantanément 12 h de revenu de toutes vos mines' },
  frenzy: { name: 'Potion de frénésie', icon: '🧪', desc: 'Revenu ×5 pendant 5 minutes' },
  contract: { name: 'Contrat de légende', icon: '📃', desc: 'Fait passer un manager au moins Légendaire (ou Mythique s’il l’est déjà)' },
};
const WARP_H = { warp1: 1, warp4: 4, warp12: 12 };
function openChest(sv, kind) {
  const L = (1 + 0.1 * rel(sv, 'clef')), LG = L * (1 + 0.1 * rel(sv, 'diamantbrut')), out = [];
  const add = (k, n) => { n = Math.max(1, Math.round(n * (k === 'gems' ? LG / L : 1))); if (k === 'gems') sv.gems += n; else if (k === 'nug') sv.nug += n; else sv.items[k] = (sv.items[k] || 0) + n; out.push({ k, n }); };
  if (kind === 'b') { add('gems', U.randInt(3, 8) * L); add('nug', U.randInt(2, 5) * L); if (U.chance(0.35)) add('warp1', 1); if (U.chance(0.1)) add('scroll', 1); if (U.chance(0.25)) add('dyn', 1); if (U.chance(0.06)) out.push({ k: 'relic', r: giveRelic(sv) }); }
  if (kind === 's') { add('gems', U.randInt(10, 20) * L); add('nug', U.randInt(6, 12) * L); add('warp1', 1); if (U.chance(0.3)) add('scroll', 1); if (U.chance(0.5)) add('dyn', 1); if (U.chance(0.3)) out.push({ k: 'relic', r: giveRelic(sv) }); }
  if (kind === 'g') { add('gems', U.randInt(25, 50) * L); add('nug', U.randInt(15, 30) * L); add('warp4', 1); add('scroll', 1); add('dyn', U.randInt(1, 2)); out.push({ k: 'relic', r: giveRelic(sv) }); if (U.chance(0.25)) out.push({ k: 'relic', r: giveRelic(sv) }); }
  if (kind === 'd') { add('gems', U.randInt(60, 110) * L); add('nug', U.randInt(35, 60) * L); add('warp4', 2); add('scroll', U.randInt(1, 2)); add('dyn', U.randInt(2, 4)); add('frenzy', 1); if (U.chance(0.3)) add('contract', 1); for (let k = 0; k < 2; k++) out.push({ k: 'relic', r: giveRelic(sv, 0.1) }); }
  if (kind === 'm') { add('gems', U.randInt(150, 260) * L); add('nug', U.randInt(80, 140) * L); add('warp12', 1); add('scroll', 2); add('dyn', 5); add('frenzy', 2); add('contract', 1); for (let k = 0; k < 3; k++) out.push({ k: 'relic', r: giveRelic(sv, 0.25) }); }
  sv.stats.chests = (sv.stats.chests || 0) + 1;
  return out;
}

// ---------------- Créatures des profondeurs ----------------
const CREA = {
  chauve: { name: 'Chauve-souris géante', icon: '🦇', hp: 12, w: 45, gems: [2, 4], nug: [0, 2], chest: null },
  taupe: { name: 'Taupe voleuse', icon: '🐀', hp: 20, w: 25, gems: [3, 6], nug: [1, 3], chest: null },
  golem: { name: 'Golem de roche', icon: '🗿', hp: 40, w: 22, gems: [4, 8], nug: [2, 5], chest: 'b' },
  dragon: { name: 'Dragon des profondeurs', icon: '🐉', hp: 100, w: 8, gems: [10, 20], nug: [6, 12], chest: 's' },
  spectre: { name: 'Spectre du mineur', icon: '👻', hp: 55, w: 14, gems: [5, 10], nug: [3, 6], chest: 'b' },
  araignee: { name: 'Araignée de cristal', icon: '🕷️', hp: 35, w: 18, gems: [4, 7], nug: [2, 4], chest: null },
  ver: { name: 'Ver des sables géant', icon: '🪱', hp: 70, w: 10, gems: [6, 12], nug: [4, 8], chest: 'b' },
  elem: { name: 'Élémentaire de magma', icon: '🔥', hp: 85, w: 8, gems: [8, 14], nug: [5, 9], chest: 's' },
  kraken: { name: 'Kraken des galeries', icon: '🦑', hp: 160, w: 3, gems: [16, 30], nug: [10, 18], chest: 'g' },
  liche: { name: 'Liche ancestrale', icon: '💀', hp: 230, w: 1.5, gems: [25, 45], nug: [15, 25], chest: 'd' },
};
const dmgOf = sv => 1 + rl(sv, 'force') + 2 * rel(sv, 'marteau') + 3 * rel(sv, 'oeufdragon');
const creaLoot = sv => (1 + 0.25 * rl(sv, 'trophee')) * (1 + 0.2 * rel(sv, 'lanterne'));

// ---------------- Missions du jour ----------------
const MISSIONS = [
  { k: 'taps', need: 150, txt: 'Donnez 150 coups de pioche', rw: { gems: 5 } }, { k: 'ups', need: 40, txt: 'Achetez 40 niveaux d’amélioration', rw: { gems: 5, nug: 2 } },
  { k: 'filon', need: 3, txt: 'Attrapez 3 filons d’or', rw: { nug: 4 } }, { k: 'exped', need: 2, txt: 'Lancez 2 expéditions', rw: { gems: 6 } },
  { k: 'boost', need: 5, txt: 'Activez 5 boosts de managers', rw: { gems: 4, nug: 2 } }, { k: 'hire', need: 2, txt: 'Embauchez 2 managers', rw: { nug: 3 } },
  { k: 'shaft', need: 1, txt: 'Creusez un nouveau puits', rw: { gems: 4 } }, { k: 'online', need: 600, txt: 'Restez 10 minutes dans la mine', rw: { gems: 5 } },
  { k: 'crea', need: 2, txt: 'Chassez 2 créatures des profondeurs', rw: { gems: 6, nug: 2 } }, { k: 'order', need: 2, txt: 'Livrez 2 commandes', rw: { gems: 5, nug: 3 } },
  { k: 'chest', need: 1, txt: 'Ouvrez un coffre', rw: { nug: 3 } },
  { k: 'research', need: 1, txt: 'Faites une recherche au laboratoire', rw: { gems: 5 } }, { k: 'prestige', need: 1, txt: 'Faites un prestige', rw: { gems: 10, nug: 5 } },
  { k: 'item', need: 2, txt: 'Utilisez 2 objets', rw: { gems: 4, nug: 2 } },
];
const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10);
function refreshMissions(sv) { if (sv.mDay === today()) return; sv.mDay = today(); sv.missions = U.shuffle(MISSIONS.slice()).slice(0, 4).map(q => ({ k: q.k, txt: q.txt, need: q.need, rw: q.rw, prog: 0, done: false, claimed: false })); }
function bump(sv, k, n = 1) { for (const q of sv.missions || []) if (q.k === k && !q.done) { q.prog = Math.min(q.need, q.prog + n); if (q.prog >= q.need) q.done = true; } }
const STREAK = [{ gems: 5, nug: 1 }, { gems: 8, nug: 2 }, { chest: 'b', gems: 5 }, { gems: 12, nug: 3 }, { gems: 15, nug: 4 }, { chest: 's', gems: 10 }, { chest: 'g', gems: 25 }];

// ---------------- Tournoi de la semaine ----------------
function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return `${t.getUTCFullYear()}-S${String(Math.ceil(((t - y0) / 864e5 + 1) / 7)).padStart(2, '0')}`;
}
const WEEK_RW = rank => rank === 0 ? { chest: 'g', gems: 100 } : rank < 3 ? { chest: 'g', gems: 40 } : rank < 10 ? { chest: 's', gems: 20 } : { chest: 'b', gems: 5 };
function weekStore(ctx) {
  if (!ctx?.shared) return null; const W = ctx.shared('week'), wk = weekKey();
  if (W.wk !== wk) {
    if (W.wk && W.list && Object.keys(W.list).length) { const P = ctx.shared('weekPrev'); P.wk = W.wk; P.rank = Object.entries(W.list).sort((a, b) => b[1].p - a[1].p).map(([uid, x]) => ({ uid: +uid, name: x.name, p: x.p })); ctx.saveShared('weekPrev'); }
    W.wk = wk; W.list = {}; ctx.saveShared('week');
  }
  return W;
}
function wp(sv, n) { const wk = weekKey(); if (sv.wk !== wk) { sv.wk = wk; sv.wp = 0; } sv.wp += n; }

// ---------------- Formules ----------------
const milestone = l => Math.pow(2, Math.floor(l / 25)) * (l >= 100 ? 2 : 1) * (l >= 200 ? 2 : 1) * (l >= 400 ? 2 : 1);
const prestigeMul = n => 1 + 0.5 * n;
const shaftProd = (i, l, M) => l <= 0 ? 0 : 3 * Math.pow(3.2, i) * M * l * milestone(l);
const shaftCost = (i, l, M) => 8 * Math.pow(4.2, i) * M * Math.pow(1.12, l);
const shaftUnlock = (i, M) => 40 * Math.pow(11, i) * M;
const carryRate = (l, M) => 6 * M * Math.pow(l, 1.25) * milestone(l);
const carryCost = (l, M) => 20 * M * Math.pow(1.13, l);
const mgrCost = (k, M) => k === 'elev' || k === 'ware' ? 150 * M : 90 * Math.pow(7, +k.slice(1)) * M;
const sumCost = (fn, l, n) => { let c = 0; for (let k = 0; k < n; k++) c += fn(l + k); return c; };
function maxBuy(fn, l, cash, cap = 1000) { let n = 0, c = 0; while (n < cap) { const nx = fn(l + n); if (c + nx > cash) break; c += nx; n++; } return { n, c }; }
const prestigeNeed = (mi, n) => mi.M * 2e6 * Math.pow(8, n);
const prestigeNug = (sv, D, n) => Math.round((5 + 3 * n) * (1 + D.idx * 0.5) * (1 + 0.1 * rel(sv, 'oeil')) * (1 + 0.15 * rl(sv, 'heritage')));
const costMul = sv => Math.pow(0.97, rl(sv, 'cost')) * Math.pow(0.94, rel(sv, 'plume'));
const incomeMul = sv => (1 + 0.1 * rl(sv, 'income')) * (1 + 0.3 * rel(sv, 'sceptre')) * (1 + 0.06 * rel(sv, 'lampe')) * (1 + 0.2 * rel(sv, 'coeur')) * (1 + 0.4 * rel(sv, 'graal')) * (1 + 0.03 * rel(sv, 'couronne') * Object.keys(sv.mines).length);
const offlineMax = sv => (8 + rl(sv, 'offline') + 0.5 * rel(sv, 'sablier')) * 3600;
const boostTime = sv => 60 + 15 * rl(sv, 'boost') + 10 * rel(sv, 'cor') + 10 * rel(sv, 'horloge');
const sMulOf = sv => (1 + 0.1 * rel(sv, 'pioche')) * (1 + 0.25 * rel(sv, 'fragment')) * (1 + 0.08 * rel(sv, 'enclume')) * (1 + 0.1 * rl(sv, 'shaftx'));
const eMulOf = sv => (1 + 0.1 * rel(sv, 'wagon')) * (1 + 0.12 * rel(sv, 'trident')) * (1 + 0.1 * rl(sv, 'cables'));
const wMulOf = sv => (1 + 0.1 * rel(sv, 'balance')) * (1 + 0.12 * rel(sv, 'trident')) * (1 + 0.1 * rl(sv, 'cables'));

// ---------------- Sauvegarde ----------------
function newMineState(id) { return { id, shafts: [1], elev: 1, ware: 1, mgr: {}, prestige: 0, earned: 0, dep: [0], surf: 0, work: {}, boost: {} }; }
function newSave(now) {
  return { v: 3, cash: 30, gems: 10, nug: 0, total: 0, at: now, active: 'charbon', mines: { charbon: newMineState('charbon') }, ach: {}, lastDaily: '', streak: 0, speed: 0, clicks: 0, lab: {}, relics: {}, exps: [], missions: [], mDay: '', rush: 0, best: 0,
    chests: { b: 1, s: 0, g: 0, d: 0, m: 0 }, items: {}, hats: ['jaune'], hat: 'jaune', orders: [], stats: {}, wk: '', wp: 0, wkClaim: '' };
}
function migrate(sv, now) {
  if (!sv) return newSave(now);
  if (sv.v === 1) { Object.assign(sv, { v: 2, nug: 0, lab: {}, relics: {}, exps: [], missions: [], mDay: '', rush: 0, best: 0 }); for (const m of Object.values(sv.mines)) for (const k of Object.keys(m.mgr)) if (m.mgr[k] === 1) m.mgr[k] = { r: 0, name: U.pick(MGR_NAMES) }; }
  if (sv.v === 2) { if (sv.mines.adamantium && !sv.mines.platine) { sv.mines.platine = sv.mines.adamantium; sv.mines.platine.id = 'platine'; if (sv.active === 'adamantium') sv.active = 'platine'; } Object.assign(sv, { v: 3, streak: 0, chests: { b: 2, s: 1, g: 0 }, items: { warp1: 1 }, hats: ['jaune'], hat: 'jaune', orders: [], stats: {}, wk: '', wp: 0, wkClaim: '' }); }
  for (const id of Object.keys(sv.mines)) if (!MINE[id]) delete sv.mines[id];
  if (!sv.mines[sv.active]) sv.active = Object.keys(sv.mines)[0] || 'charbon';
  if (!sv.mines.charbon && !Object.keys(sv.mines).length) sv.mines.charbon = newMineState('charbon');
  for (const m of Object.values(sv.mines)) { m.dep ||= []; while (m.dep.length < m.shafts.length) m.dep.push(0); m.work = {}; m.boost ||= {}; m.surf ||= 0; }
  sv.chests ||= {}; for (const k of CHEST_KEYS) sv.chests[k] ||= 0; sv.items ||= {}; sv.stats ||= {}; sv.hats ||= ['jaune']; sv.orders ||= [];
  return sv;
}
const speedMul = (sv, now) => (sv.speed > now ? 2 : 1) * (sv.rush > now ? 3 : 1) * (sv.frenzy > now ? 5 : 1);
function simMine(sv, m, dt, now, offline, blockI = -1) {
  const D = MINE[m.id], M = D.M * prestigeMul(m.prestige) * speedMul(sv, now);
  const active = k => m.mgr[k] || (!offline && m.work[k] > now);
  const boost = k => (m.boost[k]?.until > now ? MGR_R[m.mgr[k]?.r ?? 0].boost : 1);
  const sMul = sMulOf(sv), eMul = eMulOf(sv), wMul = wMulOf(sv);
  m.shafts.forEach((l, i) => { const k = 's' + i; if (active(k)) m.dep[i] += shaftProd(i, l, M) * sMul * mgrBonus(m.mgr[k]) * boost(k) * dt * (i === blockI ? 0.5 : 1); });
  if (active('elev')) { let cap = carryRate(m.elev, M) * eMul * mgrBonus(m.mgr.elev) * boost('elev') * dt; for (let i = 0; i < m.dep.length && cap > 0; i++) { const t = Math.min(cap, m.dep[i]); m.dep[i] -= t; cap -= t; m.surf += t; } }
  let gained = 0;
  if (active('ware')) { const t = Math.min(m.surf, carryRate(m.ware, M) * wMul * mgrBonus(m.mgr.ware) * boost('ware') * dt); m.surf -= t; gained = t * incomeMul(sv); }
  m.earned += gained; sv.cash += gained; sv.total += gained;
  return gained;
}
function incomeOf(sv, m, now) {
  const D = MINE[m.id], M = D.M * prestigeMul(m.prestige) * speedMul(sv, now);
  const prod = m.shafts.reduce((a, l, i) => a + shaftProd(i, l, M) * sMulOf(sv) * mgrBonus(m.mgr['s' + i]), 0);
  const elev = carryRate(m.elev, M) * eMulOf(sv) * mgrBonus(m.mgr.elev), ware = carryRate(m.ware, M) * wMulOf(sv) * mgrBonus(m.mgr.ware);
  return { prod, elev, ware, inc: Math.min(prod, elev, ware) * incomeMul(sv) };
}
const totalInc = (sv, now) => Object.values(sv.mines).reduce((a, mm) => a + incomeOf(sv, mm, now).inc, 0);
// revenu « réel » hors ligne : seuls les postes avec manager comptent
function managedInc(sv, now) { let t = 0; for (const m of Object.values(sv.mines)) { const has = k => !!m.mgr[k]; if (!has('elev') || !has('ware')) continue; const r = incomeOf(sv, m, now); const prod = m.shafts.reduce((a, l, i) => a + (has('s' + i) ? shaftProd(i, l, MINE[m.id].M * prestigeMul(m.prestige)) * sMulOf(sv) * mgrBonus(m.mgr['s' + i]) : 0), 0); t += Math.min(prod, r.elev, r.ware) * incomeMul(sv); } return t; }
const warpGain = (sv, now, h) => Math.max(totalInc(sv, now) * 0.5, managedInc(sv, now)) * 3600 * h * (1 + 0.25 * rl(sv, 'warp'));

const sumMines = (sv, f) => Object.values(sv.mines).reduce((a, m) => a + f(m), 0);
const ACH = [
  { id: 'cash1k', name: 'Premier pécule', desc: 'Gagner 1 000 💰', test: sv => sv.total >= 1e3, gems: 5 }, { id: 'cash1m', name: 'Millionnaire', desc: 'Gagner 1 M 💰', test: sv => sv.total >= 1e6, gems: 15 },
  { id: 'cash1b', name: 'Milliardaire', desc: 'Gagner 1 B 💰', test: sv => sv.total >= 1e9, gems: 30 }, { id: 'cash1t', name: 'Magnat des profondeurs', desc: 'Gagner 1 T 💰', test: sv => sv.total >= 1e12, gems: 60 },
  { id: 'cash1q', name: 'Seigneur des abysses', desc: 'Gagner 1 ab 💰', test: sv => sv.total >= 1e18, gems: 150 }, { id: 'cash1x', name: 'Empereur cosmique', desc: 'Gagner 1 ae 💰', test: sv => sv.total >= 1e30, gems: 300 },
  { id: 'mine2', name: 'Prospecteur', desc: 'Posséder 2 mines', test: sv => Object.keys(sv.mines).length >= 2, gems: 15 }, { id: 'mine5', name: 'Empire minier', desc: 'Posséder 5 mines', test: sv => Object.keys(sv.mines).length >= 5, gems: 60 },
  { id: 'mine9', name: 'Maître de la montagne', desc: 'Posséder 9 mines', test: sv => Object.keys(sv.mines).length >= 9, gems: 150 }, { id: 'mine12', name: 'Roi des cristaux', desc: 'Posséder 12 mines', test: sv => Object.keys(sv.mines).length >= 12, gems: 250 },
  { id: 'mine16', name: 'Conquérant des étoiles', desc: 'Posséder 16 mines', test: sv => Object.keys(sv.mines).length >= 16, gems: 500 },
  { id: 'mine20', name: 'Seigneur des océans', desc: 'Posséder 20 mines', test: sv => Object.keys(sv.mines).length >= 20, gems: 800 },
  { id: 'mine24', name: 'Empereur céleste', desc: 'Posséder 24 mines', test: sv => Object.keys(sv.mines).length >= 24, gems: 1500 },
  { id: 'mine28', name: 'Seigneur des Enfers', desc: 'Posséder 28 mines', test: sv => Object.keys(sv.mines).length >= 28, gems: 2500 },
  { id: 'mine32', name: 'Maître du Néant', desc: 'Posséder les 32 mines', test: sv => Object.keys(sv.mines).length >= MINES.length, gems: 5000 },
  { id: 'shaft5', name: 'Puits profond', desc: '5 puits dans une mine', test: sv => Object.values(sv.mines).some(m => m.shafts.length >= 5), gems: 10 }, { id: 'shaft15', name: 'Jusqu’au noyau', desc: '15 puits dans une mine', test: sv => Object.values(sv.mines).some(m => m.shafts.length >= 15), gems: 80 },
  { id: 'shaft20', name: 'Au centre de la Terre', desc: '20 puits dans une mine', test: sv => Object.values(sv.mines).some(m => m.shafts.length >= 20), gems: 150 },
  { id: 'lvl100', name: 'Centurion', desc: 'Un puits niveau 100', test: sv => Object.values(sv.mines).some(m => m.shafts.some(l => l >= 100)), gems: 25 }, { id: 'lvl200', name: 'Bicentenaire', desc: 'Un puits niveau 200', test: sv => Object.values(sv.mines).some(m => m.shafts.some(l => l >= 200)), gems: 50 },
  { id: 'lvl400', name: 'Foreur infatigable', desc: 'Un puits niveau 400', test: sv => Object.values(sv.mines).some(m => m.shafts.some(l => l >= 400)), gems: 120 },
  { id: 'prest1', name: 'Renaissance', desc: 'Premier prestige', test: sv => Object.values(sv.mines).some(m => m.prestige >= 1), gems: 20 }, { id: 'prest10', name: 'Phénix minier', desc: '10 prestiges au total', test: sv => sumMines(sv, m => m.prestige) >= 10, gems: 80 },
  { id: 'prest30', name: 'Éternel retour', desc: '30 prestiges au total', test: sv => sumMines(sv, m => m.prestige) >= 30, gems: 200 },
  { id: 'legend', name: 'Recruteur de légende', desc: 'Un manager Légendaire', test: sv => Object.values(sv.mines).some(m => Object.values(m.mgr).some(g => g?.r >= 3)), gems: 40 },
  { id: 'mythic', name: 'Mythe vivant', desc: 'Un manager Mythique', test: sv => Object.values(sv.mines).some(m => Object.values(m.mgr).some(g => g?.r >= 4)), gems: 120 },
  { id: 'relic6', name: 'Archéologue', desc: '6 reliques différentes', test: sv => Object.keys(sv.relics).length >= 6, gems: 30 }, { id: 'relic16', name: 'Gardien des reliques', desc: '16 reliques différentes', test: sv => Object.keys(sv.relics).length >= 16, gems: 200 }, { id: 'relic20', name: 'Musée vivant', desc: '20 reliques différentes', test: sv => Object.keys(sv.relics).length >= 20, gems: 400 },
  { id: 'relicAll', name: 'Gardien de toutes les légendes', desc: 'Toutes les reliques', test: sv => Object.keys(sv.relics).length >= Object.keys(RELICS).length, gems: 1000 },
  { id: 'relicMax', name: 'Collection parfaite', desc: 'Toutes les reliques au niveau 5', test: sv => Object.keys(RELICS).every(k => sv.relics[k] >= 5), gems: 3000 },
  { id: 'lab20', name: 'Savant fou', desc: '20 recherches', test: sv => Object.values(sv.lab).reduce((a, b) => a + b, 0) >= 20, gems: 40 }, { id: 'lab60', name: 'Prix Nobel', desc: '60 recherches', test: sv => Object.values(sv.lab).reduce((a, b) => a + b, 0) >= 60, gems: 150 },
  { id: 'lab150', name: 'Génie universel', desc: '150 recherches', test: sv => Object.values(sv.lab).reduce((a, b) => a + b, 0) >= 150, gems: 600 },
  { id: 'crea10', name: 'Chasseur de monstres', desc: 'Vaincre 10 créatures', test: sv => (sv.stats.crea || 0) >= 10, gems: 20 }, { id: 'crea100', name: 'Tueur de dragons', desc: 'Vaincre 100 créatures', test: sv => (sv.stats.crea || 0) >= 100, gems: 100 },
  { id: 'crea500', name: 'Fléau des profondeurs', desc: 'Vaincre 500 créatures', test: sv => (sv.stats.crea || 0) >= 500, gems: 400 },
  { id: 'liche', name: 'Briseur de liche', desc: 'Vaincre une Liche ancestrale', test: sv => (sv.stats.liche || 0) >= 1, gems: 150 },
  { id: 'order10', name: 'Fournisseur officiel', desc: 'Livrer 10 commandes', test: sv => (sv.stats.orders || 0) >= 10, gems: 25 }, { id: 'order50', name: 'Négociant du royaume', desc: 'Livrer 50 commandes', test: sv => (sv.stats.orders || 0) >= 50, gems: 100 },
  { id: 'chest20', name: 'Chasseur de trésors', desc: 'Ouvrir 20 coffres', test: sv => (sv.stats.chests || 0) >= 20, gems: 40 },
  { id: 'chest100', name: 'Pilleur de légende', desc: 'Ouvrir 100 coffres', test: sv => (sv.stats.chests || 0) >= 100, gems: 200 },
  { id: 'chestM', name: 'Le mythe', desc: 'Ouvrir un coffre mythique', test: sv => (sv.stats.chestM || 0) >= 1, gems: 100 },
  { id: 'hats5', name: 'Fashion mineur', desc: 'Posséder 5 casques', test: sv => sv.hats.length >= 5, gems: 30 }, { id: 'hats18', name: 'Collectionneur de couvre-chefs', desc: 'Posséder 18 casques', test: sv => sv.hats.length >= 18, gems: 250 },
  { id: 'hatsAll', name: 'Défilé de mode', desc: 'Posséder tous les casques', test: sv => sv.hats.length >= Object.keys(HATS).length, gems: 600 },
  { id: 'streak7', name: 'Fidèle au poste', desc: 'Bonus du jour 7 jours de suite', test: sv => sv.streak >= 7, gems: 50 },
  { id: 'taps1k', name: 'Bras de fer', desc: '1 000 coups de pioche', test: sv => sv.clicks >= 1000, gems: 20 },
  { id: 'taps20k', name: 'Pioche d’acier', desc: '20 000 coups de pioche', test: sv => sv.clicks >= 20000, gems: 120 },
  { id: 'streak30', name: 'Mineur de toujours', desc: 'Bonus du jour 30 jours de suite', test: sv => sv.streak >= 30, gems: 300 },
  { id: 'cash1z', name: 'Au-delà de l’infini', desc: 'Gagner 1e60 💰', test: sv => sv.total >= 1e60, gems: 2000 },
];

// ---------------- Commandes ----------------
const ORDER_KINDS = ['earn', 'earn', 'levels', 'taps', 'crea'];
function newOrder(sv, now) {
  const owned = Object.keys(sv.mines), mine = U.pick(owned), kind = U.pick(ORDER_KINDS), mm = sv.mines[mine];
  let need;
  if (kind === 'earn') need = Math.max(200, incomeOf(sv, mm, now).inc / speedMul(sv, now) * U.randInt(4, 15) * 60);
  else if (kind === 'levels') need = U.randInt(15, 50); else if (kind === 'taps') need = U.randInt(60, 200); else need = U.randInt(1, 3);
  const mult = (1 + 0.2 * rl(sv, 'order')) * (1 + 0.1 * rel(sv, 'boussole')) * (1 + 0.12 * rel(sv, 'corne'));
  const cc = 1 + 0.08 * rl(sv, 'chest');
  return { kind, mine: kind === 'taps' || kind === 'crea' ? null : mine, need, prog: 0, until: now + U.randInt(30, 90) * 60e3,
    rw: { gems: Math.round(U.randInt(3, 10) * mult), nug: Math.round(U.randInt(1, 5) * mult), chest: U.chance(0.12 * cc) ? 's' : U.chance(0.35 * cc) ? 'b' : null } };
}
function refreshOrders(sv, now) {
  while (sv.orders.length < 3) sv.orders.push({ wait: now });
  sv.orders = sv.orders.map(o => o.wait != null ? (o.wait <= now ? newOrder(sv, now) : o) : (!o.done && now > o.until ? { wait: now + 10 * 60e3 } : o));
}
function orderProg(sv, kind, n, mine) { for (const o of sv.orders) if (o.kind === kind && !o.done && o.wait == null && (!o.mine || o.mine === mine)) { o.prog = Math.min(o.need, o.prog + n); if (o.prog >= o.need) o.done = true; } }

// ---------------- Classement de tout le site ----------------
function publish(u, ctx) {
  if (u.guest || !ctx?.shared) return; const uid = ctx.uid?.(u.id); if (!uid) return;
  const B = ctx.shared('board'); B[uid] = { name: u.name, total: u.sv.total, mines: Object.keys(u.sv.mines).length, at: Date.now() };
  const ks = Object.keys(B); if (ks.length > 300) delete B[ks.sort((a, b) => B[a].total - B[b].total)[0]]; ctx.saveShared('board');
  const W = weekStore(ctx); if (W && u.sv.wk === W.wk && u.sv.wp > 0) { W.list[uid] = { name: u.name, p: u.sv.wp }; ctx.saveShared('week'); }
}

module.exports = {
  id: 'mine',
  name: 'Mine d’Or',
  description: 'Jeu incrémental animé : 32 mines, managers, créatures, coffres, expéditions, reliques et tournoi de la semaine. Gains hors ligne !',
  category: 'Stratégie', icon: '⛏️', color: '#ca8a04', order: 3, joinInProgress: true, broadcastOnAction: true,
  tags: ['💤 Idle', '💾 Sauvegardé'],
  rules: `<ul><li>Les <b>mineurs</b> remplissent la réserve de leur puits, l’<b>ascenseur</b> remonte le minerai, l’<b>entrepôt</b> le vend 💰. Le poste le plus lent limite le revenu : équilibrez !</li>
    <li>Sans manager, un poste ne travaille que 12 s après un clic sur ▶. Les <b>managers</b> (commun → mythique) automatisent tout, même hors ligne, donnent un bonus et un <b>boost</b> (×2 à ×10).</li>
    <li>Tous les 25 niveaux, la production double. <b>32 mines</b> dans 10 régions, <b>prestige</b> pour un bonus permanent et des pépites 🔶.</li>
    <li>Cliquez sur la roche pour miner, sur les <b>filons d’or</b> qui brillent et sur les <b>créatures</b> qui bloquent vos puits !</li>
    <li>Laboratoire (23 recherches), 8 expéditions, 28 reliques, 5 sortes de coffres, 10 créatures, commandes, distorsions temporelles, casques, bonus quotidien en série et <b>tournoi de la semaine</b>.</li></ul>`,
  settings: [],
  minPlayers: 1, maxPlayers: 12, tickRate: 2,
  _t: { shaftProd, carryRate, simMine, newSave, incomeOf, MINES, migrate, openChest, weekKey },

  create(players, ctx) { const s = { users: {}, pubT: 5, wkCache: null, wkT: 0 }; for (const p of players) this.onJoin(s, p, ctx); return s; },
  onJoin(s, p, ctx) {
    const now = ctx?.now ? ctx.now() : Date.now();
    const sv = migrate(ctx?.load?.(p.id), now); refreshMissions(sv); refreshOrders(sv, now);
    const away = Math.min(offlineMax(sv), Math.max(0, (now - (sv.at || now)) / 1000));
    let off = 0;
    if (away > 30) { const steps = 80, dt = away / steps; for (let k = 0; k < steps; k++) for (const m of Object.values(sv.mines)) off += simMine(sv, m, dt, now, true);
      const bonus = off * 0.15 * rel(sv, 'perlenoire'); sv.cash += bonus; sv.total += bonus; off += bonus; }
    sv.at = now;
    s.users[p.id] = { id: p.id, name: p.name, color: p.color, guest: !!ctx?.isGuest?.(p.id), sv, offline: away > 30 ? { secs: Math.round(away), cash: off, max: offlineMax(sv) } : null,
      saveT: 0, filon: null, nextFilon: now + U.rand(45, 120) * 1000, crea: null, nextCrea: now + U.rand(60, 150) * 1000, autoAcc: 0, tapTok: 20, hitTok: 20, uidCache: ctx?.isGuest?.(p.id) ? null : (ctx?.uid?.(p.id) ?? null) };
  },
  onLeave(s, id, ctx) { const u = s.users[id]; if (u) publish(u, ctx); delete s.users[id]; },
  persist(s, id) { const u = s.users[id]; if (!u || u.guest) return null; u.sv.at = Date.now(); return u.sv; },
  records(s) { return Object.values(s.users).filter(u => !u.guest && u.sv.total > 0).map(u => ({ id: u.id, key: 'mine:total', value: Math.floor(u.sv.total) })); },
  results() { return null; },

  tick(s, dt, ctx) {
    const now = Date.now();
    for (const u of Object.values(s.users)) {
      const sv = u.sv;
      u.tapTok = Math.min(25, u.tapTok + dt * 15); u.hitTok = Math.min(25, u.hitTok + dt * 15);
      for (const m of Object.values(sv.mines)) { const g = simMine(sv, m, dt, now, false, u.crea && u.crea.mine === m.id ? u.crea.i : -1); if (g > 0) orderProg(sv, 'earn', g, m.id); }
      sv.at = now; bump(sv, 'online', dt);
      if (rl(sv, 'autoboost')) for (const mm of rl(sv, 'autoboost') >= 2 ? Object.values(sv.mines) : [sv.mines[sv.active]]) for (const k of Object.keys(mm.mgr)) if (!(mm.boost[k]?.cd > now)) mm.boost[k] = { until: now + boostTime(sv) * 1000, cd: now + BOOST_CD * 1000 };
      // foreuse automatique
      if (rl(sv, 'auto')) { u.autoAcc += dt * rl(sv, 'auto'); while (u.autoAcc >= 1) { u.autoAcc--; const g = Math.max(1, incomeOf(sv, sv.mines[sv.active], now).inc * 0.25 * Math.pow(2, rl(sv, 'tap'))); sv.cash += g; sv.total += g; } }
      // filons d'or (dans un puits de la mine active) et chariot de la ruée (en surface)
      const am = sv.mines[sv.active];
      if (!u.filon && now > u.nextFilon) { u.filon = { mine: sv.active, i: U.randInt(0, am.shafts.length - 1), until: now + 25000, rush: Math.random() < 0.15, y: Math.random() }; ctx.emit({ type: 'filon' }, u.id); }
      if (u.filon && now > u.filon.until) { u.filon = null; u.nextFilon = now + U.rand(100, 240) * 1000 / (1 + 0.25 * rl(sv, 'filon')); }
      // créatures
      if (!u.crea && now > u.nextCrea) {
        const tot = Object.values(CREA).reduce((a, c) => a + c.w, 0); let x = Math.random() * tot, kind = 'chauve';
        for (const [k, c] of Object.entries(CREA)) { if (x < c.w) { kind = k; break; } x -= c.w; }
        const hp = Math.round(CREA[kind].hp * (1 + 0.15 * (Object.keys(sv.mines).length - 1)));
        u.crea = { kind, mine: sv.active, i: U.randInt(0, am.shafts.length - 1), hp, max: hp, until: now + 60000 }; ctx.emit({ type: 'crea', name: CREA[kind].name }, u.id);
      }
      if (u.crea && now > u.crea.until) { ctx.emit({ type: 'creaGone', name: CREA[u.crea.kind].name }, u.id); u.crea = null; u.nextCrea = now + U.rand(150, 300) * 1000; }
      // expéditions terminées
      for (const e of sv.exps) if (!e.done && now >= e.until) { e.done = true; ctx.emit({ type: 'expDone', name: EXPED.find(x => x.id === e.id)?.name }, u.id); }
      for (const a of ACH) if (!sv.ach[a.id] && a.test(sv)) { sv.ach[a.id] = 1; sv.gems += a.gems; ctx.emit({ type: 'ach', name: a.name, gems: a.gems }, u.id); }
      if ((u.ordT = (u.ordT || 0) + dt) > 5) { u.ordT = 0; refreshOrders(sv, now); refreshMissions(sv); }
      if ((u.saveT += dt) > 20 && !u.guest) { u.saveT = 0; ctx.save?.(u.id, sv); }
    }
    if ((s.pubT -= dt) <= 0) { s.pubT = 60; for (const u of Object.values(s.users)) publish(u, ctx); s.wkT = 0; }
    if ((s.wkT -= dt) <= 0) {
      s.wkT = 15; const W = weekStore(ctx), P = ctx?.shared?.('weekPrev');
      s.wkCache = W ? { wk: W.wk, top: Object.entries(W.list).sort((a, b) => b[1].p - a[1].p).slice(0, 15).map(([uid, x]) => ({ uid: +uid, name: x.name, p: x.p })), all: Object.entries(W.list).map(([uid, x]) => [+uid, x.p]),
        prev: P?.wk ? { wk: P.wk, top: (P.rank || []).slice(0, 5), ranks: Object.fromEntries((P.rank || []).map((r, i) => [r.uid, i])) } : null } : null;
    }
  },

  onAction(s, id, a, ctx) {
    const u = s.users[id]; if (!u) return;
    const sv = u.sv, now = Date.now(), m = sv.mines[a.mine || sv.active], D = m && MINE[m.id];
    const M = D ? D.M : 1, cm = costMul(sv), n = a.n === 'max' ? 'max' : Math.max(1, Math.min(1000, +a.n || 1));
    const buy = (fn, l) => { const f2 = x => fn(x) * cm; const r = n === 'max' ? maxBuy(f2, l, sv.cash) : { n, c: sumCost(f2, l, n) }; if (!r.n || r.c > sv.cash) return 0; sv.cash -= r.c; bump(sv, 'ups', r.n); orderProg(sv, 'levels', r.n, m.id); wp(sv, r.n); return r.n; };
    const giveChest = k => { sv.chests[k] = (sv.chests[k] || 0) + 1; };
    switch (a.type) {
      case 'select': if (sv.mines[a.mine]) sv.active = a.mine; return;
      case 'work': { if (!m) return; const k = String(a.k); if (k !== 'elev' && k !== 'ware' && !(m.shafts[+k.slice(1)] >= 0)) return; if (!m.mgr[k]) m.work[k] = now + WORK_TIME * 1000; return; }
      case 'workAll': { if (!m) return; for (const k of ['elev', 'ware', ...m.shafts.map((_, i) => 's' + i)]) if (!m.mgr[k]) m.work[k] = now + WORK_TIME * 1000; return; }
      case 'upShaft': { const i = +a.i; if (!m || m.shafts[i] == null) return; const k = buy(l => shaftCost(i, l, M), m.shafts[i]); if (!k) return { error: 'Pas assez d’argent' }; const before = m.shafts[i]; m.shafts[i] += k; ctx.emit({ type: 'up', k: 's' + i, n: k, tier: Math.floor(m.shafts[i] / 25) > Math.floor(before / 25) }, id); return; }
      case 'upElev': case 'upWare': { if (!m) return; const key = a.type === 'upElev' ? 'elev' : 'ware'; const k = buy(l => carryCost(l, M), m[key]); if (!k) return { error: 'Pas assez d’argent' }; const before = m[key]; m[key] += k; ctx.emit({ type: 'up', k: key, n: k, tier: Math.floor(m[key] / 25) > Math.floor(before / 25) }, id); return; }
      case 'newShaft': { if (!m || m.shafts.length >= MAX_SHAFTS) return; const c = shaftUnlock(m.shafts.length, M) * cm; if (sv.cash < c) return { error: 'Pas assez d’argent' }; sv.cash -= c; m.shafts.push(1); m.dep.push(0); bump(sv, 'shaft'); wp(sv, 10); ctx.emit({ type: 'newShaft', i: m.shafts.length - 1 }, id); return; }
      case 'hire': {
        if (!m) return; const k = String(a.k); if (m.mgr[k]) return; if (k !== 'elev' && k !== 'ware' && m.shafts[+k.slice(1)] == null) return;
        const c = mgrCost(k, M); if (sv.cash < c) return { error: 'Pas assez d’argent' }; sv.cash -= c; m.mgr[k] = rollMgr(0, rl(sv, 'mgrluck')); bump(sv, 'hire'); wp(sv, 5);
        ctx.emit({ type: 'hired', k, r: m.mgr[k].r, name: m.mgr[k].name }, id); return;
      }
      case 'reroll': { // nouveau manager (au moins rare) contre des gemmes
        if (!m?.mgr[a.k]) return; if (sv.gems < 15) return { error: 'Il faut 15 💎' }; sv.gems -= 15; const old = m.mgr[a.k].r; m.mgr[a.k] = rollMgr(1, rl(sv, 'mgrluck')); if (m.mgr[a.k].r < old) m.mgr[a.k].r = old;
        ctx.emit({ type: 'hired', k: a.k, r: m.mgr[a.k].r, name: m.mgr[a.k].name }, id); return;
      }
      case 'promote': {
        if (!m?.mgr[a.k]) return; if (!(sv.items.scroll > 0)) return { error: 'Il faut un parchemin de promotion 📜' }; const g = m.mgr[a.k]; if (g.r >= MGR_R.length - 1) return { error: 'Déjà au maximum' };
        sv.items.scroll--; g.r++; bump(sv, 'item'); ctx.emit({ type: 'hired', k: a.k, r: g.r, name: g.name, promo: true }, id); return;
      }
      case 'contract': {
        if (!m?.mgr[a.k]) return; if (!(sv.items.contract > 0)) return { error: 'Il faut un contrat de légende 📃' }; const g = m.mgr[a.k]; if (g.r >= MGR_R.length - 1) return { error: 'Déjà au maximum' };
        sv.items.contract--; g.r = Math.max(3, g.r + 1); bump(sv, 'item'); ctx.emit({ type: 'hired', k: a.k, r: g.r, name: g.name, promo: true }, id); return;
      }
      case 'boost': { if (!m || !m.mgr[a.k]) return; const b = m.boost[a.k]; if (b && b.cd > now) return { error: `Boost disponible dans ${Math.ceil((b.cd - now) / 1000)} s` }; m.boost[a.k] = { until: now + boostTime(sv) * 1000, cd: now + BOOST_CD * 1000 }; bump(sv, 'boost'); wp(sv, 2); ctx.emit({ type: 'boosted', k: a.k }, id); return; }
      case 'boostAll': { if (!m) return; let k2 = 0; for (const k of Object.keys(m.mgr)) { const b = m.boost[k]; if (b && b.cd > now) continue; m.boost[k] = { until: now + boostTime(sv) * 1000, cd: now + BOOST_CD * 1000 }; k2++; } bump(sv, 'boost', k2); wp(sv, 2 * k2); if (k2) ctx.emit({ type: 'boosted', k: 'all' }, id); return; }
      case 'unlockMine': { const d = MINE[a.mine]; if (!d || sv.mines[d.id]) return; if (d.idx > 0 && !sv.mines[MINES[d.idx - 1].id]) return { error: 'Débloquez d’abord la mine précédente' }; if (sv.cash < d.unlock) return { error: 'Pas assez d’argent' }; sv.cash -= d.unlock; sv.mines[d.id] = newMineState(d.id); sv.active = d.id; wp(sv, 100); ctx.emit({ type: 'newMine', name: d.name }, id); return; }
      case 'prestige': {
        if (!m) return; const need = prestigeNeed(D, m.prestige); if (m.earned < need) return { error: 'Pas encore assez de gains dans cette mine' };
        const g = 10 + 5 * m.prestige, nug = prestigeNug(sv, D, m.prestige);
        Object.assign(m, newMineState(m.id), { prestige: m.prestige + 1 }); sv.gems += g; sv.nug += nug; wp(sv, 60); bump(sv, 'prestige'); if (m.prestige % 3 === 0) giveChest('s');
        ctx.emit({ type: 'prestige', n: m.prestige, gems: g, nug, chest: m.prestige % 3 === 0 }, id); return;
      }
      case 'tap': {
        if (!m) return; if (u.tapTok < 1) return; u.tapTok--;
        const crit = Math.random() < 0.04 * rl(sv, 'crit'), g = Math.max(1, incomeOf(sv, m, now).inc * 0.25 * Math.pow(2, rl(sv, 'tap'))) * (crit ? 10 + 5 * rl(sv, 'critx') : 1); sv.cash += g; sv.total += g; m.earned += g; sv.clicks++; bump(sv, 'taps'); orderProg(sv, 'taps', 1);
        if (crit) ctx.emit({ type: 'tapCrit', cash: g }, id);
        if (sv.clicks % 20 === 0) wp(sv, 1);
        if (Math.random() < 0.004 * (1 + rl(sv, 'gemluck'))) { sv.gems += 1; ctx.emit({ type: 'tapGem' }, id); }
        return;
      }
      case 'filon': {
        const f = u.filon; if (!f) return; u.filon = null; u.nextFilon = now + U.rand(100, 240) * 1000 / (1 + 0.25 * rl(sv, 'filon'));
        bump(sv, 'filon'); wp(sv, 10); sv.stats.filons = (sv.stats.filons || 0) + 1;
        if (f.rush) { sv.rush = now + 60e3; ctx.emit({ type: 'rush' }, id); return; }
        const g = totalInc(sv, now) * 60 * (1 + 0.3 * rl(sv, 'filon')), nug = (Math.random() < 0.35 ? 1 : 0) + rel(sv, 'aimant');
        sv.cash += g; sv.total += g; sv.nug += nug; ctx.emit({ type: 'filonGot', cash: g, nug }, id); return;
      }
      case 'hit': {
        const c = u.crea; if (!c || u.hitTok < 1) return; u.hitTok--; c.hp -= dmgOf(sv);
        if (c.hp > 0) return;
        const C = CREA[c.kind], luck = 1 + 0.08 * rl(sv, 'chest'); u.crea = null; u.nextCrea = now + U.rand(150, 300) * 1000;
        const cl = creaLoot(sv), gems = Math.round(U.randInt(...C.gems) * cl), nug = Math.round(U.randInt(...C.nug) * cl), cash = totalInc(sv, now) * U.randInt(30, 90) * cl;
        sv.gems += gems; sv.nug += nug; sv.cash += cash; sv.total += cash; let chest = C.chest; if (!chest && U.chance(0.15 * luck)) chest = 'b'; if (chest) giveChest(chest);
        sv.stats.crea = (sv.stats.crea || 0) + 1; if (c.kind === 'liche') sv.stats.liche = (sv.stats.liche || 0) + 1; bump(sv, 'crea'); orderProg(sv, 'crea', 1); wp(sv, 20);
        ctx.emit({ type: 'creaDead', name: C.name, gems, nug, cash, chest }, id); return;
      }
      // laboratoire
      case 'research': { const R = RESEARCH[a.k]; if (!R) return; const l = rl(sv, a.k); if (l >= R.max) return { error: 'Niveau maximum' }; const c = R.cost(l); if (sv.nug < c) return { error: `Il faut ${c} 🔶` }; sv.nug -= c; sv.lab[a.k] = l + 1; wp(sv, 15); bump(sv, 'research'); ctx.emit({ type: 'researched', name: R.name }, id); return; }
      // expéditions
      case 'expedition': {
        const E = EXPED.find(x => x.id === a.e); if (!E) return;
        if (sv.exps.filter(e => !e.claimed).length >= 1 + rl(sv, 'slots')) return { error: 'Toutes vos équipes sont parties' };
        const secs = E.secs * expTime(sv);
        const needMines = EXPED.indexOf(E) + 1; if (Object.keys(sv.mines).length < needMines) return { error: `Il faut ${needMines} mine(s) pour cette expédition` };
        sv.exps.push({ id: E.id, start: now + Math.random(), until: now + secs * 1000, done: false, claimed: false }); bump(sv, 'exped'); wp(sv, 15); ctx.emit({ type: 'expStart' }, id); return;
      }
      case 'expClaim': {
        const e = sv.exps.find(x => x.done && !x.claimed && x.start === a.start); if (!e) return; e.claimed = true; sv.exps = sv.exps.filter(x => !x.claimed);
        const E = EXPED.find(x => x.id === e.id), luck = (1 + 0.12 * rl(sv, 'luck')) * (1 + 0.1 * rel(sv, 'trefle'));
        const nug = Math.round(U.randInt(...E.nug) * luck), gems = Math.round(U.randInt(...E.gems) * luck); sv.nug += nug; sv.gems += gems;
        let relic = null; if (Math.random() < E.relic * Math.min(2, luck)) relic = giveRelic(sv);
        let chest = null; if (Math.random() < E.chest * (1 + 0.08 * rl(sv, 'chest'))) { chest = EXP_CHEST[E.id] || 'b'; giveChest(chest); }
        ctx.emit({ type: 'expLoot', nug, gems, relic, chest }, id); return;
      }
      case 'expRush': { const e = sv.exps.find(x => !x.done && x.start === a.start); if (!e) return; const g = Math.max(1, Math.ceil((e.until - now) / 600000)); if (sv.gems < g) return { error: `Il faut ${g} 💎` }; sv.gems -= g; e.until = now; return; }
      // coffres, objets, casques
      case 'buyChest': { const C = CHESTS[a.k]; if (!C) return; if (sv.gems < C.cost) return { error: `Il faut ${C.cost} 💎` }; sv.gems -= C.cost; giveChest(a.k); return; }
      case 'openChest': { if (!CHESTS[a.k] || !(sv.chests[a.k] > 0)) return; sv.chests[a.k]--; const loot = openChest(sv, a.k); if (a.k === 'm') sv.stats.chestM = (sv.stats.chestM || 0) + 1; bump(sv, 'chest'); wp(sv, 10); ctx.emit({ type: 'chestLoot', k: a.k, name: CHESTS[a.k].name, loot }, id); return; }
      case 'useItem': {
        const k = a.k; if (!(sv.items[k] > 0)) return;
        if (k === 'frenzy') { sv.items.frenzy--; sv.frenzy = Math.max(now, sv.frenzy || 0) + 300e3; bump(sv, 'item'); ctx.emit({ type: 'boosted', k: 'frenzy' }, id); return; }
        if (WARP_H[k]) { const g = warpGain(sv, now, WARP_H[k]); sv.items[k]--; bump(sv, 'item'); sv.cash += g; sv.total += g; for (const mm of Object.values(sv.mines)) mm.earned += g * (incomeOf(sv, mm, now).inc / Math.max(1e-9, totalInc(sv, now))); ctx.emit({ type: 'warp', cash: g }, id); return; }
        if (k === 'dyn') { if (!m) return; const i = m.shafts.length - 1; sv.items.dyn--; bump(sv, 'item'); m.shafts[i] += 10; ctx.emit({ type: 'dyn', i }, id); return; }
        return;
      }
      case 'buyHat': { const H = HATS[a.k]; if (!H || sv.hats.includes(a.k)) return; if (sv.gems < H.cost) return { error: `Il faut ${H.cost} 💎` }; sv.gems -= H.cost; sv.hats.push(a.k); sv.hat = a.k; ctx.emit({ type: 'hat', name: H.name }, id); return; }
      case 'wearHat': if (sv.hats.includes(a.k)) sv.hat = a.k; return;
      // commandes
      case 'claimOrder': {
        const o = sv.orders[+a.i]; if (!o || !o.done) return; sv.orders[+a.i] = { wait: now + 12 * 60e3 };
        sv.gems += o.rw.gems; sv.nug += o.rw.nug; if (o.rw.chest) giveChest(o.rw.chest); sv.stats.orders = (sv.stats.orders || 0) + 1; bump(sv, 'order'); wp(sv, 25);
        ctx.emit({ type: 'order', rw: o.rw }, id); return;
      }
      case 'skipOrder': { const o = sv.orders[+a.i]; if (!o || o.wait != null || o.done) return; if (sv.gems < 3) return { error: 'Il faut 3 💎' }; sv.gems -= 3; sv.orders[+a.i] = newOrder(sv, now); return; }
      // missions et boutique
      case 'claimMission': { refreshMissions(sv); const q = sv.missions.find(x => x.k === a.k && x.done && !x.claimed); if (!q) return; q.claimed = true; sv.gems += q.rw.gems || 0; sv.nug += q.rw.nug || 0; wp(sv, 15); ctx.emit({ type: 'mission', txt: q.txt }, id); return; }
      case 'gemSpeed': { if (sv.gems < 20) return { error: 'Il faut 20 💎' }; sv.gems -= 20; sv.speed = Math.max(now, sv.speed) + 3600e3; ctx.emit({ type: 'boosted', k: 'speed' }, id); return; }
      case 'gemNug': { if (sv.gems < 25) return { error: 'Il faut 25 💎' }; sv.gems -= 25; sv.nug += 5; return; }
      case 'gemScroll': { if (sv.gems < 60) return { error: 'Il faut 60 💎' }; sv.gems -= 60; sv.items.scroll = (sv.items.scroll || 0) + 1; return; }
      case 'gemWarp': { if (sv.gems < 30) return { error: 'Il faut 30 💎' }; sv.gems -= 30; sv.items.warp1 = (sv.items.warp1 || 0) + 1; return; }
      case 'daily': {
        if (sv.lastDaily === today()) return { error: 'Déjà récupéré aujourd’hui' };
        sv.streak = sv.lastDaily === yesterday() ? sv.streak + 1 : 1; sv.lastDaily = today();
        const R = STREAK[(sv.streak - 1) % 7]; sv.gems += R.gems || 0; sv.nug += R.nug || 0; if (R.chest) giveChest(R.chest);
        ctx.emit({ type: 'daily', day: sv.streak, rw: R }, id); return;
      }
      case 'weekClaim': {
        const P = ctx.shared?.('weekPrev'), uid = ctx.uid?.(id); if (!P?.wk || !uid) return; if (sv.wkClaim === P.wk) return { error: 'Déjà récupéré' };
        const r = (P.rank || []).findIndex(x => x.uid === uid); if (r < 0) return { error: 'Vous n’avez pas participé à ce tournoi' };
        sv.wkClaim = P.wk; const R = WEEK_RW(r); sv.gems += R.gems; giveChest(R.chest); ctx.emit({ type: 'weekRw', rank: r + 1, rw: R }, id); return;
      }
      case 'board': { const B = ctx.shared?.('board') || {}; ctx.emit({ type: 'board', list: Object.values(B).sort((x, y) => y.total - x.total).slice(0, 25) }, id); return; }
      case 'seenOffline': u.offline = null; return;
    }
  },

  view(s, id) {
    const u = s.users[id], now = Date.now(); if (!u) return {};
    const sv = u.sv, m = sv.mines[sv.active], D = MINE[m.id], M = D.M * prestigeMul(m.prestige), inc = incomeOf(sv, m, now), cm = costMul(sv);
    const st = k => { const g = m.mgr[k]; return { mgr: g ? { r: g.r, name: g.name, rn: MGR_R[g.r].name, color: MGR_R[g.r].color, bonus: MGR_R[g.r].bonus, boostX: MGR_R[g.r].boost } : null, working: !!g || m.work[k] > now, workLeft: g ? 0 : Math.max(0, Math.ceil(((m.work[k] || 0) - now) / 1000)), boost: m.boost[k]?.until > now ? Math.ceil((m.boost[k].until - now) / 1000) : 0, cd: m.boost[k]?.cd > now ? Math.ceil((m.boost[k].cd - now) / 1000) : 0, hire: mgrCost(k, D.M) }; };
    const cset = (fn, l) => ({ cost: fn(l) * cm, cost10: sumCost(fn, l, 10) * cm, cost50: sumCost(fn, l, 50) * cm, costMax: maxBuy(x => fn(x) * cm, l, sv.cash) });
    const W = s.wkCache, myUid = u.uidCache;
    return {
      cash: sv.cash, gems: sv.gems, nug: sv.nug, total: sv.total, guest: u.guest, offline: u.offline, speed: sv.speed > now ? Math.ceil((sv.speed - now) / 1000) : 0, frenzy: sv.frenzy > now ? Math.ceil((sv.frenzy - now) / 1000) : 0, rush: sv.rush > now ? Math.ceil((sv.rush - now) / 1000) : 0,
      daily: sv.lastDaily !== today(), streak: sv.streak, totalInc: totalInc(sv, now), incomeMul: incomeMul(sv), offlineH: offlineMax(sv) / 3600,
      filon: u.filon ? { mine: u.filon.mine, i: u.filon.i, y: u.filon.y, left: Math.ceil((u.filon.until - now) / 1000), rush: u.filon.rush } : null,
      crea: u.crea ? { kind: u.crea.kind, name: CREA[u.crea.kind].name, icon: CREA[u.crea.kind].icon, mine: u.crea.mine, i: u.crea.i, hp: Math.max(0, u.crea.hp), max: u.crea.max, left: Math.ceil((u.crea.until - now) / 1000) } : null, dmg: dmgOf(sv),
      active: m.id,
      mines: MINES.map(d => ({ id: d.id, owned: !!sv.mines[d.id], prestige: sv.mines[d.id]?.prestige || 0, inc: sv.mines[d.id] ? incomeOf(sv, sv.mines[d.id], now).inc : 0, shafts: sv.mines[d.id]?.shafts.length || 0 })),
      mine: { id: m.id, name: D.name, icon: D.icon, biome: D.biome, ore: D.ore, glow: D.glow, prestige: m.prestige, mul: prestigeMul(m.prestige), earned: m.earned, need: prestigeNeed(D, m.prestige), surf: m.surf, prod: inc.prod, inc: inc.inc, elevRate: inc.elev, wareRate: inc.ware,
        nugPrestige: prestigeNug(sv, D, m.prestige),
        shafts: m.shafts.map((l, i) => ({ l, dep: m.dep[i], prod: shaftProd(i, l, M) * sMulOf(sv) * mgrBonus(m.mgr['s' + i]), next: shaftProd(i, l + 1, M) - shaftProd(i, l, M), ...cset(x => shaftCost(i, x, D.M), l), ...st('s' + i) })),
        newShaft: m.shafts.length < MAX_SHAFTS ? shaftUnlock(m.shafts.length, D.M) * cm : null,
        elev: { l: m.elev, ...cset(x => carryCost(x, D.M), m.elev), ...st('elev') }, ware: { l: m.ware, ...cset(x => carryCost(x, D.M), m.ware), ...st('ware') } },
      lab: Object.fromEntries(Object.keys(RESEARCH).map(k => [k, { lvl: rl(sv, k), cost: rl(sv, k) < RESEARCH[k].max ? RESEARCH[k].cost(rl(sv, k)) : null }])),
      exps: sv.exps.map(e => ({ ...e, left: Math.max(0, Math.ceil((e.until - now) / 1000)), total: Math.max(1, Math.round((e.until - e.start) / 1000)), })), expMul: expTime(sv), slots: 1 + rl(sv, 'slots'),
      relics: sv.relics,
      missions: sv.missions, ach: Object.keys(sv.ach),
      chests: sv.chests, items: sv.items, myHats: sv.hats, hat: sv.hat,
      warp1: warpGain(sv, now, 1), warp4: warpGain(sv, now, 4), warp12: warpGain(sv, now, 12),
      orders: sv.orders.map(o => o.wait != null ? { wait: Math.max(0, Math.ceil((o.wait - now) / 1000)) } : { ...o, left: Math.max(0, Math.ceil((o.until - now) / 1000)), mineName: o.mine ? MINE[o.mine]?.name : null, mineIcon: o.mine ? MINE[o.mine]?.icon : null }),
      stats: { ...sv.stats, clicks: sv.clicks, prestiges: sumMines(sv, mm => mm.prestige), shafts: sumMines(sv, mm => mm.shafts.length), mgrs: sumMines(sv, mm => Object.keys(mm.mgr).length), research: Object.values(sv.lab).reduce((x, y) => x + y, 0) },
      week: W ? { wk: W.wk, myP: sv.wk === W.wk ? sv.wp : 0, top: W.top, myRank: myUid ? (W.all.filter(([, p]) => p > (sv.wk === W.wk ? sv.wp : 0)).length + 1) : null,
        prev: W.prev ? { wk: W.prev.wk, top: W.prev.top, myRank: myUid != null && W.prev.ranks[myUid] != null ? W.prev.ranks[myUid] + 1 : null, claimed: sv.wkClaim === W.prev.wk } : null } : null,
      room: Object.values(s.users).map(x => ({ name: x.name, color: x.color, total: x.sv.total, inc: totalInc(x.sv, now), mine: MINE[x.sv.active]?.icon })).sort((a, b) => b.total - a.total),
    };
  },
  staticData() {
    return { maxShafts: MAX_SHAFTS, biomes: BIOMES, mines: MINES.map(d => ({ id: d.id, name: d.name, icon: d.icon, biome: d.biome, ore: d.ore, glow: d.glow, unlock: d.unlock })),
      mgrR: MGR_R, research: Object.fromEntries(Object.entries(RESEARCH).map(([k, R]) => [k, { name: R.name, icon: R.icon, desc: R.desc, max: R.max }])),
      exped: EXPED.map((E, i) => ({ ...E, needMines: i + 1 })), relics: Object.entries(RELICS).map(([k, R]) => ({ id: k, ...R })), hats: HATS, chests: CHESTS, items: ITEMS,
      crea: CREA, streak: STREAK, ach: ACH.map(a => ({ id: a.id, name: a.name, desc: a.desc, gems: a.gems })), weekRw: [0, 1, 3, 10].map(WEEK_RW) };
  },
};

// ---------------- Bonus d'administration (panneau admin → Comptes) ----------------
module.exports.admin = {
  saved: true,
  fields: [
    { k: 'cash', label: '💰 Argent', type: 'num' }, { k: 'cashH', label: '💰 Heures de revenu (toutes mines)', type: 'num' },
    { k: 'gems', label: '💎 Gemmes', type: 'num' }, { k: 'nug', label: '🔶 Pépites', type: 'num' },
    { k: 'chb', label: '🟫 Coffres de bronze', type: 'num' }, { k: 'chs', label: '⬜ Coffres d’argent', type: 'num' }, { k: 'chg', label: '🟨 Coffres d’or', type: 'num' }, { k: 'chd', label: '💠 Coffres de diamant', type: 'num' }, { k: 'chm', label: '🟥 Coffres mythiques', type: 'num' },
    { k: 'warp4', label: '⌛ Distorsions 4 h', type: 'num' }, { k: 'scroll', label: '📜 Parchemins de promotion', type: 'num' }, { k: 'dyn', label: '🧨 Dynamites', type: 'num' }, { k: 'warp12', label: '🌀 Distorsions 12 h', type: 'num' }, { k: 'frenzy', label: '🧪 Potions de frénésie', type: 'num' }, { k: 'contract', label: '📃 Contrats de légende', type: 'num' },
    { k: 'mines', label: 'Débloquer toutes les mines', type: 'bool' }, { k: 'mythic', label: 'Managers Mythiques partout', type: 'bool' },
    { k: 'hats', label: 'Tous les casques', type: 'bool' }, { k: 'relics', label: 'Toutes les reliques niveau 5', type: 'bool' }, { k: 'lab', label: 'Laboratoire au maximum', type: 'bool' },
  ],
  prepare: sv => migrate(sv, Date.now()),
  live: (s, id) => s.users?.[id]?.sv || null,
  apply(sv, v) {
    const out = [], now = Date.now(), n = k => Math.max(0, +v[k] || 0);
    if (n('cash')) { sv.cash += n('cash'); sv.total += n('cash'); out.push(`+${n('cash')} 💰`); }
    if (n('cashH')) { const g = totalInc(sv, now) * 3600 * n('cashH'); sv.cash += g; sv.total += g; out.push(`+${n('cashH')} h de revenu`); }
    if (n('gems')) { sv.gems += n('gems'); out.push(`+${n('gems')} 💎`); } if (n('nug')) { sv.nug += n('nug'); out.push(`+${n('nug')} 🔶`); }
    for (const [f, k] of [['chb', 'b'], ['chs', 's'], ['chg', 'g'], ['chd', 'd'], ['chm', 'm']]) if (n(f)) { sv.chests[k] = (sv.chests[k] || 0) + n(f); out.push(`+${n(f)} ${CHESTS[k].name}`); }
    for (const k of ['warp4', 'scroll', 'dyn', 'warp12', 'frenzy', 'contract']) if (n(k)) { sv.items[k] = (sv.items[k] || 0) + n(k); out.push(`+${n(k)} ${ITEMS[k].name}`); }
    if (v.mines) { for (const d of MINES) if (!sv.mines[d.id]) sv.mines[d.id] = newMineState(d.id); out.push('toutes les mines'); }
    if (v.mythic) { for (const m of Object.values(sv.mines)) for (const k of ['elev', 'ware', ...m.shafts.map((_, i) => 's' + i)]) m.mgr[k] = { r: 4, name: m.mgr[k]?.name || U.pick(MGR_NAMES) }; out.push('managers Mythiques'); }
    if (v.hats) { sv.hats = Object.keys(HATS); out.push('tous les casques'); }
    if (v.relics) { for (const k of Object.keys(RELICS)) sv.relics[k] = 5; out.push('reliques max'); }
    if (v.lab) { for (const [k, R] of Object.entries(RESEARCH)) sv.lab[k] = R.max; out.push('labo max'); }
    return out;
  },
};

// Retrait d'administration : chaque champ enlève la quantité donnée (1e300 = tout)
module.exports.admin.takeFields = [
  { k: 'cash', label: '💰 Argent', type: 'num' }, { k: 'gems', label: '💎 Gemmes', type: 'num' }, { k: 'nug', label: '🔶 Pépites', type: 'num' },
  { k: 'chests', label: 'Tous les coffres', type: 'bool' }, { k: 'items', label: 'Tous les objets (distorsions, parchemins, dynamites)', type: 'bool' },
  { k: 'mine', label: '⛏️ Supprimer une mine', type: 'select', options: [['', '— aucune —'], ...MINES.map(m => [m.id, m.name])] },
  { k: 'levels', label: '⬇️ Niveaux retirés à chaque puits', type: 'num' }, { k: 'prestige', label: 'Remettre les prestiges à 0', type: 'bool' },
  { k: 'mgr', label: 'Renvoyer tous les managers', type: 'bool' }, { k: 'lab', label: 'Effacer le laboratoire', type: 'bool' }, { k: 'relics', label: 'Retirer toutes les reliques', type: 'bool' }, { k: 'hats', label: 'Retirer les casques', type: 'bool' },
];
module.exports.admin.take = function (sv, v) {
  const out = []; const n = k => Math.max(0, +v[k] || 0), sub = (o, k, l, out) => { const x = n(k); if (!x) return; const before = o[k] || 0; o[k] = Math.max(0, before - x); out.push(`−${Math.round(before - o[k])} ${l}`); };
  sub(sv, 'cash', '💰', out); sub(sv, 'gems', '💎', out); sub(sv, 'nug', '🔶', out);
  if (v.chests) { sv.chests = Object.fromEntries(CHEST_KEYS.map(k => [k, 0])); out.push('coffres retirés'); }
  if (v.items) { sv.items = {}; out.push('objets retirés'); }
  if (v.mine && sv.mines[v.mine]) { if (Object.keys(sv.mines).length <= 1) out.push('mine gardée (c’est la seule)'); else { delete sv.mines[v.mine]; if (sv.active === v.mine) sv.active = Object.keys(sv.mines)[0]; out.push(`mine « ${MINE[v.mine].name} » supprimée`); } }
  if (n('levels')) { for (const m of Object.values(sv.mines)) { m.shafts = m.shafts.map(l => Math.max(1, l - n('levels'))); m.elev = Math.max(1, m.elev - n('levels')); m.ware = Math.max(1, m.ware - n('levels')); } out.push(`−${n('levels')} niveaux partout`); }
  if (v.prestige) { for (const m of Object.values(sv.mines)) m.prestige = 0; out.push('prestiges à 0'); }
  if (v.mgr) { for (const m of Object.values(sv.mines)) { m.mgr = {}; m.boost = {}; } out.push('managers renvoyés'); }
  if (v.lab) { sv.lab = {}; out.push('labo effacé'); }
  if (v.relics) { sv.relics = {}; out.push('reliques retirées'); }
  if (v.hats) { sv.hats = ['jaune']; sv.hat = 'jaune'; out.push('casques retirés'); }
  return out;
};
