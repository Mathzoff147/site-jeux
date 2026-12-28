# Graphismes à fournir (et comment se les procurer)

Aujourd'hui **tous les personnages, monstres, montures et armes sont des modèles provisoires** dessinés en code.
Le jeu le dit en jeu (badge « 🧩 Modèles 3D provisoires »). Le décor (relief, sols, arbres, herbe, villes) est fait en code et reste en place tant qu'un kit n'est pas fourni.

La liste exacte, fichier par fichier, est générée automatiquement : **`public/assets/PRODUCTION.md`** (234 fichiers, classés par priorité).
Ce document explique quoi faire, dans l'ordre où ça change le plus le rendu.

Règle : **uniquement des fichiers que tu as créés toi-même, ou sous licence qui autorise un jeu en ligne** (CC0 de préférence). Pas de modèles extraits d'un autre jeu.

---

## 1. Personnages joueurs (priorité 1 — c'est 80 % du style)

**Il faut : 12 modèles** = 6 races × homme/femme : humain, elfe, nain, orc, sylvain (oreilles de chat + queue), draconien (cornes).

**Comment :** [VRoid Studio](https://vroid.com/en/studio) — gratuit, Windows/Mac, style anime, réglage par curseurs.
1. Crée un personnage (visage, cheveux, yeux, tenue simple).
2. Pour les races : oreilles longues (elfe), oreilles de chat (sylvain), cornes (draconien) se font avec les accessoires / cheveux de VRoid. Nain = taille réduite, orc = peau verte + crocs.
3. **Export → VRM 1.0**, polygones réduits à ~20 000, textures 2048 max.
4. Nomme les fichiers : `humain_f.vrm`, `humain_m.vrm`, `elfe_f.vrm`… et envoie-les moi.

Je convertis et je branche (chargeur VRM). Les modèles VRoid que tu crées toi-même sont à toi.

## 2. Animations (priorité 1)

**Il faut :** idle, walk, run, sprint, jump, fall, land, attack_1, attack_2, attack_heavy, cast, dodge, block, hit, death, victory, defeat, interact.

**Comment :** [Mixamo](https://www.mixamo.com) — gratuit avec un compte Adobe.
1. Envoie un de tes personnages VRoid exporté en FBX (ou utilise le personnage « Y Bot » de Mixamo).
2. Pour chaque animation : chercher (ex. « Sword Idle », « Running », « Standing Melee Attack », « Spell Casting », « Dodge Roll », « Hit Reaction », « Dying », « Victory »), **Download → FBX, Without Skin, 30 fps**.
3. Envoie-moi les FBX en gardant le nom de l'animation voulue (`run.fbx`, `cast.fbx`…). Je les convertis en une bibliothèque unique.

## 3. Arbres, buissons, fougères, rochers, fleurs (priorité 1)

**Il faut :** 4–6 arbres feuillus, 2 sapins (dont 1 enneigé), 3 buissons, 2 fougères, 4 rochers, touffes d'herbe haute, fleurs. Puis par région : palmiers/cactus (désert), saules/roseaux (marais), arbres calcinés/obsidienne (volcan).

**Où (gratuit, CC0) :**
- [Quaternius](https://quaternius.com) — « Ultimate Stylized Nature », « Stylized Nature MegaKit » (format glTF/GLB).
- [Kenney](https://kenney.nl/assets) — « Nature Kit ».
- [Poly Haven](https://polyhaven.com/models) — rochers et plantes réalistes (CC0).

Télécharge le pack en **glTF / GLB** et envoie le dossier (ou mets-le dans `public/assets/environments/`).

## 4. Bâtiments du village et de la ville (priorité 2)

**Il faut :** maisons à colombages, toits, portail en bois, clôtures, puits, étals de marché, tonneaux, caisses, lanternes, murailles/tours de château.

**Où (CC0) :** [Quaternius](https://quaternius.com) « Medieval Village MegaKit », [KayKit](https://kaylousberg.itch.io) « Medieval Hexagon / Dungeon Remastered », [Kenney](https://kenney.nl/assets) « Castle Kit ».

## 5. Textures de sol et ciel (priorité 2)

**Il faut :** herbe, terre de chemin, pavés, roche, neige, sable, boue, cendre (« Diffuse » + « Normal », 2K, JPG). Un ciel HDRI de jour.
**Où :** [Poly Haven](https://polyhaven.com/textures) et [ambientCG](https://ambientcg.com) (CC0).

## 6. Monstres et boss (priorité 2)

**Il faut :** 23 monstres + 9 boss (liste et noms dans `PRODUCTION.md`) : lapin cornu, loup, sanglier, araignée, slime, golem, scorpion, momie, squelette, spectre, dragon de givre…
**Où :** [Quaternius](https://quaternius.com) « Ultimate Monsters », « Animated Animals » (déjà animés, CC0). Pour les boss uniques : commande à un artiste (Fiverr / ArtStation) ou génération par IA (Meshy, Tripo) **avec licence commerciale**, puis rigging dans Mixamo.

## 7. Armes et montures (priorité 3)

10 types d'armes (épée, marteau, hache, dagues, arc, bâton, faux, sceptre, bâton de nature, lance) + 10 armes légendaires ; montures cheval, loup, griffon.
**Où :** Quaternius « Ultimate RPG Pack / Fantasy Weapons », KayKit « Adventurers », Quaternius « Animated Animals » (cheval, loup).

## 8. Sons (optionnel)

[Kenney Audio](https://kenney.nl/assets?q=audio), [Freesound](https://freesound.org) (filtre CC0), musiques [OpenGameArt](https://opengameart.org) (filtre CC0/CC-BY).

---

## Comment me les donner

- **Le plus simple :** mets les fichiers dans le dépôt GitHub sous `public/assets/a-convertir/` (ou envoie un zip), en gardant le lien de la page d'où vient chaque pack.
- **Ou :** autorise dans les réglages réseau de la session les sites `quaternius.com`, `kenney.nl`, `polyhaven.com`, `dl.polyhaven.org`, `ambientcg.com` — je les télécharge moi-même.

Pour chaque pack, note la **licence** et l'**auteur** : je les inscris dans `public/assets/manifest.json` (un fichier sans licence est refusé par `node tools/assets.js check`).

## Ce que ça ne changera pas

Même avec tous ces fichiers, le rendu ne sera pas identique à un jeu PC fait par un studio : le jeu tourne dans un navigateur et aussi sur téléphone. On peut s'en approcher nettement (personnages anime, forêts touffues, lumière douce), pas le copier.
