// =====================================================================
//  ARCANES — jeu de cartes à collectionner (serveur)
//  127 cartes, 5 factions, cartes dorées, boosters, artisanat, decks,
//  quêtes quotidiennes, récompenses de collection, échanges entre
//  joueurs, marché commun à tout le site, arène (draft), duels classés
//  (rangs) ou contre l'IA. Tout est sauvegardé dans le compte.
// =====================================================================
const U = require('./lib/util');

// ---------------- Factions ----------------
const FACTIONS = {
  feu:     { name: 'Feu', icon: '🔥', color: '#f97316', power: { name: 'Trait de feu', desc: 'Inflige 1 dégât', target: 'any', eff: [{ t: 'dmg', n: 1, to: 'target' }] } },
  givre:   { name: 'Givre', icon: '❄️', color: '#38bdf8', power: { name: 'Carapace de givre', desc: 'Gagnez 3 points d’armure', eff: [{ t: 'armor', n: 3 }] } },
  nature:  { name: 'Nature', icon: '🌿', color: '#22c55e', power: { name: 'Bourgeon', desc: 'Invoque une Pousse 1/1', eff: [{ t: 'summon', card: 'pousse', n: 1 }] } },
  ombre:   { name: 'Ombre', icon: '🌑', color: '#a855f7', power: { name: 'Drain d’ombre', desc: 'Inflige 1 dégât à un ennemi et rend 1 PV à votre héros', target: 'enemy', eff: [{ t: 'dmg', n: 1, to: 'target' }, { t: 'heal', n: 1, to: 'myHero' }] } },
  lumiere: { name: 'Lumière', icon: '☀️', color: '#facc15', power: { name: 'Lumière bienfaisante', desc: 'Rend 2 PV', target: 'any', eff: [{ t: 'heal', n: 2, to: 'target' }] } },
};
const RAR = { c: { name: 'Commune', color: '#d6d3d1', dust: 5, craft: 40 }, r: { name: 'Rare', color: '#60a5fa', dust: 20, craft: 100 }, e: { name: 'Épique', color: '#c084fc', dust: 100, craft: 400 }, l: { name: 'Légendaire', color: '#fb923c', dust: 400, craft: 1600 } };
const KW = { taunt: 'Provocation', charge: 'Charge', shield: 'Bouclier divin', lifesteal: 'Vol de vie', poison: 'Toxique', stealth: 'Furtif', windfury: 'Furie', reborn: 'Renaissance' };
const KW_HELP = { taunt: 'Doit être attaqué en premier', charge: 'Peut attaquer tout de suite', shield: 'Ignore les premiers dégâts subis', lifesteal: 'Les dégâts infligés soignent votre héros', poison: 'Détruit tout serviteur qu’il blesse', stealth: 'Ne peut pas être ciblé tant qu’il n’a pas attaqué', windfury: 'Peut attaquer deux fois par tour', reborn: 'Revient une fois avec 1 PV' };

// ---------------- Cartes ----------------
const M = (id, f, r, cost, name, icon, atk, hp, extra = {}) => ({ id, f, r, cost, name, icon, type: 'm', atk, hp, kw: [], ...extra });
const S = (id, f, r, cost, name, icon, eff, extra = {}) => ({ id, f, r, cost, name, icon, type: 's', eff, ...extra });
const CARDS = [
  // ===== Neutres =====
  M('ecuyer', 'neutre', 'c', 1, 'Écuyer', '🛡️', 1, 2),
  M('fee', 'neutre', 'c', 1, 'Fée lumineuse', '🧚', 1, 1, { kw: ['shield'] }),
  M('loup', 'neutre', 'c', 2, 'Loup des plaines', '🐺', 3, 2),
  M('garde', 'neutre', 'c', 2, 'Garde du rempart', '💂', 2, 3, { kw: ['taunt'] }),
  M('eclaireur', 'neutre', 'c', 2, 'Éclaireur rapide', '🏇', 2, 1, { kw: ['charge'] }),
  M('apprenti', 'neutre', 'c', 2, 'Apprenti sorcier', '🧙', 2, 2, { cry: [{ t: 'dmg', n: 1, to: 'target' }], target: 'any', text: 'Cri de guerre : inflige 1 dégât.' }),
  M('espion', 'neutre', 'c', 2, 'Espion', '🕵️', 2, 2, { kw: ['stealth'] }),
  M('revenant', 'neutre', 'r', 2, 'Revenant', '🧟', 2, 1, { kw: ['reborn'] }),
  M('golem', 'neutre', 'c', 3, 'Golem de pierre', '🗿', 2, 5, { kw: ['taunt'] }),
  M('chevalier', 'neutre', 'c', 3, 'Chevalier errant', '🤺', 3, 3, { kw: ['shield'] }),
  M('marchand', 'neutre', 'c', 3, 'Marchand ambulant', '🧳', 2, 3, { cry: [{ t: 'draw', n: 1 }], text: 'Cri de guerre : piochez une carte.' }),
  M('mercenaire', 'neutre', 'c', 3, 'Mercenaire', '⚔️', 4, 3),
  M('canonnier', 'neutre', 'c', 3, 'Canonnier', '💣', 2, 3, { cry: [{ t: 'missiles', n: 2 }], text: 'Cri de guerre : 2 projectiles d’1 dégât sur des ennemis au hasard.' }),
  M('alchimiste', 'neutre', 'r', 3, 'Alchimiste curieux', '⚗️', 3, 2, { cry: [{ t: 'discover', n: 1 }], text: 'Cri de guerre : ajoute une carte aléatoire de votre faction à votre main.' }),
  M('voleur', 'neutre', 'e', 3, 'Voleuse d’ombres', '🦹', 3, 2, { cry: [{ t: 'draw', n: 1 }, { t: 'dmg', n: 1, to: 'enemyHero' }], text: 'Cri de guerre : piochez une carte et infligez 1 dégât au héros adverse.' }),
  M('ogre', 'neutre', 'c', 4, 'Ogre affamé', '👹', 5, 4),
  M('yeti', 'neutre', 'c', 4, 'Yéti des neiges', '🦍', 4, 5),
  M('guerisseuse', 'neutre', 'c', 4, 'Guérisseuse', '👩‍⚕️', 3, 4, { cry: [{ t: 'heal', n: 4, to: 'target' }], target: 'any', text: 'Cri de guerre : rend 4 PV.' }),
  M('berserker', 'neutre', 'r', 4, 'Berserker', '🪓', 4, 3, { kw: ['charge'] }),
  M('duelliste', 'neutre', 'r', 4, 'Duelliste', '🤺', 3, 4, { kw: ['windfury'] }),
  M('sentinelle', 'neutre', 'c', 5, 'Sentinelle', '🗼', 4, 6, { kw: ['taunt'] }),
  M('automate', 'neutre', 'r', 5, 'Automate', '🤖', 4, 4, { death: [{ t: 'summon', card: 'rouage', n: 2 }], text: 'Râle d’agonie : invoque deux Rouages 1/1.' }),
  M('dragonneau', 'neutre', 'r', 5, 'Dragonneau', '🐲', 4, 5, { kw: ['lifesteal'] }),
  M('chimere', 'neutre', 'e', 5, 'Chimère', '🦁', 5, 4, { kw: ['reborn'] }),
  M('sorcieremarais', 'neutre', 'e', 5, 'Sorcière des marais', '🧹', 3, 4, { cry: [{ t: 'transform', card: 'grenouille', to: 'target' }], target: 'minion', text: 'Cri de guerre : transforme un serviteur en Grenouille 0/1.' }),
  M('geant', 'neutre', 'r', 6, 'Géant des collines', '⛰️', 6, 7, { kw: ['taunt'] }),
  M('grandpretre', 'neutre', 'r', 6, 'Grand prêtre', '🧑‍🦳', 5, 5, { cry: [{ t: 'heal', n: 4, to: 'allFriendlyChars' }], text: 'Cri de guerre : rend 4 PV à tous vos personnages.' }),
  M('phenixancien', 'neutre', 'e', 6, 'Phénix immortel', '🐦‍🔥', 4, 5, { kw: ['reborn', 'lifesteal'] }),
  M('marionnettiste', 'neutre', 'l', 6, 'Le Marionnettiste', '🎭', 5, 5, { cry: [{ t: 'stealRandom', maxAtk: 3 }], text: 'Cri de guerre : prend le contrôle d’un serviteur ennemi aléatoire avec 3 d’attaque ou moins.' }),
  M('colosse', 'neutre', 'c', 7, 'Colosse', '🏛️', 7, 8),
  M('archimage', 'neutre', 'l', 7, 'Archimage Elra', '🧝', 4, 7, { sp: 2, cry: [{ t: 'draw', n: 1 }], text: 'Dégâts des sorts +2. Cri de guerre : piochez une carte.' }),
  M('titan', 'neutre', 'e', 8, 'Titan ancestral', '🗽', 8, 8, { cry: [{ t: 'dmg', n: 2, to: 'allOtherMinions' }], text: 'Cri de guerre : inflige 2 dégâts à tous les autres serviteurs.' }),
  M('roi', 'neutre', 'l', 9, 'Roi des Ruines', '👑', 7, 7, { cry: [{ t: 'summon', card: 'garderoyal', n: 2 }], text: 'Cri de guerre : invoque deux Gardes royaux 3/3 avec Provocation.' }),
  M('ailetempete', 'neutre', 'l', 10, 'Aile-Tempête', '🌪️', 10, 10, { kw: ['taunt', 'windfury'] }),
  // ===== Feu =====
  S('etincelle', 'feu', 'c', 1, 'Étincelle', '✨', [{ t: 'dmg', n: 2, to: 'target' }], { target: 'any', text: 'Inflige 2 dégâts.' }),
  M('diablotin', 'feu', 'c', 1, 'Diablotin', '😈', 2, 1),
  S('rage', 'feu', 'c', 1, 'Rage ardente', '💢', [{ t: 'buff', atk: 3, hp: 0, to: 'target', kw: 'charge' }], { target: 'friendlyMinion', text: 'Donne +3 en attaque et Charge à un serviteur allié.' }),
  M('gardebraise', 'feu', 'c', 2, 'Gardien des braises', '🔥', 2, 3),
  M('cracheur', 'feu', 'c', 2, 'Diablotin cracheur', '👺', 3, 2, { cry: [{ t: 'dmg', n: 1, to: 'enemyHero' }], text: 'Cri de guerre : inflige 1 dégât au héros adverse.' }),
  M('pyromancienne', 'feu', 'r', 2, 'Pyromancienne', '👩‍🚒', 1, 3, { sp: 1, text: 'Dégâts des sorts +1.' }),
  S('fleches', 'feu', 'c', 2, 'Flèches de flammes', '🏹', [{ t: 'missiles', n: 3 }], { text: '3 projectiles d’1 dégât sur des ennemis au hasard.' }),
  M('salamandre', 'feu', 'r', 3, 'Salamandre', '🦎', 3, 2, { cry: [{ t: 'dmg', n: 1, to: 'allEnemies' }], text: 'Cri de guerre : inflige 1 dégât à tous les ennemis.' }),
  S('brasier', 'feu', 'c', 3, 'Brasier', '🔥', [{ t: 'dmg', n: 4, to: 'target' }], { target: 'minion', text: 'Inflige 4 dégâts à un serviteur.' }),
  M('phenix', 'feu', 'c', 4, 'Oiseau de feu', '🐦‍🔥', 4, 3, { kw: ['charge'] }),
  M('golemmagma', 'feu', 'c', 4, 'Golem de magma', '🌋', 3, 6, { kw: ['taunt'] }),
  S('bouledefeu', 'feu', 'c', 4, 'Boule de feu', '☄️', [{ t: 'dmg', n: 6, to: 'target' }], { target: 'any', text: 'Inflige 6 dégâts.' }),
  S('vague', 'feu', 'r', 4, 'Vague de flammes', '🌊', [{ t: 'dmg', n: 2, to: 'allEnemyMinions' }], { text: 'Inflige 2 dégâts à tous les serviteurs ennemis.' }),
  M('lave', 'feu', 'c', 5, 'Élémentaire de lave', '🪨', 5, 5, { cry: [{ t: 'dmg', n: 2, to: 'target' }], target: 'any', text: 'Cri de guerre : inflige 2 dégâts.' }),
  M('magebataille', 'feu', 'r', 5, 'Mage de bataille', '🧙‍♂️', 4, 4, { sp: 1, cry: [{ t: 'missiles', n: 2 }], text: 'Dégâts des sorts +1. Cri de guerre : 2 projectiles d’1 dégât.' }),
  S('meteore', 'feu', 'e', 6, 'Météore', '🌠', [{ t: 'dmg', n: 8, to: 'target' }, { t: 'dmg', n: 2, to: 'enemyHero' }], { target: 'enemyMinion', text: 'Inflige 8 dégâts à un serviteur ennemi et 2 au héros adverse.' }),
  M('elemfeu', 'feu', 'c', 6, 'Élémentaire de feu', '🔥', 6, 5, { cry: [{ t: 'dmg', n: 3, to: 'target' }], target: 'any', text: 'Cri de guerre : inflige 3 dégâts.' }),
  S('embrasement', 'feu', 'e', 7, 'Embrasement', '🌋', [{ t: 'dmg', n: 4, to: 'allEnemies' }], { text: 'Inflige 4 dégâts à tous les ennemis.' }),
  M('reineflammes', 'feu', 'l', 7, 'Reine des flammes', '👸', 6, 6, { kw: ['windfury'], cry: [{ t: 'dmg', n: 2, to: 'allEnemyMinions' }], text: 'Furie. Cri de guerre : inflige 2 dégâts à tous les serviteurs ennemis.' }),
  M('dragonfeu', 'feu', 'l', 8, 'Dragon infernal', '🐉', 7, 7, { cry: [{ t: 'dmg', n: 3, to: 'allEnemies' }], text: 'Cri de guerre : inflige 3 dégâts à tous les ennemis.' }),
  // ===== Givre =====
  S('eclatglace', 'givre', 'c', 1, 'Éclat de glace', '🧊', [{ t: 'dmg', n: 1, to: 'target' }, { t: 'freeze', to: 'target' }], { target: 'enemy', text: 'Inflige 1 dégât et gèle un ennemi.' }),
  M('crabe', 'givre', 'c', 1, 'Crabe des récifs', '🦀', 1, 3, { kw: ['taunt'] }),
  M('manchot', 'givre', 'c', 1, 'Manchot', '🐧', 1, 2, { cry: [{ t: 'freeze', to: 'target' }], target: 'enemyMinion', text: 'Cri de guerre : gèle un serviteur ennemi.' }),
  M('nymphe', 'givre', 'c', 2, 'Nymphe des eaux', '🧜‍♀️', 2, 2, { cry: [{ t: 'heal', n: 3, to: 'myHero' }], text: 'Cri de guerre : rend 3 PV à votre héros.' }),
  S('barriere', 'givre', 'c', 2, 'Barrière de glace', '🛡️', [{ t: 'armor', n: 6 }], { text: 'Gagnez 6 points d’armure.' }),
  S('miroir', 'givre', 'c', 2, 'Image miroir', '🪞', [{ t: 'summon', card: 'reflet', n: 2 }], { text: 'Invoque deux Reflets 0/3 avec Provocation.' }),
  S('reflux', 'givre', 'c', 2, 'Reflux', '🌊', [{ t: 'bounce', to: 'target' }], { target: 'minion', text: 'Renvoie un serviteur dans la main de son propriétaire.' }),
  S('intuition', 'givre', 'c', 3, 'Intuition', '🔮', [{ t: 'draw', n: 2 }], { text: 'Piochez 2 cartes.' }),
  M('sirene', 'givre', 'r', 3, 'Sirène', '🧜', 3, 3, { cry: [{ t: 'freeze', to: 'target' }], target: 'enemyMinion', text: 'Cri de guerre : gèle un serviteur ennemi.' }),
  M('magedesneiges', 'givre', 'c', 3, 'Mage des neiges', '❄️', 2, 4, { sp: 1, text: 'Dégâts des sorts +1.' }),
  S('nova', 'givre', 'r', 3, 'Nova de givre', '💠', [{ t: 'freeze', to: 'allEnemyMinions' }], { text: 'Gèle tous les serviteurs ennemis.' }),
  M('golemglace', 'givre', 'c', 4, 'Golem de glace', '☃️', 3, 7, { kw: ['taunt'] }),
  S('metamorphose', 'givre', 'r', 4, 'Métamorphose', '🐑', [{ t: 'transform', card: 'mouton', to: 'target' }], { target: 'minion', text: 'Transforme un serviteur en Mouton 1/1.' }),
  M('serpent', 'givre', 'c', 5, 'Serpent de mer', '🐍', 5, 7),
  M('elemglace', 'givre', 'r', 5, 'Élémentaire de glace', '🧊', 4, 6, { cry: [{ t: 'freeze', to: 'target' }], target: 'enemy', text: 'Cri de guerre : gèle un ennemi.' }),
  S('grele', 'givre', 'r', 5, 'Tempête de grêle', '🌨️', [{ t: 'dmg', n: 3, to: 'allEnemyMinions' }], { text: 'Inflige 3 dégâts à tous les serviteurs ennemis.' }),
  M('tortue', 'givre', 'r', 6, 'Tortue ancienne', '🐢', 4, 8, { kw: ['taunt'] }),
  S('blizzard', 'givre', 'e', 6, 'Blizzard', '🌨️', [{ t: 'dmg', n: 2, to: 'allEnemyMinions' }, { t: 'freeze', to: 'allEnemyMinions' }], { text: 'Inflige 2 dégâts à tous les serviteurs ennemis et les gèle.' }),
  M('reineneiges', 'givre', 'l', 8, 'Reine des neiges', '👸', 6, 8, { cry: [{ t: 'freeze', to: 'allEnemyMinions' }, { t: 'draw', n: 2 }], text: 'Cri de guerre : gèle tous les serviteurs ennemis et piochez 2 cartes.' }),
  M('leviathan', 'givre', 'l', 9, 'Léviathan', '🐋', 8, 10, { cry: [{ t: 'freeze', to: 'allEnemies' }], text: 'Cri de guerre : gèle tous les ennemis.' }),
  // ===== Nature =====
  S('graine', 'nature', 'c', 1, 'Graine de vie', '🌱', [{ t: 'buff', atk: 1, hp: 2, to: 'target' }], { target: 'friendlyMinion', text: 'Donne +1/+2 à un serviteur allié.' }),
  S('ecorce', 'nature', 'c', 1, 'Écorce', '🪵', [{ t: 'buff', atk: 0, hp: 3, to: 'target', kw: 'taunt' }], { target: 'friendlyMinion', text: 'Donne +3 PV et Provocation à un serviteur allié.' }),
  M('lapin', 'nature', 'c', 1, 'Lapin bondissant', '🐇', 1, 1, { kw: ['charge'] }),
  M('druidesse', 'nature', 'c', 2, 'Druidesse', '🧝‍♀️', 2, 2, { cry: [{ t: 'buff', atk: 1, hp: 1, to: 'target' }], target: 'friendlyMinion', text: 'Cri de guerre : donne +1/+1 à un serviteur allié.' }),
  M('chouette', 'nature', 'r', 2, 'Chouette sage', '🦉', 2, 1, { cry: [{ t: 'silence', to: 'target' }], target: 'minion', text: 'Cri de guerre : réduit un serviteur au silence (il perd ses capacités).' }),
  S('benediction', 'nature', 'c', 2, 'Bénédiction de la forêt', '🍃', [{ t: 'heal', n: 8, to: 'target' }], { target: 'any', text: 'Rend 8 PV.' }),
  S('croissancerapide', 'nature', 'r', 2, 'Croissance rapide', '🌾', [{ t: 'ramp', n: 1 }], { text: 'Gagnez un cristal de mana vide.' }),
  M('ours', 'nature', 'c', 3, 'Ours brun', '🐻', 3, 4, { kw: ['taunt'] }),
  M('loupalpha', 'nature', 'c', 3, 'Loup alpha', '🐺', 2, 3, { cry: [{ t: 'summon', card: 'louveteau', n: 1 }], text: 'Cri de guerre : invoque un Louveteau 1/1.' }),
  S('meute', 'nature', 'c', 3, 'Appel de la meute', '🐾', [{ t: 'summon', card: 'louveteau', n: 3 }], { text: 'Invoque trois Louveteaux 1/1.' }),
  S('croissance', 'nature', 'r', 3, 'Croissance sauvage', '🌳', [{ t: 'buff', atk: 1, hp: 2, to: 'allFriendly' }], { text: 'Donne +1/+2 à tous vos serviteurs.' }),
  M('esprit', 'nature', 'c', 4, 'Esprit de la forêt', '🦌', 3, 4, { kw: ['lifesteal'] }),
  M('licorne', 'nature', 'r', 4, 'Licorne', '🦄', 3, 5, { cry: [{ t: 'heal', n: 5, to: 'myHero' }], text: 'Cri de guerre : rend 5 PV à votre héros.' }),
  M('ent', 'nature', 'c', 5, 'Ent sylvestre', '🌲', 4, 6, { kw: ['taunt'], death: [{ t: 'summon', card: 'pousse2', n: 1 }], text: 'Râle d’agonie : invoque une Pousse 2/2.' }),
  M('tigre', 'nature', 'r', 5, 'Tigre des jungles', '🐅', 5, 3, { kw: ['charge'] }),
  S('armeesylvestre', 'nature', 'r', 6, 'Armée sylvestre', '🌲', [{ t: 'summon', card: 'treant', n: 3 }], { text: 'Invoque trois Tréants 2/2 avec Provocation.' }),
  M('hydre', 'nature', 'e', 7, 'Hydre', '🐲', 6, 6, { death: [{ t: 'summon', card: 'tete', n: 2 }], text: 'Râle d’agonie : invoque deux Têtes d’hydre 3/3.' }),
  M('mammouth', 'nature', 'c', 7, 'Mammouth', '🦣', 6, 8, { kw: ['taunt'] }),
  M('dryade', 'nature', 'l', 7, 'Reine dryade', '🧚‍♀️', 5, 5, { cry: [{ t: 'buff', atk: 2, hp: 2, to: 'allFriendly' }], text: 'Cri de guerre : donne +2/+2 à tous vos autres serviteurs.' }),
  M('gardien', 'nature', 'l', 8, 'Gardien éternel', '🌳', 8, 8, { kw: ['taunt'], cry: [{ t: 'heal', n: 10, to: 'myHero' }], text: 'Cri de guerre : rend 10 PV à votre héros.' }),
  // ===== Ombre =====
  M('rat', 'ombre', 'c', 1, 'Rat pestiféré', '🐀', 1, 1, { kw: ['poison'] }),
  S('pacte', 'ombre', 'c', 0, 'Pacte sombre', '📜', [{ t: 'selfdmg', n: 2 }, { t: 'draw', n: 2 }], { text: 'Votre héros subit 2 dégâts. Piochez 2 cartes.' }),
  S('sacrifice', 'ombre', 'c', 1, 'Sacrifice', '🩸', [{ t: 'destroy', to: 'target' }, { t: 'draw', n: 2 }], { target: 'friendlyMinion', text: 'Détruisez un serviteur allié. Piochez 2 cartes.' }),
  M('spectre', 'ombre', 'c', 2, 'Spectre', '👻', 3, 2, { kw: ['shield'] }),
  M('squelette', 'ombre', 'c', 2, 'Squelette', '💀', 2, 2, { death: [{ t: 'draw', n: 1 }], text: 'Râle d’agonie : piochez une carte.' }),
  M('rodeur', 'ombre', 'c', 2, 'Rôdeur', '🥷', 3, 3, { kw: ['stealth'] }),
  S('dague', 'ombre', 'c', 2, 'Dague maudite', '🗡️', [{ t: 'dmg', n: 3, to: 'target' }], { target: 'minion', text: 'Inflige 3 dégâts à un serviteur.' }),
  S('brume', 'ombre', 'c', 2, 'Brume toxique', '🌫️', [{ t: 'dmg', n: 1, to: 'allMinions' }, { t: 'draw', n: 1 }], { text: 'Inflige 1 dégât à tous les serviteurs. Piochez une carte.' }),
  M('vampire', 'ombre', 'c', 3, 'Vampire', '🧛', 3, 4, { kw: ['lifesteal'] }),
  M('banshee', 'ombre', 'c', 3, 'Banshee', '😱', 3, 3, { cry: [{ t: 'dmg', n: 2, to: 'target' }], target: 'minion', text: 'Cri de guerre : inflige 2 dégâts à un serviteur.' }),
  S('drain', 'ombre', 'c', 3, 'Drain de vie', '🩸', [{ t: 'dmg', n: 3, to: 'target' }, { t: 'heal', n: 3, to: 'myHero' }], { target: 'any', text: 'Inflige 3 dégâts. Rend 3 PV à votre héros.' }),
  M('assassin', 'ombre', 'r', 4, 'Assassin', '🔪', 3, 3, { kw: ['poison', 'charge'] }),
  M('gargouille', 'ombre', 'r', 4, 'Gargouille', '🦇', 3, 4, { kw: ['reborn'] }),
  S('execution', 'ombre', 'e', 4, 'Exécution', '⚰️', [{ t: 'destroy', to: 'target' }], { target: 'enemyMinion', text: 'Détruit un serviteur ennemi.' }),
  M('necro', 'ombre', 'r', 5, 'Nécromancienne', '🧟‍♀️', 4, 5, { cry: [{ t: 'summon', card: 'squelet', n: 2 }], text: 'Cri de guerre : invoque deux Squelettes 1/1.' }),
  M('goule', 'ombre', 'c', 5, 'Goule affamée', '🧟', 4, 6, { kw: ['poison'] }),
  S('peste', 'ombre', 'r', 5, 'Peste', '☠️', [{ t: 'dmg', n: 3, to: 'allMinions' }], { text: 'Inflige 3 dégâts à TOUS les serviteurs.' }),
  S('voleurame', 'ombre', 'e', 7, 'Vol d’âme', '👁️', [{ t: 'steal', to: 'target' }], { target: 'enemyMinion', text: 'Prenez le contrôle d’un serviteur ennemi.' }),
  M('princedemon', 'ombre', 'l', 8, 'Prince démon', '👿', 7, 7, { cry: [{ t: 'destroy', to: 'allOtherMinions' }], text: 'Cri de guerre : détruit tous les autres serviteurs.' }),
  M('liche', 'ombre', 'l', 9, 'Seigneur liche', '🦴', 6, 9, { cry: [{ t: 'dmg', n: 4, to: 'allEnemyMinions' }], text: 'Cri de guerre : inflige 4 dégâts à tous les serviteurs ennemis.' }),
  // ===== Lumière =====
  M('ecuyere', 'lumiere', 'c', 1, 'Écuyère sainte', '🛡️', 1, 1, { kw: ['shield'] }),
  S('soinleger', 'lumiere', 'c', 1, 'Soin léger', '💛', [{ t: 'heal', n: 4, to: 'target' }, { t: 'draw', n: 1 }], { target: 'any', text: 'Rend 4 PV. Piochez une carte.' }),
  S('force', 'lumiere', 'c', 1, 'Bénédiction de force', '💪', [{ t: 'buff', atk: 3, hp: 0, to: 'target' }], { target: 'friendlyMinion', text: 'Donne +3 en attaque à un serviteur allié.' }),
  M('soeur', 'lumiere', 'c', 2, 'Sœur de l’aube', '👩‍🦰', 1, 4, { kw: ['taunt'] }),
  M('moine', 'lumiere', 'c', 2, 'Moine', '🧘', 2, 3, { cry: [{ t: 'heal', n: 2, to: 'allFriendlyChars' }], text: 'Cri de guerre : rend 2 PV à tous vos personnages.' }),
  S('egalite', 'lumiere', 'e', 2, 'Égalité', '⚖️', [{ t: 'setHp', n: 1, to: 'allMinions' }], { text: 'Les PV de tous les serviteurs passent à 1.' }),
  M('paladin', 'lumiere', 'c', 3, 'Paladin', '🛡️', 3, 3, { kw: ['shield'] }),
  S('chatiment', 'lumiere', 'r', 3, 'Châtiment', '⚡', [{ t: 'destroy', to: 'target' }], { target: 'enemyMinion', cond: { minAtk: 5 }, text: 'Détruit un serviteur ennemi qui a 5 en attaque ou plus.' }),
  M('clerc', 'lumiere', 'c', 4, 'Clerc', '🙏', 3, 5, { cry: [{ t: 'heal', n: 6, to: 'target' }], target: 'any', text: 'Cri de guerre : rend 6 PV.' }),
  S('consecration', 'lumiere', 'r', 4, 'Consécration', '✝️', [{ t: 'dmg', n: 2, to: 'allEnemies' }], { text: 'Inflige 2 dégâts à tous les ennemis.' }),
  M('griffonblanc', 'lumiere', 'c', 4, 'Griffon blanc', '🦅', 3, 4, { kw: ['charge'] }),
  M('gardelumiere', 'lumiere', 'r', 5, 'Gardien de lumière', '🛡️', 4, 5, { kw: ['taunt', 'shield'] }),
  M('croise', 'lumiere', 'r', 5, 'Croisé', '⚔️', 4, 3, { kw: ['charge', 'shield'] }),
  M('ange', 'lumiere', 'e', 6, 'Ange gardien', '😇', 4, 6, { kw: ['lifesteal', 'shield'] }),
  S('appel', 'lumiere', 'c', 6, 'Appel aux armes', '📯', [{ t: 'summon', card: 'recrue', n: 3 }], { text: 'Invoque trois Recrues 2/2 avec Bouclier divin.' }),
  M('archange', 'lumiere', 'l', 9, 'Archange', '👼', 8, 8, { kw: ['shield', 'taunt'], cry: [{ t: 'heal', n: 10, to: 'myHero' }], text: 'Cri de guerre : rend 10 PV à votre héros.' }),
  // ===== Jetons (non collectionnables) =====
  M('rouage', 'neutre', 'c', 1, 'Rouage', '⚙️', 1, 1, { token: true }),
  M('garderoyal', 'neutre', 'c', 3, 'Garde royal', '💂‍♂️', 3, 3, { kw: ['taunt'], token: true }),
  M('grenouille', 'neutre', 'c', 0, 'Grenouille', '🐸', 0, 1, { kw: ['taunt'], token: true }),
  M('mouton', 'givre', 'c', 1, 'Mouton', '🐑', 1, 1, { token: true }),
  M('reflet', 'givre', 'c', 0, 'Reflet', '🪞', 0, 3, { kw: ['taunt'], token: true }),
  M('pousse', 'nature', 'c', 1, 'Pousse', '🌱', 1, 1, { token: true }),
  M('pousse2', 'nature', 'c', 2, 'Grande pousse', '🌿', 2, 2, { token: true }),
  M('louveteau', 'nature', 'c', 1, 'Louveteau', '🐺', 1, 1, { token: true }),
  M('treant', 'nature', 'c', 2, 'Tréant', '🌳', 2, 2, { kw: ['taunt'], token: true }),
  M('tete', 'nature', 'c', 3, 'Tête d’hydre', '🐍', 3, 3, { token: true }),
  M('squelet', 'ombre', 'c', 1, 'Squelette', '💀', 1, 1, { token: true }),
  M('recrue', 'lumiere', 'c', 2, 'Recrue', '🪖', 2, 2, { kw: ['shield'], token: true }),
  S('piece', 'neutre', 'c', 0, 'La Pièce', '🪙', [{ t: 'mana', n: 1 }], { token: true, text: 'Gagnez 1 cristal de mana pour ce tour.' }),
];
const CARD = Object.fromEntries(CARDS.map(c => [c.id, c]));
const COLLECTIBLE = CARDS.filter(c => !c.token);
const maxCopies = c => (c.r === 'l' ? 1 : 2);
const DECK_SIZE = 20, HAND_MAX = 10, BOARD_MAX = 7, TURN_TIME = 75000;
const RANKS = [[0, 'Bronze', '🥉'], [1100, 'Argent', '🥈'], [1250, 'Or', '🥇'], [1400, 'Platine', '💠'], [1550, 'Diamant', '💎'], [1700, 'Légende', '👑']];
const rankOf = r => { let x = RANKS[0]; for (const k of RANKS) if (r >= k[0]) x = k; return { name: x[1], icon: x[2], min: x[0] }; };
const today = () => new Date().toISOString().slice(0, 10);

// ---------------- Collection ----------------
const own = (sv, id) => (sv.col[id] || 0) + (sv.gold[id] || 0);
const usedInDecks = (sv, id) => Math.max(0, ...sv.decks.map(d => d.cards.filter(x => x === id).length));
function canGive(sv, id, golden) { const have = golden ? (sv.gold[id] || 0) : (sv.col[id] || 0); return have > 0 && own(sv, id) - 1 >= usedInDecks(sv, id); }
function addCard(sv, id, golden) {
  const c = CARD[id];
  if (own(sv, id) >= maxCopies(c)) { const d = RAR[c.r].dust * (golden ? 4 : 1); sv.dust += d; return { id, golden, dust: d }; }
  const isNew = own(sv, id) === 0; (golden ? sv.gold : sv.col)[id] = ((golden ? sv.gold : sv.col)[id] || 0) + 1; return { id, golden, isNew };
}
function removeCard(sv, id, golden) { const t = golden ? sv.gold : sv.col; t[id]--; if (!t[id]) delete t[id]; }
function autoDeck(have, faction) {
  const pool = COLLECTIBLE.filter(c => (c.f === faction || c.f === 'neutre') && (have(c.id) || 0) > 0)
    .sort((a, b) => (b.f === faction) - (a.f === faction) || ({ l: 0, e: 1, r: 2, c: 3 }[a.r] - { l: 0, e: 1, r: 2, c: 3 }[b.r]) || a.cost - b.cost);
  const cards = [];
  for (const c of pool) for (let k = 0; k < Math.min(maxCopies(c), have(c.id)); k++) if (cards.length < DECK_SIZE && (c.cost < 6 || cards.filter(x => CARD[x].cost >= 6).length < 4)) cards.push(c.id);
  return cards.slice(0, DECK_SIZE);
}
function newSave() {
  const sv = { v: 2, col: {}, gold: {}, decks: [], eclats: 150, dust: 0, packs: 4, rating: 1000, peak: 1000, wins: 0, losses: 0, aiWins: 0, lastDaily: '', opened: 0, quests: [], qDay: '', qReroll: 0, colRew: {}, arena: null, arenaBest: 0, tickets: 0 };
  for (const c of COLLECTIBLE) if (c.r === 'c') sv.col[c.id] = 2;
  for (const f of Object.keys(FACTIONS)) sv.decks.push({ name: `Deck ${FACTIONS[f].name}`, f, cards: autoDeck(id => own(sv, id), f) });
  return sv;
}
function migrate(sv) {
  if (!sv) return newSave();
  if (sv.v === 1) { // ancienne sauvegarde : on garde tout et on ajoute les nouveautés
    Object.assign(sv, { v: 2, gold: {}, quests: [], qDay: '', qReroll: 0, colRew: {}, arena: null, arenaBest: 0, tickets: 0, peak: sv.rating || 1000 });
    for (const c of COLLECTIBLE) if (c.r === 'c' && !sv.col[c.id]) sv.col[c.id] = 2;
    sv.packs += 3;
    if (!sv.decks.some(d => d.f === 'lumiere')) sv.decks.push({ name: 'Deck Lumière', f: 'lumiere', cards: autoDeck(id => own(sv, id), 'lumiere') });
  }
  sv.gold ||= {}; return sv;
}
function validDeck(sv, d) {
  if (!d || !FACTIONS[d.f] || !Array.isArray(d.cards) || d.cards.length !== DECK_SIZE) return 'Un deck contient exactement 20 cartes';
  const cnt = {};
  for (const id of d.cards) { const c = CARD[id]; if (!c || c.token) return 'Carte inconnue'; if (c.f !== 'neutre' && c.f !== d.f) return `${c.name} n’est pas de la faction ${FACTIONS[d.f].name}`; cnt[id] = (cnt[id] || 0) + 1; if (cnt[id] > maxCopies(c)) return `Trop d’exemplaires de ${c.name}`; if (sv && cnt[id] > own(sv, id)) return `Vous n’avez pas assez de ${c.name}`; }
  return null;
}
const rollRarity = () => { const x = Math.random(); return x < 0.03 ? 'l' : x < 0.12 ? 'e' : x < 0.37 ? 'r' : 'c'; };
function openPack() {
  const out = [];
  for (let k = 0; k < 5; k++) { let r = rollRarity(); if (k === 4 && r === 'c' && !out.some(c => CARD[c.id].r !== 'c')) r = 'r'; out.push({ id: U.pick(COLLECTIBLE.filter(c => c.r === r)).id, golden: Math.random() < 0.05 }); }
  return out;
}
// récompenses de collection
const COL_REW = [[0.1, 'Collectionneur novice', { eclats: 100 }], [0.25, 'Collectionneur', { packs: 1 }], [0.5, 'Grand collectionneur', { packs: 2, eclats: 200 }], [0.75, 'Archiviste', { packs: 3 }], [1, 'Maître des Arcanes', { packs: 5, eclats: 1000 }]];
function colProgress(sv) {
  const uniq = COLLECTIBLE.filter(c => own(sv, c.id) > 0).length, total = COLLECTIBLE.length;
  const fac = Object.fromEntries([...Object.keys(FACTIONS), 'neutre'].map(f => { const l = COLLECTIBLE.filter(c => c.f === f); return [f, { have: l.filter(c => own(sv, c.id) > 0).length, total: l.length, golden: l.filter(c => sv.gold[c.id]).length }]; }));
  return { uniq, total, fac, goldenUniq: COLLECTIBLE.filter(c => sv.gold[c.id]).length };
}
// quêtes quotidiennes
const QUESTS = [
  { k: 'win', need: 2, txt: 'Gagnez 2 parties', rw: 60 }, { k: 'play', need: 20, txt: 'Jouez 20 cartes', rw: 40 }, { k: 'spells', need: 8, txt: 'Lancez 8 sorts', rw: 50 },
  { k: 'minions', need: 15, txt: 'Invoquez 15 serviteurs', rw: 50 }, { k: 'face', need: 60, txt: 'Infligez 60 dégâts aux héros adverses', rw: 60 }, { k: 'hard', need: 1, txt: 'Battez l’Archimage (IA difficile)', rw: 100 },
  { k: 'duel', need: 1, txt: 'Jouez un duel contre un joueur', rw: 80 }, { k: 'arena', need: 2, txt: 'Gagnez 2 parties d’arène', rw: 80 },
  ...Object.entries(FACTIONS).map(([f, F]) => ({ k: 'fac_' + f, need: 12, txt: `Jouez 12 cartes ${F.icon} ${F.name}`, rw: 50 })),
];
function refreshQuests(sv) { if (sv.qDay === today()) return; sv.qDay = today(); sv.qReroll = 1; const keep = sv.quests.filter(q => !q.done).slice(0, 1); sv.quests = [...keep]; for (const q of U.shuffle(QUESTS.slice())) if (sv.quests.length < 3 && !sv.quests.some(x => x.k === q.k)) sv.quests.push({ k: q.k, txt: q.txt, need: q.need, rw: q.rw, prog: 0, done: false }); }
function bumpQuests(sv, stats, ctx, id) {
  for (const q of sv.quests) {
    if (q.done) continue;
    const add = q.k.startsWith('fac_') ? stats.fac[q.k.slice(4)] || 0 : stats[q.k] || 0;
    q.prog = Math.min(q.need, q.prog + add);
    if (q.prog >= q.need) { q.done = true; sv.eclats += q.rw; ctx?.emit({ type: 'quest', txt: q.txt, rw: q.rw }, id); }
  }
}

// ---------------- Moteur de duel ----------------
let MUID = 1;
function mkMinion(id, owner) { const c = CARD[id]; return { uid: MUID++, id, owner, atk: c.atk, hp: c.hp, maxHp: c.hp, kw: Object.fromEntries((c.kw || []).map(k => [k, true])), sick: true, attacks: 0, frozen: 0, sp: c.sp || 0, silenced: false }; }
function mkPlayer(info, deck, faction, golden = {}) {
  return { id: info.id, name: info.name, color: info.color || '#94a3b8', ai: info.ai || 0, faction, hero: { hp: 30, max: 30, armor: 0, frozen: 0 }, mana: 0, maxMana: 0, deck: U.shuffle(deck.slice()), hand: [], board: [], fatigue: 0, powerUsed: false, mull: false, golden,
    st: { play: 0, spells: 0, minions: 0, face: 0, fac: {} } };
}
function newMatch(s, a, b, kind) {
  const m = { id: s.nextMatch++, p: [a, b], turn: Math.random() < 0.5 ? 0 : 1, turnNo: 0, phase: 'mulligan', until: Date.now() + 25000, log: [], winner: null, kind, ranked: kind === 'ranked', fx: [], fxN: 0, aiAt: 0, done: false, turnTime: s.turnTime };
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
function damageHero(m, p, n) {
  const a = Math.min(p.hero.armor, n); p.hero.armor -= a; p.hero.hp -= n - a; FX(m, { k: 'dmg', to: 'h' + m.p.indexOf(p), n });
  if (m.phase === 'play' && m.p.indexOf(p) !== m.turn) m.p[m.turn].st.face += n;
}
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
function summon(m, p, id, n = 1) { for (let k = 0; k < n && p.board.length < BOARD_MAX; k++) { const mi = mkMinion(id, m.p.indexOf(p)); p.board.push(mi); p.st.minions++; FX(m, { k: 'summon', to: mi.uid }); } }
const spellPower = p => p.board.reduce((a, x) => a + (x.silenced ? 0 : x.sp || 0), 0);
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
    if (to === 'allFriendlyChars') return [{ hero: true, p }, ...p.board.map(mi => ({ minion: mi, p }))];
    return [];
  };
  for (const ef of effs) {
    if (ef.t === 'dmg') for (const t of listFor(ef.to)) dealDamage(m, t, ef.n + sp, srcMinion ? { kw: {}, owner: srcMinion.owner } : null);
    if (ef.t === 'missiles') for (let k = 0; k < ef.n + (isSpell ? sp : 0); k++) { const pool = [{ hero: true, p: e }, ...e.board.filter(x => x.hp > 0).map(mi => ({ minion: mi, p: e }))]; dealDamage(m, U.pick(pool), 1, null); }
    if (ef.t === 'heal') for (const t of listFor(ef.to)) heal(m, t, ef.n);
    if (ef.t === 'draw') draw(m, p, ef.n);
    if (ef.t === 'armor') { p.hero.armor += ef.n; FX(m, { k: 'armor', to: 'h' + m.p.indexOf(p), n: ef.n }); }
    if (ef.t === 'selfdmg') damageHero(m, p, ef.n);
    if (ef.t === 'mana') p.mana = Math.min(10, p.mana + ef.n);
    if (ef.t === 'ramp') p.maxMana = Math.min(10, p.maxMana + ef.n);
    if (ef.t === 'summon') summon(m, p, ef.card, ef.n);
    if (ef.t === 'discover') for (let k = 0; k < ef.n; k++) if (p.hand.length < HAND_MAX) { const c = U.pick(COLLECTIBLE.filter(x => x.f === p.faction || x.f === 'neutre')); p.hand.push({ uid: MUID++, id: c.id }); L(m, `🔍 ${p.name} découvre une carte.`); }
    if (ef.t === 'buff') for (const t of listFor(ef.to)) if (t.minion) { t.minion.atk += ef.atk; t.minion.hp += ef.hp; t.minion.maxHp += ef.hp; if (ef.kw) { t.minion.kw[ef.kw] = true; if (ef.kw === 'charge') t.minion.sick = false; } FX(m, { k: 'buff', to: t.minion.uid }); }
    if (ef.t === 'freeze') for (const t of listFor(ef.to)) { (t.hero ? t.p.hero : t.minion).frozen = 1; FX(m, { k: 'freeze', to: t.hero ? 'h' + m.p.indexOf(t.p) : t.minion.uid }); }
    if (ef.t === 'destroy') for (const t of listFor(ef.to)) if (t.minion) { t.minion.hp = 0; FX(m, { k: 'destroy', to: t.minion.uid }); }
    if (ef.t === 'setHp') for (const t of listFor(ef.to)) if (t.minion) { t.minion.hp = ef.n; t.minion.maxHp = ef.n; FX(m, { k: 'buff', to: t.minion.uid }); }
    if (ef.t === 'silence') for (const t of listFor(ef.to)) if (t.minion) { t.minion.kw = {}; t.minion.sp = 0; t.minion.silenced = true; t.minion.frozen = 0; FX(m, { k: 'silence', to: t.minion.uid }); }
    if (ef.t === 'transform') for (const t of listFor(ef.to)) if (t.minion) { const nm = mkMinion(ef.card, t.minion.owner); Object.assign(t.minion, { id: nm.id, atk: nm.atk, hp: nm.hp, maxHp: nm.maxHp, kw: nm.kw, sp: 0, silenced: false, frozen: 0 }); FX(m, { k: 'transform', to: t.minion.uid }); }
    if (ef.t === 'bounce') for (const t of listFor(ef.to)) if (t.minion) { const o = t.p; o.board = o.board.filter(x => x !== t.minion); if (o.hand.length < HAND_MAX) o.hand.push({ uid: MUID++, id: t.minion.id }); FX(m, { k: 'bounce', to: t.minion.uid }); }
    if (ef.t === 'steal' || ef.t === 'stealRandom') {
      const pool = ef.t === 'steal' ? listFor(ef.to) : (x => x ? [x] : [])(U.pick(e.board.filter(x => x.atk <= (ef.maxAtk ?? 99) && x !== srcMinion).map(mi => ({ minion: mi, p: e }))));
      for (const t of pool) if (t.minion && t.p !== p) { if (p.board.length >= BOARD_MAX) { t.minion.hp = 0; continue; } t.p.board = t.p.board.filter(x => x !== t.minion); t.minion.owner = m.p.indexOf(p); t.minion.sick = true; t.minion.attacks = 0; p.board.push(t.minion); L(m, `🎭 ${p.name} prend le contrôle de ${CARD[t.minion.id].name} !`); FX(m, { k: 'steal', to: t.minion.uid }); }
    }
  }
}
// cible valide ?  (Furtif : impossible à cibler par l'adversaire)
function validTarget(m, p, kind, ref, cond) {
  const t = findTarget(m, ref); if (!t) return null;
  const mine = t.p === p;
  if (t.minion && !mine && t.minion.kw.stealth) return null;
  if (cond?.minAtk && !(t.minion && t.minion.atk >= cond.minAtk)) return null;
  if (kind === 'any') return t;
  if (kind === 'minion') return t.minion ? t : null;
  if (kind === 'enemyMinion') return t.minion && !mine ? t : null;
  if (kind === 'friendlyMinion') return t.minion && mine ? t : null;
  if (kind === 'enemy') return !mine ? t : null;
  return null;
}
function hasTargets(m, p, kind, cond) {
  const e = opp(m, p), eb = e.board.filter(x => !x.kw.stealth && (!cond?.minAtk || x.atk >= cond.minAtk));
  if (kind === 'enemyMinion') return eb.length > 0;
  if (kind === 'friendlyMinion') return p.board.length > 0;
  if (kind === 'minion') return p.board.length + eb.length > 0;
  return true;
}
function cleanup(m) {
  for (let pass = 0; pass < 8; pass++) {
    const dead = [];
    for (const p of m.p) { const d = p.board.filter(x => x.hp <= 0); p.board = p.board.filter(x => x.hp > 0); dead.push(...d.map(x => [p, x])); }
    if (!dead.length) break;
    for (const [p, x] of dead) {
      FX(m, { k: 'die', to: x.uid }); const c = CARD[x.id];
      if (!x.silenced && c.death) { L(m, `💀 Râle d’agonie : ${c.name}`); runEffects(m, p, c.death, null, false, x); }
      if (!x.silenced && x.kw.reborn && p.board.length < BOARD_MAX) { const nm = mkMinion(x.id, m.p.indexOf(p)); nm.hp = 1; delete nm.kw.reborn; p.board.push(nm); L(m, `✨ ${c.name} renaît !`); FX(m, { k: 'summon', to: nm.uid }); }
    }
  }
  const dead = m.p.filter(p => p.hero.hp <= 0);
  if (dead.length && m.phase !== 'over') { m.phase = 'over'; m.winner = dead.length === 2 ? null : m.p.indexOf(m.p.find(p => p.hero.hp > 0)); L(m, m.winner == null ? '🤝 Match nul !' : `🏆 ${m.p[m.winner].name} remporte le duel !`); }
}
function startTurn(m) {
  m.turnNo++;
  const p = m.p[m.turn];
  p.maxMana = Math.min(10, p.maxMana + 1); p.mana = p.maxMana; p.powerUsed = false;
  for (const mi of p.board) { mi.sick = false; mi.attacks = 0; }
  draw(m, p, 1); cleanup(m);
  m.until = Date.now() + (m.turnTime || TURN_TIME); m.aiAt = Date.now() + 1300;
  L(m, `— Tour de ${p.name} (${p.maxMana} mana) —`);
}
function endTurn(m) {
  const p = m.p[m.turn];
  for (const mi of p.board) mi.frozen = 0;
  p.hero.frozen = 0;
  m.turn = 1 - m.turn; startTurn(m);
}
function playCard(m, p, uid, target) {
  const i = p.hand.findIndex(h => h.uid === uid); if (i < 0) return 'Carte introuvable';
  const c = CARD[p.hand[i].id];
  if (c.cost > p.mana) return 'Pas assez de mana';
  let t = null;
  if (c.type === 's' && c.target) { if (!hasTargets(m, p, c.target, c.cond)) return 'Aucune cible valable'; t = validTarget(m, p, c.target, target, c.cond); if (!t) return 'Choisissez une cible valable'; }
  if (c.type === 'm') { if (p.board.length >= BOARD_MAX) return 'Votre plateau est plein'; if (c.target && hasTargets(m, p, c.target) && target != null) { t = validTarget(m, p, c.target, target); if (!t) return 'Cible invalide'; } }
  p.mana -= c.cost; p.hand.splice(i, 1);
  p.st.play++; if (c.f !== 'neutre') p.st.fac[c.f] = (p.st.fac[c.f] || 0) + 1;
  FX(m, { k: 'play', by: m.p.indexOf(p), id: c.id });
  if (c.type === 's') { p.st.spells++; L(m, `✨ ${p.name} lance ${c.name}`); runEffects(m, p, c.eff, t, true, null); }
  else {
    const mi = mkMinion(c.id, m.p.indexOf(p)); if (mi.kw.charge) mi.sick = false; p.board.push(mi); p.st.minions++;
    L(m, `🃏 ${p.name} invoque ${c.name}`);
    if (c.cry) runEffects(m, p, c.cry, t, false, mi);
  }
  cleanup(m); return null;
}
function canAttack(mi) { return mi.atk > 0 && !mi.frozen && mi.attacks < (mi.kw.windfury ? 2 : 1) && (!mi.sick || mi.kw.charge); }
function attack(m, p, from, to) {
  const a = p.board.find(x => x.uid === from); if (!a) return 'Serviteur introuvable';
  if (!canAttack(a)) return a.frozen ? 'Ce serviteur est gelé' : a.attacks ? 'Il a déjà attaqué' : 'Il vient d’arriver (pas de Charge)';
  const e = opp(m, p), t = findTarget(m, to); if (!t || t.p !== e) return 'Cible invalide';
  if (t.minion?.kw.stealth) return 'Ce serviteur est furtif';
  const taunts = e.board.filter(x => x.kw.taunt && !x.kw.stealth);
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
const val = mi => mi.atk * 1.2 + mi.hp + (mi.kw.taunt ? 2 : 0) + (mi.kw.shield ? 2 : 0) + (mi.kw.poison ? 3 : 0) + (mi.kw.windfury ? mi.atk : 0);
function aiTarget(m, p, kind, eff, cond) {
  const e = opp(m, p), ei = m.p.indexOf(e), pi = m.p.indexOf(p);
  const eb = e.board.filter(x => !x.kw.stealth && (!cond?.minAtk || x.atk >= cond.minAtk));
  const has = t => eff?.some(x => x.t === t);
  const dmg = eff?.find(x => x.t === 'dmg' && x.to === 'target')?.n;
  if (has('heal') && !dmg) { if (kind === 'friendlyMinion' || kind === 'minion') { const b = p.board.filter(x => x.hp < x.maxHp)[0]; return b ? b.uid : null; } return p.hero.hp < p.hero.max - 3 ? 'h' + pi : null; }
  if (has('buff')) { const b = p.board.slice().sort((a, b2) => val(b2) - val(a))[0]; return b ? b.uid : null; }
  if (has('destroy') && kind === 'friendlyMinion') { const b = p.board.slice().sort((a, b2) => val(a) - val(b2))[0]; return b && val(b) < 4 ? b.uid : null; }
  if (has('destroy') || has('transform') || has('steal') || has('silence') || has('bounce')) { const b = eb.slice().sort((a, b2) => val(b2) - val(a))[0]; return b && (val(b) >= 5 || has('destroy')) ? b.uid : null; }
  if (has('freeze') && !dmg) { const b = eb.filter(x => !x.frozen).sort((a, b2) => b2.atk - a.atk)[0]; return b ? b.uid : (kind === 'enemy' ? 'h' + ei : null); }
  if (dmg) {
    const n = dmg + spellPower(p);
    const kill = eb.filter(x => x.hp <= n && !x.kw.shield).sort((a, b2) => val(b2) - val(a))[0];
    if (kill && kind !== 'friendlyMinion') return kill.uid;
    if ((kind === 'any' || kind === 'enemy') && (e.hero.hp + e.hero.armor <= n || !eb.length || Math.random() < 0.5)) return 'h' + ei;
    const big = eb.slice().sort((a, b2) => val(b2) - val(a))[0];
    if (big && kind !== 'friendlyMinion') return big.uid;
    return kind === 'any' || kind === 'enemy' ? 'h' + ei : null;
  }
  return null;
}
function aiStep(m, p, level) {
  const e = opp(m, p), ei = m.p.indexOf(e);
  const playable = p.hand.map(h => ({ h, c: CARD[h.id] })).filter(({ c }) => c.cost <= p.mana && !(c.type === 'm' && p.board.length >= BOARD_MAX) && !(c.id === 'piece' && !p.hand.some(h2 => CARD[h2.id].cost === p.mana + 1)) && !(c.id === 'pacte' && p.hero.hp < 12));
  if (level === 1) U.shuffle(playable); else playable.sort((a, b) => b.c.cost - a.c.cost);
  const myVal = p.board.reduce((a, x) => a + val(x), 0), foeVal = e.board.reduce((a, x) => a + val(x), 0);
  for (const { h, c } of playable) {
    const effs = c.eff || c.cry || [];
    if (effs.some(x => x.to === 'allEnemyMinions' || x.to === 'allMinions' || x.t === 'setHp') && e.board.length < 2) continue;
    if (effs.some(x => (x.to === 'allMinions' || x.t === 'setHp' || (x.t === 'destroy' && x.to === 'allOtherMinions'))) && myVal > foeVal) continue;
    if (c.id === 'sacrifice' && !p.board.some(x => val(x) < 4)) continue;
    let target = null;
    if (c.target) { target = aiTarget(m, p, c.target, effs, c.cond); if (c.type === 's' && target == null) continue; }
    if (!playCard(m, p, h.uid, target)) return true;
  }
  if (!p.powerUsed && p.mana >= 2 && level >= 2) { const P = FACTIONS[p.faction].power; const t = P.target ? aiTarget(m, p, P.target, P.eff) : null; if (!(P.target && t == null) && !usePower(m, p, t)) return true; }
  const attackers = p.board.filter(canAttack);
  if (attackers.length) {
    const taunts = e.board.filter(x => x.kw.taunt && !x.kw.stealth), face = 'h' + ei;
    const lethal = !taunts.length && attackers.reduce((s2, x) => s2 + x.atk * (x.kw.windfury ? 2 - x.attacks : 1), 0) >= e.hero.hp + e.hero.armor;
    const a = attackers.sort((x, y) => y.atk - x.atk)[0];
    if (lethal) { attack(m, p, a.uid, face); return true; }
    if (taunts.length) { const t = taunts.sort((x, y) => (x.hp <= a.atk ? -1 : 1) - (y.hp <= a.atk ? -1 : 1) || x.hp - y.hp)[0]; attack(m, p, a.uid, t.uid); return true; }
    if (level >= 2) {
      const good = e.board.filter(t => !t.kw.stealth && (t.hp <= a.atk || a.kw.poison) && !t.kw.shield && (t.atk < a.hp || val(t) > val(a) + 1)).sort((x, y) => val(y) - val(x))[0];
      if (good && (level === 3 || Math.random() < 0.7)) { attack(m, p, a.uid, good.uid); return true; }
    }
    attack(m, p, a.uid, face); return true;
  }
  return false;
}

// ---------------- Arène (draft) ----------------
const ARENA_COST = 150, ARENA_WINS = 7, ARENA_LOSSES = 3;
function arenaOptions(f) { const r = (() => { const x = Math.random(); return x < 0.02 ? 'l' : x < 0.09 ? 'e' : x < 0.3 ? 'r' : 'c'; })(); const pool = COLLECTIBLE.filter(c => c.r === r && (c.f === f || (c.f === 'neutre' && Math.random() < 0.6))); return U.shuffle(pool.length >= 3 ? pool : COLLECTIBLE.filter(c => c.f === f)).slice(0, 3).map(c => c.id); }
const arenaReward = w => ({ eclats: 40 + w * 35, packs: 1 + (w >= 4 ? 1 : 0) + (w >= 7 ? 1 : 0), dust: w >= 5 ? 50 * (w - 4) : 0 });

// ---------------- Marché (partagé entre toutes les parties) ----------------
function MK(ctx) { if (!ctx?.shared) return null; const a = ctx.shared('market'); a.list ||= []; a.pay ||= {}; a.ret ||= {}; a.nid ||= 1; return a; }
function marketDeliver(s, ctx) {
  const A = MK(ctx); if (!A) return; let dirty = false; const now = Date.now();
  for (const l of A.list.filter(l => now - l.at > 72 * 3600e3)) { (A.ret[l.uid] ||= []).push({ id: l.card, golden: l.golden }); dirty = true; }
  if (dirty) A.list = A.list.filter(l => now - l.at <= 72 * 3600e3);
  for (const u of Object.values(s.users)) {
    const uid = ctx.uid?.(u.id); if (!uid) continue;
    if (A.pay[uid]) { u.save.eclats += A.pay[uid]; ctx.emit({ type: 'info', text: `💰 Marché : vos ventes vous rapportent ${A.pay[uid]} éclats !` }, u.id); delete A.pay[uid]; dirty = true; }
    if (A.ret[uid]?.length) { for (const r of A.ret[uid]) addCard(u.save, r.id, r.golden); delete A.ret[uid]; ctx.emit({ type: 'info', text: '📦 Des cartes invendues vous ont été rendues.' }, u.id); dirty = true; }
  }
  if (dirty) ctx.saveShared('market');
}
function marketSend(s, u, ctx) { const A = MK(ctx); if (!A) return; const uid = ctx.uid?.(u.id); ctx.emit({ type: 'market', guest: !uid, list: A.list.slice(-150).reverse().map(l => ({ lid: l.lid, card: l.card, golden: l.golden, price: l.price, seller: l.name, mine: l.uid === uid, left: Math.max(0, Math.round((l.at + 72 * 3600e3 - Date.now()) / 3600e3)) })) }, u.id); }

// ---------------- Module ----------------
const saveOf = (s, id) => s.users[id]?.save;
function persistUser(s, id, ctx) { const u = s.users[id]; if (u && !u.guest) ctx?.save?.(id, u.save); }
function finishMatch(s, m, ctx) {
  if (m.done) return; m.done = true;
  const res = { key: 'm' + m.id, players: [] };
  m.p.forEach((p, i) => {
    if (p.ai) return;
    const sv = saveOf(s, p.id); if (!sv) return;
    const win = m.winner === i, foe = m.p[1 - i];
    let gain = 0, delta = 0, arenaOut = null;
    if (m.kind === 'arena') {
      const A = sv.arena; if (A) { win ? A.wins++ : A.losses++; if (A.wins >= ARENA_WINS || A.losses >= ARENA_LOSSES) { A.phase = 'done'; arenaOut = arenaReward(A.wins); } }
    } else {
      gain = foe.ai ? (win ? [0, 20, 35, 55][foe.ai] : 5) : (win ? 50 : 15);
      if (win && sv.lastDaily !== today()) { sv.lastDaily = today(); gain += 100; m.daily = true; }
      sv.eclats += gain;
    }
    win ? (foe.ai ? sv.aiWins++ : sv.wins++) : (foe.ai ? 0 : sv.losses++);
    if (m.ranked && !foe.ai) { const fs = saveOf(s, foe.id); const fr = fs?.rating || 1000; delta = Math.round(32 * ((win ? 1 : m.winner == null ? 0.5 : 0) - 1 / (1 + Math.pow(10, (fr - sv.rating) / 400)))); p.newRating = Math.max(0, sv.rating + delta); }
    const st = { ...p.st, win: win ? 1 : 0, hard: win && foe.ai === 3 ? 1 : 0, duel: foe.ai ? 0 : 1, arena: win && m.kind === 'arena' ? 1 : 0 };
    refreshQuests(sv); bumpQuests(sv, st, ctx, p.id);
    p.reward = { eclats: gain, delta, arena: arenaOut };
    res.players.push({ id: p.id, place: win ? 1 : 2, win, score: win ? 'Victoire' : 'Défaite' });
    ctx?.emit({ type: 'reward', eclats: gain, daily: !!m.daily && win, delta }, p.id);
  });
  for (const p of m.p) if (p.newRating != null) { const sv = saveOf(s, p.id); const before = rankOf(sv.rating).name; sv.rating = p.newRating; sv.peak = Math.max(sv.peak || 0, sv.rating); delete p.newRating; if (rankOf(sv.rating).name !== before) ctx?.emit({ type: 'rank', rank: rankOf(sv.rating) }, p.id); }
  for (const p of m.p) if (!p.ai) { persistUser(s, p.id, ctx); if (s.users[p.id]) { s.users[p.id].status = 'menu'; s.users[p.id].matchId = m.id; } }
  if (res.players.length && m.kind !== 'arena') { res.records = res.players.map(x => ({ id: x.id, key: 'tcg:rating', value: saveOf(s, x.id).rating })); s.lastRes = res; }
}
const matchOf = (s, id) => s.matches.find(m => !m.done && m.p.some(p => p.id === id));
const deckOf = (sv, i) => sv.decks[i] || sv.decks[0];
function tradable(sv) { const out = []; for (const c of COLLECTIBLE) for (const g of [false, true]) { const have = g ? sv.gold[c.id] || 0 : sv.col[c.id] || 0; if (!have) continue; const free = Math.min(have, own(sv, c.id) - usedInDecks(sv, c.id)); if (free > 0) out.push({ id: c.id, golden: g, n: free }); } return out; }
function cleanItems(items) { return (Array.isArray(items) ? items : []).slice(0, 20).filter(x => CARD[x?.id] && !CARD[x.id].token).map(x => ({ id: x.id, golden: !!x.golden })); }
function hasItems(sv, items) { const need = {}; for (const x of items) { const k = x.id + (x.golden ? '*' : ''); need[k] = (need[k] || 0) + 1; } for (const [k, n] of Object.entries(need)) { const id = k.replace('*', ''), g = k.endsWith('*'); const have = g ? sv.gold[id] || 0 : sv.col[id] || 0; if (have < n || own(sv, id) - n < usedInDecks(sv, id)) return false; } return true; }

module.exports = {
  id: 'tcg',
  name: 'Arcanes',
  description: 'Jeu de cartes à collectionner : 127 cartes, boosters, échanges, marché, arène, duels classés ou contre l’IA.',
  category: 'Cartes', icon: '🃏', color: '#7c3aed', order: 2, joinInProgress: true, broadcastOnAction: true,
  tags: ['🎴 Collection', '⚔️ Duels', '🔁 Échanges'],
  rules: `<ul><li>Construisez un deck de <b>20 cartes</b> d’une faction (🔥 Feu, ❄️ Givre, 🌿 Nature, 🌑 Ombre, ☀️ Lumière) + des cartes neutres. 2 exemplaires max (1 pour les légendaires).</li>
    <li>Chaque tour vous gagnez un cristal de <b>mana</b> (jusqu’à 10). Posez des serviteurs, lancez des sorts, attaquez. Le premier héros à 0 PV perd. Pouvoir héroïque (2 mana) une fois par tour.</li>
    <li>Mots-clés : <b>Provocation</b>, <b>Charge</b>, <b>Bouclier divin</b>, <b>Vol de vie</b>, <b>Toxique</b>, <b>Furtif</b>, <b>Furie</b>, <b>Renaissance</b>, <b>Gel</b>, cris de guerre et râles d’agonie.</li>
    <li>Gagnez des <b>éclats</b> en jouant et avec les <b>quêtes du jour</b>. Achetez des <b>boosters</b> (5 % de cartes <b>dorées</b> ✨), fabriquez les cartes manquantes avec la <b>poussière</b>.</li>
    <li><b>Échangez</b> vos cartes avec les joueurs du salon, vendez-les sur le <b>marché</b> commun à tout le site, tentez l’<b>arène</b> (deck tiré au sort, jusqu’à 7 victoires) et grimpez les <b>rangs</b> en duel classé (Bronze → Légende).</li></ul>`,
  settings: [
    { key: 'turnTime', label: 'Temps par tour', type: 'select', default: 75, options: [{ v: 45, l: '45 s' }, { v: 75, l: '75 s' }, { v: 120, l: '2 min' }] },
  ],
  minPlayers: 1, maxPlayers: 10, tickRate: 4,
  _t: { CARDS, CARD, newSave, autoDeck, newMatch, mkPlayer, playCard, attack, usePower, endTurn, startTurn, aiStep, validDeck, openPack, COLLECTIBLE, own, migrate },

  create(players, ctx, o) {
    const s = { users: {}, matches: [], nextMatch: 1, queue: [], turnTime: (o.turnTime || 75) * 1000, lastRes: null, trades: [], tradeN: 1, mkT: 3 };
    for (const p of players) this.onJoin(s, p, ctx);
    return s;
  },
  onJoin(s, p, ctx) {
    const guest = !!ctx?.isGuest?.(p.id);
    const sv = migrate(ctx?.load?.(p.id)); refreshQuests(sv);
    s.users[p.id] = { id: p.id, name: p.name, color: p.color, guest, save: sv, status: 'menu', matchId: null, tradeWith: null };
  },
  onLeave(s, id, ctx) {
    s.queue = s.queue.filter(q => q.id !== id);
    s.trades = s.trades.filter(t => t.from !== id && t.to !== id);
    const m = matchOf(s, id);
    if (m) { const i = m.p.findIndex(p => p.id === id); m.phase = 'over'; m.winner = 1 - i; L(m, `🚪 ${m.p[i].name} a quitté le duel.`); finishMatch(s, m, ctx); }
    delete s.users[id];
  },
  persist(s, id) { const u = s.users[id]; return u && !u.guest ? u.save : null; },
  records(s) { return Object.values(s.users).filter(u => !u.guest).map(u => ({ id: u.id, key: 'tcg:rating', value: u.save.rating })); },
  results(s) { return s.lastRes; },

  onAction(s, id, a, ctx) {
    const u = s.users[id]; if (!u) return;
    const sv = u.save, m = matchOf(s, id), uid = ctx?.uid?.(id);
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
    if (m && ['ai', 'queue', 'arenaPlay'].includes(a.type)) return;
    switch (a.type) {
      // ----- jouer -----
      case 'ai': case 'queue': {
        const d = deckOf(sv, +a.deck || 0), err = validDeck(sv, d); if (err) return { error: `Deck invalide : ${err}` };
        if (a.type === 'ai') {
          const lvl = [1, 2, 3].includes(+a.level) ? +a.level : 2, f = U.pick(Object.keys(FACTIONS));
          const all = id2 => maxCopies(CARD[id2]), commons = id2 => CARD[id2].r === 'c' ? 2 : 0;
          const A = mkPlayer({ id: 'ia', name: `🤖 ${['', 'Apprenti', 'Mage', 'Archimage'][lvl]} ${FACTIONS[f].name}`, ai: lvl }, autoDeck(lvl === 1 ? commons : all, f), f);
          newMatch(s, mkPlayer(u, d.cards, d.f, sv.gold), A, 'ai'); u.status = 'match'; return;
        }
        s.queue = s.queue.filter(q => q.id !== id);
        const other = s.queue.find(q => q.id !== id && s.users[q.id] && !matchOf(s, q.id));
        if (other) {
          s.queue = s.queue.filter(q => q !== other);
          const ou = s.users[other.id], od = deckOf(ou.save, other.deck);
          newMatch(s, mkPlayer(ou, od.cards, od.f, ou.save.gold), mkPlayer(u, d.cards, d.f, sv.gold), 'ranked'); u.status = ou.status = 'match';
          ctx.emit({ type: 'matched' }, other.id); ctx.emit({ type: 'matched' }, id);
        } else { s.queue.push({ id, deck: +a.deck || 0 }); u.status = 'queue'; }
        return;
      }
      case 'cancel': s.queue = s.queue.filter(q => q.id !== id); u.status = 'menu'; u.matchId = null; return;
      // ----- decks -----
      case 'saveDeck': {
        const d = { name: String(a.name || 'Mon deck').slice(0, 30), f: a.f, cards: (a.cards || []).map(String) };
        const err = validDeck(sv, d); if (err) return { error: err };
        const i = Number.isInteger(a.i) && a.i >= 0 && a.i < sv.decks.length ? a.i : sv.decks.length;
        if (i >= 12) return { error: '12 decks maximum' };
        sv.decks[i] = d; persistUser(s, id, ctx); ctx.emit({ type: 'saved', i }, id); return;
      }
      case 'deleteDeck': if (sv.decks.length > 1 && sv.decks[a.i]) { sv.decks.splice(a.i, 1); persistUser(s, id, ctx); } return;
      // ----- boutique / collection -----
      case 'buyPack': { const n = a.n === 5 ? 5 : 1, cost = n === 5 ? 450 : 100; if (sv.eclats < cost) return { error: 'Pas assez d’éclats' }; sv.eclats -= cost; sv.packs += n; persistUser(s, id, ctx); return; }
      case 'openPack': {
        if (sv.packs <= 0) return { error: 'Aucun booster à ouvrir' };
        sv.packs--; sv.opened++;
        const out = openPack().map(x => addCard(sv, x.id, x.golden));
        persistUser(s, id, ctx); ctx.emit({ type: 'pack', cards: out }, id); return;
      }
      case 'craft': { const c = CARD[a.id]; if (!c || c.token) return; const g = !!a.golden, cost = RAR[c.r].craft * (g ? 4 : 1); if (own(sv, c.id) >= maxCopies(c)) return { error: 'Vous avez déjà le maximum' }; if (sv.dust < cost) return { error: 'Pas assez de poussière' }; sv.dust -= cost; (g ? sv.gold : sv.col)[c.id] = ((g ? sv.gold : sv.col)[c.id] || 0) + 1; persistUser(s, id, ctx); ctx.emit({ type: 'crafted', id: c.id, golden: g }, id); return; }
      case 'disenchant': { const c = CARD[a.id]; if (!c) return; const g = !!a.golden; if (!canGive(sv, c.id, g)) return { error: 'Cette carte est utilisée dans un deck' }; removeCard(sv, c.id, g); sv.dust += RAR[c.r].dust * (g ? 4 : 1); persistUser(s, id, ctx); return; }
      case 'dustExtras': { for (const c of COLLECTIBLE) { let x = own(sv, c.id) - maxCopies(c); while (x > 0) { const g = (sv.col[c.id] || 0) === 0; removeCard(sv, c.id, g); sv.dust += RAR[c.r].dust * (g ? 4 : 1); x--; } } persistUser(s, id, ctx); return; }
      case 'claimCol': {
        const P = colProgress(sv), k = String(a.k);
        if (k.startsWith('f_')) { const f = k.slice(2), F = P.fac[f]; if (!F || F.have < F.total || sv.colRew[k]) return; sv.colRew[k] = 1; sv.eclats += 300; ctx.emit({ type: 'info', text: '🏆 Faction complétée : +300 éclats !' }, id); }
        else { const R = COL_REW[+k]; if (!R || sv.colRew[k] || P.uniq / P.total < R[0]) return; sv.colRew[k] = 1; sv.eclats += R[2].eclats || 0; sv.packs += R[2].packs || 0; ctx.emit({ type: 'info', text: `🏆 ${R[1]} : récompense obtenue !` }, id); }
        persistUser(s, id, ctx); return;
      }
      // ----- quêtes -----
      case 'reroll': { refreshQuests(sv); if (!sv.qReroll) return { error: 'Un seul changement de quête par jour' }; const i = sv.quests.findIndex(q => q.k === a.k && !q.done); if (i < 0) return; const nq = U.shuffle(QUESTS.filter(q => !sv.quests.some(x => x.k === q.k)))[0]; if (!nq) return; sv.quests[i] = { k: nq.k, txt: nq.txt, need: nq.need, rw: nq.rw, prog: 0, done: false }; sv.qReroll = 0; persistUser(s, id, ctx); return; }
      // ----- arène -----
      case 'arenaBuy': {
        if (sv.arena && sv.arena.phase !== 'done') return { error: 'Vous avez déjà une arène en cours' };
        if (sv.tickets > 0) sv.tickets--; else { if (sv.eclats < ARENA_COST) return { error: `Il faut ${ARENA_COST} éclats` }; sv.eclats -= ARENA_COST; }
        sv.arena = { phase: 'faction', fopts: U.shuffle(Object.keys(FACTIONS)).slice(0, 3), f: null, opts: [], deck: [], wins: 0, losses: 0 }; persistUser(s, id, ctx); return;
      }
      case 'arenaFaction': { const A = sv.arena; if (!A || A.phase !== 'faction' || !A.fopts.includes(a.f)) return; A.f = a.f; A.phase = 'draft'; A.opts = arenaOptions(A.f); return; }
      case 'arenaPick': { const A = sv.arena; if (!A || A.phase !== 'draft' || !A.opts.includes(a.id)) return; A.deck.push(a.id); if (A.deck.length >= DECK_SIZE) { A.phase = 'play'; A.opts = []; } else A.opts = arenaOptions(A.f); persistUser(s, id, ctx); return; }
      case 'arenaPlay': {
        const A = sv.arena; if (!A || A.phase !== 'play') return;
        const lvl = A.wins < 2 ? 2 : 3, f = U.pick(Object.keys(FACTIONS));
        const deck = []; while (deck.length < DECK_SIZE) deck.push(U.pick(arenaOptions(f)));
        const foe = mkPlayer({ id: 'ia', name: `🤖 Champion ${FACTIONS[f].name} (${A.wins}-${A.losses})`, ai: lvl }, deck, f);
        newMatch(s, mkPlayer(u, A.deck, A.f), foe, 'arena'); u.status = 'match'; return;
      }
      case 'arenaClaim': { const A = sv.arena; if (!A || A.phase !== 'done') return; const r = arenaReward(A.wins); sv.eclats += r.eclats; sv.packs += r.packs; sv.dust += r.dust; sv.arenaBest = Math.max(sv.arenaBest || 0, A.wins); sv.arena = null; persistUser(s, id, ctx); ctx.emit({ type: 'info', text: `🏟️ Arène terminée : +${r.eclats} éclats, +${r.packs} booster(s)${r.dust ? `, +${r.dust} poussière` : ''}` }, id); return; }
      case 'arenaRetire': { if (sv.arena && sv.arena.phase === 'play') sv.arena.phase = 'done'; return; }
      // ----- échanges (joueurs du salon) -----
      case 'tradeWith': u.tradeWith = s.users[a.id] && a.id !== id ? a.id : null; return;
      case 'tradePropose': {
        const o = s.users[a.to]; if (!o || a.to === id) return; if (u.guest || o.guest) return { error: 'Les échanges sont réservés aux joueurs avec un compte' };
        const give = cleanItems(a.give), get = cleanItems(a.get), ge = Math.max(0, Math.floor(+a.giveE || 0)), gt = Math.max(0, Math.floor(+a.getE || 0));
        if (!give.length && !get.length && !ge && !gt) return { error: 'Échange vide' };
        if (!hasItems(sv, give) || sv.eclats < ge) return { error: 'Vous n’avez pas ces cartes ou ces éclats (cartes utilisées dans un deck ?)' };
        if (!hasItems(o.save, get)) return { error: 'L’autre joueur n’a plus ces cartes' };
        s.trades = s.trades.filter(t => !(t.from === id && t.to === a.to));
        s.trades.push({ id: s.tradeN++, from: id, to: a.to, give, get, giveE: ge, getE: gt, at: Date.now() });
        ctx.emit({ type: 'tradeIn', from: u.name }, a.to); return;
      }
      case 'tradeAnswer': {
        const t = s.trades.find(x => x.id === a.id && x.to === id); if (!t) return; s.trades = s.trades.filter(x => x !== t);
        if (!a.ok) { ctx.emit({ type: 'info', text: `❌ ${u.name} a refusé votre échange.` }, t.from); return; }
        const A = s.users[t.from]; if (!A) return { error: 'Le joueur est parti' };
        if (!hasItems(A.save, t.give) || A.save.eclats < t.giveE || !hasItems(sv, t.get) || sv.eclats < t.getE) return { error: 'Échange impossible : les cartes ou éclats ne sont plus disponibles' };
        for (const x of t.give) { removeCard(A.save, x.id, x.golden); addCard(sv, x.id, x.golden); }
        for (const x of t.get) { removeCard(sv, x.id, x.golden); addCard(A.save, x.id, x.golden); }
        A.save.eclats += t.getE - t.giveE; sv.eclats += t.giveE - t.getE;
        persistUser(s, id, ctx); persistUser(s, t.from, ctx);
        ctx.emit({ type: 'info', text: `🤝 Échange réussi avec ${u.name} !` }, t.from); ctx.emit({ type: 'info', text: `🤝 Échange réussi avec ${A.name} !` }, id); return;
      }
      case 'tradeCancel': s.trades = s.trades.filter(x => !(x.id === a.id && x.from === id)); return;
      // ----- marché -----
      case 'mOpen': marketSend(s, u, ctx); return;
      case 'mSell': {
        const A = MK(ctx); if (!A) return; if (!uid) return { error: 'Créez un compte pour vendre sur le marché' };
        const c = CARD[a.id]; if (!c || c.token) return; const g = !!a.golden, price = Math.round(+a.price);
        if (!(price >= 5 && price <= 50000)) return { error: 'Prix entre 5 et 50 000 éclats' };
        if (A.list.filter(l => l.uid === uid).length >= 12) return { error: '12 cartes en vente maximum' };
        if (!canGive(sv, c.id, g)) return { error: 'Carte indisponible (utilisée dans un deck ?)' };
        removeCard(sv, c.id, g); A.list.push({ lid: A.nid++, uid, name: u.name, card: c.id, golden: g, price, at: Date.now() }); ctx.saveShared('market'); persistUser(s, id, ctx);
        ctx.emit({ type: 'info', text: `🏷️ ${c.name} mise en vente pour ${price} éclats` }, id); marketSend(s, u, ctx); return;
      }
      case 'mBuy': {
        const A = MK(ctx); if (!A) return; const l = A.list.find(x => x.lid === a.lid); if (!l) { marketSend(s, u, ctx); return { error: 'Déjà vendue' }; }
        if (uid && l.uid === uid) return; if (sv.eclats < l.price) return { error: 'Pas assez d’éclats' };
        A.list = A.list.filter(x => x !== l); sv.eclats -= l.price; const r = addCard(sv, l.card, l.golden);
        A.pay[l.uid] = (A.pay[l.uid] || 0) + Math.floor(l.price * 0.9); ctx.saveShared('market'); persistUser(s, id, ctx);
        ctx.emit({ type: 'info', text: `🛒 Vous achetez ${CARD[l.card].name}${r.dust ? ` (déjà au maximum : +${r.dust} poussière)` : ''}` }, id); marketSend(s, u, ctx); return;
      }
      case 'mCancel': { const A = MK(ctx); if (!A || !uid) return; const l = A.list.find(x => x.lid === a.lid && x.uid === uid); if (!l) return; A.list = A.list.filter(x => x !== l); addCard(sv, l.card, l.golden); ctx.saveShared('market'); persistUser(s, id, ctx); marketSend(s, u, ctx); return; }
    }
  },

  tick(s, dt, ctx) {
    const now = Date.now();
    for (const m of s.matches) {
      if (m.done) continue;
      if (m.phase === 'mulligan' && now > m.until) { for (const p of m.p) p.mull = true; m.phase = 'play'; startTurn(m); }
      if (m.phase !== 'play') { if (m.phase === 'over') finishMatch(s, m, ctx); continue; }
      const p = m.p[m.turn];
      if (p.ai) { if (now >= m.aiAt) { m.aiAt = now + 900; if (!aiStep(m, p, p.ai)) endTurn(m); } }
      else if (now > m.until) { L(m, `⏱ Temps écoulé pour ${p.name}.`); endTurn(m); }
      if (m.phase === 'over') finishMatch(s, m, ctx);
    }
    const done = s.matches.filter(m => m.done); if (done.length > 6) s.matches = s.matches.filter(m => !m.done || done.slice(-6).includes(m));
    s.trades = s.trades.filter(t => now - t.at < 10 * 60e3);
    if ((s.mkT -= dt) <= 0) { s.mkT = 10; try { marketDeliver(s, ctx); } catch (e) { } for (const u of Object.values(s.users)) refreshQuests(u.save); }
  },

  view(s, id) {
    const u = s.users[id]; if (!u) return {};
    const sv = u.save, m = matchOf(s, id) || s.matches.find(x => x.id === u.matchId && x.done && x.p.some(p => p.id === id));
    const P = colProgress(sv);
    const v = {
      me: { status: u.status, guest: u.guest, eclats: sv.eclats, dust: sv.dust, packs: sv.packs, rating: sv.rating, peak: sv.peak, rank: rankOf(sv.rating), wins: sv.wins, losses: sv.losses, aiWins: sv.aiWins, col: sv.col, gold: sv.gold, decks: sv.decks, daily: sv.lastDaily !== today(),
        quests: sv.quests, qReroll: sv.qReroll, colP: P, colRew: sv.colRew, arena: sv.arena, arenaBest: sv.arenaBest || 0, tickets: sv.tickets || 0, opened: sv.opened },
      lobby: Object.values(s.users).map(x => ({ id: x.id, name: x.name, color: x.color, status: x.status, rating: x.save.rating, rank: rankOf(x.save.rating), guest: x.guest })),
      trades: s.trades.filter(t => t.from === id || t.to === id).map(t => ({ ...t, fromName: s.users[t.from]?.name, toName: s.users[t.to]?.name, mine: t.from === id })),
      their: u.tradeWith && s.users[u.tradeWith] ? { id: u.tradeWith, name: s.users[u.tradeWith].name, cards: tradable(s.users[u.tradeWith].save), eclats: s.users[u.tradeWith].save.eclats } : null,
      myTradable: u.tradeWith ? tradable(sv) : null,
    };
    if (m) {
      const meI = m.p.findIndex(p => p.id === id);
      const pv = (p, i) => ({ name: p.name, color: p.color, faction: p.faction, ai: p.ai, hero: p.hero, mana: p.mana, maxMana: p.maxMana, deck: p.deck.length, fatigue: p.fatigue, powerUsed: p.powerUsed, mull: p.mull,
        board: p.board.map(mi => ({ uid: mi.uid, id: mi.id, atk: mi.atk, hp: mi.hp, maxHp: mi.maxHp, kw: mi.kw, sick: mi.sick, frozen: mi.frozen, can: !m.done && i === meI && m.turn === i && canAttack(mi), sp: mi.sp, silenced: mi.silenced, g: !!p.golden?.[mi.id] })),
        hand: i === meI ? p.hand.map(h => ({ uid: h.uid, id: h.id })) : p.hand.length, reward: i === meI ? p.reward : undefined });
      v.match = { id: m.id, me: meI, phase: m.phase, turn: m.turn, turnNo: m.turnNo, left: Math.max(0, m.until - Date.now()), winner: m.winner, ranked: m.ranked, kind: m.kind, done: m.done, log: m.log.slice(-14), fx: m.fx.slice(-14), p: m.p.map(pv) };
    }
    return v;
  },
  staticData() { return { cards: CARDS, factions: FACTIONS, rar: RAR, kw: KW, kwHelp: KW_HELP, deckSize: DECK_SIZE, colRew: COL_REW.map(r => ({ pct: r[0], name: r[1], rw: r[2] })), ranks: RANKS, arena: { cost: ARENA_COST, wins: ARENA_WINS, losses: ARENA_LOSSES } }; },
};

// ---------------- Bonus d'administration (panneau admin → Comptes) ----------------
module.exports.admin = {
  saved: true,
  fields: [
    { k: 'eclats', label: '💎 Éclats', type: 'num' }, { k: 'dust', label: '✨ Poussière', type: 'num' }, { k: 'packs', label: '🎁 Boosters', type: 'num' },
    { k: 'tickets', label: '🎟️ Tickets d’arène', type: 'num' }, { k: 'rating', label: '🏅 Cote classée (remplace)', type: 'num' },
    { k: 'all', label: 'Toutes les cartes (exemplaires max)', type: 'bool' }, { k: 'gold', label: 'Toutes les cartes en version dorée', type: 'bool' },
  ],
  prepare: sv => migrate(sv),
  live: (s, id) => s.users?.[id]?.save || null,
  apply(sv, v) {
    const out = [], n = k => Math.max(0, +v[k] || 0);
    for (const [k, l] of [['eclats', '💎 éclats'], ['dust', '✨ poussière'], ['packs', '🎁 boosters'], ['tickets', '🎟️ tickets']]) if (n(k)) { sv[k] = (sv[k] || 0) + n(k); out.push(`+${n(k)} ${l}`); }
    if (v.rating !== '' && v.rating != null && isFinite(+v.rating) && +v.rating > 0) { sv.rating = Math.round(+v.rating); sv.peak = Math.max(sv.peak || 0, sv.rating); out.push(`cote ${sv.rating}`); }
    if (v.all) { for (const c of COLLECTIBLE) sv.col[c.id] = Math.max(sv.col[c.id] || 0, maxCopies(c) - (sv.gold[c.id] || 0), 0); out.push('toutes les cartes'); }
    if (v.gold) { for (const c of COLLECTIBLE) { sv.gold[c.id] = Math.max(sv.gold[c.id] || 0, 1); if (own(sv, c.id) > maxCopies(c)) sv.col[c.id] = Math.max(0, maxCopies(c) - sv.gold[c.id]); } out.push('cartes dorées'); }
    return out;
  },
};

module.exports.admin.takeFields = [
  { k: 'eclats', label: '💎 Éclats', type: 'num' }, { k: 'dust', label: '✨ Poussière', type: 'num' }, { k: 'packs', label: '🎁 Boosters', type: 'num' }, { k: 'tickets', label: '🎟️ Tickets d’arène', type: 'num' },
  { k: 'gold', label: 'Retirer toutes les cartes dorées', type: 'bool' }, { k: 'reset', label: 'Remettre la collection de départ', type: 'bool' }, { k: 'rating', label: 'Remettre la cote à 1000', type: 'bool' },
];
module.exports.admin.take = function (sv, v) {
  const out = []; const n = k => Math.max(0, +v[k] || 0), sub = (o, k, l, out) => { const x = n(k); if (!x) return; const before = o[k] || 0; o[k] = Math.max(0, before - x); out.push(`−${Math.round(before - o[k])} ${l}`); };
  sub(sv, 'eclats', 'éclats', out); sub(sv, 'dust', 'poussière', out); sub(sv, 'packs', 'boosters', out); sub(sv, 'tickets', 'tickets', out);
  if (v.gold) { sv.gold = {}; out.push('cartes dorées retirées'); }
  if (v.reset) { const f = newSave(); sv.col = f.col; sv.gold = {}; sv.decks = f.decks; out.push('collection de départ'); }
  if (v.rating) { sv.rating = 1000; out.push('cote 1000'); }
  return out;
};
