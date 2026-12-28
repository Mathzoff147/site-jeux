# Aethoria — extension « gameplay, montures, magie, butin, minage, tests »

Tout est décidé par le serveur (`games/aethoria.js`). Le navigateur envoie seulement des intentions (« je saute », « je mine le gisement 12 », « j'achète l'article X ») ; il ne fixe jamais une position définitive, des dégâts, de l'or ou un butin.

## Touches (personnalisables avec ⌨️)
| Touche | Action |
|---|---|
| ZQSD / WASD, Maj | Se déplacer, courir ou galoper (consomme l'endurance) |
| Espace | Saut. Maintenir = saut chargé. En l'air = double saut (triple pour le moine). Monture volante : décoller, puis monter |
| Q (touche physique) | Descendre en vol |
| Z (touche physique) | Dash : 8 m, 5 s. Variantes achetables : éclair, spectral. Dash aérien : assassin et mage |
| F | Esquive |
| 1 … 0 | Barre d'action de 10 cases : compétences, sorts, potions, monture, torche, dash, invocations |
| G / N | Monter ou descendre / collection de montures |
| R, Y, U | Capacités de la monture |
| T | Torche |
| E ou clic | Parler, ramasser un sac de butin, miner (le minage se répète tant qu'on reste près du gisement) |
| P | Grimoire : glisser-déposer vers la barre ; clic droit sur une case pour la vider |
| O | Ordres aux invocations |
| K | Menu développeur (monde de test + compte développeur seulement) |

## Caméra
`public/games/aethoria/camera.mjs` : un ressort amorti critique suit un point lissé (sol + hauteur des yeux). Ce point ne dépend ni du squelette, ni des animations, ni du saut.
- La caméra s'arrête devant les murs.
- Les secousses sont désactivées par défaut. On peut les activer dans la carte (M) pour les explosions et les boss uniquement, jamais sur un coup reçu.
- La douceur de la caméra se règle aussi dans la carte (M).

Côté client, la position prédite n'est recalée sur celle du serveur qu'au-delà du retard normal du réseau. C'est ce qui supprimait les à-coups en marchant.

## Montures (`games/aethoria/data.js`, `MOUNTS`)
- **Cheval** : offert dès la création, et ajouté aux anciennes sauvegardes. 5 robes au choix.
- **Cerf** : écuries ou 8 lieux découverts.
- **Loup.**
- **Rhinocéros** : la charge brise les rochers.
- **Balai** : vol, réservé aux lanceurs de sorts.
- **Griffon.**
- **Wyverne** : boss Wyrm, quête.
- **Dragon** : boss Ignir (12 %), quête. Capacités : souffle, rugissement, piqué.

Le serveur vérifie la vitesse, l'accélération, l'endurance et l'altitude (0 à 90 m). En vol, seuls les bâtiments plus hauts que la monture bloquent. Sans endurance, la monture redescend.

**Modèles provisoires** (procéduraux, signalés dans le badge « Modèles 3D provisoires » et dans `public/assets/PRODUCTION.md`) : montures, invocations, gisements, sac, torche.

## Butin, minage, forge, boutique
- **Butin** : tables `LOOT` dans `games/aethoria/ext.js` (normal, élite, boss ; bonus donjon et groupe). Il tombe dans un sac personnel au sol, qui reste 2 minutes. Les matériaux peuvent être ramassés automatiquement (option dans le sac, I). Raretés : Commun → Peu commun → Rare → Épique → Légendaire → Mythique → Divin → Unique.
- **Minage** : 12 minerais et 272 gisements placés de façon identique pour tous (`rules.mjs`). Un gisement épuisé revient au bout de 3 à 5 minutes, et son état est partagé par tous les joueurs. 6 pioches, à forger.
- **Forgerons** (Brann, Garrick, Torvald) : améliorer de +1 à +10 avec aperçu (pierre d'amélioration : +15 %), fabriquer les sets fer, or et diamant, enchanter avec le minerai magique, réparer (chaque mort retire 10 % de durabilité), recycler.
- **Boutique** des marchands : catégories Équipement, Magie, Compétences, Consommables, Cosmétique.
  - Le prix est vérifié par le serveur.
  - Chaque achat porte un identifiant de transaction : un double clic ou un renvoi réseau n'achète qu'une fois.

## Magie et classes
- **8 écoles**, 33 sorts : feu, glace, foudre, terre, vent, lumière, ténèbres, invocation. On les apprend en achetant leur grimoire.
- **Projectiles réels** : ils volent à 45 m/s, s'arrêtent sur les murs et les bâtiments, et touchent à l'arrivée.
- **Murs de sort** : ils bloquent les monstres.
- **Nouvelles classes** : Invocateur, Moine (enchaînements, triple saut).
- **Nécromancien** : jusqu'à 8 invocations, qui suivent leur maître et attaquent sa cible.
- **Armes magiques** : baguettes, grimoires, orbes, sceptres et bâtons. Elles modifient la puissance des sorts, le coût en mana, la recharge et un bonus élémentaire.

## Monde de test et menu K
1. Créer un salon Aethoria avec l'option « monde de test ».
2. Le menu K ne s'ouvre que si le compte est administrateur (`ctx.isDev`). Le serveur vérifie ce droit à chaque commande et journalise chaque commande dans le journal admin (`dev:aethoria:<commande>`).
3. Dans le monde de test, les personnages sont des copies : rien n'est sauvegardé.

## Tests
- `tests/aethoria-ext.test.js` (16 tests) : caméra sans tremblement, cheval de départ, monture terrestre et collisions, vol, double saut, dash, butin, minage et réapparition, forge, torche, sorts et projectiles, pouvoirs de classe, invocations, boutique, menu K, synchronisation multijoueur.
- Lancer : `npm test`.
