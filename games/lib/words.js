// Listes de mots français partagées (Imposteur, Draw & Guess)
const CATS = {
  animaux: 'chat chien lion tigre éléphant girafe zèbre singe ours loup renard lapin souris cheval vache cochon mouton poule canard pingouin dauphin requin baleine poisson pieuvre crabe tortue serpent crocodile grenouille papillon abeille fourmi araignée escargot hibou aigle perroquet chameau kangourou koala panda hérisson écureuil castor flamant chauve-souris licorne dragon'.split(' '),
  nourriture: 'pizza burger frite pâtes sushi croissant baguette fromage pomme banane fraise cerise ananas pastèque citron orange carotte tomate brocoli champignon oignon gâteau crêpe glace chocolat bonbon biscuit sandwich soupe salade œuf poulet saucisse popcorn donut tarte café thé lait yaourt miel raisin'.split(' '),
  objets: 'chaise table lampe téléphone ordinateur clavier télévision horloge montre lunettes parapluie ciseaux crayon livre sac valise clé bouteille verre tasse fourchette couteau cuillère marteau tournevis échelle bougie miroir oreiller lit canapé guitare piano tambour ballon vélo trottinette voiture avion bateau fusée robot appareil-photo casque bague couronne'.split(' '),
  lieux: 'plage montagne forêt désert île volcan château école hôpital bibliothèque musée cinéma restaurant boulangerie piscine stade aéroport gare port ferme zoo cirque prison église pyramide phare grotte jungle cascade parc supermarché'.split(' '),
  metiers: 'pompier policier médecin infirmier boulanger cuisinier pilote astronaute professeur facteur coiffeur dentiste vétérinaire jardinier plombier électricien peintre chanteur danseur magicien pirate chevalier sorcier clown détective juge agriculteur pêcheur photographe'.split(' '),
  actions: 'dormir courir nager sauter danser chanter manger cuisiner lire écrire dessiner peindre conduire voler pleurer rire crier pêcher skier surfer grimper jongler bâiller éternuer applaudir'.split(' '),
  sport: 'football basket tennis rugby golf boxe judo karaté ski surf escalade natation plongée cyclisme marathon handball volley baseball hockey patinage équitation escrime bowling billard fléchettes trampoline gymnastique haltère arbitre médaille trophée podium sifflet raquette but'.split(' '),
  transports: 'voiture camion bus train métro tramway avion hélicoptère fusée bateau voilier sous-marin moto scooter vélo trottinette tracteur ambulance taxi montgolfière téléphérique kayak skateboard roller dirigeable péniche jet-ski parachute locomotive limousine'.split(' '),
  maison: 'cuisine salon chambre salle-de-bain grenier cave garage jardin balcon escalier fenêtre porte toit cheminée baignoire douche lavabo frigo four micro-ondes aspirateur balai poubelle rideau tapis étagère armoire radiateur sonnette boîte-aux-lettres'.split(' '),
  vetements: 'chapeau casquette bonnet écharpe gants manteau veste pull t-shirt chemise robe jupe pantalon short jean chaussette chaussure botte basket sandale pyjama cravate ceinture sac-à-dos lunettes-de-soleil maillot-de-bain cape couronne masque tablier'.split(' '),
  fantastique: 'dragon licorne sirène fantôme vampire loup-garou zombie momie sorcière fée elfe nain géant troll ogre gobelin phénix griffon centaure cyclope génie lutin squelette chevalier princesse château-hanté baguette-magique potion grimoire chaudron'.split(' '),
  espace: 'planète étoile-filante comète astéroïde galaxie satellite fusée astronaute extraterrestre ovni télescope lune soleil mars saturne trou-noir météorite combinaison-spatiale station-spatiale constellation éclipse cratère robot navette'.split(' '),
  musique: 'guitare piano violon batterie trompette flûte saxophone harpe accordéon micro concert chanteur orchestre chef-d-orchestre partition casque enceinte disque radio karaoké djembé xylophone tambourin harmonica violoncelle'.split(' '),
  corps: 'tête cheveux œil nez bouche dent langue oreille cou épaule bras coude main doigt pouce ongle ventre dos genou pied orteil cœur cerveau squelette moustache barbe sourcil'.split(' '),
  fetes: 'anniversaire noël pâques halloween mariage carnaval feu-d-artifice cadeau ballon gâteau bougie guirlande sapin père-noël lutin citrouille déguisement confettis piñata invitation fête-foraine manège barbe-à-papa'.split(' '),
  nature: 'soleil lune étoile nuage pluie neige arc-en-ciel éclair tornade arbre fleur rose cactus feuille herbe rivière océan vague sable caillou'.split(' '),
  mer: 'phare coquillage étoile-de-mer méduse corail algue ancre bouée île sous-marin pirate trésor épave mouette crevette homard palmier vague surfeur maillot-de-bain parasol château-de-sable filet port voilier'.split(' '),
  ecole: 'cartable cahier trousse gomme règle compas tableau craie professeur récréation cantine bus-scolaire dictée calculatrice globe dictionnaire bureau stylo agrafeuse diplôme examen cloche'.split(' '),
  jeux: 'échecs dames cartes dés puzzle domino marelle cache-cache toupie yoyo cerf-volant console manette ballon trampoline toboggan balançoire bille poupée robot peluche lego'.split(' '),
  meteo: 'orage arc-en-ciel brouillard grêle tempête canicule verglas flocon thermomètre girouette parapluie bonhomme-de-neige ouragan rosée éclaircie bourrasque'.split(' '),
  ville: 'immeuble gratte-ciel feu-rouge passage-piéton trottoir parking pont fontaine statue parc banc lampadaire boîte-aux-lettres kiosque marché mairie église taxi embouteillage graffiti'.split(' '),
  techno: 'ordinateur souris clavier écran imprimante tablette smartphone robot drone casque-vr satellite antenne batterie câble wifi console clé-usb appareil-photo enceinte manette'.split(' '),
  cuisine: 'casserole poêle fouet louche spatule râpe passoire rouleau-à-pâtisserie four mixeur grille-pain bouilloire tablier toque recette sel poivre beurre farine sucre œuf'.split(' '),
  cinema: 'caméra clap popcorn ticket écran projecteur acteur réalisateur cascadeur tapis-rouge oscar dessin-animé super-héros pirate cowboy chevalier princesse détective extraterrestre dinosaure'.split(' '),
};
// Paires proches pour le mode « mot voisin » de l'Imposteur
const PAIRS = [
  ['chat', 'chien'], ['lion', 'tigre'], ['loup', 'renard'], ['dauphin', 'requin'], ['abeille', 'guêpe'], ['cheval', 'âne'], ['grenouille', 'crapaud'], ['hibou', 'aigle'], ['poule', 'canard'], ['vache', 'chèvre'],
  ['pizza', 'tarte'], ['burger', 'sandwich'], ['croissant', 'brioche'], ['fraise', 'framboise'], ['citron', 'orange'], ['café', 'thé'], ['glace', 'sorbet'], ['crêpe', 'gaufre'], ['pâtes', 'riz'], ['beurre', 'confiture'],
  ['plage', 'piscine'], ['montagne', 'colline'], ['forêt', 'jungle'], ['château', 'palais'], ['école', 'université'], ['cinéma', 'théâtre'], ['hôpital', 'pharmacie'], ['gare', 'aéroport'], ['zoo', 'ferme'], ['île', 'désert'],
  ['guitare', 'violon'], ['piano', 'orgue'], ['vélo', 'trottinette'], ['voiture', 'camion'], ['avion', 'hélicoptère'], ['bateau', 'sous-marin'], ['téléphone', 'tablette'], ['chaise', 'tabouret'], ['lampe', 'bougie'], ['montre', 'horloge'],
  ['pompier', 'policier'], ['médecin', 'infirmier'], ['boulanger', 'pâtissier'], ['pirate', 'corsaire'], ['magicien', 'sorcier'], ['chanteur', 'rappeur'], ['astronaute', 'pilote'], ['professeur', 'directeur'], ['détective', 'espion'], ['clown', 'mime'],
  ['football', 'rugby'], ['tennis', 'badminton'], ['ski', 'snowboard'], ['natation', 'plongée'], ['Noël', 'Pâques'], ['été', 'printemps'], ['soleil', 'lune'], ['pluie', 'neige'], ['océan', 'lac'], ['rose', 'tulipe'],
  ['dragon', 'dinosaure'], ['vampire', 'loup-garou'], ['fée', 'elfe'], ['sorcière', 'magicien'], ['fantôme', 'zombie'], ['licorne', 'pégase'], ['sirène', 'dauphin'], ['géant', 'ogre'],
  ['fusée', 'avion'], ['astronaute', 'plongeur'], ['planète', 'étoile'], ['comète', 'météorite'], ['extraterrestre', 'robot'], ['télescope', 'jumelles'],
  ['guitare', 'ukulélé'], ['trompette', 'saxophone'], ['batterie', 'tambour'], ['micro', 'haut-parleur'], ['concert', 'festival'], ['flûte', 'clarinette'],
  ['chapeau', 'casquette'], ['manteau', 'veste'], ['pull', 'sweat'], ['jupe', 'robe'], ['botte', 'basket'], ['écharpe', 'cravate'], ['gants', 'moufles'],
  ['basket', 'handball'], ['boxe', 'judo'], ['golf', 'mini-golf'], ['surf', 'skateboard'], ['escalade', 'randonnée'], ['marathon', 'sprint'], ['hockey', 'patinage'],
  ['métro', 'tramway'], ['moto', 'scooter'], ['taxi', 'bus'], ['voilier', 'kayak'], ['tracteur', 'bulldozer'], ['montgolfière', 'parachute'],
  ['cuisine', 'salle-à-manger'], ['grenier', 'cave'], ['douche', 'baignoire'], ['frigo', 'congélateur'], ['canapé', 'fauteuil'], ['rideau', 'store'],
  ['noël', 'nouvel-an'], ['halloween', 'carnaval'], ['mariage', 'anniversaire'], ['cadeau', 'surprise'], ['feu-d-artifice', 'pétard'],
  ['sushi', 'maki'], ['donut', 'beignet'], ['popcorn', 'chips'], ['soupe', 'potage'], ['crocodile', 'alligator'], ['papillon', 'libellule'], ['pingouin', 'manchot'],
  ['Paris', 'Londres'], ['Tour Eiffel', 'Statue de la Liberté'], ['pyramide', 'sphinx'], ['volcan', 'geyser'], ['cascade', 'fontaine'], ['phare', 'tour'],
  ['phare', 'tour'], ['méduse', 'pieuvre'], ['ancre', 'bouée'], ['coquillage', 'caillou'], ['pirate', 'corsaire'], ['mouette', 'pigeon'], ['crevette', 'homard'], ['parasol', 'parapluie'],
  ['cahier', 'carnet'], ['gomme', 'crayon'], ['règle', 'équerre'], ['tableau', 'écran'], ['dictée', 'examen'], ['cantine', 'restaurant'], ['récréation', 'pause'], ['stylo', 'feutre'],
  ['échecs', 'dames'], ['dés', 'cartes'], ['toupie', 'yoyo'], ['puzzle', 'lego'], ['toboggan', 'balançoire'], ['poupée', 'peluche'], ['cerf-volant', 'ballon'], ['marelle', 'corde à sauter'],
  ['orage', 'tempête'], ['brouillard', 'nuage'], ['grêle', 'neige'], ['canicule', 'sécheresse'], ['verglas', 'glace'], ['flocon', 'goutte'], ['ouragan', 'tornade'], ['rosée', 'pluie'],
  ['immeuble', 'gratte-ciel'], ['fontaine', 'puits'], ['statue', 'sculpture'], ['banc', 'chaise'], ['lampadaire', 'lanterne'], ['marché', 'supermarché'], ['taxi', 'bus'], ['pont', 'tunnel'],
  ['tablette', 'smartphone'], ['drone', 'hélicoptère'], ['imprimante', 'photocopieuse'], ['batterie', 'chargeur'], ['clé USB', 'disque dur'], ['wifi', 'bluetooth'], ['enceinte', 'casque'], ['souris', 'manette'],
  ['casserole', 'poêle'], ['fouet', 'mixeur'], ['louche', 'cuillère'], ['four', 'micro-ondes'], ['sel', 'poivre'], ['beurre', 'huile'], ['farine', 'sucre'], ['bouilloire', 'cafetière'],
  ['caméra', 'appareil photo'], ['acteur', 'chanteur'], ['cowboy', 'shérif'], ['chevalier', 'samouraï'], ['princesse', 'reine'], ['détective', 'policier'], ['dinosaure', 'dragon'], ['popcorn', 'bonbon'],
];
const LABELS = { mix: 'Tout', animaux: 'Animaux', nourriture: 'Nourriture', objets: 'Objets', lieux: 'Lieux', metiers: 'Métiers', actions: 'Actions', sport: 'Sport', transports: 'Transports', maison: 'Maison', vetements: 'Vêtements', fantastique: 'Fantastique', espace: 'Espace', musique: 'Musique', corps: 'Corps humain', fetes: 'Fêtes', nature: 'Nature', mer: 'Mer et plage', ecole: 'École', jeux: 'Jeux et jouets', meteo: 'Météo', ville: 'Ville', techno: 'Technologie', cuisine: 'Cuisine', cinema: 'Cinéma', };
for (const k in CATS) CATS[k] = CATS[k].map(w => w.replace(/-/g, ' ').replace(/ d /g, ' d’'));
const ALL = [...new Set(Object.values(CATS).flat())];
const norm = w => String(w).toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]/g, '');
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
module.exports = { CATS, PAIRS, ALL, LABELS, norm, lev };
