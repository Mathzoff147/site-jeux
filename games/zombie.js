// =====================================================================
//  ZOMBIE SURVIVAL — règles (serveur)
//  Coopération 1 à 8 joueurs. Mode Campagne (6 chapitres, 6 cartes,
//  6 boss) ou Survie infinie. 18 armes améliorables, 18 atouts,
//  10 équipements, 19 types de zombies + élites, 6 boss à pouvoirs,
//  vagues spéciales, largages, dangers au sol, jour/nuit.
// =====================================================================
const U = require('./lib/util');
const ZL = require('../public/lib/zlevel.js'); // étages (partagé avec le client)
const W = 4000, H = 2800, CELL = 40, TICK = 30;

// ---------------- Armes ----------------
// dmg, rate (s), mag, reload (s), spread, pellets, speed, range, pierce, aoe, reserve (-1 = infini)
const WEAPONS = {
  pistolet:      { name: 'Pistolet', icon: '🔫', dmg: 28, rate: 0.2, mag: 12, reload: 1.0, spread: 0.04, pellets: 1, speed: 1500, range: 700, price: 0, ammoPrice: 0, reserve: -1, kind: 'b', sound: 'shot', tier: 0 },
  machette:      { name: 'Machette', icon: '🗡️', dmg: 80, rate: 0.36, mag: 0, reload: 0, spread: 0, pellets: 1, speed: 0, range: 80, price: 150, ammoPrice: 0, reserve: -1, melee: true, sound: 'swing', tier: 0 },
  revolver:      { name: 'Magnum', icon: '🤠', dmg: 85, rate: 0.45, mag: 6, reload: 1.5, spread: 0.02, pellets: 1, speed: 2000, range: 900, pierce: 2, price: 250, ammoPrice: 40, reserve: 48, kind: 'b', sound: 'sniper', tier: 1 },
  smg:           { name: 'Mitraillette', icon: '🔫', dmg: 19, rate: 0.075, mag: 35, reload: 1.5, spread: 0.10, pellets: 1, speed: 1500, range: 600, price: 220, ammoPrice: 40, reserve: 280, kind: 'b', sound: 'smg', tier: 1 },
  pompe:         { name: 'Fusil à pompe', icon: '💥', dmg: 25, rate: 0.7, mag: 7, reload: 1.7, spread: 0.28, pellets: 9, speed: 1300, range: 420, price: 350, ammoPrice: 50, reserve: 56, kind: 'b', sound: 'shotgun', tier: 1 },
  arbalete:      { name: 'Arbalète', icon: '🏹', dmg: 120, rate: 0.7, mag: 5, reload: 1.8, spread: 0.01, pellets: 1, speed: 1600, range: 1000, pierce: 4, price: 450, ammoPrice: 50, reserve: 40, kind: 'bolt', sound: 'arrow', tier: 2 },
  fusil:         { name: "Fusil d'assaut", icon: '🎯', dmg: 37, rate: 0.105, mag: 30, reload: 1.6, spread: 0.05, pellets: 1, speed: 1800, range: 900, price: 600, ammoPrice: 60, reserve: 240, kind: 'b', sound: 'shot', tier: 2 },
  pompeauto:     { name: 'Pompe automatique', icon: '💣', dmg: 20, rate: 0.26, mag: 12, reload: 2.2, spread: 0.32, pellets: 8, speed: 1300, range: 360, price: 750, ammoPrice: 70, reserve: 72, kind: 'b', sound: 'shotgun', tier: 2 },
  cryo:          { name: 'Fusil cryogénique', icon: '❄️', dmg: 24, rate: 0.09, mag: 60, reload: 2.0, spread: 0.06, pellets: 1, speed: 1100, range: 650, price: 700, ammoPrice: 60, reserve: 240, kind: 'cryo', sound: 'laser', tier: 2 },
  sniper:        { name: 'Fusil de précision', icon: '🔭', dmg: 260, rate: 1.1, mag: 5, reload: 2.5, spread: 0, pellets: 1, speed: 3200, range: 1500, pierce: 6, price: 800, ammoPrice: 70, reserve: 30, kind: 'sniper', sound: 'sniper', tier: 2 },
  lanceflammes:  { name: 'Lance-flammes', icon: '🔥', dmg: 12, rate: 0.04, mag: 120, reload: 2.6, spread: 0.25, pellets: 1, speed: 520, range: 270, pierce: 99, price: 900, ammoPrice: 80, reserve: 480, kind: 'flame', sound: 'flame', tier: 3 },
  scie:          { name: 'Lance-scies', icon: '🪚', dmg: 70, rate: 0.42, mag: 8, reload: 2.2, spread: 0.02, pellets: 1, speed: 900, range: 1600, pierce: 99, price: 1000, ammoPrice: 80, reserve: 48, kind: 'saw', sound: 'swing', tier: 3 },
  lancegrenades: { name: 'Lance-grenades', icon: '🧨', dmg: 170, rate: 0.8, mag: 6, reload: 2.8, spread: 0.03, pellets: 1, speed: 750, range: 650, aoe: 130, price: 1100, ammoPrice: 90, reserve: 30, kind: 'gl', sound: 'shotgun', tier: 3 },
  plasma:        { name: 'Fusil à plasma', icon: '🟣', dmg: 66, rate: 0.15, mag: 30, reload: 2.0, spread: 0.04, pellets: 1, speed: 800, range: 800, pierce: 2, aoe: 55, price: 1300, ammoPrice: 100, reserve: 150, kind: 'plasma', sound: 'laser', tier: 3 },
  tesla:         { name: 'Canon Tesla', icon: '⚡', dmg: 82, rate: 0.33, mag: 20, reload: 2.2, spread: 0, pellets: 1, speed: 0, range: 420, chain: 6, price: 1400, ammoPrice: 100, reserve: 100, tesla: true, sound: 'laser', tier: 4 },
  laser:         { name: 'Fusil laser', icon: '🔆', dmg: 60, rate: 0.15, mag: 40, reload: 2.0, spread: 0, pellets: 1, speed: 0, range: 900, pierce: 99, beam: true, price: 1500, ammoPrice: 100, reserve: 200, sound: 'laser', tier: 4 },
  roquette:      { name: 'Lance-roquettes', icon: '🚀', dmg: 420, rate: 1.2, mag: 3, reload: 3.0, spread: 0.01, pellets: 1, speed: 1100, range: 1200, aoe: 190, price: 1800, ammoPrice: 120, reserve: 18, kind: 'rocket', sound: 'boost', tier: 4 },
  katana:        { name: 'Katana', icon: '⚔️', dmg: 110, rate: 0.3, mag: 0, reload: 0, spread: 0, pellets: 1, speed: 0, range: 100, price: 850, ammoPrice: 0, reserve: -1, melee: true, sound: 'swing', tier: 2 },
  clouteuse:     { name: 'Cloueuse', icon: '📌', dmg: 38, rate: 0.12, mag: 40, reload: 2.0, spread: 0.05, pellets: 1, speed: 1400, range: 700, pierce: 2, price: 650, ammoPrice: 60, reserve: 240, kind: 'bolt', sound: 'arrow', tier: 2 },
  doubleuzi:     { name: 'Uzis jumelés', icon: '🔫', dmg: 18, rate: 0.045, mag: 64, reload: 1.9, spread: 0.15, pellets: 1, speed: 1500, range: 550, price: 700, ammoPrice: 60, reserve: 400, kind: 'b', sound: 'smg', tier: 2 },
  acide:         { name: 'Lance-acide', icon: '🧪', dmg: 75, rate: 0.38, mag: 10, reload: 2.0, spread: 0.04, pellets: 1, speed: 700, range: 650, price: 1200, ammoPrice: 90, reserve: 60, kind: 'acidb', sound: 'shotgun', tier: 3 },
  railgun:       { name: 'Canon électromagnétique', icon: '🛰️', dmg: 650, rate: 1.4, mag: 4, reload: 3.0, spread: 0, pellets: 1, speed: 0, range: 1800, pierce: 99, beam: true, rail: true, price: 2400, ammoPrice: 140, reserve: 24, sound: 'sniper', tier: 4 },
  minigun:       { name: 'Minigun', icon: '⚙️', dmg: 30, rate: 0.045, mag: 150, reload: 3.5, spread: 0.13, pellets: 1, speed: 1700, range: 750, price: 2000, ammoPrice: 120, reserve: 600, slow: 0.65, kind: 'b', pierce: 2, sound: 'smg', tier: 4 },
};
const WEAPON_ORDER = Object.keys(WEAPONS);
const MAXW = 5; // niveau max d'amélioration (niv. 5 : +1 perforation, -30 % de dispersion)
const upPrice = (k, lvl) => Math.round(Math.max(150, WEAPONS[k].price) * 0.6 * lvl);

// ---------------- Boutique ----------------
const SHOP = {
  // consommables / équipement
  soin:      { name: 'Soin complet', icon: '❤️', price: 80, desc: 'Remet la santé au maximum', cat: 'equipement' },
  armure:    { name: 'Armure', icon: '🛡️', price: 150, desc: '+50 armure (max 150), absorbe 60 % des dégâts', cat: 'equipement' },
  medkit:    { name: '2 trousses de soin', icon: '🩹', price: 120, desc: 'Touche H : +50 % de vie, à garder sur soi', cat: 'equipement' },
  grenades:  { name: '3 grenades', icon: '💣', price: 120, desc: 'Touche G (vers la souris)', cat: 'equipement' },
  molotov:   { name: '2 cocktails Molotov', icon: '🍾', price: 140, desc: 'Touche V : zone de feu qui brûle les zombies', cat: 'equipement' },
  mines:     { name: '3 mines', icon: '💥', price: 160, desc: 'Touche X : explose quand un zombie passe dessus', cat: 'equipement' },
  barricade: { name: '2 barricades', icon: '🧱', price: 120, desc: 'Touche F : un mur devant vous', cat: 'equipement' },
  tourelle:  { name: 'Tourelle', icon: '🗼', price: 500, desc: 'Touche T : tire seule sur les zombies', cat: 'equipement' },
  drone:     { name: 'Drone de combat', icon: '🛸', price: 700, desc: 'Vous suit et tire sur les zombies (jusqu’à sa destruction)', cat: 'equipement' },
  kitrea:    { name: 'Kit de réanimation', icon: '💉', price: 400, desc: 'À terre, vous vous relevez seul (1 utilisation)', cat: 'equipement' },
  // atouts permanents (niveaux)
  degats:    { name: 'Dégâts +20 %', icon: '💥', price: 300, perk: true, max: 5 },
  cadence:   { name: 'Cadence +10 %', icon: '⏩', price: 300, perk: true, max: 4, desc: 'Tire plus vite' },
  critique:  { name: 'Coups critiques', icon: '🎯', price: 280, perk: true, max: 4, desc: '+8 % de chance de ×2,5 dégâts' },
  chargeur:  { name: 'Grands chargeurs', icon: '📦', price: 250, perk: true, max: 3, desc: '+25 % de munitions par chargeur' },
  recharge:  { name: 'Recharge rapide', icon: '⚡', price: 250, perk: true, max: 3, desc: '-20 % temps de recharge' },
  vitesse:   { name: 'Vitesse +8 %', icon: '👟', price: 200, perk: true, max: 4 },
  vie:       { name: 'Vie max +25', icon: '💗', price: 250, perk: true, max: 5 },
  regen:     { name: 'Régénération', icon: '💚', price: 350, perk: true, max: 3, desc: '+2 PV/s par niveau' },
  vampire:   { name: 'Vampirisme', icon: '🧛', price: 400, perk: true, max: 3, desc: '+2 PV par zombie tué (par niveau)' },
  epines:    { name: 'Épines', icon: '🌵', price: 300, perk: true, max: 3, desc: 'Les zombies qui vous mordent prennent des dégâts' },
  souffle:   { name: 'Dernier souffle', icon: '😮‍💨', price: 600, perk: true, max: 1, desc: 'Une fois par vague, survit à un coup fatal' },
  explosif:  { name: 'Balles explosives', icon: '🔥', price: 900, perk: true, max: 1, desc: 'Petites explosions à l’impact' },
  artificier:{ name: 'Artificier', icon: '🎆', price: 450, perk: true, max: 2, desc: 'Explosions +30 % de dégâts et de rayon' },
  ingenieur: { name: 'Ingénieur', icon: '🔧', price: 400, perk: true, max: 2, desc: 'Tourelles, drones et barricades renforcés' },
  fortune:   { name: 'Fortune', icon: '💰', price: 350, perk: true, max: 3, desc: '+15 % d’argent gagné' },
  chance:    { name: 'Chanceux', icon: '🍀', price: 300, perk: true, max: 3, desc: 'Plus de bonus lâchés par les zombies' },
  aimant:    { name: 'Aimant', icon: '🧲', price: 200, perk: true, max: 2, desc: 'Attire les bonus de plus loin' },
  medic:     { name: 'Infirmier', icon: '🩺', price: 250, perk: true, max: 1, desc: 'Réanime 2× plus vite' },
};

// ---------------- Zombies ----------------
const ZTYPES = {
  normal:     { name: 'Rôdeur', hp: 60, speed: 78, r: 16, dmg: 12, money: 10 },
  rapide:     { name: 'Coureur', hp: 38, speed: 165, r: 13, dmg: 8, money: 14 },
  rampant:    { name: 'Rampant', hp: 25, speed: 120, r: 11, dmg: 6, money: 8 },
  chien:      { name: 'Chien zombie', hp: 32, speed: 185, r: 12, dmg: 7, money: 9, pack: 3 },
  brute:      { name: 'Brute', hp: 520, speed: 58, r: 28, dmg: 30, money: 60 },
  cracheur:   { name: 'Cracheur', hp: 70, speed: 70, r: 15, dmg: 9, money: 25, ranged: 'acid' },
  lanceur:    { name: 'Lanceur d’os', hp: 100, speed: 62, r: 17, dmg: 14, money: 28, ranged: 'bone' },
  kamikaze:   { name: 'Kamikaze', hp: 45, speed: 150, r: 15, dmg: 45, money: 20, explode: 110 },
  toxique:    { name: 'Toxique', hp: 80, speed: 72, r: 16, dmg: 10, money: 22, cloud: true },
  blinde:     { name: 'Blindé', hp: 240, speed: 68, r: 19, dmg: 18, money: 40, armor: 0.55 },
  hurleur:    { name: 'Hurleur', hp: 95, speed: 82, r: 15, dmg: 10, money: 35, scream: true },
  soigneur:   { name: 'Soigneur', hp: 130, speed: 64, r: 16, dmg: 8, money: 40, healer: true },
  spectre:    { name: 'Spectre', hp: 65, speed: 115, r: 14, dmg: 12, money: 30, ghost: true },
  glacial:    { name: 'Glacial', hp: 115, speed: 70, r: 17, dmg: 12, money: 30, chill: true },
  electrique: { name: 'Électrique', hp: 95, speed: 96, r: 15, dmg: 11, money: 32, shock: true },
  sauteur:    { name: 'Sauteur', hp: 65, speed: 92, r: 14, dmg: 15, money: 26, leap: true },
  fouisseur:  { name: 'Fouisseur', hp: 85, speed: 135, r: 15, dmg: 14, money: 30, burrow: true },
  invocateur: { name: 'Invocateur', hp: 180, speed: 60, r: 18, dmg: 10, money: 50, summon: true },
  rats:       { name: 'Nuée de rats', hp: 14, speed: 175, r: 8, dmg: 4, money: 4, pack: 6 },
  diviseur:   { name: 'Diviseur', hp: 140, speed: 70, r: 19, dmg: 12, money: 30, split: 'rampant' },
  enrage:     { name: 'Enragé', hp: 170, speed: 80, r: 17, dmg: 16, money: 34, berserk: true },
  sangsue:    { name: 'Sangsue', hp: 120, speed: 95, r: 15, dmg: 12, money: 30, drain: true },
  ombre:      { name: 'Ombre', hp: 70, speed: 125, r: 14, dmg: 14, money: 32, stealth: true },
  bouclier:   { name: 'Porte-bouclier', hp: 220, speed: 66, r: 19, dmg: 16, money: 42, front: 0.85 },
  carbonise:  { name: 'Carbonisé', hp: 130, speed: 88, r: 16, dmg: 14, money: 34, fireproof: true, trail: true },
  geant:      { name: 'Géant', hp: 1500, speed: 44, r: 38, dmg: 45, money: 160, knock: 160 },
  // boss
  abomination:{ name: 'Abomination', hp: 4500, speed: 72, r: 46, dmg: 45, money: 600, boss: true },
  reine:      { name: 'Reine cracheuse', hp: 4000, speed: 62, r: 44, dmg: 35, money: 650, boss: true },
  necro:      { name: 'Nécromancien', hp: 3800, speed: 70, r: 38, dmg: 30, money: 700, boss: true },
  mastodonte: { name: 'Mastodonte blindé', hp: 6000, speed: 50, r: 54, dmg: 55, money: 750, boss: true, armor: 0.7 },
  brasier:    { name: 'Brasier', hp: 5000, speed: 80, r: 44, dmg: 40, money: 750, boss: true, fireproof: true },
  faucheur:   { name: 'Le Faucheur', hp: 4200, speed: 86, r: 40, dmg: 40, money: 700, boss: true },
  yeti:       { name: 'Yéti des glaces', hp: 5500, speed: 70, r: 50, dmg: 50, money: 750, boss: true },
  leviathan:  { name: 'Léviathan du port', hp: 6500, speed: 48, r: 56, dmg: 50, money: 800, boss: true },
  patient:    { name: 'Patient Zéro', hp: 9000, speed: 78, r: 50, dmg: 60, money: 1500, boss: true },
};
const BOSS_CYCLE = ['abomination', 'reine', 'necro', 'faucheur', 'mastodonte', 'yeti', 'leviathan', 'brasier', 'patient'];
const DIFF = { facile: { hp: 0.7, dmg: 0.6, count: 0.75 }, normal: { hp: 1, dmg: 1, count: 1 }, difficile: { hp: 1.35, dmg: 1.3, count: 1.25 }, cauchemar: { hp: 1.8, dmg: 1.7, count: 1.6 } };
const MODIFIERS = {
  rapide: { name: 'Horde rapide', icon: '💨', desc: 'Les zombies sont 35 % plus rapides' },
  brouillard: { name: 'Brouillard', icon: '🌫️', desc: 'La nuit tombe et le brouillard se lève' },
  elite: { name: 'Lune de sang', icon: '🩸', desc: 'Beaucoup de zombies d’élite' },
  essaim: { name: 'Essaim', icon: '🐜', desc: 'Deux fois plus de zombies, mais plus fragiles' },
  blindes: { name: 'Carapaces', icon: '🛡️', desc: 'Blindés et géants en masse' },
  toxique: { name: 'Pluie acide', icon: '☣️', desc: 'Toxiques, cracheurs et flaques d’acide' },
};
const CHAPTERS = [
  { map: 'city', name: 'La ville tombe', boss: 'abomination' },
  { map: 'forest', name: 'La forêt maudite', boss: 'reine' },
  { map: 'lab', name: 'Le laboratoire', boss: 'necro' },
  { map: 'hospital', name: 'L’hôpital abandonné', boss: 'faucheur' },
  { map: 'military', name: 'La base militaire', boss: 'mastodonte' },
  { map: 'snow', name: 'Le village gelé', boss: 'yeti' },
  { map: 'port', name: 'Le port industriel', boss: 'leviathan' },
  { map: 'fire', name: 'La ville en flammes', boss: 'brasier' },
  { map: 'zero', name: 'La zone zéro', boss: 'patient' },
];
const hasMod = (s, k) => s.modifier === k || !!s.forced?.includes(k);
// Défi de la semaine : carte, modificateurs et difficulté identiques pour tout le monde pendant 7 jours
const WEEKLY_V2 = 2971; // semaines suivantes : toutes les cartes (la semaine en cours garde sa carte)
const weekOf = now => Math.floor((now / 86400000 + 3) / 7);
function weekly(now) {
  const wk = weekOf(now); let seed = wk * 9301 + 49297; const rnd = () => { seed = (seed * 233280 + 49297) % 2147483647; return (seed % 100000) / 100000; };
  const maps = wk >= WEEKLY_V2 ? Object.keys(MAP_NAMES) : ['city', 'forest', 'lab', 'military', 'fire', 'zero'], mods = Object.keys(MODIFIERS);
  const a = mods[Math.floor(rnd() * mods.length)]; let b; do { b = mods[Math.floor(rnd() * mods.length)]; } while (b === a);
  const cls = Object.keys(CLASSES)[Math.floor(rnd() * 5)];
  return { wk, map: maps[Math.floor(rnd() * maps.length)], mods: [a, b], cls, ends: (wk + 1) * 7 * 86400000 - 3 * 86400000 };
}
// Constructions du mode Défense
const BUILD = {
  mur: { name: 'Mur renforcé', icon: '🧱', price: 120, desc: 'Gros mur (1 500 PV) devant vous' },
  piege: { name: 'Piège à pointes', icon: '📍', price: 100, desc: 'Blesse et ralentit les zombies qui marchent dessus' },
  projecteur: { name: 'Projecteur', icon: '🔦', price: 200, desc: 'Éclaire la zone : zombies éclairés +30 % de dégâts reçus' },
  reparer: { name: 'Réparer le générateur', icon: '🔧', price: 150, desc: '+20 % de PV au générateur' },
};
const MAP_NAMES = { city: 'Ville en ruine', forest: 'Forêt maudite', lab: 'Laboratoire', hospital: 'Hôpital abandonné', military: 'Base militaire', snow: 'Village gelé', port: 'Port industriel', fire: 'Ville en flammes', zero: 'Zone zéro' };

// ---------------- Classes de survivant ----------------
const CLASSES = {
  soldat:    { name: 'Soldat', icon: '🎖️', ability: 'Frappe aérienne', desc: 'Commence avec une mitraillette. E : 5 explosions là où vous visez.', cd: 40 },
  medecin:   { name: 'Médecin', icon: '⚕️', ability: 'Soin de zone', desc: 'Réanime 2× plus vite, +2 trousses. E : soigne et relève les alliés proches.', cd: 32 },
  ingenieur: { name: 'Ingénieur', icon: '🔧', ability: 'Tourelle express', desc: 'Tourelles et barricades renforcées. E : pose une tourelle gratuite.', cd: 38 },
  eclaireur: { name: 'Éclaireur', icon: '👟', ability: 'Sprint', desc: '+12 % de vitesse, plus de butin. E : sprint invulnérable 3 s.', cd: 18 },
  pyromane:  { name: 'Pyromane', icon: '🔥', ability: 'Nova de feu', desc: 'Commence avec 3 molotovs, feu +30 %. E : anneau de flammes autour de vous.', cd: 24 },
};
// Améliorations permanentes (points de survie, sauvegardés dans le compte)
const LABO = {
  pv:      { name: 'Constitution', icon: '❤️', desc: '+10 PV max par niveau', max: 5, cost: l => 60 * l },
  argent:  { name: 'Économies', icon: '💰', desc: '+100 $ de départ par niveau', max: 5, cost: l => 50 * l },
  arsenal: { name: 'Arsenal', icon: '🔫', desc: 'Arme de départ : Magnum → Mitraillette → Fusil d’assaut', max: 3, cost: l => 120 * l },
  explo:   { name: 'Explosifs', icon: '💣', desc: '+1 grenade et +1 mine au départ par niveau', max: 3, cost: l => 80 * l },
  chance:  { name: 'Bonne étoile', icon: '🍀', desc: '+5 % de bonus lâchés par niveau', max: 3, cost: l => 90 * l },
};
const OBJECTIVES = {
  generateur: { name: 'Réparer le générateur', icon: '⚡', desc: 'Restez près du générateur pour le réparer (12 s)' },
  zone:       { name: 'Tenir la position', icon: '🚩', desc: 'Gardez au moins un survivant dans la zone (20 s)' },
  survivant:  { name: 'Escorter le survivant', icon: '🧑', desc: 'Ramenez le survivant au centre, il suit le joueur le plus proche' },
  caisses:    { name: 'Récupérer le matériel', icon: '📦', desc: 'Ramassez les 3 caisses de matériel' },
};

// ---------------- Cartes ----------------
const freeOf = (obs, o, gap = 30) => !obs.some(p => o.x < p.x + p.w + gap && o.x + o.w + gap > p.x && o.y < p.y + p.h + gap && o.y + o.h + gap > p.y);
const safeZone = [{ x: W / 2, y: H / 2, r: 280 }];
function mapCity(theme) {
  const obs = [], decor = [];
  const BX = 420, BY = 380;
  for (let gx = 0; gx < W / BX; gx++) for (let gy = 0; gy < H / BY; gy++) {
    const x0 = gx * BX + 70, y0 = gy * BY + 70, bw = BX - 140, bh = BY - 140;
    if (Math.abs(x0 + bw / 2 - W / 2) < 300 && Math.abs(y0 + bh / 2 - H / 2) < 260) continue;
    const roll = Math.random();
    if (roll < 0.62) {
      if (Math.random() < 0.45) { const cut = U.rand(0.35, 0.65) * bw; obs.push({ x: x0, y: y0, w: cut - 30, h: bh, kind: 'building', hue: U.randInt(0, 5) }, { x: x0 + cut + 30, y: y0, w: bw - cut - 30, h: bh, kind: 'building', hue: U.randInt(0, 5) }); }
      else if (bw >= 150 && bh >= 120 && Math.random() < 0.45) { // bâtiment ouvert : on peut entrer
        const T = 18, side = U.randInt(0, 3), dg = 84, dpos = U.rand(0.3, 0.7);
        const hw = (y, x1, x2, door) => { if (!door) return [{ x: x1, y, w: x2 - x1, h: T }]; const c = x1 + (x2 - x1) * dpos; return [{ x: x1, y, w: c - dg / 2 - x1, h: T }, { x: c + dg / 2, y, w: x2 - c - dg / 2, h: T }]; };
        const vw = (x, y1, y2, door) => { if (!door) return [{ x, y: y1, w: T, h: y2 - y1 }]; const c = y1 + (y2 - y1) * dpos; return [{ x, y: y1, w: T, h: c - dg / 2 - y1 }, { x, y: c + dg / 2, w: T, h: y2 - c - dg / 2 }]; };
        for (const w of [...hw(y0, x0, x0 + bw, side === 0), ...hw(y0 + bh - T, x0, x0 + bw, side === 1), ...vw(x0, y0 + T, y0 + bh - T, side === 2), ...vw(x0 + bw - T, y0 + T, y0 + bh - T, side === 3)]) obs.push({ ...w, kind: 'iwall', hue: 0 });
        decor.push({ kind: 'floor', x: x0, y: y0, w: bw, h: bh, hue: U.randInt(0, 2) });
        (decor.inside ||= []).push({ x: x0 + bw / 2, y: y0 + bh / 2 });
        if (Math.random() < 0.6) obs.push({ x: x0 + T + 10, y: y0 + T + 10, w: 50, h: 30, kind: 'crate' });
      }
      else obs.push({ x: x0, y: y0, w: bw, h: bh, kind: 'building', hue: U.randInt(0, 5) });
    } else if (roll < 0.8) { decor.push({ kind: 'park', x: x0, y: y0, w: bw, h: bh }); for (let k = 0; k < 4; k++) obs.push({ x: x0 + U.rand(20, bw - 60), y: y0 + U.rand(20, bh - 60), w: 40, h: 40, kind: 'tree' }); }
    else decor.push({ kind: 'lot', x: x0, y: y0, w: bw, h: bh });
  }
  for (let k = 0; k < 52; k++) {
    const horiz = Math.random() < 0.5, o = horiz ? { w: 84, h: 42 } : { w: 42, h: 84 };
    o.x = U.rand(40, W - 120); o.y = U.rand(40, H - 120); o.kind = Math.random() < 0.75 ? 'car' : 'crate'; o.hue = U.randInt(0, 6);
    if (o.kind === 'crate') { o.w = o.h = 40; }
    if (safeZone.some(z => U.circleRect(z, o)) || !freeOf(obs, o)) continue;
    obs.push(o);
  }
  for (let k = 0; k < 40; k++) decor.push({ kind: U.pick(['crack', 'puddle', 'trash', 'blood']), x: U.rand(0, W), y: U.rand(0, H), r: U.rand(10, 40), a: U.rand(0, 6.28) });
  for (let x = 140; x < W; x += 420) for (let y = 140; y < H; y += 380) decor.push({ kind: 'lamp', x: x - 70, y: y - 70 });
  if (theme === 'fire') { for (let k = 0; k < 26; k++) decor.push({ kind: 'blaze', x: U.rand(0, W), y: U.rand(0, H), r: U.rand(20, 50) }); for (const o of obs) if (o.kind === 'car' && Math.random() < 0.5) o.burning = true; }
  const inside = decor.inside || []; delete decor.inside;
  return { obs, decor, theme: theme || 'city', inside };
}
function mapForest(theme) {
  const obs = [], decor = [], snow = theme === 'snow';
  for (let k = 0; k < 10; k++) { const o = { x: U.rand(100, W - 300), y: U.rand(100, H - 260), w: U.rand(130, 200), h: U.rand(100, 150), kind: 'cabin', hue: U.randInt(0, 2) }; if (!safeZone.some(z => U.circleRect(z, o)) && freeOf(obs, o, 80)) obs.push(o); }
  for (let k = 0; k < 6; k++) decor.push({ kind: 'pond', x: U.rand(150, W - 150), y: U.rand(150, H - 150), r: U.rand(60, 130) });
  for (let k = 0; k < 400; k++) { const s = U.rand(34, 60); const o = { x: U.rand(20, W - 60), y: U.rand(20, H - 60), w: s, h: s, kind: Math.random() < 0.85 ? 'tree' : 'rock' }; if (!safeZone.some(z => U.circleRect(z, o)) && freeOf(obs, o, 34)) obs.push(o); }
  for (let k = 0; k < 28; k++) { const horiz = Math.random() < 0.5, o = { x: U.rand(50, W - 200), y: U.rand(50, H - 200), w: horiz ? 130 : 30, h: horiz ? 30 : 130, kind: 'log' }; if (!safeZone.some(z => U.circleRect(z, o)) && freeOf(obs, o, 30)) obs.push(o); }
  for (let k = 0; k < 120; k++) decor.push({ kind: U.pick(snow ? ['drift', 'drift', 'bones', 'ice'] : ['grass', 'grass', 'mushroom', 'flower', 'bones']), x: U.rand(0, W), y: U.rand(0, H), r: U.rand(8, 30), a: U.rand(0, 6.28) });
  if (!snow) for (let k = 0; k < 10; k++) decor.push({ kind: 'firefly', x: U.rand(0, W), y: U.rand(0, H) });
  else for (let x = 300; x < W; x += 600) for (let y = 300; y < H; y += 500) decor.push({ kind: 'lamp', x, y });
  return { obs, decor, theme: snow ? 'snow' : 'forest' };
}
function mapLab(theme) {
  const obs = [], decor = [];
  // grille de salles avec des portes
  const RX = 520, RY = 450, T = 26;
  for (let gx = 1; gx < W / RX; gx++) for (let y = 0; y < H; y += RY) {
    const door = U.rand(0.25, 0.65) * RY;
    obs.push({ x: gx * RX - T / 2, y, w: T, h: door - 60, kind: 'wall' }, { x: gx * RX - T / 2, y: y + door + 60, w: T, h: RY - door - 60, kind: 'wall' });
  }
  for (let gy = 1; gy < H / RY; gy++) for (let x = 0; x < W; x += RX) {
    const door = U.rand(0.25, 0.65) * RX;
    obs.push({ x, y: gy * RY - T / 2, w: door - 60, h: T, kind: 'wall' }, { x: x + door + 60, y: gy * RY - T / 2, w: RX - door - 60, h: T, kind: 'wall' });
  }
  for (let i = obs.length - 1; i >= 0; i--) { const o = obs[i]; if (o.w <= 4 || o.h <= 4 || safeZone.some(z => U.circleRect({ ...z, r: 200 }, o))) obs.splice(i, 1); }
  for (let k = 0; k < 62; k++) { const kind = U.pick(theme === 'hospital' ? ['bed', 'bed', 'bed', 'labtable', 'server'] : ['labtable', 'labtable', 'tank', 'barrel', 'server']); const o = { x: U.rand(60, W - 160), y: U.rand(60, H - 120), w: kind === 'labtable' ? 110 : kind === 'server' ? 50 : kind === 'bed' ? 56 : 44, h: kind === 'labtable' ? 50 : kind === 'server' ? 90 : kind === 'bed' ? 100 : 44, kind }; if (!safeZone.some(z => U.circleRect(z, o)) && freeOf(obs, o, 34)) obs.push(o); }
  for (let k = 0; k < 30; k++) decor.push({ kind: U.pick(['goo', 'stripes', 'vent', 'papers', 'blood']), x: U.rand(0, W), y: U.rand(0, H), r: U.rand(12, 40), a: U.rand(0, 6.28) });
  for (let x = 260; x < W; x += 520) for (let y = 225; y < H; y += 450) decor.push({ kind: 'lamp', x, y });
  return { obs, decor, theme: theme || 'lab' };
}
function mapPort() {
  const obs = [], decor = [];
  // rangées de conteneurs empilés, allées entre elles
  for (let x = 120; x < W - 200; x += 260) for (let y = 120; y < H - 120; y += 200) {
    if (Math.random() < 0.3) continue;
    const horiz = Math.random() < 0.7, o = { x, y, w: horiz ? 190 : 70, h: horiz ? 70 : 170, kind: 'container', hue: U.randInt(0, 5) };
    if (!safeZone.some(z => U.circleRect({ ...z, r: 320 }, o)) && freeOf(obs, o, 50)) obs.push(o);
  }
  for (let k = 0; k < 6; k++) { const o = { x: U.rand(100, W - 200), y: U.rand(100, H - 200), w: 90, h: 90, kind: 'crane' }; if (!safeZone.some(z => U.circleRect(z, o)) && freeOf(obs, o, 60)) obs.push(o); }
  for (let k = 0; k < 46; k++) { const o = { x: U.rand(50, W - 100), y: U.rand(50, H - 100), w: 44, h: 44, kind: Math.random() < 0.5 ? 'crate' : 'barrel' }; if (!safeZone.some(z => U.circleRect(z, o)) && freeOf(obs, o, 30)) obs.push(o); }
  for (let k = 0; k < 40; k++) decor.push({ kind: U.pick(['oil', 'crack', 'stripes', 'puddle', 'rope']), x: U.rand(0, W), y: U.rand(0, H), r: U.rand(14, 40), a: U.rand(0, 6.28) });
  for (let x = 200; x < W; x += 520) for (let y = 200; y < H; y += 450) decor.push({ kind: 'lamp', x, y });
  return { obs, decor, theme: 'port' };
}
function mapMilitary() {
  const obs = [], decor = [];
  for (let k = 0; k < 12; k++) { const o = { x: U.rand(80, W - 320), y: U.rand(80, H - 240), w: U.rand(180, 260), h: U.rand(120, 170), kind: 'bunker' }; if (!safeZone.some(z => U.circleRect(z, o)) && freeOf(obs, o, 120)) obs.push(o); }
  for (let k = 0; k < 9; k++) { const o = { x: U.rand(80, W - 200), y: U.rand(80, H - 140), w: 120, h: 64, kind: 'tank' }; if (!safeZone.some(z => U.circleRect(z, o)) && freeOf(obs, o, 60)) obs.push(o); }
  for (let k = 0; k < 60; k++) { const horiz = Math.random() < 0.5, o = { x: U.rand(50, W - 200), y: U.rand(50, H - 200), w: horiz ? U.rand(90, 160) : 30, h: horiz ? 30 : U.rand(90, 160), kind: 'sandbag' }; if (!safeZone.some(z => U.circleRect(z, o)) && freeOf(obs, o, 40)) obs.push(o); }
  for (let k = 0; k < 46; k++) { const o = { x: U.rand(50, W - 100), y: U.rand(50, H - 100), w: 46, h: 46, kind: Math.random() < 0.5 ? 'crate' : 'barrel' }; if (!safeZone.some(z => U.circleRect(z, o)) && freeOf(obs, o, 30)) obs.push(o); }
  decor.push({ kind: 'helipad', x: W / 2, y: H / 2, r: 120 });
  for (let k = 0; k < 40; k++) decor.push({ kind: U.pick(['tracks', 'crater', 'crack', 'oil']), x: U.rand(0, W), y: U.rand(0, H), r: U.rand(16, 50), a: U.rand(0, 6.28) });
  for (let k = 0; k < 22; k++) decor.push({ kind: 'lamp', x: U.rand(100, W - 100), y: U.rand(100, H - 100) });
  return { obs, decor, theme: 'military' };
}
// petits objets de décor (non bloquants), selon le thème
const PROPS = { city: ['bench', 'hydrant', 'bin', 'cone', 'bin'], fire: ['bin', 'cone', 'tire', 'hydrant'], forest: ['bush', 'bush', 'stump', 'stump'], snow: ['bush', 'stump', 'snowman'], lab: ['chair', 'bin', 'cone'], zero: ['bin', 'tire', 'cone'], hospital: ['chair', 'chair', 'bin'], port: ['tire', 'pallet', 'pallet', 'cone'], military: ['tire', 'pallet', 'cone'] };
function addProps(m) {
  const kinds = PROPS[m.theme] || PROPS.city;
  for (let k = 0, n = 0; k < 300 && n < 85; k++) {
    const x = U.rand(40, W - 40), y = U.rand(40, H - 40);
    if (m.obs.some(o => U.circleRect({ x, y, r: 26 }, o)) || U.dist(x, y, W / 2, H / 2) < 120) continue;
    m.decor.push({ kind: 'prop', p: U.pick(kinds), x: Math.round(x), y: Math.round(y), a: U.r2(U.rand(0, 6.28)) }); n++;
  }
  return m;
}
// bâtiments à étage : rez-de-chaussée fermé (une porte), escalier, terrasse avec parapet
const SMALL = new Set(['tree', 'rock', 'log', 'crate', 'barrel', 'car', 'sandbag', 'labtable', 'bed', 'server', 'tank', 'building', 'cabin', 'iwall', 'bunker', 'container']);
function addTowers(m, n) {
  m.towers = [];
  for (let k = 0; k < 400 && m.towers.length < n; k++) {
    const w = 290, h = 270, x = Math.round(U.rand(110, W - 110 - w)), y = Math.round(U.rand(110, H - 110 - h)), R = { x: x - 30, y: y - 30, w: w + 60, h: h + 60 };
    if (U.dist(x + w / 2, y + h / 2, W / 2, H / 2) < 400 || m.towers.some(t => U.dist(t.x, t.y, x, y) < 480)) continue;
    const hit = m.obs.filter(o => o.x < R.x + R.w && o.x + o.w > R.x && o.y < R.y + R.h && o.y + o.h > R.y);
    if (hit.some(o => !SMALL.has(o.kind))) continue;
    m.obs = m.obs.filter(o => !hit.includes(o));
    m.decor = m.decor.filter(d => !(d.x > R.x - 20 && d.x < R.x + R.w + 20 && d.y > R.y - 20 && d.y < R.y + R.h + 20) || d.kind === 'lamp');
    if (m.inside) m.inside = m.inside.filter(q => !(q.x > R.x && q.x < R.x + R.w && q.y > R.y && q.y < R.y + R.h));
    const T = ZL.TWALL, st = { x: x + T, y: y + T + 44, w: 56, h: h - 2 * T - 44 - 64 }, dx = x + 150, i = m.towers.length;
    m.towers.push({ x, y, w, h, st, hue: U.randInt(0, 5) });
    for (const o of [{ x, y, w, h: T }, { x, y: y + T, w: T, h: h - 2 * T }, { x: x + w - T, y: y + T, w: T, h: h - 2 * T }, { x, y: y + h - T, w: dx - x, h: T }, { x: dx + 86, y: y + h - T, w: x + w - dx - 86, h: T }]) m.obs.push({ ...o, kind: 'twall', lv: 0, tw: i });
    m.decor.push({ kind: 'floor', x: x + T, y: y + T, w: w - 2 * T, h: h - 2 * T, hue: 1 });
    // intérieur meublé du rez-de-chaussée (bloque seulement le rez-de-chaussée ; passage libre porte → escalier)
    for (const f of [{ x: x + 96, y: y + T, w: 120, h: 22, p: 'shelf' }, { x: x + 110, y: y + 96, w: 62, h: 40, p: 'table' }, { x: x + w - T - 30, y: y + 130, w: 30, h: 70, p: 'sofa' }]) m.obs.push({ ...f, kind: 'furn', lv: 0, tw: i, hue: U.randInt(0, 3) });
    (m.inside ||= []).push({ x: x + w - 70, y: y + 70 });
  }
  return m;
}
const TOWERS = { city: 9, fire: 9, forest: 9, snow: 9, port: 9, military: 9, lab: 6, hospital: 6, zero: 6 };
function makeMap(key) { const m = makeMap0(key); return addProps(addTowers(m, TOWERS[m.theme] ?? 3)); }
function setupMap(s, map) {
  s._map = map; s._towers = map.towers || [];
  s._obs0 = map.obs.filter(o => ZL.blocks(o, 0)); s._obs1 = map.obs.filter(o => ZL.blocks(o, 1)); s._obsHi = s._obs1.filter(o => o.kind !== 'twall');
  s._gridObs = [...s._obs0, ...s._towers.map(t => ({ x: t.st.x, y: t.st.y, w: t.st.w, h: t.st.h * 0.75 }))];
  s._grid = buildGrid(s._gridObs);
}
// niveau (0 sol, 1 étage, undefined = en l'air : touche tout)
const hOf = (s, e) => ZL.heightOf(e, s._towers), lvOf = (s, e) => ZL.levelOf(e, s._towers);
const canHit = (s, lv, z) => { if (lv == null) return true; const zl = lvOf(s, z); return zl === lv || (lv === 1 && zl === 0 && ZL.inTower(z.x, z.y, s._towers) < 0); };
const onGround = e => !e.lv && e.onSt == null;
const resetLv = e => { e.lv = 0; e.onSt = null; e.tw = null; };
function makeMap0(key) {
  if (key === 'forest') return mapForest();
  if (key === 'lab') return mapLab('lab');
  if (key === 'zero') return mapLab('zero');
  if (key === 'hospital') return mapLab('hospital');
  if (key === 'snow') return mapForest('snow');
  if (key === 'port') return mapPort();
  if (key === 'military') return mapMilitary();
  if (key === 'fire') return mapCity('fire');
  return mapCity('city');
}

// Grille de navigation (champ de flux vers les joueurs)
function buildGrid(obs) {
  const cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL), block = new Uint8Array(cols * rows);
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) { const c = { x: cx * CELL + CELL / 2, y: cy * CELL + CELL / 2, r: 14 }; if (obs.some(o => U.circleRect(c, o))) block[cy * cols + cx] = 1; }
  return { cols, rows, block, dist: new Int32Array(cols * rows) };
}
function flowField(s, G0, seeds) {
  const G = G0 || s._grid, { cols, rows, block, dist } = G;
  dist.fill(-1);
  const q = new Int32Array(cols * rows); let qh = 0, qt = 0;
  for (const p of seeds || s.players.filter(p => p.alive && !p.down).map(p => ZL.groundPoint(p, s._towers || []))) {
    const i = U.clamp(Math.floor(p.y / CELL), 0, rows - 1) * cols + U.clamp(Math.floor(p.x / CELL), 0, cols - 1);
    if (dist[i] < 0) { dist[i] = 0; q[qt++] = i; }
  }
  while (qh < qt) {
    const i = q[qh++], cx = i % cols, cy = (i / cols) | 0, d = dist[i] + 1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue; const j = ny * cols + nx; if (block[j] || dist[j] >= 0) continue; dist[j] = d; q[qt++] = j; }
  }
}
function flowDir(s, x, y, G0) {
  const { cols, rows, dist } = G0 || s._grid;
  const cx = U.clamp(Math.floor(x / CELL), 0, cols - 1), cy = U.clamp(Math.floor(y / CELL), 0, rows - 1);
  let best = dist[cy * cols + cx], bx = 0, by = 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    const d = dist[ny * cols + nx]; if (d < 0) continue;
    if (dx && dy && (dist[cy * cols + nx] < 0 || dist[ny * cols + cx] < 0)) continue;
    if (best < 0 || d < best) { best = d; bx = dx; by = dy; }
  }
  if (!bx && !by) return null;
  return { x: (cx + bx) * CELL + CELL / 2 - x, y: (cy + by) * CELL + CELL / 2 - y };
}
const inObs = (s, x, y, lv, hi) => (hi ? s._obsHi : lv === 0 ? s._obs0 : s._obs1).some(o => x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h);

// ---------------- Joueurs ----------------
function newPlayer(p, i, money) {
  return {
    id: p.id, name: p.name, color: p.color, x: W / 2 + (i % 4) * 44 - 66, y: H / 2 + Math.floor(i / 4) * 44, r: 16, a: 0,
    hp: 100, maxHp: 100, armor: 0, alive: true, down: false, downT: 0, revive: 0, money, earned: 0, kills: 0, deaths: 0, dmgDone: 0, revives: 0,
    owned: ['pistolet'], weapon: 'pistolet', ammo: { pistolet: { mag: 12, res: -1 } }, wl: { pistolet: 1 }, reloadT: 0, reloadW: null, shotT: 0, perks: {},
    grenades: 2, turrets: 0, barricades: 1, mines: 0, molotovs: 0, medkits: 1, reviveKit: 0, drone: false,
    input: { u: 0, d: 0, l: 0, r: 0, a: 0, f: 0 }, hurtT: 0, rage: 0, chill: 0, inv: 0, rapid: 0, souffleUsed: false, cls: null, abT: 0, sprint: 0, car: null, prog: null, psGain: 0, stam: 1, air: 0, jcd: 0, crouch: false, run: false, moving: false, lv: 0, onSt: null, tw: null,
  };
}
const perk = (p, k) => p.perks[k] || 0;
function wstat(p, k) {
  const w = WEAPONS[k], l = p.wl[k] || 1;
  return {
    ...w, dmg: w.dmg * (1 + 0.25 * (l - 1)) * (1 + 0.2 * perk(p, 'degats')) * (p.rage > 0 ? 2 : 1),
    mag: Math.round(w.mag * (1 + 0.2 * (l - 1)) * (1 + 0.25 * perk(p, 'chargeur'))),
    reload: w.reload * (1 - 0.1 * (l - 1)) * Math.pow(0.8, perk(p, 'recharge')),
    pierce: (w.pierce || 1) + (l >= MAXW ? 1 : 0), spread: w.spread * (l >= MAXW ? 0.7 : 1),
    rate: w.rate / (1 + 0.1 * perk(p, 'cadence')) / (p.rapid > 0 ? 2 : 1),
  };
}
const speedOf = p => 210 * (p.cls === 'eclaireur' ? 1.12 : 1) * (p.sprint > 0 ? 1.8 : 1) * (1 + 0.08 * perk(p, 'vitesse')) * (WEAPONS[p.weapon].slow || 1) * (p.reloadT > 0 ? 0.9 : 1) * (p.chill > 0 ? 0.6 : 1);
// sprint (Maj, endurance), accroupi (précis, lent), saut (Espace : franchit les obstacles bas, esquive ondes et flaques)
const JUMP = 0.55, LOW = ZL.LOW;
const moveMul = p => p.run ? 1.4 : p.crouch ? 0.55 : 1;
function moveState(p, inp, mv, dt) {
  p.moving = !!(mv.x || mv.y); p.jcd -= dt; p.air = Math.max(0, p.air - dt);
  if (inp.j && p.jcd <= 0 && !p.air) { p.air = JUMP; p.jcd = JUMP + 0.3; }
  p.crouch = !!inp.cr && !p.air;
  if (p.stam <= 0.02) p.tired = true; else if (p.stam >= 0.3) p.tired = false;
  p.run = !!inp.sp && p.moving && !p.crouch && !inp.f && !p.tired;
  p.stam = U.clamp(p.stam + (p.run ? -0.2 : 0.15) * dt, 0, 1);
}
const money = (s, p, n) => { const m = Math.round(n * (1 + 0.15 * perk(p, 'fortune')) * (s.modifier || s.forced ? 1.3 : 1)); p.money += m; p.earned += m; return m; };

function applyClass(s, p, cls) {
  p.cls = cls;
  if (cls === 'soldat' && !p.owned.includes('smg')) { p.owned.push('smg'); p.wl.smg = 1; p.ammo.smg = { mag: WEAPONS.smg.mag, res: WEAPONS.smg.reserve }; p.weapon = 'smg'; }
  if (cls === 'medecin') p.medkits += 2;
  if (cls === 'ingenieur') { p.turrets += 1; p.perks.ingenieur = Math.max(1, p.perks.ingenieur || 0); }
  if (cls === 'pyromane') p.molotovs += 3;
}
function applyLabo(p) { // améliorations permanentes au départ
  const u = p.prog?.up || {};
  p.maxHp = 100 + 10 * (u.pv || 0); p.hp = p.maxHp;
  p.money += 100 * (u.argent || 0); p.grenades += u.explo || 0; p.mines += u.explo || 0;
  const w = [null, 'revolver', 'smg', 'fusil'][u.arsenal || 0];
  if (w && !p.owned.includes(w)) { p.owned.push(w); p.wl[w] = 1; p.ammo[w] = { mag: WEAPONS[w].mag, res: WEAPONS[w].reserve }; p.weapon = w; }
}
function useAbility(s, p, ctx, tx, ty) {
  if (!p.cls || p.abT > 0 || !p.alive || p.down || p.car) return;
  p.abT = CLASSES[p.cls].cd;
  const X = U.clamp(+tx || p.x, 0, W), Y = U.clamp(+ty || p.y, 0, H);
  if (p.cls === 'soldat') { s.strikes.push(...Array.from({ length: 5 }, (_, k) => ({ x: X + U.rand(-90, 90), y: Y + U.rand(-90, 90), t: 1 + k * 0.25, owner: p.id }))); ctx.emit({ type: 'strike', x: X, y: Y }); }
  if (p.cls === 'medecin') { for (const q of s.players) if (q.alive && U.dist(q.x, q.y, p.x, p.y) < 220) { if (q.down) { q.down = false; q.hp = Math.round(q.maxHp * 0.5); q.inv = 2; ctx.emit({ type: 'revived', id: q.id, by: p.id }); } else q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.5); } ctx.emit({ type: 'healzone', x: p.x, y: p.y }); }
  if (p.cls === 'ingenieur') { addTurret(s, p, p.x + Math.cos(p.a) * 40, p.y + Math.sin(p.a) * 40, 1.5); ctx.emit({ type: 'place' }); }
  if (p.cls === 'eclaireur') { p.sprint = 3; p.inv = Math.max(p.inv, 3); ctx.emit({ type: 'sprint', id: p.id, x: p.x, y: p.y }); }
  if (p.cls === 'pyromane') { for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; s.hazards.push({ id: s.nid++, x: p.x + Math.cos(a) * 110, y: p.y + Math.sin(a) * 110, r: 55, kind: 'napalm', t: 6, dps: 55, team: 'p', owner: p.id }); } ctx.emit({ type: 'boom', x: Math.round(p.x), y: Math.round(p.y), r: 120 }); }
}
function addTurret(s, p, x, y, eng) { const am = Math.round(260 * eng); s.turrets.push({ id: s.nid++, x, y, a: p.a, hp: 300 * eng, ammo: am, maxAmmo: am, dmgMul: 1 + (eng - 1) * 0.6, cd: 0, owner: p.id, color: p.color }); }
function hurtPlayer(s, p, dmg, ctx, from, attacker) {
  if (!p.alive || p.down || dmg <= 0 || p.inv > 0) return;
  if (p.car) { const c = s.cars.find(c => c.id === p.car); if (c) { c.hp -= dmg; return; } }
  dmg *= s.diff.dmg;
  const ab = Math.min(p.armor, dmg * 0.6); p.armor -= ab; p.hp -= dmg - ab; p.hurtT = 0.3;
  if (attacker && perk(p, 'epines')) damageZombie(s, attacker, 15 * perk(p, 'epines') + dmg * 0.3, p, ctx, 'epines');
  ctx.emit({ type: 'hurt', id: p.id, x: from?.x, y: from?.y }, p.id);
  if (p.hp <= 0) {
    if (perk(p, 'souffle') && !p.souffleUsed) { p.souffleUsed = true; p.hp = 1; p.inv = 1.5; ctx.emit({ type: 'souffle', id: p.id, x: p.x, y: p.y }); return; }
    p.hp = 0;
    const others = s.players.filter(q => q !== p && q.alive && !q.down);
    if ((s.revive && others.length) || p.reviveKit) { p.down = true; p.downT = 30; p.revive = 0; ctx.emit({ type: 'down', id: p.id, x: p.x, y: p.y }); }
    else { p.alive = false; p.deaths++; ctx.emit({ type: 'dead', id: p.id, x: p.x, y: p.y }); }
  }
}

// ---------------- Vagues ----------------
const UNLOCK = { rapide: 2, chien: 3, rampant: 3, cracheur: 4, kamikaze: 5, toxique: 5, blinde: 6, sauteur: 6, lanceur: 7, hurleur: 7, spectre: 8, glacial: 8, soigneur: 9, electrique: 9, fouisseur: 10, invocateur: 11, rats: 4, diviseur: 6, enrage: 7, sangsue: 8, bouclier: 9, ombre: 10, carbonise: 12 };
function waveComposition(s) {
  const n = s.wave, players = Math.max(1, s.players.length), mod = s.modifier;
  let total = Math.round((8 + n * 4.5) * (0.6 + 0.4 * players) * s.diff.count * (hasMod(s, 'essaim') ? 1.8 : 1) * (s.mode === 'bossrush' ? 0.4 : 1));
  const pool = ['normal', 'normal', 'normal', ...Object.keys(UNLOCK).filter(t => n >= UNLOCK[t])];
  if (hasMod(s, 'blindes')) pool.push('blinde', 'blinde', 'blinde', 'brute');
  if (hasMod(s, 'toxique')) pool.push('toxique', 'toxique', 'cracheur', 'cracheur');
  if (hasMod(s, 'rapide')) pool.push('rapide', 'rapide', 'chien');
  if (s.mapKey === 'snow' && n >= 3) pool.push('glacial', 'glacial');
  if (s.mapKey === 'fire' && n >= 5) pool.push('carbonise', 'carbonise');
  if (s.mapKey === 'port' && n >= 2) pool.push('rats', 'rats');
  if (s.mapKey === 'hospital' && n >= 4) pool.push('sangsue', 'diviseur');
  const list = [];
  for (let i = 0; i < total; i++) {
    let t = U.pick(pool);
    if (n >= 3 && i % 14 === 13) t = 'brute';
    if (n >= 9 && i % 30 === 29) t = 'geant';
    if (hasMod(s, 'blindes') && i % 12 === 11 && n >= 5) t = 'geant';
    list.push(t);
  }
  U.shuffle(list);
  if (s.bossWave) list.splice(Math.floor(list.length / 2), 0, s.bossWave);
  return list;
}
function startWave(s, ctx) {
  s.wave++; s.phase = 'wave'; s.waveKills = 0;
  // chapitre (campagne) ou cycle de boss (survie)
  s.bossWave = null; s.modifier = null;
  if (s.mode === 'campagne') { const ch = CHAPTERS[s.chapter]; if (s.wave === (s.chapter + 1) * s.perChapter) s.bossWave = ch.boss; }
  else if (s.mode === 'horde') { /* géré après la composition */ }
  else if (s.mode === 'bossrush') s.bossWave = BOSS_CYCLE[(s.wave - 1) % BOSS_CYCLE.length];
  else if (s.wave % s.bossEvery === 0) s.bossWave = BOSS_CYCLE[(s.wave / s.bossEvery - 1) % BOSS_CYCLE.length];
  if (!s.bossWave && s.wave >= 4 && Math.random() < 0.35) s.modifier = U.pick(Object.keys(MODIFIERS));
  s.queue = waveComposition(s); s.spawnT = 0; s.waveTotal = s.queue.length;
  for (const p of s.players) if (!p.cls) applyClass(s, p, 'soldat');
  if (s.mode === 'horde') { s.bossWave = s.wave % 5 === 0 ? BOSS_CYCLE[(s.wave / 5 - 1) % BOSS_CYCLE.length] : null; if (s.bossWave) s.queue.splice(Math.floor(s.queue.length / 2), 0, s.bossWave); }
  startObjective(s, ctx);
  if (s.mode === 'roulette') for (const p of s.players) { // arme surprise à chaque vague
    const k = U.pick(WEAPON_ORDER.filter(w => w !== 'pistolet' && w !== p.weapon)), w = WEAPONS[k];
    if (!p.owned.includes(k)) { p.owned.push(k); p.wl[k] = 1; }
    p.ammo[k] = { mag: wstat(p, k).mag, res: w.reserve }; p.weapon = k; p.reloadT = 0; ctx.emit({ type: 'roulette', w: w.name, icon: w.icon }, p.id);
  }
  for (const t of s.turrets) t.ammo = Math.min(t.maxAmmo, t.ammo + t.maxAmmo * 0.5); // moitié du chargeur rendue entre les vagues
  placeBarrels(s);
  for (const p of s.players) {
    p.souffleUsed = false;
    if (!p.alive || p.down) { Object.assign(p, { alive: true, down: false, hp: Math.round(p.maxHp * 0.6), x: W / 2 + U.rand(-60, 60), y: H / 2 + U.rand(-60, 60) }); resetLv(p); }
  }
  ctx.emit({ type: 'wave', n: s.wave, boss: s.bossWave ? ZTYPES[s.bossWave].name : null, mod: s.modifier && MODIFIERS[s.modifier] });
}
function spawnZombie(s, type, at, elite) {
  const T = ZTYPES[type], n = s.wave;
  let x, y;
  if (at) { at = ZL.groundPoint(at, s._towers); x = U.clamp(at.x + U.rand(-40, 40), 20, W - 20); y = U.clamp(at.y + U.rand(-40, 40), 20, H - 20); }
  else for (let k = 0; k < 40; k++) {
    const side = U.randInt(0, 3), ref = k < 30 && U.pick(s.players.filter(p => p.alive));
    if (ref) { const a = Math.random() * 6.283, d = U.rand(650, 1100); x = U.clamp(ref.x + Math.cos(a) * d, 20, W - 20); y = U.clamp(ref.y + Math.sin(a) * d, 20, H - 20); if (ZL.inTower(x, y, s._towers) >= 0) continue; }
    else { x = side === 0 ? 20 : side === 1 ? W - 20 : U.rand(20, W - 20); y = side === 2 ? 20 : side === 3 ? H - 20 : U.rand(20, H - 20); }
    if (!s._map.obs.some(o => U.circleRect({ x, y, r: T.r + 4 }, o)) && s.players.every(p => U.dist(p.x, p.y, x, y) > 500)) break;
  }
  if (elite === undefined) elite = !T.boss && n >= 6 && Math.random() < (hasMod(s, 'elite') ? 0.25 : 0.04);
  const scale = (1 + n * 0.09) * s.diff.hp * (T.boss ? 0.5 + 0.35 * s.players.length : 1) * (hasMod(s, 'essaim') ? 0.6 : 1) * (elite ? 2.5 : 1);
  const hp = Math.round(T.hp * scale);
  const z = { id: s.nid++, type, x, y, r: T.r * (elite ? 1.15 : 1), hp, maxHp: hp, elite, speed: T.speed * (1 + Math.min(0.5, n * 0.015)) * U.rand(0.9, 1.1) * (hasMod(s, 'rapide') ? 1.35 : 1),
    atk: 0, a: 0, lv: 0, onSt: null, tw: null, _h: 0, burn: 0, burnBy: null, slowT: 0, frozen: 0, cryo: 0, special: U.rand(1, 3), sp2: U.rand(4, 7), sp3: U.rand(8, 12), stun: 0, buffT: 0, under: !!T.burrow, shield: 0, phase: 1, leapT: 0, bph: 1 };
  s.zombies.push(z);
  if (T.pack && !at) for (let k = 1; k < T.pack; k++) { const c = { ...z, id: s.nid++, x: x + U.rand(-30, 30), y: y + U.rand(-30, 30) }; s.zombies.push(c); }
  if (T.boss) s.bossId = z.id;
  return z;
}

function killZombie(s, z, killer, ctx, how) {
  if (z.dead) return;
  z.dead = true;
  const T = ZTYPES[z.type];
  if (killer) { killer.kills++; const prime = T.money * (1 + s.wave * 0.04) * (z.elite ? 3 : 1); for (const q of s.players) if (q !== killer && q.alive && !q.down) money(s, q, prime * 0.15); const m = money(s, killer, prime); ctx.emit({ type: 'money', id: killer.id, n: m, x: z.x, y: z.y }, killer.id); if (perk(killer, 'vampire')) killer.hp = Math.min(killer.maxHp, killer.hp + 2 * perk(killer, 'vampire')); }
  s.waveKills++; s.totalKills++;
  ctx.emit({ type: 'zdie', x: z.x, y: z.y, z: z.type, how, elite: z.elite });
  if (T.explode) explode(s, z.x, z.y, T.explode, 60, null, ctx, true);
  if (T.split) { for (let k = 0; k < 3; k++) spawnZombie(s, T.split, z, false); ctx.emit({ type: 'summon', x: z.x, y: z.y }); }
  if (T.cloud) s.hazards.push({ id: s.nid++, x: z.x, y: z.y, r: 90, kind: 'poison', t: 6, dps: 14, team: 'z' });
  if (T.shock) for (const p of s.players) if (U.dist(p.x, p.y, z.x, z.y) < 100) { hurtPlayer(s, p, 15, ctx, z); ctx.emit({ type: 'zap', pts: [[z.x, z.y], [p.x, p.y]] }); }
  if (T.boss) { ctx.emit({ type: 'bossDown', name: T.name, x: z.x, y: z.y }); s.bossId = null; for (const p of s.players) if (p.alive) money(s, p, 300); }
  // butin
  const luck = 1 + 0.4 * (killer ? perk(killer, 'chance') : 0) + (killer?.cls === 'eclaireur' ? 0.25 : 0) + 0.05 * (killer?.prog?.up?.chance || 0), r = Math.random() / luck;
  const drop = T.boss ? 'bombe' : z.elite && Math.random() < 0.5 ? U.pick(['munitions', 'rage', 'tirrapide', 'argent']) :
    r < 0.035 ? 'soin' : r < 0.07 ? 'munitions' : r < 0.08 ? 'rage' : r < 0.084 ? 'bombe' : r < 0.1 ? 'argent' : r < 0.106 ? 'gel' : r < 0.11 ? 'invincible' : r < 0.118 ? 'tirrapide' : null;
  if (drop) s.drops.push({ id: s.nid++, kind: drop, x: z.x, y: z.y, t: 25, lv: lvOf(s, z), h: Math.round(lvOf(s, z) * ZL.FLOOR) });
}
function explode(s, x, y, radius, dmg, owner, ctx, hurtsPlayers, lv) {
  if (owner && perk(owner, 'artificier')) { radius *= 1 + 0.3 * perk(owner, 'artificier'); dmg *= 1 + 0.3 * perk(owner, 'artificier'); }
  ctx.emit({ type: 'boom', x: Math.round(x), y: Math.round(y), r: Math.round(radius) });
  for (const z of s.zombies) { const d = U.dist(x, y, z.x, z.y); if (d < radius + z.r && canHit(s, lv, z)) damageZombie(s, z, dmg * (1 - d / (radius + z.r) * 0.5), owner, ctx, 'boom', true); }
  if (hurtsPlayers) for (const p of s.players) { const d = U.dist(x, y, p.x, p.y); if (d < radius && (lv == null || lvOf(s, p) === lv)) hurtPlayer(s, p, dmg * 0.6 * (1 - d / radius), ctx, { x, y }); }
  for (const o of s.xb || []) if (o.hp > 0 && U.dist(x, y, o.x, o.y) < radius) { o.hp = 0; o.by ||= owner; }
  for (const o of s.bx || []) if (U.dist(x, y, o.x, o.y) < radius) o.hp = 0;
  if (hurtsPlayers) for (const b of s.barricades) if (U.dist(x, y, b.x, b.y) < radius) b.hp -= dmg;
  if (hurtsPlayers && s.core && U.dist(x, y, s.core.x, s.core.y) < radius + 40) s.core.hp -= dmg * 0.6;
}
function damageZombie(s, z, dmg, owner, ctx, how, explosive) {
  if (z.dead || z.under || z.shield > 0) return;
  const T = ZTYPES[z.type];
  if (T.fireproof && (how === 'flame' || how === 'burn' || how === 'fire')) return;
  if (T.armor && !explosive && how !== 'flame' && how !== 'laser' && how !== 'tesla') dmg *= 1 - T.armor;
  if (owner && how !== 'epines' && Math.random() < 0.08 * perk(owner, 'critique')) { dmg *= 2.5; if (Math.random() < 0.3) ctx.emit({ type: 'crit', x: Math.round(z.x), y: Math.round(z.y) }, owner.id); }
  if (z.lit) dmg *= 1.3;
  if (owner) owner.dmgDone += dmg;
  z.hp -= dmg;
  if (z.hp <= 0) killZombie(s, z, owner, ctx, how);
}

// ---------------- Tirs ----------------
function acidPool(s, b, ctx) { s.hazards.push({ id: s.nid++, x: b.x, y: b.y, r: 70, kind: 'pacid', t: 4, dps: b.dmg * 1.2, team: 'p', owner: b.owner }); ctx.emit({ type: 'acid', x: Math.round(b.x), y: Math.round(b.y), k: 'acid' }); }
function fire(s, p, ctx) {
  const w = wstat(p, p.weapon), am = p.ammo[p.weapon];
  if (p.reloadT > 0 || p.shotT > 0) return;
  const lv = lvOf(s, p);
  // vue 3D : visée vers un toit depuis le sol → le tir passe au-dessus des murs et touche l'étage
  const hi = lv === 0 && (p.input.ah || 0) >= ZL.FLOOR - 20 && (w.beam || AIMED.has(w.kind));
  if (w.melee) {
    p.shotT = w.rate;
    for (const o of s.bx) if (o.hp > 0 && U.dist(p.x, p.y, o.x, o.y) < w.range + 18) o.hp -= w.dmg;
    for (const z of s.zombies) { if (z.dead || lvOf(s, z) !== lv) continue; const d = U.dist(p.x, p.y, z.x, z.y); if (d < w.range + z.r && Math.abs(U.angDiff(p.a, Math.atan2(z.y - p.y, z.x - p.x))) < 1.1) { damageZombie(s, z, w.dmg, p, ctx, 'melee'); z.stun = 0.25; ctx.emit({ type: 'blood', x: z.x, y: z.y, a: p.a }); } }
    ctx.emit({ type: 'swing', id: p.id, x: p.x, y: p.y, a: p.a });
    return;
  }
  if (am.mag <= 0) { startReload(p, ctx); return; }
  am.mag--; p.shotT = w.rate;
  const ox = p.x + Math.cos(p.a) * 22, oy = p.y + Math.sin(p.a) * 22;
  if (w.beam) {
    const dx = Math.cos(p.a), dy = Math.sin(p.a);
    let len = p.input.ad && !w.rail ? Math.min(w.range, p.input.ad) : w.range;
    if (!w.rail) for (const o of hi ? s._obsHi : lv ? s._obs1 : s._obs0) len = Math.min(len, U.rayRect(ox, oy, dx, dy, o));
    for (const z of s.zombies) { const t = U.rayCircle(ox, oy, dx, dy, z.x, z.y, z.r); if (t < len && (hi ? lvOf(s, z) === 1 : canHit(s, lv, z))) { damageZombie(s, z, w.dmg, p, ctx, 'laser'); z.slowT = 0.3; } }
    ctx.emit({ type: 'beam', id: p.id, x: ox, y: oy, x2: ox + dx * len, y2: oy + dy * len, rail: !!w.rail });
  } else if (w.tesla) {
    const chain = []; let cur = { x: p.x, y: p.y };
    const first = s.zombies.filter(z => !z.dead && !z.under && canHit(s, lv, z) && U.dist(p.x, p.y, z.x, z.y) < w.range && Math.abs(U.angDiff(p.a, Math.atan2(z.y - p.y, z.x - p.x))) < 0.6).sort((a, b) => U.dist(p.x, p.y, a.x, a.y) - U.dist(p.x, p.y, b.x, b.y))[0];
    if (first) { chain.push(first); cur = first; for (let k = 1; k < w.chain; k++) { const nx = s.zombies.filter(z => !z.dead && !z.under && !chain.includes(z) && U.dist(cur.x, cur.y, z.x, z.y) < 150).sort((a, b) => U.dist(cur.x, cur.y, a.x, a.y) - U.dist(cur.x, cur.y, b.x, b.y))[0]; if (!nx) break; chain.push(nx); cur = nx; } }
    chain.forEach((z, i) => { damageZombie(s, z, w.dmg * Math.pow(0.85, i), p, ctx, 'tesla'); z.stun = 0.2; });
    ctx.emit({ type: 'zapA', pts: [[ox, oy], ...chain.map(z => [Math.round(z.x), Math.round(z.y)])], miss: !first, a: p.a, x: ox, y: oy });
  } else {
    for (let k = 0; k < w.pellets; k++) {
      const a = p.a + (Math.random() - 0.5) * w.spread * 2 * postureSpread(p), range = AIMED.has(w.kind) && p.input.ad ? Math.min(w.range, p.input.ad) : w.range;
      s.bullets.push({ id: s.nid++, x: ox, y: oy, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, life: range / w.speed, dmg: w.dmg, owner: p.id, pierce: w.pierce, hit: [], lv: hi ? 1 : lv, hi, kind: w.kind, w: p.weapon, aoe: w.aoe || 0, bounces: w.kind === 'saw' ? 4 : 0 });
    }
  }
  ctx.emit({ type: 'shot', id: p.id, w: p.weapon, x: ox, y: oy, a: p.a });
  if (am.mag <= 0 && am.res !== 0) startReload(p, ctx);
}
// posture : accroupi = précis, en l'air ou en mouvement = moins précis
const postureSpread = p => (p.crouch ? 0.5 : 1) * (p.air > 0 ? 1.6 : 1) * (p.moving && !p.crouch ? 1.2 : 1);
const AIMED = new Set(['b', 'sniper', 'bolt', 'cryo']);
function startReload(p, ctx) {
  const w = wstat(p, p.weapon), am = p.ammo[p.weapon];
  if (w.melee) return;
  if (p.reloadT > 0 || am.mag >= w.mag || am.res === 0) { if (am.res === 0 && am.mag <= 0) { ctx.emit({ type: 'empty' }, p.id); p.shotT = 0.5; } return; }
  p.reloadT = w.reload; p.reloadW = p.weapon;
  ctx.emit({ type: 'reload', id: p.id }, p.id);
}

// ---------------- Boss ----------------
function bossPhase(s, z, ctx) {
  const f = z.hp / z.maxHp, ph = f > 0.66 ? 1 : f > 0.33 ? 2 : 3;
  if (ph <= z.bph) return;
  z.bph = ph; z.shield = 2.5; z.speed *= 1.12; z.dmgMul = 1 + 0.2 * (ph - 1);
  for (let k = 0; k < 1 + ph; k++) spawnZombie(s, U.pick(['brute', 'rapide', 'hurleur', 'cracheur']), z, true);
  ctx.emit({ type: 'phase', name: ZTYPES[z.type].name, n: ph }); ctx.emit({ type: 'roar', x: z.x, y: z.y, big: true });
}
function recordWeekly(s, ctx) {
  if (s.mode !== 'hebdo' || !ctx.shared || s.weeklySaved) return;
  s.weeklySaved = true;
  const B = ctx.shared('weekly'); if (B.week !== s.weekly.wk) { B.week = s.weekly.wk; B.best = []; }
  for (const p of s.players) {
    const prev = B.best.find(e => e.name === p.name);
    const e = { name: p.name, wave: s.wave, kills: p.kills, at: ctx.now() };
    if (!prev) B.best.push(e); else if (e.wave > prev.wave || (e.wave === prev.wave && e.kills > prev.kills)) Object.assign(prev, e);
  }
  B.best.sort((a, b) => b.wave - a.wave || b.kills - a.kills); B.best = B.best.slice(0, 30);
  ctx.saveShared('weekly'); s.board = B.best.slice(0, 10);
  ctx.emit({ type: 'weekly', board: s.board });
}
function bossAI(s, z, tgt, best, dt, ctx) {
  const T = ZTYPES[z.type], targets = s.players.filter(p => p.alive && !p.down);
  const pk = 1 + 0.3 * ((z.bph || 1) - 1); z.special -= dt * pk; z.sp2 -= dt * pk; z.sp3 -= dt * pk;
  const aim = Math.atan2(tgt.y - z.y, tgt.x - z.x);
  const fan = (n, spread, kind, speed, dmg, extra = {}) => { for (let k = 0; k < n; k++) { const a = aim + (k - (n - 1) / 2) * spread; s.eproj.push({ id: s.nid++, kind, x: z.x, y: z.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 2.2, dmg, ...extra }); } };
  const radial = (n, kind, speed, dmg, extra = {}) => { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + z.a; s.eproj.push({ id: s.nid++, kind, x: z.x, y: z.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 2.5, dmg, ...extra }); } };
  let speedMul = 1;
  const type = z.type === 'patient' ? (z.phase === 1 ? 'abomination' : 'patient2') : z.type;
  if (z.type === 'patient' && z.phase === 1 && z.hp < z.maxHp * 0.5) { z.phase = 2; z.speed *= 1.35; ctx.emit({ type: 'roar', x: z.x, y: z.y, big: true }); ctx.emit({ type: 'phase', name: T.name }); for (let k = 0; k < 4; k++) spawnZombie(s, U.pick(['brute', 'sauteur', 'hurleur']), z, true); }
  switch (type) {
    case 'abomination':
      if (z.special <= 0) { z.special = U.rand(5, 8); z.charge = 1.7; ctx.emit({ type: 'roar', x: z.x, y: z.y }); }
      if (z.charge > 0) { z.charge -= dt; speedMul = z.charge > 1.2 ? 0 : 2.4; /* 0,5 s d'élan pour esquiver */ if (z.charge <= 0) { s.rings.push({ id: s.nid++, x: z.x, y: z.y, r: 10, max: 260, sp: 520, dmg: 25, hit: [] }); for (let k = 0; k < 2; k++) spawnZombie(s, 'rapide', z); } }
      if (z.type === 'patient' && z.sp2 <= 0) { z.sp2 = 4; fan(7, 0.16, 'acid', 420, 14, { puddle: true }); }
      break;
    case 'reine':
      if (best < 280) speedMul = -0.7; else if (best < 420) speedMul = 0.2;
      if (z.special <= 0) { z.special = 2.8; fan(7, 0.14, 'acid', 430, 14, { puddle: true }); ctx.emit({ type: 'spit', x: z.x, y: z.y }); }
      if (z.sp2 <= 0) { z.sp2 = 12; for (let k = 0; k < 3; k++) spawnZombie(s, 'cracheur', z); ctx.emit({ type: 'summon', x: z.x, y: z.y }); }
      if (z.sp3 <= 0) { z.sp3 = 9; radial(16, 'acid', 300, 12, { puddle: true }); }
      break;
    case 'necro':
      if (z.special <= 0) { // téléportation près d'un joueur
        z.special = 9; const p = U.pick(targets); const a = Math.random() * 6.28;
        const nx = U.clamp(p.x + Math.cos(a) * 260, 60, W - 60), ny = U.clamp(p.y + Math.sin(a) * 260, 60, H - 60);
        if (!inObs(s, nx, ny, 0) && ZL.inTower(nx, ny, s._towers) < 0) { ctx.emit({ type: 'tp', x: z.x, y: z.y, x2: nx, y2: ny }); z.x = nx; z.y = ny; resetLv(z); z.shield = 2.5; }
      }
      if (z.sp2 <= 0) { z.sp2 = 10; for (let k = 0; k < 5 + s.players.length; k++) spawnZombie(s, U.pick(['normal', 'normal', 'rapide', 'spectre']), z); ctx.emit({ type: 'summon', x: z.x, y: z.y }); }
      if (z.sp3 <= 0) { z.sp3 = 3.5; fan(3, 0.25, 'shadow', 380, 16); }
      if (best < 200) speedMul = 0.3;
      break;
    case 'mastodonte':
      if (z.special <= 0) { z.special = 6; s.rings.push({ id: s.nid++, x: z.x, y: z.y, r: 20, max: 480, sp: 460, dmg: 30, hit: [] }); ctx.emit({ type: 'roar', x: z.x, y: z.y }); }
      if (z.sp2 <= 0) { z.sp2 = 3.5; fan(1, 0, 'rock', 520, 30, { aoe: 90 }); }
      break;
    case 'brasier':
      z.fireT = (z.fireT || 0) - dt;
      if (z.fireT <= 0) { z.fireT = 0.4; s.hazards.push({ id: s.nid++, x: z.x, y: z.y, r: 46, kind: 'fire', t: 5, dps: 20, team: 'z' }); }
      if (z.special <= 0) { z.special = 6.5; radial(14, 'fire', 360, 16); ctx.emit({ type: 'roar', x: z.x, y: z.y }); }
      if (z.sp2 <= 0) { z.sp2 = 3; fan(5, 0.12, 'fire', 460, 14); }
      break;
    case 'faucheur':
      if (z.special <= 0) { z.special = U.rand(4, 6); z.charge = 0.6; ctx.emit({ type: 'roar', x: z.x, y: z.y }); }
      if (z.charge > 0) { z.charge -= dt; speedMul = 4.5; if (z.charge <= 0) radial(12, 'shadow', 340, 15); }
      if (z.sp2 <= 0) { z.sp2 = 11; for (let k = 0; k < 2 + s.players.length; k++) spawnZombie(s, 'ombre', z); ctx.emit({ type: 'summon', x: z.x, y: z.y }); }
      if (z.sp3 <= 0) { z.sp3 = 2.6; fan(3, 0.2, 'shadow', 420, 14); }
      break;
    case 'yeti':
      z.leapT -= dt;
      if (z.special <= 0) { z.special = 5.5; s.rings.push({ id: s.nid++, x: z.x, y: z.y, r: 20, max: 420, sp: 420, dmg: 24, hit: [], ice: true }); ctx.emit({ type: 'roar', x: z.x, y: z.y }); }
      if (z.sp2 <= 0) { z.sp2 = 2.8; fan(5, 0.13, 'ice', 480, 14); }
      if (z.sp3 <= 0 && best > 160) { z.sp3 = 7; z.leapT = 0.5; z.leapA = aim; ctx.emit({ type: 'leap', x: z.x, y: z.y }); }
      break;
    case 'leviathan':
      if (z.special <= 0) { z.special = 3.2; fan(1, 0, 'rock', 500, 32, { aoe: 100 }); }
      if (z.sp2 <= 0) { z.sp2 = 9; radial(16, 'acid', 300, 13, { puddle: true }); ctx.emit({ type: 'spit', x: z.x, y: z.y }); }
      if (z.sp3 <= 0) { z.sp3 = 13; for (let k = 0; k < 2; k++) spawnZombie(s, 'rats', z); spawnZombie(s, 'diviseur', z); ctx.emit({ type: 'summon', x: z.x, y: z.y }); }
      if (best < 240) speedMul = 0.4;
      break;
    case 'patient2':
      if (z.special <= 0) { z.special = 6; radial(18, 'fire', 380, 16); }
      if (z.sp2 <= 0) { z.sp2 = 3; fan(7, 0.15, 'acid', 450, 14, { puddle: true }); }
      if (z.sp3 <= 0) { z.sp3 = 8; const p = U.pick(targets); const a = Math.random() * 6.28, nx = U.clamp(p.x + Math.cos(a) * 240, 60, W - 60), ny = U.clamp(p.y + Math.sin(a) * 240, 60, H - 60); if (!inObs(s, nx, ny, 0) && ZL.inTower(nx, ny, s._towers) < 0) { ctx.emit({ type: 'tp', x: z.x, y: z.y, x2: nx, y2: ny }); z.x = nx; z.y = ny; resetLv(z); } s.rings.push({ id: s.nid++, x: z.x, y: z.y, r: 20, max: 360, sp: 500, dmg: 25, hit: [] }); for (let k = 0; k < 2; k++) spawnZombie(s, U.pick(['chien', 'sauteur']), z); }
      break;
  }
  return speedMul;
}

// voitures et coffres à fouiller
function freeSpot(s, r) { let x, y; for (let k = 0; k < 60; k++) { x = U.rand(120, W - 120); y = U.rand(120, H - 120); if (!s._map.obs.some(o => U.circleRect({ x, y, r }, o)) && !(s._towers || []).some(t => U.circleRect({ x, y, r: r + 24 }, t)) && U.dist(x, y, W / 2, H / 2) > 200) break; } return { x, y }; }
function placeBarrels(s, n = 16) { // barils explosifs : tirez dessus (attention, ils blessent aussi les joueurs)
  s.xb ||= [];
  for (let k = s.xb.length; k < n; k++) { const p = freeSpot(s, 30); if (!s.xb.some(o => U.dist(o.x, o.y, p.x, p.y) < 60)) s.xb.push({ id: s.nid++, x: p.x, y: p.y, r: 16, hp: 60 }); }
  // caisses en bois cassables (tir, mêlée, explosion) : parfois un bonus dedans
  s.bx ||= [];
  for (let k = s.bx.length; k < 24; k++) { const p = freeSpot(s, 30); if (!s.bx.some(o => U.dist(o.x, o.y, p.x, p.y) < 50)) s.bx.push({ id: s.nid++, x: p.x, y: p.y, r: 18, hp: 70 }); }
}
// postes de ravitaillement : restez 1,5 s dessus (munitions ou soins), puis 45 s de recharge
function placeStations(s) {
  s.sup = [];
  for (const kind of ['ammo', 'ammo', 'med']) { const p = freeSpot(s, 30); s.sup.push({ id: s.nid++, x: p.x, y: p.y, kind, lv: 0, cd: 0, prog: 0 }); }
  s._towers.forEach((t, i) => s.sup.push({ id: s.nid++, x: t.x + t.w - 70, y: t.y + t.h / 2, kind: i % 2 ? 'med' : 'ammo', lv: 1, tw: i, cd: 0, prog: 0 }));
}
function propsTick(s, dt, ctx) {
  for (const o of s.bx) if (o.hp <= 0) {
    o.done = true; ctx.emit({ type: 'boxBreak', x: Math.round(o.x), y: Math.round(o.y) });
    if (Math.random() < 0.4) s.drops.push({ id: s.nid++, kind: U.pick(['munitions', 'munitions', 'soin', 'argent', 'tirrapide']), x: o.x, y: o.y, t: 25, lv: 0, h: 0 });
  }
  s.bx = s.bx.filter(o => !o.done);
  for (const st of s.sup) {
    st.cd = Math.max(0, st.cd - dt);
    const p = st.cd ? null : s.players.find(q => q.alive && !q.down && !q.car && lvOf(s, q) === st.lv && U.dist(q.x, q.y, st.x, st.y) < 42);
    st.prog = p ? st.prog + dt : Math.max(0, st.prog - dt * 2);
    if (p && st.prog >= 1.5) {
      st.prog = 0; st.cd = 45;
      if (st.kind === 'ammo') for (const k of p.owned) { const w = WEAPONS[k]; if (w.reserve > 0) p.ammo[k].res += Math.ceil(w.reserve / 2); }
      else { p.hp = p.maxHp; p.armor = Math.min(150, p.armor + 25); }
      ctx.emit({ type: 'pickup', kind: st.kind === 'ammo' ? 'munitions' : 'soin', by: p.id, x: st.x, y: st.y });
    }
  }
}
// véhicules (touche C) : chacun son style de conduite
const VEHICLES = {
  voiture: { name: 'Voiture', hp: 700, vmax: 460, acc: 430, turn: 2.6, r: 30, ram: 0.45, armor: 1 },
  quad:    { name: 'Quad', hp: 380, vmax: 590, acc: 620, turn: 3.4, r: 22, ram: 0.32, armor: 1.2 },
  pickup:  { name: 'Pick-up', hp: 1000, vmax: 420, acc: 380, turn: 2.3, r: 34, ram: 0.55, armor: 0.85 },
  camion:  { name: 'Camion blindé', hp: 1700, vmax: 320, acc: 270, turn: 1.8, r: 42, ram: 0.85, armor: 0.5 },
};
const VT = c => VEHICLES[c.type] || VEHICLES.voiture;
function placeExtras(s) {
  s.cars = []; s.chests = []; s.xb = []; s.bx = []; placeBarrels(s); placeStations(s);
  for (const type of U.shuffle(Object.keys(VEHICLES))) { const V = VEHICLES[type], p = freeSpot(s, V.r + 20); s.cars.push({ id: s.nid++, type, x: p.x, y: p.y, a: Math.random() * 6.28, v: 0, hp: V.hp, max: V.hp, driver: null, color: U.pick(['#dc2626', '#2563eb', '#16a34a', '#eab308']) }); }
  for (const p of (s._map.inside || []).slice(0, 5)) s.chests.push({ id: s.nid++, x: p.x, y: p.y, open: false, inside: true });
  for (let k = 0; k < 9; k++) { const p = freeSpot(s, 30); s.chests.push({ id: s.nid++, x: p.x, y: p.y, open: false }); }
}
function startObjective(s, ctx) {
  s.objective = null; s.survivor = null;
  if (!s.objectives || s.mode === 'horde' || s.wave < 2 || s.bossWave || Math.random() > 0.5) return;
  const kind = U.pick(Object.keys(OBJECTIVES)), p = freeSpot(s, 70);
  const o = { kind, x: p.x, y: p.y, prog: 0, need: kind === 'generateur' ? 12 : kind === 'zone' ? 20 : kind === 'caisses' ? 3 : 1, r: kind === 'zone' ? 140 : 70, done: false };
  if (kind === 'caisses') o.items = Array.from({ length: 3 }, () => ({ ...freeSpot(s, 30), taken: false }));
  if (kind === 'survivant') s.survivor = { x: p.x, y: p.y, hp: 260, max: 260 };
  s.objective = o;
  ctx.emit({ type: 'objective', kind, text: OBJECTIVES[kind].name });
}
function objectiveTick(s, dt, ctx) {
  const o = s.objective; if (!o || o.done || s.phase !== 'wave') return;
  const alive = s.players.filter(p => p.alive && !p.down);
  if (o.kind === 'generateur') { if (alive.some(p => U.dist(p.x, p.y, o.x, o.y) < 80)) o.prog += dt; }
  if (o.kind === 'zone') { if (alive.some(p => U.dist(p.x, p.y, o.x, o.y) < o.r)) o.prog += dt; }
  if (o.kind === 'caisses') { for (const it of o.items) if (!it.taken && alive.some(p => U.dist(p.x, p.y, it.x, it.y) < 40)) { it.taken = true; o.prog++; ctx.emit({ type: 'pickup', kind: 'munitions', by: null, x: it.x, y: it.y }); } }
  if (o.kind === 'survivant') {
    const sv = s.survivor; if (!sv) return;
    const lead = alive.filter(p => U.dist(p.x, p.y, sv.x, sv.y) < 260).sort((a, b) => U.dist(a.x, a.y, sv.x, sv.y) - U.dist(b.x, b.y, sv.x, sv.y))[0];
    if (lead && U.dist(lead.x, lead.y, sv.x, sv.y) > 50) { const d = U.dist(lead.x, lead.y, sv.x, sv.y); sv.x += (lead.x - sv.x) / d * 150 * dt; sv.y += (lead.y - sv.y) / d * 150 * dt; for (const ob of s._map.obs) U.pushOutRect(Object.assign(sv, { r: 14 }), ob); }
    for (const z of s.zombies) if (!z.dead && !z.under && U.dist(z.x, z.y, sv.x, sv.y) < z.r + 18) sv.hp -= 14 * s.diff.dmg * dt;
    if (sv.hp <= 0) { o.done = true; o.failed = true; s.survivor = null; ctx.emit({ type: 'objectiveEnd', ok: false, text: 'Le survivant est mort…' }); return; }
    if (U.dist(sv.x, sv.y, W / 2, H / 2) < 140) o.prog = 1;
  }
  if (o.prog >= o.need) {
    o.done = true; s.survivor = null;
    for (const p of s.players) if (p.alive) money(s, p, 250 + s.wave * 25);
    s.drops.push({ id: s.nid++, kind: 'munitions', x: o.x, y: o.y, t: 25 }, { id: s.nid++, kind: U.pick(['rage', 'tirrapide', 'invincible', 'soin']), x: o.x + 30, y: o.y, t: 25 });
    ctx.emit({ type: 'objectiveEnd', ok: true, text: `${OBJECTIVES[o.kind].name} : réussi ! (+${250 + s.wave * 25} $ chacun)` });
  }
}
function extrasTick(s, dt, ctx) {
  // frappes aériennes
  for (const st of s.strikes) { st.t -= dt; if (st.t <= 0) { st.done = true; explode(s, st.x, st.y, 130, 280 + s.wave * 8, s.players.find(p => p.id === st.owner), ctx, false); } }
  s.strikes = s.strikes.filter(st => !st.done);
  // coffres
  for (const c of s.chests) if (!c.open) for (const p of s.players) if (p.alive && !p.down && !p.car && onGround(p) && U.dist(p.x, p.y, c.x, c.y) < 42) {
    c.open = true;
    const unowned = WEAPON_ORDER.filter(k => !p.owned.includes(k) && WEAPONS[k].tier >= 1 && WEAPONS[k].tier <= 3), r = Math.random(); let label;
    if (r < 0.45 && unowned.length) { const k = U.pick(unowned); p.owned.push(k); p.wl[k] = 1; p.ammo[k] = { mag: wstat(p, k).mag, res: WEAPONS[k].reserve }; label = `${WEAPONS[k].icon} ${WEAPONS[k].name}`; }
    else if (r < 0.7) { p.grenades += 2; p.molotovs += 1; label = '💣 2 grenades + 🍾 1 molotov'; }
    else if (r < 0.85) { p.armor = Math.min(150, p.armor + 75); label = '🛡️ +75 armure'; }
    else { const m = money(s, p, 200 + s.wave * 30); label = `💰 +${m} $`; }
    ctx.emit({ type: 'chest', x: c.x, y: c.y, by: p.id, label }); break;
  }
  // voitures
  for (const c of s.cars) {
    if (c.hp <= 0) continue;
    const d = s.players.find(p => p.id === c.driver && p.alive && !p.down);
    if (!d) { c.driver = null; c.v *= Math.pow(0.2, dt); }
    else {
      const inp = d.input || {}, V = VT(c);
      c.v += ((inp.u ? V.acc : 0) - (inp.d ? V.acc * 0.6 : 0)) * dt * 1.6 - c.v * 0.9 * dt;
      c.v = U.clamp(c.v, -V.vmax * 0.48, V.vmax);
      c.a += ((inp.r ? 1 : 0) - (inp.l ? 1 : 0)) * V.turn * dt * U.clamp(c.v / 200, -1, 1);
    }
    c.x += Math.cos(c.a) * c.v * dt; c.y += Math.sin(c.a) * c.v * dt;
    c.x = U.clamp(c.x, 40, W - 40); c.y = U.clamp(c.y, 40, H - 40);
    const V = VT(c), body = { x: c.x, y: c.y, r: V.r };
    for (const o of s._map.obs) if (U.pushOutRect(body, o)) { c.hp -= Math.abs(c.v) * 0.05; c.v *= -0.3; }
    c.x = body.x; c.y = body.y;
    for (const z of s.zombies) {
      if (z.dead || z.under || U.dist(z.x, z.y, c.x, c.y) > z.r + V.r) continue;
      if (Math.abs(c.v) > 110) { const a = Math.atan2(z.y - c.y, z.x - c.x); damageZombie(s, z, Math.abs(c.v) * V.ram * (ZTYPES[z.type].boss ? 0.3 : 1), d, ctx, 'car', true); z.x += Math.cos(a) * 40; z.y += Math.sin(a) * 40; z.stun = 0.4; c.v *= 0.93; ctx.emit({ type: 'blood', x: Math.round(z.x), y: Math.round(z.y), a }); }
      c.hp -= ZTYPES[z.type].dmg * dt * 1.2 * V.armor;
    }
    if (d) { d.x = c.x; d.y = c.y; }
    if (c.hp <= 0) { if (d) { d.car = null; hurtPlayer(s, d, 30, ctx, c); } c.driver = null; explode(s, c.x, c.y, 140, 200, d, ctx, false); }
  }
}
function finishProgress(s, ctx) {
  recordWeekly(s, ctx);
  for (const p of s.players) {
    if (!p.prog || p.psGained) continue;
    p.psGained = true;
    p.psGain = s.wave * 8 + Math.floor(p.kills / 4) + (s.win ? 200 : 0) + (s.mode === 'horde' ? s.wave * 4 : 0);
    if (p.guest) continue;
    p.prog.ps += p.psGain; p.prog.best = Math.max(p.prog.best || 0, s.wave); p.prog.games = (p.prog.games || 0) + 1;
    ctx.save?.(p.id, p.prog);
  }
}

// changement de chapitre (campagne)
function nextChapter(s, ctx) {
  s.chapter++;
  const ch = CHAPTERS[s.chapter];
  setupMap(s, makeMap(ch.map)); s.mapKey = ch.map;
  s.zombies = []; s.bullets = []; s.eproj = []; s.hazards = []; s.rings = []; s.turrets = []; s.barricades = []; s.mines = []; s.drops = []; s.crate = null; s.strikes = []; s.objective = null; s.survivor = null;
  for (const p of s.players) p.car = null;
  placeExtras(s);
  s.players.forEach((p, i) => { Object.assign(p, { x: W / 2 + (i % 4) * 44 - 66, y: H / 2 + Math.floor(i / 4) * 44 }); resetLv(p); p.grenades += 2; money(s, p, 250); });
  ctx.emit({ type: 'map', map: s._map, key: ch.map, chapter: s.chapter + 1, name: ch.name });
}

// =====================================================================
module.exports = {
  id: 'zombie',
  name: 'Zombie Survival',
  description: 'Survivez ensemble aux hordes : campagne de 9 chapitres, 9 boss, 23 armes améliorables, 26 types de zombies, 7 modes.',
  category: 'Action', icon: '🧟', color: '#65a30d', order: 12, joinInProgress: true,
  tags: ['🤝 Coopération', '🔫 23 armes', '👹 9 boss'],
  rules: `<ul><li><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> bouger · souris viser · clic tirer · <kbd>R</kbd> recharger · molette / <kbd>1</kbd>–<kbd>9</kbd> armes</li>
    <li><kbd>Maj</kbd> sprint (endurance) · <kbd>Espace</kbd> saut : franchit voitures, caisses, sacs de sable et esquive les ondes de choc et les flaques · <kbd>A</kbd> accroupi : tir bien plus précis · 🔥 barils rouges : tirez dessus pour les faire exploser (attention, ça blesse aussi) · armes améliorables jusqu’au niveau 5</li>
    <li><kbd>B</kbd> boutique · <kbd>G</kbd> grenade · <kbd>V</kbd> molotov · <kbd>X</kbd> mine · <kbd>T</kbd> tourelle · <kbd>F</kbd> barricade · <kbd>H</kbd> trousse de soin</li>
    <li><b>Campagne</b> : 9 chapitres sur 9 cartes (ville, forêt, labo, hôpital, base, village gelé, port, ville en flammes, zone zéro), chacun terminé par un boss. <b>Survie</b> : vagues infinies. <b>Ruée des boss</b> et <b>Roulette des armes</b> en plus.</li>
    <li>Améliorez vos armes (3 niveaux), achetez des atouts, ramassez les bonus et les largages. Relevez vos coéquipiers à terre !</li>
    <li><b>5 classes</b> (Soldat, Médecin, Ingénieur, Éclaireur, Pyromane) avec une capacité spéciale sur <kbd>E</kbd>. <kbd>C</kbd> monter / descendre d’un véhicule pour écraser les zombies : voiture, quad (rapide mais fragile), pick-up, camion blindé (lent mais très solide).</li>
    <li><b>Bâtiments à étage</b> meublés : escalier vers la terrasse, station de ravitaillement sur le toit. En vue 3D, visez un zombie sur un toit pour tirer au-dessus des murs.</li>
    <li><b>Défense de la base</b> : protégez le générateur, construisez murs <kbd>N</kbd>, pièges <kbd>K</kbd>, projecteurs <kbd>L</kbd>, réparez <kbd>U</kbd>. <b>Défi de la semaine</b> : carte et modificateurs imposés, classement commun.</li>
    <li>Les boss ont <b>3 phases</b> et un <b>point faible</b> lumineux dans le dos (dégâts ×2,2). Certains bâtiments sont ouverts : fouillez-les !</li>
    <li>Fouillez les <b>coffres</b>, remplissez les <b>objectifs</b> de vague, et gagnez des <b>points de survie</b> pour des améliorations permanentes (sauvegardées dans votre compte).</li></ul>`,
  settings: [
    { key: 'mode', label: 'Mode', type: 'select', default: 'campagne', options: [{ v: 'campagne', l: 'Campagne (6 chapitres)' }, { v: 'survie', l: 'Survie infinie' }, { v: 'horde', l: 'Horde sans pause' }, { v: 'defense', l: 'Défense de la base' }, { v: 'hebdo', l: 'Défi de la semaine' }, { v: 'bossrush', l: 'Ruée des boss (9 boss)' }, { v: 'roulette', l: 'Roulette des armes' }], help: 'Défense : protégez le générateur, construisez murs, pièges et projecteurs. Défi de la semaine : carte et modificateurs imposés, classement commun. Ruée des boss : un boss à chaque vague, battez les 9. Roulette : une arme surprise à chaque vague.' },
    { key: 'objectives', label: 'Objectifs pendant les vagues', type: 'toggle', default: true, help: 'Générateur, zone à tenir, survivant à escorter, matériel à récupérer.' },
    { key: 'start', label: 'Chapitre de départ (Campagne)', type: 'select', default: 0, options: CHAPTERS.map((c, i) => ({ v: i, l: `${i + 1}. ${c.name}` })) },
    { key: 'map', label: 'Carte (hors Campagne)', type: 'select', default: 'city', options: Object.entries(MAP_NAMES).map(([v, l]) => ({ v, l })) },
    { key: 'difficulty', label: 'Difficulté', type: 'select', default: 'normal', options: [{ v: 'facile', l: 'Facile' }, { v: 'normal', l: 'Normal' }, { v: 'difficile', l: 'Difficile' }, { v: 'cauchemar', l: 'Cauchemar' }] },
    { key: 'perChapter', label: 'Vagues par chapitre (Campagne)', type: 'select', default: 4, options: [{ v: 3, l: '3' }, { v: 4, l: '4' }, { v: 5, l: '5' }] },
    { key: 'bossEvery', label: 'Boss toutes les (Survie)', type: 'select', default: 5, options: [{ v: 3, l: '3 vagues' }, { v: 5, l: '5 vagues' }, { v: 10, l: '10 vagues' }] },
    { key: 'money', label: 'Argent de départ', type: 'select', default: 0, options: [{ v: 0, l: '0 $' }, { v: 300, l: '300 $' }, { v: 800, l: '800 $' }, { v: 2000, l: '2 000 $' }] },
    { key: 'light', label: 'Éclairage', type: 'select', default: 'cycle', options: [{ v: 'cycle', l: 'Jour / nuit' }, { v: 'day', l: 'Toujours jour' }, { v: 'night', l: 'Toujours nuit' }] },
    { key: 'pause', label: 'Pause entre les vagues', type: 'number', default: 20, min: 5, max: 45, step: 5, unit: ' s' },
    { key: 'revive', label: 'Réanimation', type: 'toggle', default: true, help: 'Un joueur à terre peut être relevé par un coéquipier.' },
  ],
  minPlayers: 1, maxPlayers: 8, tickRate: TICK,

  create(players, ctx, o) {
    const mode = ['survie', 'horde', 'defense', 'hebdo', 'bossrush', 'roulette'].includes(o.mode) ? o.mode : 'campagne';
    const start = mode === 'campagne' ? U.clamp(Math.floor(+o.start || 0), 0, CHAPTERS.length - 1) : 0;
    const wkly = mode === 'hebdo' ? weekly(ctx.now ? ctx.now() : Date.now()) : null;
    const mapKey = mode === 'campagne' ? CHAPTERS[start].map : wkly ? wkly.map : (MAP_NAMES[o.map] ? o.map : 'city');
    const map = makeMap(mapKey);
    const s = {
      flowT: 0, mapKey, mode, chapter: start, weekly: wkly, forced: wkly ? wkly.mods : null, board: wkly && ctx.shared ? (ctx.shared('weekly').week === wkly.wk ? (ctx.shared('weekly').best || []).slice(0, 10) : []) : null,
      core: mode === 'defense' ? { x: W / 2, y: H / 2, r: 46, hp: 3000 + 800 * players.length, max: 3000 + 800 * players.length, core: true } : null, traps: [], lights: [], perChapter: o.perChapter || 4,
      players: players.map((p, i) => { const np = newPlayer(p, i, o.money || 0); np.prog = ctx.load?.(p.id) || { ps: 0, up: {}, best: 0, games: 0 }; np.guest = !!ctx.isGuest?.(p.id); applyLabo(np); return np; }),
      strikes: [], objective: null, cars: [], chests: [], survivor: null, objectives: o.objectives !== false,
      zombies: [], bullets: [], eproj: [], nades: [], turrets: [], barricades: [], drops: [], hazards: [], rings: [], mines: [], drones: [], xb: [], bx: [], sup: [], crate: null,
      wave: start * (o.perChapter || 4), phase: 'pause', timer: 8, queue: [], spawnT: 0, nid: 1, totalKills: 0, waveKills: 0, waveTotal: 0, time: 0, bossWave: null, bossId: null, modifier: null,
      diff: wkly ? DIFF.difficile : DIFF[o.difficulty] || DIFF.normal, difficulty: wkly ? 'difficile' : o.difficulty || 'normal', bossEvery: o.bossEvery || 5,
      light: o.light || 'cycle', pauseLen: o.pause || 20, revive: o.revive !== false, over: false, win: false,
    };
    setupMap(s, map);
    if (s.mode === 'horde') { s.timer = 20; }
    else s.timer = 25; // temps de choisir sa classe et ses améliorations
    if (start) for (const p of s.players) p.money += 600 * start; // rattrapage quand on saute des chapitres
    if (s.mode === 'defense') { s.pauseLen = Math.max(s.pauseLen, 25); s.timer = 35; s._coreGrid = buildGrid(s._gridObs); flowField(s, s._coreGrid, [s.core]); for (const p of s.players) p.money += 400; }
    placeExtras(s);
    return s;
  },
  persist(s, id) { const p = s.players.find(q => q.id === id); return p?.prog && !p.guest ? p.prog : null; },
  onJoin(s, p, ctx) { const np = newPlayer(p, s.players.length, 300 + s.wave * 100); np.prog = ctx?.load?.(p.id) || { ps: 0, up: {}, best: 0, games: 0 }; np.guest = !!ctx?.isGuest?.(p.id); applyLabo(np); if (s.phase === 'wave') np.alive = false; s.players.push(np); },
  onLeave(s, id) { s.players = s.players.filter(p => p.id !== id); s.turrets = s.turrets.filter(t => t.owner !== id); s.drones = s.drones.filter(d => d.owner !== id); },

  onAction(s, id, a, ctx) {
    const p = s.players.find(q => q.id === id); if (!p) return;
    const able = p.alive && !p.down;
    switch (a.type) {
      case 'in': p.input = U.readInput(a); return;
      case 'ping': ctx.emit({ type: 'pong', c: +a.c || 0 }, id); return;
      case 'weapon': { const w = a.w ?? p.owned[(p.owned.indexOf(p.weapon) + (a.dir || 1) + p.owned.length) % p.owned.length]; if (p.owned.includes(w) && w !== p.weapon) { p.weapon = w; p.reloadT = 0; p.shotT = 0.2; } return; }
      case 'reload': if (able) startReload(p, ctx); return;
      case 'buy': {
        if (!able) return { error: 'Vous êtes hors combat' };
        const item = a.item;
        if (WEAPONS[item]) {
          const w = WEAPONS[item];
          if (!p.owned.includes(item)) {
            if (p.money < w.price) return { error: "Pas assez d'argent" };
            p.money -= w.price; p.owned.push(item); p.wl[item] = 1; p.ammo[item] = { mag: wstat(p, item).mag, res: w.reserve }; p.weapon = item; p.reloadT = 0;
          } else if (a.upgrade) {
            const l = p.wl[item] || 1; if (l >= MAXW) return { error: 'Niveau maximum' };
            const price = upPrice(item, l); if (p.money < price) return { error: "Pas assez d'argent" };
            p.money -= price; p.wl[item] = l + 1; p.ammo[item].mag = wstat(p, item).mag;
            ctx.emit({ type: 'upgraded', item, lvl: l + 1 }, id);
          } else {
            if (!w.ammoPrice) return { error: 'Munitions illimitées' };
            if (p.money < w.ammoPrice) return { error: "Pas assez d'argent" };
            p.money -= w.ammoPrice; p.ammo[item].res += Math.ceil(w.reserve / 2);
          }
        } else if (SHOP[item]) {
          const it = SHOP[item], lvl = perk(p, item);
          if (it.perk && lvl >= it.max) return { error: 'Niveau maximum atteint' };
          const price = it.perk ? Math.round(it.price * (1 + lvl * 0.6)) : it.price;
          if (p.money < price) return { error: "Pas assez d'argent" };
          if (item === 'soin' && p.hp >= p.maxHp) return { error: 'Santé déjà au maximum' };
          if (item === 'armure' && p.armor >= 150) return { error: 'Armure déjà au maximum' };
          if (item === 'drone' && s.drones.some(d => d.owner === id)) return { error: 'Vous avez déjà un drone' };
          if (item === 'kitrea' && p.reviveKit) return { error: 'Vous avez déjà un kit' };
          p.money -= price;
          if (it.perk) { p.perks[item] = lvl + 1; if (item === 'vie') { p.maxHp += 25; p.hp += 25; } if (item === 'chargeur') for (const k of p.owned) if (!WEAPONS[k].melee) p.ammo[k].mag = Math.min(p.ammo[k].mag, wstat(p, k).mag); }
          if (item === 'soin') p.hp = p.maxHp;
          if (item === 'armure') p.armor = Math.min(150, p.armor + 50);
          if (item === 'grenades') p.grenades += 3;
          if (item === 'molotov') p.molotovs += 2;
          if (item === 'mines') p.mines += 3;
          if (item === 'medkit') p.medkits += 2;
          if (item === 'tourelle') p.turrets++;
          if (item === 'barricade') p.barricades += 2;
          if (item === 'kitrea') p.reviveKit = 1;
          if (item === 'drone') s.drones.push({ id: s.nid++, owner: id, x: p.x, y: p.y - 40, a: 0, hp: 300 * (1 + 0.5 * perk(p, 'ingenieur')), max: 300 * (1 + 0.5 * perk(p, 'ingenieur')), cd: 0, orbit: Math.random() * 6, color: p.color });
        } else return;
        ctx.emit({ type: 'bought', item }, id);
        return;
      }
      case 'grenade': case 'molotov': {
        const isM = a.type === 'molotov';
        if (!able || (isM ? p.molotovs : p.grenades) <= 0) return;
        isM ? p.molotovs-- : p.grenades--;
        const tx = U.clamp(+a.x || p.x, p.x - 450, p.x + 450), ty = U.clamp(+a.y || p.y, p.y - 450, p.y + 450);
        const d = Math.max(60, U.dist(p.x, p.y, tx, ty)), t = Math.min(1.1, d / 600);
        const plv = lvOf(s, p), up = plv === 1 && ZL.inTower(tx, ty, s._towers) === p.tw;
        s.nades.push({ id: s.nid++, x: p.x, y: p.y, vx: (tx - p.x) / t, vy: (ty - p.y) / t, t, max: t, owner: p.id, molotov: isM, from: plv, lv: up ? 1 : 0 });
        ctx.emit({ type: 'throw' });
        return;
      }
      case 'mine': if (!able || p.mines <= 0) return; if (!onGround(p)) return { error: 'Impossible à l’étage' }; p.mines--; s.mines.push({ id: s.nid++, x: p.x, y: p.y, owner: id, arm: 1 }); ctx.emit({ type: 'place' }); return;
      case 'medkit': if (!able || p.medkits <= 0 || p.hp >= p.maxHp) return; p.medkits--; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.5); ctx.emit({ type: 'healed', id, x: p.x, y: p.y }); return;
      case 'turret': {
        if (!able || p.turrets <= 0) return;
        if (!onGround(p)) return { error: 'Impossible à l’étage' };
        if (s.turrets.filter(t => t.owner === id).length >= 2) return { error: '2 tourelles maximum' };
        const pos = { x: p.x + Math.cos(p.a) * 40, y: p.y + Math.sin(p.a) * 40, r: 18 };
        if (s._map.obs.some(o => U.circleRect(pos, o))) return { error: 'Pas de place ici' };
        const eng = 1 + 0.5 * perk(p, 'ingenieur');
        p.turrets--; addTurret(s, p, pos.x, pos.y, eng);
        ctx.emit({ type: 'place' }); return;
      }
      case 'barricade': {
        if (!able || p.barricades <= 0) return;
        if (!onGround(p)) return { error: 'Impossible à l’étage' };
        const hp = 600 * (1 + 0.5 * perk(p, 'ingenieur'));
        p.barricades--; s.barricades.push({ id: s.nid++, x: p.x + Math.cos(p.a) * 50, y: p.y + Math.sin(p.a) * 50, a: p.a + Math.PI / 2, hp, max: hp });
        ctx.emit({ type: 'place' }); return;
      }
      case 'class': if (!p.cls && CLASSES[a.cls]) { applyClass(s, p, a.cls); ctx.emit({ type: 'classPicked', id, cls: a.cls }); } return;
      case 'ability': useAbility(s, p, ctx, a.x, a.y); return;
      case 'labo': {
        const L = LABO[a.k]; if (!L || s.wave > 0 || p.guest) return { error: p.guest ? 'Créez un compte pour garder vos améliorations' : 'Améliorations possibles avant la 1re vague' };
        const lvl = p.prog.up[a.k] || 0; if (lvl >= L.max) return { error: 'Niveau maximum' };
        const c = L.cost(lvl + 1); if (p.prog.ps < c) return { error: 'Pas assez de points de survie' };
        p.prog.ps -= c; p.prog.up[a.k] = lvl + 1;
        // appliquer tout de suite la différence
        if (a.k === 'pv') { p.maxHp += 10; p.hp += 10; } if (a.k === 'argent') p.money += 100; if (a.k === 'explo') { p.grenades++; p.mines++; }
        if (a.k === 'arsenal') { const w = [null, 'revolver', 'smg', 'fusil'][lvl + 1]; if (!p.owned.includes(w)) { p.owned.push(w); p.wl[w] = 1; p.ammo[w] = { mag: WEAPONS[w].mag, res: WEAPONS[w].reserve }; p.weapon = w; } }
        ctx.save?.(id, p.prog); ctx.emit({ type: 'bought', item: a.k }, id); return;
      }
      case 'car': {
        if (!able) return;
        if (p.car) { const c = s.cars.find(c => c.id === p.car); p.car = null; if (c) { c.driver = null; p.x = c.x + Math.cos(c.a + Math.PI / 2) * (VT(c).r + 22); p.y = c.y + Math.sin(c.a + Math.PI / 2) * (VT(c).r + 22); } return; }
        if (!onGround(p)) return; const c = s.cars.find(c => !c.driver && c.hp > 0 && U.dist(c.x, c.y, p.x, p.y) < VT(c).r + 55); if (!c) return;
        c.driver = id; p.car = c.id; ctx.emit({ type: 'engine', id }); return;
      }
      case 'build': {
        const B = BUILD[a.k]; if (!B || s.mode !== 'defense') return;
        if (!able) return; if (!onGround(p) && a.k !== 'reparer') return { error: 'Impossible à l’étage' }; if (p.money < B.price) return { error: "Pas assez d'argent" };
        const pos = { x: p.x + Math.cos(p.a) * 60, y: p.y + Math.sin(p.a) * 60 };
        if (a.k === 'reparer') { if (s.core.hp >= s.core.max) return { error: 'Le générateur est intact' }; s.core.hp = Math.min(s.core.max, s.core.hp + s.core.max * 0.2); }
        else if (s._map.obs.some(o => U.circleRect({ ...pos, r: 20 }, o))) return { error: 'Pas de place ici' };
        if (a.k === 'mur') s.barricades.push({ id: s.nid++, x: pos.x, y: pos.y, a: p.a + Math.PI / 2, hp: 1500, max: 1500, big: true });
        if (a.k === 'piege') { if (s.traps.length >= 30) return { error: '30 pièges maximum' }; s.traps.push({ id: s.nid++, x: pos.x, y: pos.y, life: 45, owner: id }); }
        if (a.k === 'projecteur') { if (s.lights.length >= 8) return { error: '8 projecteurs maximum' }; s.lights.push({ id: s.nid++, x: pos.x, y: pos.y, hp: 350, max: 350 }); }
        p.money -= B.price; ctx.emit({ type: 'place' }); ctx.emit({ type: 'bought', item: a.k }, id); return;
      }
      case 'skip': if (s.phase === 'pause' && s.wave > 0) { p.ready = true; if (s.players.every(q => q.ready || !q.alive)) s.timer = Math.min(s.timer, 1); } return;
    }
  },

  tick(s, dt, ctx) {
    if (s.over) return;
    s.time += dt;
    // ---- vagues ----
    if (s.phase === 'pause') {
      s.timer -= dt;
      if (s.timer <= 0) { s.players.forEach(p => { p.ready = false; }); startWave(s, ctx); }
    } else {
      if (s.queue.length) {
        s.spawnT -= dt;
        if (s.spawnT <= 0 && s.zombies.length < 45 + s.players.length * 10) { spawnZombie(s, s.queue.shift()); s.spawnT = Math.max(0.16, 1.1 - s.wave * 0.05) / Math.sqrt(s.players.length) / (hasMod(s, 'essaim') ? 1.6 : 1); }
      } else if (s.mode === 'horde') {
        for (const p of s.players) if (p.alive) money(s, p, 30 + s.wave * 8);
        ctx.emit({ type: 'waveDone', n: s.wave });
        if (s.wave % 3 === 0) { const sp = freeSpot(s, 40); s.crate = { x: sp.x, y: sp.y, fall: 3 }; ctx.emit({ type: 'airdrop', x: sp.x, y: sp.y }); }
        startWave(s, ctx);
      } else if (!s.zombies.length) {
        if (s.objective && !s.objective.done) { s.objective.done = true; s.objective.failed = true; s.survivor = null; ctx.emit({ type: 'objectiveEnd', ok: false, text: `${OBJECTIVES[s.objective.kind].name} : échoué` }); }
        s.phase = 'pause'; s.timer = s.pauseLen;
        for (const p of s.players) if (p.alive) money(s, p, 50 + s.wave * 10);
        ctx.emit({ type: 'waveDone', n: s.wave });
        // fin de chapitre / victoire
        if (s.mode === 'campagne' && s.wave === (s.chapter + 1) * s.perChapter) {
          if (s.chapter >= CHAPTERS.length - 1) { s.over = true; s.win = true; finishProgress(s, ctx); ctx.emit({ type: 'end', win: true }); return; }
          nextChapter(s, ctx); s.timer = Math.max(s.pauseLen, 12);
        }
        if (s.mode === 'bossrush' && s.wave >= BOSS_CYCLE.length) { s.over = true; s.win = true; finishProgress(s, ctx); ctx.emit({ type: 'end', win: true }); return; }
        // largage tous les 3 vagues
        if (s.wave % 3 === 0) { const { x, y } = freeSpot(s, 40); s.crate = { x, y, fall: 3 }; ctx.emit({ type: 'airdrop', x, y }); }
      }
    }
    s.flowT -= dt; if (s.flowT <= 0) { flowField(s); s.flowT = 0.4; }
    extrasTick(s, dt, ctx); objectiveTick(s, dt, ctx); propsTick(s, dt, ctx);

    // ---- joueurs ----
    for (const p of s.players) {
      if (!p.alive) continue;
      p.inv -= dt; p.rapid -= dt; p.chill -= dt; p.rage -= dt; p.hurtT -= dt; p.abT -= dt; p.sprint -= dt;
      if (p.car && !p.down) { p.a = p.input.a; continue; }
      if (p.down) {
        p.downT -= dt;
        if (p.reviveKit) { p.revive += dt; if (p.revive >= 3) { p.reviveKit = 0; p.down = false; p.hp = Math.round(p.maxHp * 0.5); p.inv = 2; ctx.emit({ type: 'revived', id: p.id, by: p.id }); } continue; }
        const helper = s.players.find(q => q !== p && q.alive && !q.down && U.dist(p.x, p.y, q.x, q.y) < 55 && Math.abs(hOf(s, p) - hOf(s, q)) < 45);
        if (helper) { p.revive += dt * (perk(helper, 'medic') ? 2 : 1) * (helper.cls === 'medecin' ? 2 : 1); if (p.revive >= 3) { p.down = false; p.hp = Math.round(p.maxHp * 0.4); p.inv = 1.5; helper.revives++; ctx.emit({ type: 'revived', id: p.id, by: helper.id }); } }
        else p.revive = Math.max(0, p.revive - dt);
        if (p.downT <= 0) { p.down = false; p.alive = false; p.deaths++; ctx.emit({ type: 'dead', id: p.id, x: p.x, y: p.y }); }
        continue;
      }
      const inp = p.input, mv = U.moveVec(inp);
      moveState(p, inp, mv, dt);
      const sp = speedOf(p) * moveMul(p);
      p.x += mv.x * sp * dt; p.y += mv.y * sp * dt; p.a = inp.a;
      p.x = U.clamp(p.x, p.r, W - p.r); p.y = U.clamp(p.y, p.r, H - p.r);
      if (onGround(p)) {
        for (const o of s._obs0) if (!(p.air > 0 && LOW.has(o.kind))) U.pushOutRect(p, o);
        for (const o of s.xb) U.separate(o, p, true);
        for (const o of s.bx) U.separate(o, p, true);
        for (const b of s.barricades) U.separate(b._c || (b._c = { x: b.x, y: b.y, r: 26 }), p, true);
      }
      ZL.stepLevel(p, s._towers); p._h = hOf(s, p);
      p.shotT -= dt;
      if (p.reloadT > 0) { p.reloadT -= dt; if (p.reloadT <= 0 && p.reloadW === p.weapon) { const w = wstat(p, p.weapon), am = p.ammo[p.weapon], take = am.res < 0 ? w.mag - am.mag : Math.min(w.mag - am.mag, am.res); am.mag += take; if (am.res > 0) am.res -= take; } }
      if (inp.f) fire(s, p, ctx);
      if (perk(p, 'regen') && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 2 * perk(p, 'regen') * dt);
      // bonus
      const reach = 30 + perk(p, 'aimant') * 70;
      for (const d of s.drops) {
        const dd = U.dist(p.x, p.y, d.x, d.y);
        if (dd < reach + 60 && dd > 20 && perk(p, 'aimant')) { d.x += (p.x - d.x) / dd * 300 * dt; d.y += (p.y - d.y) / dd * 300 * dt; }
        if (dd > 30 || d.taken || lvOf(s, p) !== (d.lv || 0)) continue;
        d.taken = true;
        const all = s.players.filter(q => q.alive && !q.down);
        if (d.kind === 'soin') all.forEach(q => { q.hp = q.maxHp; });
        if (d.kind === 'munitions') for (const q of s.players) for (const k of q.owned) { const w = WEAPONS[k]; if (w.reserve > 0) q.ammo[k].res += Math.ceil(w.reserve / 2); }
        if (d.kind === 'rage') s.players.forEach(q => { q.rage = 15; });
        if (d.kind === 'argent') s.players.forEach(q => money(s, q, 100 + s.wave * 15));
        if (d.kind === 'gel') for (const z of s.zombies) if (!ZTYPES[z.type].boss) z.frozen = 5; else z.frozen = 1.5;
        if (d.kind === 'invincible') s.players.forEach(q => { q.inv = 6; });
        if (d.kind === 'tirrapide') s.players.forEach(q => { q.rapid = 12; });
        if (d.kind === 'bombe') { for (const z of s.zombies) damageZombie(s, z, ZTYPES[z.type].boss ? z.maxHp * 0.15 : 99999, p, ctx, 'boom', true); ctx.emit({ type: 'nuke' }); }
        ctx.emit({ type: 'pickup', kind: d.kind, by: p.id, x: d.x, y: d.y });
      }
      // largage
      if (s.crate && s.crate.fall <= 0 && U.dist(p.x, p.y, s.crate.x, s.crate.y) < 40) {
        const unowned = WEAPON_ORDER.filter(k => !p.owned.includes(k) && WEAPONS[k].tier >= 2);
        const roll = Math.random();
        let label;
        if (roll < 0.4 && unowned.length) { const k = U.pick(unowned); p.owned.push(k); p.wl[k] = 1; p.ammo[k] = { mag: wstat(p, k).mag, res: WEAPONS[k].reserve }; p.weapon = k; label = `Arme : ${WEAPONS[k].name}`; }
        else if (roll < 0.7) { const up = p.owned.filter(k => (p.wl[k] || 1) < MAXW); if (up.length) { const k = U.pick(up); p.wl[k]++; label = `${WEAPONS[k].name} amélioré (niv. ${p.wl[k]})`; } else { money(s, p, 600); label = '+600 $'; } }
        else { s.players.forEach(q => { q.armor = Math.min(150, q.armor + 100); q.grenades += 2; q.medkits += 1; }); for (const q of s.players) for (const k of q.owned) if (WEAPONS[k].reserve > 0) q.ammo[k].res += WEAPONS[k].reserve; label = 'Munitions, armure et grenades pour tous'; }
        ctx.emit({ type: 'crate', by: p.id, name: p.name, label, x: s.crate.x, y: s.crate.y });
        s.crate = null;
      }
    }
    if (s.crate && s.crate.fall > 0) s.crate.fall -= dt;
    for (let a = 0; a < s.players.length; a++) for (let b = a + 1; b < s.players.length; b++) if (s.players[a].alive && s.players[b].alive && Math.abs((s.players[a]._h || 0) - (s.players[b]._h || 0)) < 45) U.separate(s.players[a], s.players[b]);
    s.drops = s.drops.filter(d => !d.taken && (d.t -= dt) > 0);

    // ---- zombies ----
    const targets = s.players.filter(p => p.alive && !p.down);
    for (const z of s.zombies) {
      const T = ZTYPES[z.type];
      if (z.burn > 0) { z.burn -= dt; const bo = s.players.find(p => p.id === z.burnBy); damageZombie(s, z, 18 * dt * (bo?.cls === 'pyromane' ? 1.3 : 1), bo, ctx, 'burn'); }
      if (z.dead) continue;
      z.stun -= dt; z.slowT -= dt; z.frozen -= dt; z.buffT -= dt; z.shield -= dt;
      let tgt = null, best = Infinity;
      for (const p of targets) { const d = U.dist(z.x, z.y, p.x, p.y); if (d < best) { best = d; tgt = p; } }
      if (s.core && s.core.hp > 0) { const dc = U.dist(z.x, z.y, s.core.x, s.core.y) - 30; if (!tgt || dc < best || (z.id % 3 === 0 && !T.boss)) { tgt = s.core; best = dc; } }
      if (!tgt) { z.a += dt; continue; }
      if (T.boss) bossPhase(s, z, ctx);
      if (s.lights.length) z.lit = s.lights.some(l => U.dist(l.x, l.y, z.x, z.y) < 260);
      if (z.frozen > 0) continue;
      // fouisseur : sous terre jusqu'à être près
      if (z.under && best < 110) { z.under = false; ctx.emit({ type: 'emerge', x: z.x, y: z.y }); }
      let dirx = tgt.x - z.x, diry = tgt.y - z.y;
      const ignoreObs = T.ghost || z.under, nav = tgt.core ? null : ZL.navStep(z, tgt, s._towers), zg = onGround(z);
      if (nav) { dirx = nav.x - z.x; diry = nav.y - z.y; }
      if (!ignoreObs && zg && !nav?.direct) { // anti-blocage : zombie coincé dans une zone inaccessible
        const G = s._grid, ci = U.clamp(Math.floor(z.y / CELL), 0, G.rows - 1) * G.cols + U.clamp(Math.floor(z.x / CELL), 0, G.cols - 1);
        z.lost = G.dist[ci] < 0 ? (z.lost || 0) + dt : 0;
        // coincé (zone fermée, ou trop gros pour un passage) : il réapparaît ailleurs
        z.stT = (z.stT || 0) + dt; if (z.stT > 3) { z.stT = 0; if (best > 420 && U.dist(z.x, z.y, z.sx ?? -999, z.sy ?? -999) < 30) z.lost = 5; z.sx = z.x; z.sy = z.y; }
        if (z.lost > 4) { z.lost = 0; const ok = []; for (let j = 0; j < G.dist.length; j++) if (G.dist[j] > 12) ok.push(j); if (!ok.length) for (let j = 0; j < G.dist.length; j++) if (G.dist[j] > 4) ok.push(j); if (ok.length) { const j = U.pick(ok); z.x = (j % G.cols) * CELL + CELL / 2; z.y = ((j / G.cols) | 0) * CELL + CELL / 2; resetLv(z); } }
      }
      const goal = nav || tgt;
      if (!ignoreObs && zg && !nav?.direct && U.dist(z.x, z.y, goal.x, goal.y) > 90 && !U.los(z.x, z.y, goal.x, goal.y, s._obs0)) { const f = flowDir(s, z.x, z.y, tgt.core ? s._coreGrid : null); if (f) { dirx = f.x; diry = f.y; } }
      const L = Math.hypot(dirx, diry) || 1;
      let speed = z.speed * (z.slowT > 0 ? 0.5 : 1) * (z.stun > 0 ? 0 : 1) * (z.buffT > 0 ? 1.5 : 1) * (z.under ? 1.3 : 1);
      // capacités
      if (T.ranged) {
        if (best < 260) speed *= -0.6; else if (best < 380) speed = 0;
        z.special -= dt;
        if (z.special <= 0 && best < 520 && (tgt.core || lvOf(s, tgt) === lvOf(s, z)) && U.los(z.x, z.y, tgt.x, tgt.y, lvOf(s, z) ? s._obs1 : s._obs0)) {
          z.special = U.rand(2, 3.2);
          const a = Math.atan2(tgt.y - z.y, tgt.x - z.x);
          s.eproj.push({ id: s.nid++, kind: T.ranged, x: z.x, y: z.y, vx: Math.cos(a) * (T.ranged === 'bone' ? 520 : 420), vy: Math.sin(a) * (T.ranged === 'bone' ? 520 : 420), life: 1.6, lv: lvOf(s, z), dmg: T.dmg * (1 + s.wave * 0.03) * (z.elite ? 1.5 : 1), puddle: T.ranged === 'acid' && hasMod(s, 'toxique') });
          ctx.emit({ type: 'spit', x: z.x, y: z.y });
        }
      }
      if (T.summon) { z.special -= dt; if (z.special <= 0) { z.special = 6; for (let k = 0; k < 3; k++) spawnZombie(s, 'rampant', z); ctx.emit({ type: 'summon', x: z.x, y: z.y }); } }
      if (T.scream) { z.special -= dt; if (z.special <= 0 && best < 600) { z.special = 6; for (const o of s.zombies) if (U.dist(o.x, o.y, z.x, z.y) < 320) o.buffT = 4; ctx.emit({ type: 'scream', x: z.x, y: z.y }); } }
      if (T.healer) { z.special -= dt; if (z.special <= 0) { z.special = 2; let n = 0; for (const o of s.zombies) if (o !== z && !o.dead && U.dist(o.x, o.y, z.x, z.y) < 170 && o.hp < o.maxHp) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.1); n++; } if (n) ctx.emit({ type: 'zheal', x: z.x, y: z.y }); } }
      if (T.leap) { z.leapT -= dt; z.special -= dt; if (z.special <= 0 && best < 300 && best > 90) { z.special = U.rand(3, 4.5); z.leapT = 0.4; z.leapA = Math.atan2(tgt.y - z.y, tgt.x - z.x); ctx.emit({ type: 'leap', x: z.x, y: z.y }); } }
      if (T.berserk) speed *= 1 + 1.3 * (1 - z.hp / z.maxHp);
      if (T.stealth) z.hid = best > 230;
      if (T.trail) { z.fireT = (z.fireT || 0) - dt; if (z.fireT <= 0) { z.fireT = 0.7; s.hazards.push({ id: s.nid++, x: z.x, y: z.y, r: 30, kind: 'fire', t: 3, dps: 12, team: 'z' }); } }
      if (T.boss) speed *= bossAI(s, z, tgt, best, dt, ctx);
      if (z.leapT > 0) { z.x += Math.cos(z.leapA) * 560 * dt; z.y += Math.sin(z.leapA) * 560 * dt; }
      else { z.x += dirx / L * speed * dt; z.y += diry / L * speed * dt; }
      z.a = Math.atan2(diry, dirx);
      z.x = U.clamp(z.x, 5, W - 5); z.y = U.clamp(z.y, 5, H - 5);
      if (!ignoreObs && onGround(z)) for (const o of s._obs0) U.pushOutRect(z, o);
      if (!z.under) { ZL.stepLevel(z, s._towers); z._h = hOf(s, z); }
      if (!z.under && onGround(z)) {
        for (const o of s.bx) U.separate(o, z, true);
        for (const b of s.barricades) { const c = b._c || (b._c = { x: b.x, y: b.y, r: 26 }); if (U.separate(c, z, true)) b.hp -= T.dmg * 1.5 * (T.shock ? 4 : 1) * dt; }
        for (const o of s.xb) U.separate(o, z, true);
        for (const t of s.turrets) if (U.separate({ x: t.x, y: t.y, r: 18 }, z, true)) t.hp -= T.dmg * (T.shock ? 4 : 1) * dt;
        for (const l of s.lights) if (U.separate(l._c || (l._c = { x: l.x, y: l.y, r: 16 }), z, true)) l.hp -= T.dmg * dt;
        for (const tr of s.traps) if (U.dist(tr.x, tr.y, z.x, z.y) < z.r + 22) { damageZombie(s, z, 70 * dt * (1 + s.wave * 0.05), s.players.find(q => q.id === tr.owner), ctx, 'trap'); z.slowT = Math.max(z.slowT, 0.4); tr.life -= dt; }
      }
      // attaque au contact
      z.atk -= dt;
      if (!z.under && best < z.r + tgt.r + 4 && (tgt.core || Math.abs((z._h || 0) - hOf(s, tgt)) < 45)) {
        if (T.explode) { killZombie(s, z, null, ctx, 'self'); continue; }
        if (z.atk <= 0 && tgt.core) { z.atk = T.boss ? 1.2 : 0.8; tgt.hp -= T.dmg * (1 + s.wave * 0.03) * (z.elite ? 1.5 : 1) * (z.dmgMul || 1) * s.diff.dmg; if (Math.random() < 0.2) ctx.emit({ type: 'coreHit', x: Math.round(z.x), y: Math.round(z.y) }); }
        else if (z.atk <= 0) {
          z.atk = T.boss ? 1.2 : 0.8;
          hurtPlayer(s, tgt, T.dmg * (1 + s.wave * 0.03) * (z.elite ? 1.5 : 1) * (z.dmgMul || 1), ctx, z, z);
          if (T.chill) tgt.chill = 2.5;
          if (T.drain) { z.hp = Math.min(z.maxHp, z.hp + z.maxHp * 0.2); ctx.emit({ type: 'zheal', x: z.x, y: z.y }); }
          if (T.knock) { const a = Math.atan2(tgt.y - z.y, tgt.x - z.x); tgt.x = U.clamp(tgt.x + Math.cos(a) * T.knock, 20, W - 20); tgt.y = U.clamp(tgt.y + Math.sin(a) * T.knock, 20, H - 20); }
          ctx.emit({ type: 'bite', x: tgt.x, y: tgt.y });
        }
      }
    }
    for (let a = 0; a < s.zombies.length; a++) { const za = s.zombies[a]; if (za.under) continue; for (let b = a + 1; b < s.zombies.length; b++) { const zb = s.zombies[b]; if (!zb.under && Math.abs(za.x - zb.x) < 60 && Math.abs(za.y - zb.y) < 60 && Math.abs((za._h || 0) - (zb._h || 0)) < 45) U.separate(za, zb); } }

    // ---- projectiles des joueurs ----
    for (const b of s.bullets) {
      const steps = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 14));
      const owner = s.players.find(p => p.id === b.owner);
      for (let k = 0; k < steps && b.life > 0; k++) {
        const px = b.x, py = b.y;
        b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
        if (b.kind === 'flame') { b.vx *= 0.985; b.vy *= 0.985; }
        if (b.kind === 'saw') { b.rot = (b.rot || 0) + dt * 20; }
        const hitWall = b.x < 0 || b.y < 0 || b.x > W || b.y > H || inObs(s, b.x, b.y, b.lv, b.hi);
        if (hitWall) {
          if (b.kind === 'saw' && b.bounces-- > 0) { // rebond
            if (b.x < 0 || b.x > W || inObs(s, b.x, py, b.lv)) b.vx *= -1; if (b.y < 0 || b.y > H || inObs(s, px, b.y, b.lv)) b.vy *= -1;
            b.x = px; b.y = py; b.hit = []; ctx.emit({ type: 'spark', x: Math.round(px), y: Math.round(py) }); continue;
          }
          if (b.kind === 'gl' || b.kind === 'rocket') explode(s, b.x, b.y, b.aoe, b.dmg, owner, ctx, false, b.lv);
          else if (b.kind === 'acidb') acidPool(s, b, ctx);
          else if (b.kind === 'plasma') explode(s, b.x, b.y, b.aoe, b.dmg * 0.6, owner, ctx, false, b.lv);
          else if (b.kind !== 'flame') ctx.emit({ type: 'spark', x: Math.round(b.x), y: Math.round(b.y) });
          b.life = 0; break;
        }
        const xb = !b.hi && s.xb.find(o => o.hp > 0 && (o.x - b.x) ** 2 + (o.y - b.y) ** 2 < 324);
        if (xb) { xb.hp -= b.dmg; xb.by = owner; if (b.kind !== 'flame' && b.kind !== 'saw') { b.life = 0; break; } }
        const bx = !b.hi && s.bx.find(o => o.hp > 0 && (o.x - b.x) ** 2 + (o.y - b.y) ** 2 < 400);
        if (bx) { bx.hp -= b.dmg; if (b.kind !== 'flame' && b.kind !== 'saw') { ctx.emit({ type: 'spark', x: Math.round(b.x), y: Math.round(b.y) }); b.life = 0; break; } }
        for (const z of s.zombies) {
          if (z.dead || z.under || b.hit.includes(z.id)) continue;
          if ((z.x - b.x) ** 2 + (z.y - b.y) ** 2 > (z.r + (b.kind === 'flame' ? 10 : b.kind === 'saw' ? 12 : 3)) ** 2 || !(b.hi ? lvOf(s, z) === 1 : canHit(s, b.lv, z))) continue;
          b.hit.push(z.id);
          if (b.kind === 'gl' || b.kind === 'rocket') { explode(s, b.x, b.y, b.aoe, b.dmg, owner, ctx, false, b.lv); b.life = 0; break; }
          if (b.kind === 'acidb') { damageZombie(s, z, b.dmg, owner, ctx, 'acid'); acidPool(s, b, ctx); b.life = 0; break; }
          if (b.kind === 'flame') { z.burn = 3; z.burnBy = b.owner; if (owner?.cls === 'pyromane') b.dmg *= 1.0; }
          if (b.kind === 'cryo') { z.slowT = 2; z.cryo = (z.cryo || 0) + 1; if (z.cryo >= 6 && !ZTYPES[z.type].boss) { z.frozen = 1.6; z.cryo = 0; ctx.emit({ type: 'freeze', x: Math.round(z.x), y: Math.round(z.y) }); } }
          let wk = 1;
          if (ZTYPES[z.type].front && b.kind !== 'flame' && b.kind !== 'acidb' && Math.abs(U.angDiff(z.a, Math.atan2(b.y - z.y, b.x - z.x))) < 1.1) { wk = 1 - ZTYPES[z.type].front; if (Math.random() < 0.3) ctx.emit({ type: 'spark', x: Math.round(b.x), y: Math.round(b.y) }); }
          if (ZTYPES[z.type].boss && b.kind !== 'flame') { const ia = Math.atan2(b.y - z.y, b.x - z.x); if (Math.abs(U.angDiff(z.a + Math.PI, ia)) < 0.8) { wk = 2.2; if (Math.random() < 0.35) ctx.emit({ type: 'weak', x: Math.round(b.x), y: Math.round(b.y) }); } else wk = 0.8; }
          damageZombie(s, z, b.dmg * wk, owner, ctx, b.kind === 'flame' ? 'flame' : b.w);
          if (b.kind === 'plasma') explode(s, b.x, b.y, b.aoe, b.dmg * 0.4, owner, ctx, false, b.lv);
          else if (b.kind !== 'flame') ctx.emit({ type: 'blood', x: Math.round(b.x), y: Math.round(b.y), a: Math.atan2(b.vy, b.vx) });
          if (owner && perk(owner, 'explosif') && (b.kind === 'b' || b.kind === 'sniper' || b.kind === 'bolt')) explode(s, b.x, b.y, 45, b.dmg * 0.5, owner, ctx, false, b.lv);
          if (!ZTYPES[z.type].boss && (b.kind === 'sniper' || b.kind === 'bolt')) z.stun = 0.15;
          if (--b.pierce <= 0) { b.life = 0; break; }
        }
      }
      b.life -= dt;
    }
    s.bullets = s.bullets.filter(b => b.life > 0);
    // ---- projectiles ennemis ----
    for (const e of s.eproj) {
      e.x += e.vx * dt; e.y += e.vy * dt; e.life -= dt;
      let land = e.life <= 0 || inObs(s, e.x, e.y, e.lv) || e.x < 0 || e.y < 0 || e.x > W || e.y > H;
      for (const p of targets) if (U.dist(e.x, e.y, p.x, p.y) < p.r + (e.kind === 'rock' ? 16 : 7) && (e.lv == null || lvOf(s, p) === e.lv)) { hurtPlayer(s, p, e.dmg, ctx, e); if (e.kind === 'fire') p.chill = 0; if (e.kind === 'ice') p.chill = 2; land = true; break; }
      if (land) {
        e.life = 0;
        if (e.aoe) { for (const p of targets) if (U.dist(e.x, e.y, p.x, p.y) < e.aoe) hurtPlayer(s, p, e.dmg * 0.5, ctx, e); ctx.emit({ type: 'boom', x: Math.round(e.x), y: Math.round(e.y), r: e.aoe }); }
        else ctx.emit({ type: 'acid', x: Math.round(e.x), y: Math.round(e.y), k: e.kind });
        if (e.puddle) s.hazards.push({ id: s.nid++, x: e.x, y: e.y, r: 50, kind: 'acid', t: 5, dps: 12, team: 'z' });
      }
    }
    s.eproj = s.eproj.filter(e => e.life > 0);
    // ---- ondes de choc ----
    for (const r of s.rings) {
      r.r += r.sp * dt;
      for (const p of targets) { const d = U.dist(r.x, r.y, p.x, p.y); if (!r.hit.includes(p.id) && Math.abs(d - r.r) < 22 && !(p.air > 0) && lvOf(s, p) === 0) { r.hit.push(p.id); hurtPlayer(s, p, r.dmg, ctx, r); if (r.ice) p.chill = 2.5; } }
    }
    s.rings = s.rings.filter(r => r.r < r.max);
    // ---- dangers au sol ----
    for (const hz of s.hazards) {
      hz.t -= dt;
      if (hz.team === 'z') { for (const p of targets) if (!(p.air > 0) && lvOf(s, p) === (hz.lv || 0) && U.dist(hz.x, hz.y, p.x, p.y) < hz.r) { if (p.inv <= 0) { p.hp -= hz.dps * dt * s.diff.dmg; if (p.hp <= 0) { p.hp = 0.01; hurtPlayer(s, p, 1, ctx, hz); } } } }
      else for (const z of s.zombies) if (!z.dead && lvOf(s, z) === (hz.lv || 0) && U.dist(hz.x, hz.y, z.x, z.y) < hz.r + z.r) { const acid = hz.kind === 'pacid'; if (!acid) { z.burn = Math.max(z.burn, 1); z.burnBy = hz.owner; } else z.slowT = Math.max(z.slowT, 0.3); damageZombie(s, z, hz.dps * dt, s.players.find(q => q.id === hz.owner), ctx, acid ? 'acid' : 'fire'); }
    }
    s.hazards = s.hazards.filter(hz => hz.t > 0);
    if (s.hazards.length > 80) s.hazards.splice(0, s.hazards.length - 80); // flaques : 80 max, les plus anciennes partent
    // ---- grenades et molotovs ----
    for (const n of s.nades) {
      n.t -= dt; n.x += n.vx * dt; n.y += n.vy * dt;
      if (inObs(s, n.x, n.y, n.from)) { n.x -= n.vx * dt; n.y -= n.vy * dt; n.vx *= -0.4; n.vy *= -0.4; }
      const owner = s.players.find(p => p.id === n.owner);
      if (n.molotov && n.t <= 0) { n.done = true; s.hazards.push({ id: s.nid++, x: n.x, y: n.y, r: 110 * (owner && perk(owner, 'artificier') ? 1.3 : 1), kind: 'napalm', t: 7, dps: 45, team: 'p', owner: n.owner, lv: n.lv }); ctx.emit({ type: 'boom', x: Math.round(n.x), y: Math.round(n.y), r: 60 }); continue; }
      if (n.t <= -0.6) { explode(s, n.x, n.y, 160, 240, owner, ctx, false, n.lv); n.done = true; }
      else if (n.t <= 0) { n.vx *= 0.8; n.vy *= 0.8; }
    }
    s.nades = s.nades.filter(n => !n.done);
    // ---- mines ----
    for (const m of s.mines) { m.arm -= dt; if (m.arm > 0) continue; if (s.zombies.some(z => !z.dead && !z.under && U.dist(z.x, z.y, m.x, m.y) < z.r + 22)) { m.done = true; explode(s, m.x, m.y, 150, 320, s.players.find(p => p.id === m.owner), ctx, false, 0); } }
    s.mines = s.mines.filter(m => !m.done);
    // ---- barils explosifs (réaction en chaîne avec un petit délai) ----
    for (const o of s.xb) if (o.hp <= 0 && !o.done) { o.fuse = (o.fuse ?? 0.12) - dt; if (o.fuse <= 0) { o.done = true; explode(s, o.x, o.y, 150, 180, o.by, ctx, true, 0); } }
    s.xb = s.xb.filter(o => !o.done);
    // ---- tourelles ----
    for (const t of s.turrets) {
      t.cd -= dt;
      let tgt = null, best = 430;
      for (const z of s.zombies) { if (z.under || z.dead) continue; const d = U.dist(t.x, t.y, z.x, z.y); if (d < best && lvOf(s, z) === 0 && U.los(t.x, t.y, z.x, z.y, s._obs0)) { best = d; tgt = z; } }
      if (tgt) {
        const want = Math.atan2(tgt.y - t.y, tgt.x - t.x); t.a += U.clamp(U.angDiff(t.a, want), -5 * dt, 5 * dt);
        if (t.cd <= 0 && Math.abs(U.angDiff(t.a, want)) < 0.2) {
          t.cd = 0.16; t.ammo--;
          s.bullets.push({ id: s.nid++, x: t.x + Math.cos(t.a) * 20, y: t.y + Math.sin(t.a) * 20, vx: Math.cos(t.a) * 1600, vy: Math.sin(t.a) * 1600, life: 0.4, dmg: (12 + s.wave * 0.9) * t.dmgMul, owner: t.owner, pierce: 1, hit: [], lv: 0, kind: 'b', w: 'turret' });
          ctx.emit({ type: 'tshot', x: t.x, y: t.y, a: t.a });
        }
      }
    }
    s.turrets = s.turrets.filter(t => t.hp > 0 && t.ammo > 0);
    // ---- drones ----
    for (const d of s.drones) {
      const o = s.players.find(p => p.id === d.owner); if (!o) { d.hp = 0; continue; }
      d.orbit += dt * 1.6;
      const tx = o.x + Math.cos(d.orbit) * 60, ty = o.y + Math.sin(d.orbit) * 60;
      d.x += (tx - d.x) * Math.min(1, dt * 5); d.y += (ty - d.y) * Math.min(1, dt * 5);
      d.cd -= dt;
      let tgt = null, best = 450;
      for (const z of s.zombies) { if (z.under || z.dead) continue; const dd = U.dist(d.x, d.y, z.x, z.y); if (dd < best) { best = dd; tgt = z; } }
      if (tgt) { d.a = Math.atan2(tgt.y - d.y, tgt.x - d.x); if (d.cd <= 0) { d.cd = 0.18; s.bullets.push({ id: s.nid++, x: d.x, y: d.y, vx: Math.cos(d.a) * 1500, vy: Math.sin(d.a) * 1500, life: 0.35, dmg: (18 + s.wave) * (1 + 0.5 * perk(o, 'ingenieur')), owner: d.owner, pierce: 1, hit: [], kind: 'b', w: 'drone' }); } }
      for (const z of s.zombies) if (!z.dead && !z.under && U.dist(z.x, z.y, d.x, d.y) < z.r + 14) d.hp -= ZTYPES[z.type].dmg * dt;
      for (const e of s.eproj) if (U.dist(e.x, e.y, d.x, d.y) < 16) { d.hp -= e.dmg; e.life = 0; }
    }
    s.drones = s.drones.filter(d => { if (d.hp <= 0) ctx.emit({ type: 'boom', x: Math.round(d.x), y: Math.round(d.y), r: 40 }); return d.hp > 0; });
    s.traps = s.traps.filter(t => t.life > 0);
    s.lights = s.lights.filter(l => { if (l.hp <= 0) ctx.emit({ type: 'boom', x: l.x, y: l.y, r: 30 }); return l.hp > 0; });
    if (s.core && s.core.hp <= 0 && !s.over) { s.over = true; s.win = false; finishProgress(s, ctx); ctx.emit({ type: 'coreDown' }); ctx.emit({ type: 'end', win: false }); return; }
    s.barricades = s.barricades.filter(b => { if (b.hp <= 0) ctx.emit({ type: 'boom', x: b.x, y: b.y, r: 40 }); return b.hp > 0; });
    s.zombies = s.zombies.filter(z => !z.dead);

    // ---- défaite ----
    if (s.players.length && s.wave > 0 && s.players.every(p => !p.alive)) { s.over = true; s.win = false; finishProgress(s, ctx); ctx.emit({ type: 'end', win: false }); }
  },

  results(s) {
    if (!s.over) return null;
    return { key: 'over', players: s.players.map(p => ({ id: p.id, place: 1, win: !!s.win, score: `Vague ${s.wave} · ${p.kills} tués` })), records: s.players.map(p => ({ id: p.id, key: 'zombie:wave', value: s.wave })) };
  },

  view(s, id) {
    const me = s.players.find(p => p.id === id);
    const cyc = s.light === 'day' ? 0 : s.light === 'night' ? 1 : (Math.sin(s.time / 240 * Math.PI * 2 - Math.PI / 2) + 1) / 2;
    const boss = s.zombies.find(z => z.id === s.bossId);
    return {
      t: s.time, phase: s.phase, wave: s.wave, timer: s.timer, left: s.queue.length + s.zombies.length, waveTotal: s.waveTotal, over: s.over, win: s.win,
      night: hasMod(s, 'brouillard') ? 1 : (s.mapKey === 'zero' || s.mapKey === 'fire' || s.mapKey === 'hospital') ? Math.max(cyc, 0.55) : (s.mapKey === 'lab' || s.mapKey === 'port') ? Math.max(cyc, 0.35) : cyc,
      fog: hasMod(s, 'brouillard'), mode: s.mode, chapter: s.chapter + 1, chapters: CHAPTERS.length, chapterName: s.mode === 'campagne' ? CHAPTERS[s.chapter].name : MAP_NAMES[s.mapKey],
      perChapter: s.perChapter, mapKey: s.mapKey, forced: s.forced && s.forced.map(k => ({ ...MODIFIERS[k], id: k })), weekly: s.weekly && { ends: s.weekly.ends, board: s.board || [] },
      core: s.core && { x: s.core.x, y: s.core.y, hp: Math.max(0, Math.round(s.core.hp)), max: s.core.max }, traps: s.traps.map(t => [t.id, Math.round(t.x), Math.round(t.y)]), lights: s.lights.map(l => [l.id, Math.round(l.x), Math.round(l.y), Math.round(l.hp / l.max * 100)]), modifier: s.modifier && { ...MODIFIERS[s.modifier], id: s.modifier }, totalKills: s.totalKills, difficulty: s.difficulty,
      players: s.players.map(p => ({ id: p.id, name: p.name, color: p.color, x: U.r1(p.x), y: U.r1(p.y), a: U.r2(p.a), hp: Math.ceil(p.hp), maxHp: p.maxHp, armor: Math.round(p.armor), alive: p.alive, down: p.down, revive: U.r1(p.revive), downT: Math.ceil(p.downT), kills: p.kills, deaths: p.deaths, money: p.money, weapon: p.weapon, rage: p.rage > 0, inv: p.inv > 0, rapid: p.rapid > 0, chill: p.chill > 0, ready: !!p.ready, cls: p.cls, car: p.car, air: p.air > 0 ? U.r2(p.air) : 0, cr: p.crouch ? 1 : 0, run: p.run ? 1 : 0, lv: p.lv, onSt: p.onSt, tw: p.tw })),
      zombies: s.zombies.map(z => [z.id, Math.round(z.x), Math.round(z.y), z.type, Math.round(z.hp / z.maxHp * 100), U.r2(z.a),
        (z.burn > 0 ? 1 : 0) | (z.charge > 0 ? 2 : 0) | (z.under ? 4 : 0) | (z.shield > 0 ? 8 : 0) | (z.frozen > 0 ? 16 : 0) | (z.buffT > 0 ? 32 : 0) | (z.elite ? 64 : 0) | (z.slowT > 0 ? 128 : 0) | (z.leapT > 0 ? 256 : 0) | (z.hid ? 512 : 0), Math.round(z._h || 0)]),
      bullets: s.bullets.map(b => [b.id, Math.round(b.x), Math.round(b.y), b.kind, U.r2(Math.atan2(b.vy, b.vx)), b.lv === 1 ? 1 : 0]),
      eproj: s.eproj.map(e => [e.id, Math.round(e.x), Math.round(e.y), e.kind]),
      nades: s.nades.map(n => [n.id, Math.round(n.x), Math.round(n.y), U.r2(n.t), n.molotov ? 1 : 0]),
      hazards: s.hazards.map(h => [h.id, Math.round(h.x), Math.round(h.y), Math.round(h.r), h.kind, U.r1(h.t)]),
      xb: (s.xb || []).map(o => [o.id, Math.round(o.x), Math.round(o.y)]),
      rings: s.rings.map(r => [r.id, Math.round(r.x), Math.round(r.y), Math.round(r.r), r.max, r.ice ? 1 : 0]),
      mines: s.mines.map(m => [m.id, Math.round(m.x), Math.round(m.y), m.arm <= 0 ? 1 : 0]),
      drones: s.drones.map(d => [d.id, Math.round(d.x), Math.round(d.y), U.r2(d.a), d.color, Math.round(d.hp / d.max * 100)]),
      turrets: s.turrets.map(t => ({ id: t.id, x: t.x, y: t.y, a: U.r2(t.a), hp: t.hp, ammo: t.ammo / t.maxAmmo, color: t.color })),
      barricades: s.barricades.map(b => ({ id: b.id, x: b.x, y: b.y, a: b.a, k: b.hp / b.max, big: !!b.big })),
      drops: s.drops.map(d => ({ id: d.id, kind: d.kind, x: Math.round(d.x), y: Math.round(d.y), t: d.t, h: d.h || 0 })),
      bx: s.bx.map(o => [o.id, Math.round(o.x), Math.round(o.y)]),
      sup: s.sup.map(o => [o.id, Math.round(o.x), Math.round(o.y), o.kind, Math.ceil(o.cd), U.r2(o.prog), o.lv]),
      crate: s.crate && { x: s.crate.x, y: s.crate.y, fall: U.r1(s.crate.fall) },
      boss: boss && { name: ZTYPES[boss.type].name, type: boss.type, hp: Math.max(0, boss.hp), max: boss.maxHp, phase: boss.phase, shield: boss.shield > 0, bph: boss.bph || 1 },
      me: me && { spd: Math.round(speedOf(me)), stam: U.r2(me.stam), tired: !!me.tired, owned: me.owned, wl: me.wl, ammo: Object.fromEntries(Object.entries(me.ammo).map(([k, v]) => [k, { mag: v.mag, res: v.res, max: wstat(me, k).mag }])), reloadT: U.r2(Math.max(0, me.reloadT)),
        reloadMax: WEAPONS[me.weapon].melee ? 1 : wstat(me, me.weapon).reload, perks: me.perks, grenades: me.grenades, molotovs: me.molotovs, mines: me.mines, medkits: me.medkits, turrets: me.turrets, barricades: me.barricades,
        reviveKit: me.reviveKit, drone: s.drones.some(d => d.owner === me.id), earned: me.earned,
        cls: me.cls, abT: U.r1(Math.max(0, me.abT)), abMax: me.cls ? CLASSES[me.cls].cd : 1, car: me.car, prog: me.prog, guest: me.guest, psGain: me.psGained ? me.psGain : null },
      cars: s.cars.map(c => [c.id, Math.round(c.x), Math.round(c.y), U.r2(c.a), Math.round(c.hp / c.max * 100), c.driver ? 1 : 0, c.color, c.type]),
      chests: s.chests.map(c => [c.id, Math.round(c.x), Math.round(c.y), c.open ? 1 : 0]),
      strikes: s.strikes.map(st => [Math.round(st.x), Math.round(st.y), U.r2(st.t)]),
      objective: s.objective && { kind: s.objective.kind, name: OBJECTIVES[s.objective.kind].name, desc: OBJECTIVES[s.objective.kind].desc, x: Math.round(s.objective.x), y: Math.round(s.objective.y), r: s.objective.r, prog: U.r1(s.objective.prog), need: s.objective.need, done: s.objective.done, failed: !!s.objective.failed, items: s.objective.items?.map(i => [Math.round(i.x), Math.round(i.y), i.taken ? 1 : 0]) },
      survivor: s.survivor && { x: Math.round(s.survivor.x), y: Math.round(s.survivor.y), hp: Math.round(s.survivor.hp / s.survivor.max * 100) },
    };
  },
  staticData(s) {
    return { W, H, map: s._map, mapKey: s.mapKey, weapons: WEAPONS, order: WEAPON_ORDER, shop: SHOP, maxW: MAXW, upPrices: Object.fromEntries(WEAPON_ORDER.map(k => [k, Array.from({ length: MAXW - 1 }, (_, i) => upPrice(k, i + 1))])),
      classes: CLASSES, labo: Object.fromEntries(Object.entries(LABO).map(([k, l]) => [k, { ...l, costs: Array.from({ length: l.max }, (_, i) => l.cost(i + 1)) }])), ztypes: Object.fromEntries(Object.entries(ZTYPES).map(([k, t]) => [k, { name: t.name, r: t.r, boss: !!t.boss }])), chapters: CHAPTERS, mapNames: MAP_NAMES, build: BUILD, modifiers: MODIFIERS };
  },
};
module.exports._t = { startObjective, objectiveTick, spawn: spawnZombie, damage: damageZombie };

// ---------------- Bonus d'administration (panneau admin → Comptes) ----------------
module.exports.admin = {
  saved: true,
  fields: [
    { k: 'ps', label: '🧪 Points de survie (labo permanent)', type: 'num' }, { k: 'labo', label: 'Laboratoire au maximum', type: 'bool' },
    { k: 'money', label: '💵 Argent (en partie)', type: 'num', live: true }, { k: 'weapons', label: '🔫 Toutes les armes (en partie)', type: 'bool', live: true }, { k: 'heal', label: '❤️ Soin complet (en partie)', type: 'bool', live: true },
  ],
  fresh: () => ({ ps: 0, up: {}, best: 0, games: 0 }),
  live: (s, id) => s.players?.find(p => p.id === id) || null,
  apply(o, v) {
    const out = [], n = k => Math.max(0, +v[k] || 0), p = o.prog ? o : null, prog = o.prog || o;
    if (n('ps')) { prog.ps = (prog.ps || 0) + n('ps'); out.push(`+${n('ps')} points de survie`); }
    if (v.labo) { prog.up ||= {}; for (const [k, L] of Object.entries(LABO)) prog.up[k] = L.max; out.push('labo max'); if (p) applyLabo(p); }
    if (p) {
      if (n('money')) { p.money += n('money'); out.push(`+${n('money')} $`); }
      if (v.weapons) { for (const [k, W] of Object.entries(WEAPONS)) { if (!p.owned.includes(k)) { p.owned.push(k); p.wl[k] = 1; } p.ammo[k] = { mag: W.mag, res: W.reserve }; } out.push('toutes les armes'); }
      if (v.heal) { p.hp = p.maxHp; p.armor = 100; if (p.down) { p.down = false; p.alive = true; } out.push('soin complet'); }
    }
    return out;
  },
};

module.exports.admin.takeFields = [
  { k: 'ps', label: '🧪 Points de survie', type: 'num' }, { k: 'labo', label: 'Effacer le laboratoire', type: 'bool' }, { k: 'best', label: 'Effacer le record de vagues', type: 'bool' },
  { k: 'money', label: '💵 Argent (en partie)', type: 'num', live: true }, { k: 'weapons', label: '🔫 Retirer les armes (en partie)', type: 'bool', live: true },
];
module.exports.admin.take = function (o, v) {
  const out = [], p = o.prog ? o : null, prog = o.prog || o; const n = k => Math.max(0, +v[k] || 0), sub = (o, k, l, out) => { const x = n(k); if (!x) return; const before = o[k] || 0; o[k] = Math.max(0, before - x); out.push(`−${Math.round(before - o[k])} ${l}`); };
  sub(prog, 'ps', 'points de survie', out);
  if (v.labo) { prog.up = {}; out.push('labo effacé'); if (p) applyLabo(p); }
  if (v.best) { prog.best = 0; out.push('record effacé'); }
  if (p) { sub(p, 'money', '$', out); if (v.weapons) { p.owned = ['pistolet']; p.weapon = 'pistolet'; p.ammo = { pistolet: { mag: 12, res: -1 } }; p.wl = { pistolet: 1 }; out.push('armes retirées'); } }
  return out;
};
