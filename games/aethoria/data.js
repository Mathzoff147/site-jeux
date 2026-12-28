// =====================================================================
//  AETHORIA — contenu du jeu (races, classes, compétences, monstres,
//  boss, objets, quêtes, rangs). Données pures : le serveur les applique,
//  le navigateur les reçoit (staticData) pour l'affichage uniquement.
// =====================================================================
const RANKS = [['F', 1], ['E', 10], ['D', 25], ['C', 45], ['B', 70], ['A', 100], ['S', 130], ['SS', 160], ['SSS', 185], ['DIVIN', 200]].map(([id, lv]) => ({ id, lv }));
const MAX_LEVEL = 200;
const xpNeed = l => Math.round(60 * l ** 1.75 + 50 * l);
const rankOf = l => [...RANKS].reverse().find(r => l >= r.lv).id;

// éléments : multiplicateur attaquant → défenseur
const ELEMENTS = ['physique', 'feu', 'glace', 'foudre', 'terre', 'nature', 'lumiere', 'ombre'];
const STRONG = { feu: ['glace', 'nature'], glace: ['foudre', 'terre'], foudre: ['physique', 'glace'], terre: ['foudre', 'feu'], nature: ['terre'], lumiere: ['ombre'], ombre: ['lumiere'] };
const elemMult = (a, d) => STRONG[a]?.includes(d) ? 1.5 : STRONG[d]?.includes(a) ? 0.7 : 1;

const RACES = {
  humain: { name: 'Humain', desc: 'Polyvalents et tenaces : +5 % d’expérience.', stats: { str: 1, agi: 1, int: 1, vit: 1, spi: 1 }, xp: 1.05, skins: ['#f3d2b5', '#e0ac85', '#b9825a', '#7b4f32'] },
  elfe: { name: 'Elfe', desc: 'Agiles, liés à la nature : +4 % de critique.', stats: { agi: 3, int: 2, vit: -1 }, crit: 4, ears: 'long', skins: ['#f6dcc4', '#efd0b0', '#d8b48f'] },
  nain: { name: 'Nain', desc: 'Robustes forgerons : +8 % de défense.', stats: { str: 2, vit: 3, agi: -1 }, def: 8, short: true, skins: ['#eebf9c', '#d39a72', '#a86f4c'] },
  orc: { name: 'Orc', desc: 'Force brute : +6 % de dégâts physiques.', stats: { str: 4, vit: 2, int: -2 }, phys: 6, tusks: true, skins: ['#7fa35b', '#6b8f4e', '#93a86a'] },
  sylvain: { name: 'Sylvain', desc: 'Peuple félin des forêts : +6 % de vitesse.', stats: { agi: 4, spi: 1, str: -1 }, speed: 6, cat: true, skins: ['#f1d1ae', '#d6a77a', '#e8c8a8'] },
  draconien: { name: 'Draconien', desc: 'Sang de dragon : +10 % de résistance aux éléments.', stats: { str: 2, int: 2, vit: 1, agi: -1 }, res: 10, horns: true, skins: ['#c9a690', '#9fb7c9', '#c79c9c'] },
};

// compétences : kind dmg (cible), aoe (zone autour de soi), point (zone visée), proj (projectile), heal, buff, dash, shield
// pw = multiplicateur de puissance, cd en s, cost en ressource, r = portée, rad = rayon, lv = niveau requis, fx = effet visuel
const S = (id, name, icon, o) => ({ id, name, icon, cd: 6, cost: 10, r: 4, pw: 1.4, lv: 1, el: 'physique', ...o });
const CLASSES = {
  guerrier: { name: 'Guerrier', role: 'Tank', res: 'rage', weapon: 'epee', shield: true, color: '#b91c1c', base: { str: 12, agi: 7, int: 3, vit: 13, spi: 4 }, grow: { str: 2.3, agi: 1, int: 0.3, vit: 2.4, spi: 0.5 }, range: 3.2, phys: true,
    desc: 'Lame et bouclier, il encaisse et protège.',
    skills: [S('frappe', 'Frappe héroïque', '⚔️', { cd: 4, cost: 12, pw: 1.8 }), S('tourbillon', 'Tourbillon', '🌀', { kind: 'aoe', rad: 5, cd: 9, cost: 25, pw: 1.3, lv: 3 }),
      S('charge', 'Charge', '💨', { kind: 'dash', r: 18, cd: 12, cost: 0, pw: 1, stun: 1.2, lv: 6 }), S('rempart', 'Rempart', '🛡️', { kind: 'shield', cd: 25, cost: 20, pw: 0.25, dur: 8, lv: 10 }),
      S('seisme', 'Fracas tellurique', '🌋', { kind: 'aoe', rad: 8, cd: 30, cost: 40, pw: 3.2, el: 'terre', stun: 1.5, lv: 20 })] },
  paladin: { name: 'Paladin', role: 'Tank / soin', res: 'mana', weapon: 'marteau', shield: true, color: '#eab308', base: { str: 11, agi: 6, int: 7, vit: 12, spi: 8 }, grow: { str: 2, agi: 0.8, int: 1, vit: 2.1, spi: 1.2 }, range: 3.2, phys: true,
    desc: 'Chevalier sacré : marteau de lumière et soins.',
    skills: [S('jugement', 'Jugement', '🔨', { cd: 5, cost: 12, pw: 1.7, el: 'lumiere' }), S('lumiere', 'Lumière sacrée', '✨', { kind: 'heal', r: 25, cd: 8, cost: 25, pw: 2.2, lv: 3 }),
      S('consecration', 'Consécration', '🔆', { kind: 'aoe', rad: 6, cd: 12, cost: 30, pw: 1.5, el: 'lumiere', lv: 6 }), S('egide', 'Égide divine', '🛡️', { kind: 'shield', cd: 40, cost: 30, pw: 0.6, dur: 5, lv: 12 }),
      S('chatiment', 'Châtiment céleste', '☀️', { kind: 'point', r: 25, rad: 7, cd: 28, cost: 50, pw: 3.4, el: 'lumiere', lv: 20 })] },
  berserker: { name: 'Berserker', role: 'Dégâts mêlée', res: 'rage', weapon: 'hache', color: '#7f1d1d', base: { str: 14, agi: 8, int: 2, vit: 10, spi: 3 }, grow: { str: 2.7, agi: 1.2, int: 0.2, vit: 1.8, spi: 0.3 }, range: 3.4, phys: true,
    desc: 'Hache à deux mains, plus il saigne plus il frappe.',
    skills: [S('entaille', 'Entaille sauvage', '🪓', { cd: 3, cost: 10, pw: 1.7, bleed: 0.4 }), S('cri', 'Cri de guerre', '📣', { kind: 'buff', cd: 20, cost: 0, pw: 0.3, dur: 10, lv: 3 }),
      S('bond', 'Bond furieux', '🦘', { kind: 'dash', r: 16, cd: 10, cost: 10, pw: 1.6, lv: 6 }), S('carnage', 'Carnage', '🩸', { kind: 'aoe', rad: 5.5, cd: 10, cost: 30, pw: 2, lv: 10 }),
      S('rage', 'Rage du titan', '🔥', { kind: 'buff', cd: 60, cost: 0, pw: 0.8, dur: 12, lv: 20 })] },
  assassin: { name: 'Assassin', role: 'Dégâts furtif', res: 'energie', weapon: 'dagues', color: '#334155', base: { str: 8, agi: 14, int: 4, vit: 8, spi: 4 }, grow: { str: 1.2, agi: 2.8, int: 0.4, vit: 1.4, spi: 0.4 }, range: 2.8, phys: true, crit: 8,
    desc: 'Deux dagues, critiques et poisons.',
    skills: [S('perfide', 'Attaque dans le dos', '🗡️', { cd: 3, cost: 15, pw: 1.8, backstab: true }), S('poison', 'Lame empoisonnée', '☠️', { cd: 8, cost: 20, pw: 0.8, el: 'nature', dot: 0.5, lv: 3 }),
      S('ombrepas', 'Pas de l’ombre', '🌑', { kind: 'dash', r: 15, cd: 12, cost: 15, pw: 2.2, el: 'ombre', lv: 6 }), S('evasion', 'Évasion', '💨', { kind: 'buff', cd: 25, cost: 0, pw: 0.5, dur: 6, dodge: true, lv: 10 }),
      S('execution', 'Exécution', '💀', { cd: 25, cost: 40, pw: 4.5, el: 'ombre', lv: 20 })] },
  archer: { name: 'Archer', role: 'Dégâts distance', res: 'energie', weapon: 'arc', color: '#15803d', base: { str: 7, agi: 13, int: 5, vit: 9, spi: 5 }, grow: { str: 1, agi: 2.6, int: 0.5, vit: 1.5, spi: 0.6 }, range: 26, phys: true, crit: 5,
    desc: 'Précision mortelle à longue portée.',
    skills: [S('visee', 'Tir chargé', '🎯', { kind: 'proj', r: 30, cd: 4, cost: 15, pw: 1.9 }), S('pluie', 'Pluie de flèches', '🌧️', { kind: 'point', r: 28, rad: 6, cd: 12, cost: 30, pw: 1.4, lv: 3 }),
      S('givrante', 'Flèche givrante', '❄️', { kind: 'proj', r: 30, cd: 9, cost: 20, pw: 1.3, el: 'glace', slow: 0.5, lv: 6 }), S('roulade', 'Esquive rapide', '↩️', { kind: 'dash', r: -10, cd: 10, cost: 10, pw: 0, lv: 10 }),
      S('tempete', 'Flèche tempête', '⚡', { kind: 'proj', r: 34, cd: 24, cost: 40, pw: 4, el: 'foudre', pierce: true, lv: 20 })] },
  mage: { name: 'Mage', role: 'Dégâts magie', res: 'mana', weapon: 'baton', color: '#6d28d9', base: { str: 3, agi: 6, int: 15, vit: 8, spi: 9 }, grow: { str: 0.3, agi: 0.8, int: 2.9, vit: 1.3, spi: 1.4 }, range: 24, robe: true,
    desc: 'Maître du feu, de la glace et de la foudre.',
    skills: [S('boule', 'Boule de feu', '🔥', { kind: 'proj', r: 28, cd: 3, cost: 15, pw: 1.8, el: 'feu' }), S('nova', 'Nova de givre', '❄️', { kind: 'aoe', rad: 7, cd: 12, cost: 30, pw: 1.2, el: 'glace', slow: 0.6, lv: 3 }),
      S('eclair', 'Chaîne d’éclairs', '⚡', { kind: 'dmg', r: 26, cd: 7, cost: 25, pw: 2.1, el: 'foudre', chain: 3, lv: 6 }), S('blink', 'Transfert', '✴️', { kind: 'dash', r: 14, cd: 14, cost: 15, pw: 0, lv: 10 }),
      S('meteore', 'Météore', '☄️', { kind: 'point', r: 30, rad: 8, cd: 30, cost: 60, pw: 4.2, el: 'feu', lv: 20 })] },
  necromancien: { name: 'Nécromancien', role: 'Dégâts ombre', res: 'mana', weapon: 'faux', color: '#4c1d95', base: { str: 4, agi: 6, int: 14, vit: 9, spi: 8 }, grow: { str: 0.4, agi: 0.8, int: 2.7, vit: 1.5, spi: 1.2 }, range: 22, robe: true,
    desc: 'Arts interdits : drain de vie et malédictions.',
    skills: [S('trait', 'Trait d’ombre', '🟣', { kind: 'proj', r: 26, cd: 3, cost: 12, pw: 1.7, el: 'ombre' }), S('drain', 'Drain de vie', '🩸', { kind: 'dmg', r: 22, cd: 9, cost: 25, pw: 1.6, el: 'ombre', drain: 0.6, lv: 3 }),
      S('fleau', 'Fléau', '🦠', { kind: 'point', r: 24, rad: 6, cd: 12, cost: 30, pw: 0.7, el: 'ombre', dot: 0.6, lv: 6 }), S('os', 'Armure d’os', '🦴', { kind: 'shield', cd: 30, cost: 30, pw: 0.35, dur: 8, lv: 10 }),
      S('faucheuse', 'Moisson des âmes', '💀', { kind: 'aoe', rad: 9, cd: 32, cost: 60, pw: 3.6, el: 'ombre', drain: 0.3, lv: 20 })] },
  pretre: { name: 'Prêtre', role: 'Soin', res: 'mana', weapon: 'sceptre', color: '#f8fafc', base: { str: 3, agi: 5, int: 12, vit: 9, spi: 14 }, grow: { str: 0.3, agi: 0.7, int: 2, vit: 1.5, spi: 2.6 }, range: 22, robe: true,
    desc: 'Soigne le groupe et punit les ténèbres.',
    skills: [S('chatier', 'Châtier', '✝️', { kind: 'proj', r: 24, cd: 3, cost: 10, pw: 1.5, el: 'lumiere' }), S('soin', 'Soin rapide', '💚', { kind: 'heal', r: 26, cd: 3, cost: 18, pw: 2.4 }),
      S('cercle', 'Cercle de soins', '⭕', { kind: 'heal', r: 0, rad: 12, cd: 10, cost: 35, pw: 1.8, lv: 6 }), S('benediction', 'Bénédiction', '🕊️', { kind: 'shield', cd: 20, cost: 25, pw: 0.4, dur: 10, lv: 3 }),
      S('ascension', 'Ascension', '🌟', { kind: 'heal', r: 0, rad: 16, cd: 60, cost: 70, pw: 5, lv: 20 })] },
  druide: { name: 'Druide', role: 'Hybride nature', res: 'mana', weapon: 'baton_nature', color: '#65a30d', base: { str: 6, agi: 8, int: 11, vit: 10, spi: 11 }, grow: { str: 0.8, agi: 1.1, int: 2, vit: 1.7, spi: 1.9 }, range: 22,
    desc: 'Gardien des forêts : épines, lianes et régénération.',
    skills: [S('epines', 'Volée d’épines', '🌿', { kind: 'proj', r: 24, cd: 3, cost: 12, pw: 1.6, el: 'nature' }), S('regen', 'Régénération', '🍃', { kind: 'heal', r: 24, cd: 6, cost: 20, pw: 2.6, hot: true, lv: 3 }),
      S('lianes', 'Lianes', '🪢', { kind: 'point', r: 24, rad: 5, cd: 12, cost: 25, pw: 0.9, el: 'nature', root: 2.5, lv: 6 }), S('ecorce', 'Peau d’écorce', '🌳', { kind: 'shield', cd: 25, cost: 20, pw: 0.35, dur: 10, lv: 10 }),
      S('colere', 'Colère sylvestre', '🌪️', { kind: 'aoe', rad: 9, cd: 30, cost: 55, pw: 3.4, el: 'nature', lv: 20 })] },
  lancier: { name: 'Lancier runique', role: 'Dégâts foudre', res: 'energie', weapon: 'lance', color: '#0e7490', base: { str: 11, agi: 11, int: 6, vit: 10, spi: 4 }, grow: { str: 2, agi: 1.9, int: 0.8, vit: 1.7, spi: 0.4 }, range: 4.2, phys: true,
    desc: 'Lance gravée de runes : allonge et foudre.',
    skills: [S('estoc', 'Estoc', '🔱', { r: 5, cd: 3, cost: 12, pw: 1.7 }), S('rune', 'Rune de foudre', '⚡', { kind: 'aoe', rad: 6, cd: 10, cost: 25, pw: 1.6, el: 'foudre', lv: 3 }),
      S('saut', 'Saut du dragon', '🐉', { kind: 'dash', r: 18, cd: 12, cost: 20, pw: 2, el: 'foudre', lv: 6 }), S('garde', 'Garde runique', '🔷', { kind: 'shield', cd: 25, cost: 20, pw: 0.3, dur: 8, lv: 10 }),
      S('jugement_foudre', 'Lance de Tonnerre', '🌩️', { kind: 'proj', r: 30, cd: 26, cost: 45, pw: 4, el: 'foudre', pierce: true, lv: 20 })] },
};
// nouvelles classes
CLASSES.invocateur = { name: 'Invocateur', role: 'Invocations', res: 'mana', weapon: 'grimoire', color: '#0891b2', base: { str: 3, agi: 6, int: 14, vit: 9, spi: 10 }, grow: { str: 0.3, agi: 0.8, int: 2.6, vit: 1.5, spi: 1.6 }, range: 22, robe: true,
  desc: 'Appelle élémentaires, créatures et familiers, puis fusionne leurs pouvoirs.',
  skills: [S('trait_arc', 'Trait arcanique', '🔹', { kind: 'proj', r: 26, cd: 3, cost: 12, pw: 1.5, el: 'foudre' }), S('elementaire', 'Élémentaire de feu', '🔥', { kind: 'summon', pet: 'elementaire', n: 1, dur: 60, cd: 20, cost: 40, pw: 1, lv: 3 }),
    S('creatures', 'Créatures magiques', '🧚', { kind: 'summon', pet: 'feu_follet', n: 2, dur: 40, cd: 16, cost: 35, pw: 1, lv: 6 }), S('familier', 'Familier', '🦉', { kind: 'summon', pet: 'fee', n: 1, cd: 30, cost: 30, pw: 1, lv: 10 }),
    S('fusion', 'Fusion des pouvoirs', '💥', { kind: 'fusion', rad: 9, cd: 30, cost: 50, pw: 1.6, el: 'foudre', lv: 20 })] };
CLASSES.moine = { name: 'Moine', role: 'Combos mêlée', res: 'energie', weapon: 'poings', color: '#ea580c', base: { str: 10, agi: 13, int: 4, vit: 10, spi: 6 }, grow: { str: 1.6, agi: 2.4, int: 0.4, vit: 1.6, spi: 0.8 }, range: 2.8, phys: true, crit: 4,
  desc: 'Arts martiaux : enchaînements, ondes de choc et grande mobilité.',
  skills: [S('paume', 'Paume du tigre', '✋', { cd: 2, cost: 10, pw: 1.4, combo: 1 }), S('rapide', 'Frappe rapide', '👊', { cd: 1.5, cost: 8, pw: 1.1, combo: 1, lv: 3 }),
    S('onde', 'Onde de choc', '🌊', { kind: 'cone', r: 8, w: 0.7, cd: 9, cost: 25, pw: 1.8, lv: 6 }), S('pas_vent', 'Pas du vent', '🍃', { kind: 'dash', r: 14, cd: 8, cost: 10, pw: 0, lv: 8 }),
    S('concentration', 'Concentration', '🧘', { kind: 'buff', buff: 'focus', cd: 30, cost: 0, pw: 25, dur: 10, lv: 10 }), S('dechainement', 'Déchaînement', '🔥', { kind: 'combo', cd: 6, cost: 20, pw: 1.6, lv: 14 })] };
// compléments de chaque classe : armes utilisables, écoles de magie, déplacements, pouvoirs supplémentaires
const MORE = {
  guerrier: { weapons: ['epee', 'hache'], schools: [], move: { jumps: 2 }, skills: [S('cri_guerre', 'Cri de guerre', '📯', { kind: 'bless', rad: 20, cd: 40, cost: 20, pw: 0.2, dur: 15, lv: 14 })] },
  paladin: { weapons: ['marteau', 'epee', 'sceptre'], schools: ['lumiere', 'terre'], move: { jumps: 2 }, skills: [S('rayon_l', 'Rayon lumineux', '🔆', { kind: 'line', r: 24, cd: 12, cost: 30, pw: 2.4, el: 'lumiere', lv: 14 }), S('aura', 'Aura de protection', '🛡️', { kind: 'aura', rad: 15, cd: 35, cost: 35, pw: 0.2, dur: 8, lv: 16 })] },
  berserker: { weapons: ['hache', 'epee'], schools: [], move: { jumps: 2 }, skills: [S('devastatrice', 'Frappe dévastatrice', '💢', { cd: 14, cost: 35, pw: 3.2, lv: 14 }), S('intimidant', 'Cri intimidant', '😱', { kind: 'fear', rad: 8, cd: 25, cost: 15, pw: 0, dur: 6, lv: 16 })] },
  assassin: { weapons: ['dagues'], schools: [], move: { jumps: 2, airDash: true }, skills: [S('invisibilite', 'Invisibilité', '👻', { kind: 'stealth', cd: 30, cost: 25, pw: 0, dur: 6, lv: 12 }), S('ombre_inst', 'Ombre instantanée', '🌘', { kind: 'behind', r: 20, cd: 15, cost: 20, pw: 0, lv: 16 })] },
  archer: { weapons: ['arc'], schools: ['vent'], move: { jumps: 2, glide: true }, skills: [S('explosive', 'Flèche explosive', '💣', { kind: 'proj', r: 30, cd: 10, cost: 25, pw: 1.6, el: 'feu', splash: 4, lv: 14 }), S('multiple', 'Tir multiple', '🏹', { kind: 'multi', r: 28, n: 3, cd: 9, cost: 25, pw: 1.1, lv: 16 })] },
  mage: { weapons: ['baton', 'baguette', 'grimoire', 'orbe'], schools: ['feu', 'glace', 'foudre', 'terre', 'vent'], move: { jumps: 2, airDash: true, glide: true }, skills: [S('blizzard', 'Blizzard', '🌨️', { kind: 'zone', r: 28, rad: 8, dur: 6, cd: 20, cost: 45, pw: 0.5, el: 'glace', slow: 0.5, lv: 14 })] },
  necromancien: { weapons: ['faux', 'grimoire', 'baguette'], schools: ['tenebres', 'invocation'], move: { jumps: 2, glide: true }, pets: 8, skills: [
    S('squelettes', 'Squelettes', '💀', { kind: 'summon', pet: 'squelette', n: 3, dur: 45, cd: 18, cost: 30, pw: 1, lv: 4 }), S('malediction', 'Malédiction', '🕯️', { kind: 'curse', r: 24, cd: 12, cost: 20, pw: 0.3, dur: 10, el: 'ombre', lv: 8 }),
    S('revenant', 'Guerrier mort-vivant', '🧟', { kind: 'summon', pet: 'revenant', n: 1, dur: 60, cd: 25, cost: 40, pw: 1, lv: 12 }), S('spectre', 'Mage spectral', '👻', { kind: 'summon', pet: 'spectre', n: 1, dur: 50, cd: 22, cost: 40, pw: 1, lv: 16 }),
    S('armee', 'Armée des morts', '☠️', { kind: 'summon', pet: 'squelette', n: 6, dur: 20, cd: 90, cost: 80, pw: 1, lv: 30 })] },
  pretre: { weapons: ['sceptre', 'baguette', 'orbe'], schools: ['lumiere', 'vent'], move: { jumps: 2, glide: true }, skills: [] },
  druide: { weapons: ['baton_nature', 'baguette'], schools: ['terre', 'vent', 'glace', 'invocation'], move: { jumps: 2, glide: true }, pets: 3, skills: [S('ours', 'Transformation : ours', '🐻', { kind: 'transform', cd: 45, cost: 30, pw: 0.3, dur: 20, lv: 14 }), S('animaux', 'Appel des bêtes', '🐺', { kind: 'summon', pet: 'loup_druide', n: 2, dur: 40, cd: 30, cost: 35, pw: 1, lv: 16 })] },
  lancier: { weapons: ['lance'], schools: ['foudre'], move: { jumps: 2, airDash: true }, skills: [] },
  invocateur: { weapons: ['grimoire', 'orbe', 'baguette'], schools: ['invocation', 'feu', 'glace', 'terre', 'foudre'], move: { jumps: 2, glide: true }, pets: 5, skills: [] },
  moine: { weapons: ['poings'], schools: ['vent'], move: { jumps: 3, airDash: true }, skills: [] },
};
for (const [c, e] of Object.entries(MORE)) { const K = CLASSES[c]; K.skills.push(...e.skills); Object.assign(K, { weapons: e.weapons, schools: e.schools, move: e.move, pets: e.pets || 2 }); }
// classes secrètes : débloquées plus tard (voir ROADMAP)
const SECRET_CLASSES = { lame_neant: { name: 'Lame du Néant', unlock: 'Niveau 120 + quête « Le Vide Murmurant »' }, archonte: { name: 'Archonte', unlock: 'Niveau 150 + rang S' } };

// monstres : forme pour l'affichage, élément, comportement
const M = (id, name, lv, shape, color, o = {}) => ({ id, name, lv, shape, color, el: 'physique', size: 1, speed: 3.2, range: 2.6, cd: 2, aggro: 14, ...o });
const MOBS = {
  lapin: M('lapin', 'Lapin cornu', 1, 'quadru', '#d6c3a5', { size: 0.5, aggro: 0, speed: 4 }),
  loup: M('loup', 'Loup des plaines', 3, 'quadru', '#7a7a7a', { size: 0.9, speed: 4.6 }),
  sanglier: M('sanglier', 'Sanglier', 5, 'quadru', '#5b4030', { size: 1, tusk: true }),
  bandit: M('bandit', 'Bandit de grand chemin', 7, 'biped', '#7c2d12', { weapon: 'epee' }),
  araignee: M('araignee', 'Tisseuse des bois', 11, 'araignee', '#3f3f46', { size: 1.2, el: 'nature' }),
  follet: M('follet', 'Feu follet', 13, 'flotteur', '#a3e635', { el: 'nature', range: 16, ranged: true, size: 0.7 }),
  treant: M('treant', 'Sylvanien corrompu', 16, 'golem', '#4d5d2a', { size: 1.6, el: 'nature', speed: 2.4 }),
  garou: M('garou', 'Loup-garou', 19, 'biped', '#57534e', { size: 1.4, beast: true, elite: true }),
  crapaud: M('crapaud', 'Crapaud géant', 21, 'blob', '#4d7c0f', { size: 1.2, el: 'nature' }),
  noye: M('noye', 'Noyé des brumes', 25, 'biped', '#64748b', { el: 'glace', undead: true }),
  sorciere: M('sorciere', 'Sorcière des marais', 30, 'biped', '#3f6212', { el: 'ombre', range: 18, ranged: true, robe: true }),
  scorpion: M('scorpion', 'Scorpion des sables', 36, 'araignee', '#b45309', { size: 1.3, scorpion: true }),
  momie: M('momie', 'Momie', 41, 'biped', '#d6c7a1', { undead: true, el: 'ombre' }),
  golem_sable: M('golem_sable', 'Golem de sable', 46, 'golem', '#c2a26a', { size: 1.8, el: 'terre', speed: 2.2 }),
  loup_glace: M('loup_glace', 'Loup de givre', 52, 'quadru', '#dbeafe', { size: 1.1, el: 'glace', speed: 5 }),
  yeti: M('yeti', 'Yéti', 57, 'golem', '#f1f5f9', { size: 1.7, el: 'glace' }),
  geant_givre: M('geant_givre', 'Géant de givre', 66, 'biped', '#93c5fd', { size: 2.2, el: 'glace', elite: true }),
  salamandre: M('salamandre', 'Salamandre', 75, 'quadru', '#ea580c', { size: 1, el: 'feu', tail: true }),
  diablotin: M('diablotin', 'Diablotin', 84, 'biped', '#b91c1c', { size: 0.8, el: 'feu', horns: true, range: 16, ranged: true }),
  elem_lave: M('elem_lave', 'Élémentaire de lave', 95, 'golem', '#7c2d12', { size: 1.9, el: 'feu', glow: '#f97316' }),
  // donjons
  stalag: M('stalag', 'Rôdeur des glaces', 58, 'araignee', '#bae6fd', { el: 'glace', size: 1.3 }),
  squelette: M('squelette', 'Squelette', 30, 'biped', '#e7e5e4', { undead: true, weapon: 'epee' }),
  gardien: M('gardien', 'Gardien solaire', 46, 'golem', '#facc15', { el: 'lumiere', size: 1.6 }),
};
// boss : phases avec attaques télégraphiées (cercles au sol à éviter)
const BOSS = (id, name, lv, shape, color, at, o = {}) => ({ ...M(id, name, lv, shape, color, o), boss: true, size: o.size || 2.6, attacks: at, aggro: 22 });
const BOSSES = {
  roi_sanglier: BOSS('roi_sanglier', 'Groin-de-Fer, roi des sangliers', 9, 'quadru', '#3f2a1d', ['charge', 'seisme'], { tusk: true }),
  ancien: BOSS('ancien', 'L’Ancien Corrompu', 22, 'golem', '#365314', ['seisme', 'ronces'], { el: 'nature', size: 3.4 }),
  reine: BOSS('reine', 'Morgase, Reine des Brumes', 34, 'biped', '#365314', ['nova', 'ronces', 'invocation'], { el: 'ombre', robe: true, crown: true }),
  liche: BOSS('liche', 'Le Roi Noyé', 32, 'biped', '#a5b4fc', ['nova', 'invocation'], { el: 'glace', undead: true, crown: true }),
  pharaon: BOSS('pharaon', 'Ankhet, le Pharaon Sombre', 50, 'biped', '#facc15', ['rayon', 'nova', 'invocation'], { el: 'ombre', undead: true, crown: true }),
  colosse: BOSS('colosse', 'Colosse du Soleil Noir', 48, 'golem', '#a16207', ['seisme', 'rayon'], { el: 'lumiere', size: 3.5 }),
  wyrm: BOSS('wyrm', 'Vyrkhal, Wyrm de Givre', 72, 'dragon', '#bfdbfe', ['souffle', 'nova', 'seisme'], { el: 'glace', size: 4 }),
  reine_glace: BOSS('reine_glace', 'Reine des Stalactites', 60, 'araignee', '#e0f2fe', ['nova', 'invocation'], { el: 'glace', size: 3 }),
  ignir: BOSS('ignir', 'Ignir, Seigneur de Braise', 110, 'dragon', '#dc2626', ['souffle', 'meteores', 'seisme', 'invocation'], { el: 'feu', size: 4.6 }),
};
// apparitions : [monstre, nombre, centre x, z, rayon]
const SPAWNS = [
  ['lapin', 14, 40, 420, 90], ['loup', 10, -80, 380, 90], ['sanglier', 10, 120, 470, 80], ['bandit', 8, 200, 560, 60], ['roi_sanglier', 1, 160, 610, 4],
  ['araignee', 12, -470, 250, 90], ['follet', 10, -560, 120, 80], ['treant', 8, -420, 60, 80], ['garou', 4, -620, 260, 50], ['ancien', 1, -560, 30, 4],
  ['crapaud', 12, 440, 380, 90], ['noye', 10, 540, 280, 80], ['sorciere', 6, 600, 380, 60], ['reine', 1, 650, 470, 4],
  ['scorpion', 12, 460, -160, 90], ['momie', 10, 610, -250, 70], ['golem_sable', 8, 420, -340, 80],
  ['loup_glace', 10, -150, -470, 80], ['yeti', 8, 60, -560, 80], ['geant_givre', 4, -120, -620, 60], ['wyrm', 1, 90, -650, 4],
  ['salamandre', 12, -360, -360, 70], ['diablotin', 10, -460, -330, 70], ['elem_lave', 8, -600, -350, 60], ['ignir', 1, -470, -520, 4],
];
// donjons : monstres par salle (la dernière salle = boss)
const DUNGEON_MOBS = { grotte: ['stalag', 'loup_glace', 'yeti', 'reine_glace'], crypte: ['squelette', 'noye', 'squelette', 'liche'], temple: ['momie', 'gardien', 'scorpion', 'colosse'] };

// ---------------------------------------------------------------- objets
const RARITIES = [
  { id: 'commun', name: 'Commun', color: '#c8c3b8', mult: 1, w: 60 }, { id: 'inhabituel', name: 'Peu commun', color: '#4ade80', mult: 1.25, w: 25 },
  { id: 'rare', name: 'Rare', color: '#60a5fa', mult: 1.55, w: 10 }, { id: 'epique', name: 'Épique', color: '#c084fc', mult: 1.95, w: 4 },
  { id: 'legendaire', name: 'Légendaire', color: '#f59e0b', mult: 2.5, w: 0.9 }, { id: 'mythique', name: 'Mythique', color: '#f43f5e', mult: 3.2, w: 0.1 },
  { id: 'divin', name: 'Divin', color: '#fef08a', mult: 4, w: 0.015 }, { id: 'unique', name: 'Unique', color: '#22d3ee', mult: 4.6, w: 0 }, // unique : jamais tiré au hasard, seulement par les tables de butin
];
const SLOTS = { arme: 'Arme', tete: 'Tête', torse: 'Torse', mains: 'Mains', jambes: 'Jambes', pieds: 'Pieds', anneau: 'Anneau', amulette: 'Amulette', bouclier: 'Bouclier' };
const WEAPONS = { epee: 'Épée', marteau: 'Marteau', hache: 'Hache de guerre', dagues: 'Dagues', arc: 'Arc', baton: 'Bâton', faux: 'Faux', sceptre: 'Sceptre', baton_nature: 'Bâton noueux', lance: 'Lance', baguette: 'Baguette', grimoire: 'Grimoire', orbe: 'Orbe', poings: 'Poings de combat' };
const MATERIALS = [[1, 'en fer'], [15, 'en acier'], [30, 'elfique'], [50, 'en mithril'], [75, 'draconique'], [110, 'céleste'], [160, 'divin']];
const ARMOR_NAMES = { tete: 'Heaume', torse: 'Plastron', mains: 'Gantelets', jambes: 'Jambières', pieds: 'Bottes', anneau: 'Anneau', amulette: 'Amulette', bouclier: 'Bouclier' };
const AFFIXES = ['de l’Ours', 'du Faucon', 'du Sage', 'de la Bête', 'du Lion', 'des Cieux', 'de l’Éclipse', 'du Phénix'];
// armes légendaires uniques : effet visuel (fx) et bonus
const LEGENDARY = [
  { id: 'aurore', name: 'Aurore Éternelle', weapon: 'epee', el: 'lumiere', fx: '#fde68a', lv: 20 }, { id: 'brisemonde', name: 'Brise-Monde', weapon: 'marteau', el: 'terre', fx: '#fb923c', lv: 25 },
  { id: 'crocsang', name: 'Croc-de-Sang', weapon: 'hache', el: 'ombre', fx: '#ef4444', lv: 25 }, { id: 'murmure', name: 'Murmure du Néant', weapon: 'dagues', el: 'ombre', fx: '#a78bfa', lv: 25 },
  { id: 'souffle', name: 'Souffle des Cieux', weapon: 'arc', el: 'foudre', fx: '#7dd3fc', lv: 25 }, { id: 'ignis', name: 'Cœur d’Ignis', weapon: 'baton', el: 'feu', fx: '#f97316', lv: 30 },
  { id: 'faucheuse', name: 'Dernière Moisson', weapon: 'faux', el: 'ombre', fx: '#c084fc', lv: 30 }, { id: 'sainte', name: 'Larme Sainte', weapon: 'sceptre', el: 'lumiere', fx: '#fef9c3', lv: 30 },
  { id: 'yggdra', name: 'Racine-Mère', weapon: 'baton_nature', el: 'nature', fx: '#86efac', lv: 30 }, { id: 'tonnerre', name: 'Lance du Tonnerre Bleu', weapon: 'lance', el: 'foudre', fx: '#38bdf8', lv: 30 },
];
const CONSUMABLES = { potion_vie: { name: 'Potion de vie', icon: '🧪', price: 12, heal: 0.4 }, potion_mana: { name: 'Potion de mana', icon: '🔷', price: 12, mana: 0.4 }, parchemin: { name: 'Parchemin de retour', icon: '📜', price: 25, recall: true } };
// montures : vitesse (×), accélération (m/s²), endurance, résistance aux dégâts (0..1), capacités (touches R, Y, U), conditions d'obtention
const AB = (id, name, icon, k, o) => ({ id, name, icon, k, cd: 8, ...o });
const MOUNTS = [
  { id: 'cheval', name: 'Cheval de selle', rarity: 'commun', speed: 1.6, accel: 8, stamina: 100, resist: 0.1, color: '#7c4a2d', looks: ['#7c4a2d', '#e7e5e4', '#1c1917', '#a16207', '#9ca3af'], starter: true, sound: 'galop', obtain: 'Offert à chaque héros dès le départ',
    abilities: [AB('saut', 'Saut de haie', '🐎', 'leap', { vy: 10, fwd: 5, cd: 3 })] },
  { id: 'cerf', name: 'Cerf des clairières', rarity: 'inhabituel', speed: 1.75, accel: 12, stamina: 90, resist: 0.05, color: '#a0703f', lv: 15, price: 1200, explore: 8, sound: 'galop', obtain: 'Écuries d’Odo (niveau 15, 1 200 or) ou découvrir 8 lieux',
    abilities: [AB('bond', 'Bond naturel', '🦌', 'leap', { vy: 14, fwd: 13, cd: 5, over: true })] },
  { id: 'loup', name: 'Loup de guerre', rarity: 'rare', speed: 1.75, accel: 11, stamina: 110, resist: 0.15, color: '#57534e', lv: 35, price: 1500, sound: 'galop', obtain: 'Écuries d’Odo (niveau 35, 1 500 or)',
    abilities: [AB('morsure', 'Morsure', '🐺', 'cone', { r: 4.5, w: 0.8, pw: 1.3, cd: 6 })] },
  { id: 'rhino', name: 'Rhinocéros cuirassé', rarity: 'rare', speed: 1.45, accel: 5, stamina: 140, resist: 0.4, color: '#78716c', boss: 'colosse', chance: 0.35, quest: 'q_temple', sound: 'lourd', obtain: 'Butin du Colosse du Soleil Noir (35 %) ou quête « Le Temple du Soleil Noir »',
    abilities: [AB('charge', 'Charge dévastatrice', '🦏', 'charge', { d: 16, pw: 2.2, cd: 10 })] },
  { id: 'balai', name: 'Balai enchanté', rarity: 'rare', fly: true, magic: true, speed: 1.7, accel: 14, stamina: 120, resist: 0, color: '#92400e', lv: 25, price: 3000, sound: 'vent', obtain: 'Écuries d’Odo (niveau 25, 3 000 or) — personnages à mana uniquement',
    abilities: [AB('elan', 'Élan arcanique', '✨', 'boost', { mult: 1.6, dur: 3, cd: 12 })] },
  { id: 'griffon', name: 'Griffon royal', rarity: 'epique', fly: true, speed: 1.95, accel: 9, stamina: 130, resist: 0.2, color: '#e7c27d', lv: 70, price: 8000, sound: 'ailes', obtain: 'Écuries d’Odo (niveau 70, 8 000 or)',
    abilities: [AB('pique', 'Piqué', '🦅', 'dive', { rad: 6, pw: 2, cd: 10 })] },
  { id: 'wyverne', name: 'Wyverne de braise', rarity: 'epique', fly: true, speed: 1.9, accel: 9, stamina: 110, resist: 0.2, color: '#b45309', boss: 'wyrm', chance: 0.3, quest: 'q_wyrm', sound: 'ailes', obtain: 'Butin de Vyrkhal, le Wyrm de Givre (30 %) ou quête « Vyrkhal »',
    abilities: [AB('crachat', 'Crachat de feu', '🔥', 'cone', { r: 14, w: 0.45, pw: 2, el: 'feu', cd: 8 })] },
  { id: 'dragon', name: 'Dragon ancestral', rarity: 'legendaire', fly: true, speed: 2.15, accel: 8, stamina: 160, resist: 0.35, color: '#7f1d1d', boss: 'ignir', chance: 0.12, quest: 'q_ignir', sound: 'ailes', obtain: 'Butin d’Ignir, Seigneur de Braise (12 %) ou quête « Le Seigneur de Braise »',
    abilities: [AB('souffle', 'Souffle de feu', '🐉', 'cone', { r: 20, w: 0.6, pw: 3.2, el: 'feu', cd: 10 }), AB('rugissement', 'Rugissement', '📢', 'roar', { rad: 14, stun: 2, cd: 20 }), AB('meteore', 'Piqué ardent', '☄️', 'dive', { rad: 9, pw: 3.5, el: 'feu', cd: 16 })] },
];

// ---------------------------------------------------------------- PNJ et quêtes
const NPCS = {
  aldric: { name: 'Capitaine Aldric', title: 'Garde de Valoria', x: 8, z: -30, role: 'quest', color: '#1e3a8a' },
  mirelle: { name: 'Mirelle', title: 'Marchande', x: -14, z: -8, role: 'shop', color: '#9d174d' },
  brann: { name: 'Brann', title: 'Forgeron', x: 15, z: -6, role: 'forge', color: '#57534e' },
  ecuyer: { name: 'Odo', title: 'Maître des écuries', x: -30, z: -26, role: 'mounts', color: '#92400e' },
  reine: { name: 'Reine Elyndra', title: 'Souveraine de Valoria', x: 0, z: -92, role: 'quest', color: '#7e22ce' },
  tomas: { name: 'Tomas', title: 'Fermier de Clairval', x: 36, z: 322, role: 'quest', color: '#a16207' },
  lyra: { name: 'Lyra', title: 'Gardienne de Sylvebourg', x: -414, z: 238, role: 'quest', color: '#166534' },
  vesna: { name: 'Vesna', title: 'Herboriste des Roseaux', x: 404, z: 306, role: 'quest', color: '#4d7c0f' },
  kesh: { name: 'Kesh', title: 'Caravanier', x: 424, z: -194, role: 'quest', color: '#b45309' },
  hilda: { name: 'Hilda', title: 'Commandante de Fort-Givre', x: -88, z: -388, role: 'quest', color: '#0e7490' },
  varn: { name: 'Varn', title: 'Éclaireur des Cendres', x: -324, z: -294, role: 'quest', color: '#7f1d1d' },
  marchand_sud: { name: 'Pip', title: 'Colporteur', x: 22, z: 336, role: 'shop', color: '#9d174d' },
  garrick: { name: 'Garrick', title: 'Forgeron de Clairval', x: 26, z: 322, role: 'forge', color: '#57534e' },
  torvald: { name: 'Torvald', title: 'Forgeron de Fort-Givre', x: -100, z: -386, role: 'forge', color: '#44403c' },
};
// type : kill (n monstres), collect (objet de quête lâché), talk, explore (lieu), boss, dungeon
const Q = (id, giver, name, lv, obj, text, o = {}) => ({ id, giver, name, lv, obj, text, xp: Math.round(xpNeed(lv) * 0.45), gold: 8 + lv * 6, ...o });
const QUESTS = [
  Q('q_arrivee', 'aldric', 'Un nouveau héros', 1, { type: 'talk', npc: 'tomas' }, 'Rendez-vous à Clairval, au sud, et présentez-vous à Tomas le fermier.'),
  Q('q_lapins', 'tomas', 'Les rongeurs cornus', 1, { type: 'kill', mob: 'lapin', n: 6 }, 'Les lapins cornus dévorent mes récoltes. Chassez-en six.', { after: 'q_arrivee' }),
  Q('q_loups', 'tomas', 'La meute', 3, { type: 'kill', mob: 'loup', n: 8 }, 'Une meute rôde à l’ouest du village.', { after: 'q_lapins' }),
  Q('q_sanctuaire', 'tomas', 'Le sanctuaire oublié', 4, { type: 'explore', place: 'sanctuaire' }, 'Les anciens parlent d’un cercle de pierres à l’ouest. Allez voir.', { after: 'q_loups' }),
  Q('q_bandits', 'tomas', 'Bandits sur la route', 6, { type: 'kill', mob: 'bandit', n: 6 }, 'Des bandits pillent les caravanes au sud-est.', { after: 'q_sanctuaire' }),
  Q('q_groin', 'tomas', 'Groin-de-Fer', 8, { type: 'boss', mob: 'roi_sanglier' }, 'Le roi des sangliers terrorise la région. Abattez-le.', { after: 'q_bandits', item: 'rare' }),
  Q('q_reine', 'aldric', 'Audience royale', 9, { type: 'talk', npc: 'reine' }, 'La Reine Elyndra veut rencontrer le héros de Clairval.', { after: 'q_groin' }),
  Q('q_sylve', 'reine', 'L’ombre sur Sylvaine', 10, { type: 'talk', npc: 'lyra' }, 'La forêt de l’ouest se meurt. Trouvez Lyra à Sylvebourg.', { after: 'q_reine' }),
  Q('q_toiles', 'lyra', 'Toiles maudites', 11, { type: 'collect', mob: 'araignee', item: 'Soie corrompue', n: 6, chance: 0.6 }, 'Rapportez la soie des tisseuses pour comprendre le mal.', { after: 'q_sylve' }),
  Q('q_follets', 'lyra', 'Lumières trompeuses', 13, { type: 'kill', mob: 'follet', n: 8 }, 'Les feux follets égarent nos éclaireurs.', { after: 'q_toiles' }),
  Q('q_ruines', 'lyra', 'Les Ruines Sylvestres', 15, { type: 'explore', place: 'ruines' }, 'La corruption vient des ruines au cœur de la forêt.', { after: 'q_follets' }),
  Q('q_treants', 'lyra', 'Écorces noires', 16, { type: 'kill', mob: 'treant', n: 6 }, 'Abattez les sylvaniens corrompus.', { after: 'q_ruines' }),
  Q('q_garou', 'lyra', 'La bête de la lune', 19, { type: 'kill', mob: 'garou', n: 2 }, 'Des loups-garous hantent l’ouest de la forêt.', { after: 'q_treants' }),
  Q('q_ancien', 'lyra', 'L’Ancien Corrompu', 22, { type: 'boss', mob: 'ancien' }, 'Libérez l’Ancien de la corruption.', { after: 'q_garou', item: 'epique' }),
  Q('q_brume', 'reine', 'Au-delà de la brume', 20, { type: 'talk', npc: 'vesna' }, 'Le marais de l’est s’agite. Vesna vous attend aux Roseaux.', { after: 'q_ancien' }),
  Q('q_crapauds', 'vesna', 'Coassements', 21, { type: 'kill', mob: 'crapaud', n: 8 }, 'Les crapauds géants envahissent nos pontons.', { after: 'q_brume' }),
  Q('q_noyes', 'vesna', 'Les noyés', 25, { type: 'kill', mob: 'noye', n: 8 }, 'Les morts sortent de l’eau.', { after: 'q_crapauds' }),
  Q('q_crypte', 'vesna', 'La Crypte Engloutie', 30, { type: 'dungeon', dungeon: 'crypte' }, 'Le Roi Noyé dort sous le marais. Entrez dans sa crypte et détruisez-le.', { after: 'q_noyes', item: 'epique' }),
  Q('q_morgase', 'vesna', 'Morgase', 34, { type: 'boss', mob: 'reine' }, 'La sorcière-reine Morgase commande la brume.', { after: 'q_crypte', item: 'epique' }),
  Q('q_desert', 'reine', 'Les sables d’Ocre', 34, { type: 'talk', npc: 'kesh' }, 'Une caravane a disparu dans le désert. Kesh sait où.', { after: 'q_morgase' }),
  Q('q_scorpions', 'kesh', 'Dards', 36, { type: 'collect', mob: 'scorpion', item: 'Dard de scorpion', n: 8, chance: 0.6 }, 'Il me faut des dards pour l’antidote.', { after: 'q_desert' }),
  Q('q_momies', 'kesh', 'Bandelettes', 41, { type: 'kill', mob: 'momie', n: 10 }, 'Les momies sortent du temple.', { after: 'q_scorpions' }),
  Q('q_temple', 'kesh', 'Le Temple du Soleil Noir', 46, { type: 'dungeon', dungeon: 'temple' }, 'Entrez dans le temple et abattez son colosse.', { after: 'q_momies', item: 'epique' }),
  Q('q_ankhet', 'kesh', 'Le Pharaon Sombre', 50, { type: 'boss', mob: 'pharaon' }, 'Ankhet s’est réveillé au sud du désert.', { after: 'q_temple', item: 'legendaire' }),
  Q('q_givre', 'reine', 'Le froid du nord', 50, { type: 'talk', npc: 'hilda' }, 'Fort-Givre ne répond plus. Montez au nord.', { after: 'q_ankhet' }),
  Q('q_loupsglace', 'hilda', 'Crocs de givre', 52, { type: 'kill', mob: 'loup_glace', n: 10 }, 'Les loups de givre attaquent nos patrouilles.', { after: 'q_givre' }),
  Q('q_yetis', 'hilda', 'Les yétis', 57, { type: 'kill', mob: 'yeti', n: 8 }, 'Repoussez les yétis des cols.', { after: 'q_loupsglace' }),
  Q('q_cavernes', 'hilda', 'Les Cavernes de Givre', 60, { type: 'dungeon', dungeon: 'grotte' }, 'La Reine des Stalactites niche au fond des cavernes.', { after: 'q_yetis', item: 'epique' }),
  Q('q_geants', 'hilda', 'Géants', 66, { type: 'kill', mob: 'geant_givre', n: 4 }, 'Des géants descendent des sommets.', { after: 'q_cavernes' }),
  Q('q_wyrm', 'hilda', 'Vyrkhal', 72, { type: 'boss', mob: 'wyrm' }, 'Le wyrm de givre se réveille sur le plus haut pic.', { after: 'q_geants', item: 'legendaire' }),
  Q('q_braise', 'reine', 'Terres de Braise', 72, { type: 'talk', npc: 'varn' }, 'Le volcan Ignir gronde. Rejoignez Varn aux Cendres.', { after: 'q_wyrm' }),
  Q('q_salamandres', 'varn', 'Écailles brûlantes', 75, { type: 'kill', mob: 'salamandre', n: 10 }, 'Les salamandres pullulent.', { after: 'q_braise' }),
  Q('q_diablotins', 'varn', 'Diablotins', 84, { type: 'kill', mob: 'diablotin', n: 10 }, 'Des diablotins sortent des failles.', { after: 'q_salamandres' }),
  Q('q_lave', 'varn', 'Cœurs de lave', 95, { type: 'collect', mob: 'elem_lave', item: 'Cœur de lave', n: 6, chance: 0.5 }, 'Rapportez les cœurs des élémentaires.', { after: 'q_diablotins' }),
  Q('q_ignir', 'varn', 'Le Seigneur de Braise', 110, { type: 'boss', mob: 'ignir' }, 'Affrontez Ignir sur les flancs du volcan.', { after: 'q_lave', item: 'mythique' }),
];

// ---------------------------------------------------------------- formules
// statistiques d'un personnage d'après sa classe, sa race, son niveau et son équipement
function stats(ch, gearList) {
  const K = CLASSES[ch.cls], Ra = RACES[ch.race], s = {};
  for (const k of ['str', 'agi', 'int', 'vit', 'spi']) s[k] = K.base[k] + K.grow[k] * (ch.lvl - 1) + (Ra.stats[k] || 0);
  let wdmg = 3 + ch.lvl * 1.2, armor = 0;
  let set = 0; // un objet cassé (durabilité 0) ne donne plus aucun bonus
  for (const it of gearList) { if (!it || it.dur === 0) continue; if (it.set === 'diamant') set++; for (const [k, v] of Object.entries(it.stats || {})) if (k === 'dmg') wdmg = v; else if (k === 'armor') armor += v; else s[k] = (s[k] || 0) + v; }
  s.maxHp = Math.round(60 + s.vit * 11 + ch.lvl * 12);
  s.maxRes = K.res === 'mana' ? Math.round(80 + s.int * 6 + s.spi * 4) : 100;
  s.power = (K.phys ? s.str * 1.6 + s.agi * 0.4 : s.int * 1.8) + wdmg * 2;
  s.heal = s.spi * 1.4 + s.int * 0.8 + wdmg;
  s.def = Math.round(armor + s.vit * 0.8) * (1 + (Ra.def || 0) / 100);
  s.crit = 5 + s.agi * 0.12 + (K.crit || 0) + (Ra.crit || 0);
  s.speed = 6.2 * (1 + (Ra.speed || 0) / 100);
  s.regen = 0.5 + s.spi * 0.06; s.wdmg = wdmg;
  // panoplie de diamant : 3 pièces +10 % défense, 6 pièces +12 % puissance
  if (set >= 3) s.def *= 1.1; if (set >= 6) { s.power *= 1.12; s.heal *= 1.12; } s.set = set;
  return s;
}
const mobStats = (m, lv) => ({ maxHp: Math.round((40 + lv * 26 + lv * lv * 0.9) * (m.elite ? 3 : 1) * (m.boss ? 14 : 1) * m.size ** 0.4), dmg: Math.round((5 + lv * 3.1) * (m.elite ? 1.5 : 1) * (m.boss ? 1.7 : 1)), armor: Math.round(lv * 2.2) });
const mitigate = (dmg, def) => dmg * 100 / (100 + def);

module.exports = { RANKS, MAX_LEVEL, xpNeed, rankOf, ELEMENTS, elemMult, RACES, CLASSES, SECRET_CLASSES, MOBS, BOSSES, SPAWNS, DUNGEON_MOBS, RARITIES, SLOTS, WEAPONS, MATERIALS, ARMOR_NAMES, AFFIXES, LEGENDARY, CONSUMABLES, MOUNTS, NPCS, QUESTS, stats, mobStats, mitigate };
