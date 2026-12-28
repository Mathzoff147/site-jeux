# Pipeline des assets 3D

- Format : **GLB** (glTF binaire, autonome), mètres, +Y en haut, **+Z vers l'avant**, origine aux pieds.
- Dossiers : `public/assets/{characters,monsters,mounts,weapons,armor,environments,animations,effects,ui,audio}`.
- Noms : `characters/<race>_<f|m>.glb`, `characters/npc_<id>.glb`, `monsters/<id>.glb`, `mounts/<id>.glb`, `weapons/<type>.glb`, `environments/<region>.glb`.
- Animations humanoïdes (squelette commun) : idle, walk, run, sprint, jump, fall, land, attack_1, attack_2, attack_heavy, cast, dodge, block, hit, death, victory, defeat, interact. Monstres : idle, walk, attack_1, hit, death.
- Budgets : personnage 25 000 triangles / 4 Mo / textures 2048 ; monstre 15 000 ; boss 40 000 ; arme 3 000 ; kit de décor 150 000 / 20 Mo. Compression Draco ou Meshopt acceptée.
- `node tools/assets.js check` : lit chaque GLB (sans dépendance), vérifie budgets, squelette, animations, références externes, **licence obligatoire**, puis écrit `public/assets/manifest.json` et la liste `public/assets/PRODUCTION.md`.
- Le jeu ne charge qu'un asset validé ; sinon il affiche le modèle provisoire **et le signale** (badge en jeu, console). Un asset n'est « définitif » qu'avec `approved: true` mis par un humain.
- Blender : Fichier → Exporter → glTF 2.0 (.glb), cocher « Appliquer les modificateurs », « Animations », « Compression ». VRoid : export VRM → conversion faite de mon côté.
- Encore à brancher quand les fichiers arriveront : armes GLB en main, chargeur VRM, kits de décor par région.
