# Architecture technique

## Audit du projet existant (avant Aethoria)
- Serveur Node 22 (`server.js`) : HTTP statique + WebSocket (`ws`), salons, chargement automatique de chaque `games/*.js`, envoi d'état par différences (delta), sauvegardes SQLite par joueur et par jeu, comptes, admin.
- Client (`public/app.js`) : charge dynamiquement `public/games/<id>.js` ; boîte à outils commune `public/lib/kit.js` ; touches personnalisables `public/lib/keybind.js`.
- Three.js r160 servi depuis `node_modules` sous `/vendor/three/`.
- Ancien MMO « Royaumes d'Éther » (`games/mmo*.js`, `public/games/mmo*.js`) : gardé tel quel.
- Points faibles relevés : pas de vrais modèles 3D (tout procédural), pas de liste d'assets → corrigé par le pipeline (`tools/assets.js`, `public/lib/assets.js`).

## Fichiers d'Aethoria
| Fichier | Rôle |
|---|---|
| `games/aethoria.js` | Serveur faisant autorité : mouvements, combat, IA des monstres, boss, butin, quêtes, donjons, sauvegarde |
| `games/aethoria/data.js` | Données : races, classes, compétences, monstres, boss, objets, quêtes, PNJ, montures |
| `public/games/aethoria/world.mjs` | **Partagé client/serveur** : relief, régions, routes, rivière, bâtiments, collisions, donjons |
| `public/games/aethoria.js` | Client : écran de personnages, interface, contrôles, prédiction du mouvement, événements |
| `public/games/aethoria/render.mjs` | Rendu : ciel, jour/nuit, ombres, brume, entités, effets de sorts, caméra |
| `public/games/aethoria/scenery.mjs` | Décor : terrain multi-textures, eau, lave, végétation instanciée, herbe, bâtiments, donjons |
| `public/games/aethoria/models.mjs` | Modèles provisoires (humanoïdes, créatures, montures, armes) et animation procédurale ; bascule sur GLB si présent |
| `public/games/aethoria/textures.mjs` | Textures dessinées en code (pierre, bois, tuiles, feuillage, visages) |
| `tests/aethoria.test.js` | Tests serveur |

## Performance
- Végétation : `InstancedMesh` par espèce et par morceau de 200 m, morceaux hors de vue masqués.
- Bâtiments fusionnés par matériau (quelques appels de dessin pour toute la ville).
- Herbe : grille fixe autour du joueur, replacée tous les 8 m.
- Trois niveaux de qualité (basse / moyenne / haute) : ombres, herbe, finesse du relief, distance de vue, bloom. Basse par défaut sur téléphone.
- Non mesuré sur vraie carte graphique (le serveur de test n'en a pas).
