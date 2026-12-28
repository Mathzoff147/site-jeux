# 🎮 Salle de Jeux — 18 jeux multijoueur dans le navigateur (dont un MMORPG)

## Lancer
```bash
npm install
npm start
```
Puis ouvrir http://localhost:3000 (le port se change avec la variable `PORT`).
Pour mettre en ligne : tout hébergeur Node.js acceptant les WebSocket (Render, Railway, Fly.io, VPS…).

## Plateforme joueurs
- **Comptes** (pseudo + mot de passe chiffré) ou jeu en invité. Données dans `data/salle.db` (SQLite intégré à Node ≥ 22.13).
- **Profil** : avatar personnalisable, description, statistiques par jeu, historique, records, succès, jeux favoris.
- **Progression** : niveaux et XP, 34 succès, 3 défis quotidiens, récompense journalière avec série, records sauvegardés automatiquement.
- **Social** : amis, messages privés, clans (discussion de clan), invitations en partie, salon vocal (WebRTC) dans chaque salon.
- **Économie** : pièces, boutique (couleurs du personnage en jeu, cadres, avatars, titres, couleur du pseudo).
- **Compétition** : parties classées (cote Elo, rangs Bronze → Maître), saisons mensuelles avec récompenses, tournois quotidiens et hebdomadaires.
- **Passe de saison** (`#/passe`) : 30 paliers par mois, l'XP de passe vient de chaque partie terminée ; pièces et objets exclusifs.
- **Jouer maintenant** : rejoint la partie publique la plus remplie, sinon lance un jeu au hasard.
- **Application installable** (PWA : `public/manifest.json`, `public/sw.js`) et **notifications du navigateur** (invitations, amis en ligne, messages).
- **Profils** : vitrine de 3 succès, graphique des parties par jeu, comparaison avec un autre joueur. Bouton « Rejoindre » sur la partie d'un ami.
- **Éditeur de cartes** (`#/editeur`) pour l'Arène Néon : chaque carte enregistrée reçoit un code à saisir dans le salon (« Carte perso »).
- **Pages** : Accueil, Jeux, Nouveautés, Classement, Tournois, Passe, Boutique, Amis, Profil, Actualités, Aide, Éditeur.

⚠️ Hébergement : le fichier `data/salle.db` doit survivre aux redémarrages. Deux solutions :
- **Gratuit — sauvegarde GitHub** : créez un dépôt GitHub **privé** séparé (ex. `salle-de-jeux-sauvegarde`), un jeton GitHub « fine-grained » limité à ce dépôt avec la permission *Contents : Read and write*, puis définissez `BACKUP_GITHUB_REPO=votrepseudo/salle-de-jeux-sauvegarde` et `BACKUP_GITHUB_TOKEN=le_jeton`. La base est restaurée au démarrage, sauvegardée chaque minute et juste avant l'arrêt.
- **Payant — disque persistant** (Render Starter + Disk) : montez le disque sur `/var/data` et définissez `DATA_DIR=/var/data`.

## Administration
Créez votre compte sur le site, puis dans un terminal (dans le dossier du projet) :
```bash
npm run admin -- MonPseudo
```
Rechargez la page : le lien **🛡️ Admin** apparaît. Autres rôles : `npm run admin -- Pseudo mod` (modérateur) ou `user`.
Variante au démarrage : `ADMINS="Pseudo1,Pseudo2" npm start`.

- **Modérateur** : bannir (temporaire ou définitif), mettre en sourdine, fermer un salon, exclure un joueur, lire les messages d'aide.
- **Administrateur** : tout cela, plus modifier un compte (pseudo, pièces, XP, cote), donner des pièces/objets, changer les rôles, réinitialiser un mot de passe ou des statistiques, supprimer un compte ou un clan, activer/désactiver un jeu, publier une annonce et des actualités. Toutes les actions sont notées dans le journal.

## Les jeux
| Jeu | Genre | Joueurs | Fichiers |
|---|---|---|---|
| **Aethoria** | MMORPG 3D monde ouvert : 6 races, 10 classes, niveaux 1–200, rangs F→DIVIN, boss, donjons, montures — doc : `docs/aethoria/` | 1–50 | `aethoria.js`, `aethoria/` |
| Couleurs Express | cartes (UNO-like), bots, règle 7-0, interception, cartes Bombe/Tornade/Cadeau/Bouclier, tournoi à élimination | 1–10 | `cards.js` |
| Empire Immobilier | plateau, 3 plateaux (classique/espace/médiéval), bots, événements, cartes Chance personnalisées | 1–8 | `empire.js` |
| Imposteur | déduction, 16 thèmes, mode mixte avec Mister White, mots personnalisés | 3–12 | `impostor.js` |
| Échecs | règles complètes, IA 4 niveaux, 5 variantes, puzzles, puzzle du jour, Elo échecs, analyse des erreurs | 1–2 (+ spectateurs) | `chess.js` |
| Fall Race | course d'obstacles éliminatoire, 11 obstacles, manches survie, costumes (+ bots) | 1–16 | `fallrace.js` |
| Mini Battle Royale | survie, 8 armes, largages, île géante (+ bots) | 1–16 | `royale.js` |
| Tactical Strike | FPS 3D 5 contre 5, agents, économie d'achat, 2 cartes (+ bots) | 1–10 | `tactical.js` |
| Draw & Guess | dessin et devinettes, 470 mots + mots perso, mode Téléphone arabe | 2–12 | `draw.js` |
| Fantasy Quest | mini-MMORPG, 8 régions, donjon, métiers, artisanat, ensembles, familiers, maison, hôtel des ventes, raid | 1–12 | `quest.js` |
| Zombie Survival | coopération, campagne, survie, horde, défense de base, défi de la semaine, boss à 3 phases | 1–8 | `zombie.js` |
| Poker Hold'em | Texas Hold'em, bots, probabilité de gagner, Sit & Go | 1–9 | `poker.js` |
| Blackjack | casino, paris annexes, comptage Hi-Lo, conseils | 1–7 | `blackjack.js` |
| Tower Defense | coopération, 7 cartes, 11 tours, 4 boss | 1–6 | `towers.js` |
| Arène Néon | FPS 3D, 7 modes dont Infection, 3 cartes + cartes perso, skins d'armes (+ bots) | 1–16 |  `arena.js` |
| Loup-Garou | rôles cachés, 9 rôles, narrateur vocal, nuit/jour (+ bots) | 1–16 | `loupgarou.js` |

Chaque jeu = `games/<id>.js` (règles, serveur) + `public/games/<id>.js` (affichage, navigateur).
Avant de lancer, l'hôte règle les **paramètres** de la partie dans le salon (déclarés dans `settings` de chaque jeu : `select`, `number`, `toggle` ou `text`).
Les jeux peuvent sauvegarder une progression par joueur (`ctx.load` / `ctx.save` / `persist`) et partager des données entre toutes les parties (`ctx.shared` / `ctx.saveShared` : hôtel des ventes, défi de la semaine, puzzle du jour, cartes perso).

## Structure
- `server.js` : site, salons, paramètres, WebSocket, comptes, relais vocal.
- `server/platform.js` : base de données et règles de la plateforme ; `server/content.js` : boutique, succès, défis, tournois, actualités.
- Chaque jeu peut exposer `results(state)` (fin de partie) et `records(state)` pour enregistrer la progression.
- `games/lib/` : outils serveur partagés (`util.js`, `words.js`, moteur FPS `fps.js`).
- `public/lib/` : outils navigateur partagés (`kit.js` : interface, sons, 2D temps réel ; `fps.js` : moteur 3D).
- `public/index.html`, `app.js`, `pages.js`, `voice.js`, `style.css`, `platform.css` : site, pages, salon d'attente, vocal.

## Réseau (optimisations)

- **Fréquence** : la simulation tourne à la vitesse de chaque jeu (jusqu’à 30 fois/s), mais l’état part **au plus 20 fois par seconde** (`SEND_MAX` dans `server.js`). Les clients des jeux d’action interpolent les positions (`Interp` dans `public/lib/kit.js`).
- **Deltas** : le serveur garde le dernier état envoyé à chaque joueur et n’envoie que **ce qui a changé** (`server/delta.js`, appliqué côté client par `public/lib/delta.js`). Si rien n’a changé (jeux au tour par tour entre deux coups), **rien n’est envoyé**.
- **Par partie** : chaque état et chaque événement ne vont qu’aux joueurs du salon concerné.
- **Compression** : `perMessageDeflate` est activé (les messages de moins de 256 octets partent tels quels).
- **Inactivité** : un onglet caché ne reçoit plus l’état des parties (tout est renvoyé à son retour) ; les connexions mortes sont coupées par un ping toutes les 30 s, et un onglet caché depuis 20 min sans action est déconnecté (il se reconnecte tout seul en revenant).

Résultat mesuré : de 25 à 90 fois moins de données envoyées par joueur selon le jeu.

---

# 🗡️ Royaumes d’Éther — le MMORPG

Un monde ouvert en ligne joué directement dans la Salle de Jeux : 5 races, 6 classes (tank, dégâts, soin), 9 zones, 4 donjons instanciés (1 à 5 joueurs) avec boss à phases, quêtes principales / secondaires / journalières, marchands, groupes, guildes, amis, chat et échanges.

## Pile technique

| Élément | Choix |
|---|---|
| Serveur | Node.js 22 + `ws` (le même serveur que la Salle de Jeux) |
| Autorité | **Le serveur décide de tout** (déplacement, dégâts, butin, quêtes). Le client n’envoie que des intentions : « je vais à gauche », « je lance tel pouvoir ». |
| Client | Canvas 2D, JavaScript sans framework (`public/games/mmo.js`) |
| Données du jeu | Fichiers JSON dans `/content`, vérifiés au démarrage (`games/mmo/schema.js`) |
| Sauvegardes | SQLite (table `game_saves`), migrations numérotées dans `games/mmo/migrations.js` |
| Tests | `node --test` (`tests/mmo.test.js`) |

Organisation du code :

```
content/              tout le contenu du jeu (races, classes, pouvoirs, monstres, boss, donjons, quêtes, objets, zones, PNJ)
games/mmo.js          serveur du jeu : monde, IA des monstres, combat, donjons, quêtes, social, admin
games/mmo/rules.js    formules pures (dégâts, armure, critique, XP, inventaire, quêtes) : testées
games/mmo/schema.js   schéma de chaque type de contenu + messages d’erreur en français
games/mmo/content.js  chargement de /content, vérification des références croisées
games/mmo/migrations.js  mise à niveau des anciennes sauvegardes
public/games/mmo.js   client : rendu, interface, touches
tests/mmo.test.js     tests
```

## Lancer en local

```bash
npm install
```

```bash
npm start
```

Ouvrez http://localhost:3000, créez un compte, puis **Jeux → Royaumes d’Éther → Créer**. Pour jouer à plusieurs en local, ouvrez un deuxième navigateur (ou une fenêtre privée) et rejoignez le salon avec son code.

Lancer les tests :

```bash
npm test
```

## Mettre en ligne sur votre propre nom de domaine

Sur Render (ce que vous utilisez déjà) :

1. Le service web tourne avec `npm start`. Gardez les variables d’environnement `ADMINS`, `BACKUP_GITHUB_REPO` et `BACKUP_GITHUB_TOKEN` **uniquement dans Render** (jamais dans le code).
2. Render → votre service → **Settings → Custom Domains → Add Custom Domain**, entrez par exemple `jeux.mondomaine.fr`.
3. Chez votre registraire (OVH, Gandi, Cloudflare…), ajoutez l’enregistrement que Render affiche :
   - sous-domaine (`jeux.mondomaine.fr`) : un **CNAME** vers `votre-service.onrender.com` ;
   - domaine nu (`mondomaine.fr`) : un enregistrement **A** vers l’IP indiquée par Render (ou ALIAS/ANAME si votre registraire le propose).
4. Attendez la propagation DNS (de quelques minutes à quelques heures). Render crée le certificat HTTPS tout seul, les WebSockets passent en `wss://` automatiquement.

Sur un serveur à vous (VPS Ubuntu/Debian, par exemple Infomaniak) : copiez `deploy/install-vps.sh` sur le serveur et lancez `sudo bash install-vps.sh`. Il installe Node 22, le site, Caddy (HTTPS automatique), le pare-feu et le démarrage automatique. Ensuite, `sudo maj-site` met le site à jour depuis GitHub. La base reste sur le disque du VPS ; la sauvegarde GitHub (facultative) est envoyée toutes les heures.

## Ajouter du contenu (sans toucher au code)

Tout se trouve dans `/content`. Chaque dossier contient un ou plusieurs fichiers `.json`, et chaque fichier contient un objet ou une liste d’objets. Au démarrage, le serveur vérifie tout : une faute de frappe, un champ manquant ou un identifiant qui n’existe pas est signalé avec le nom du fichier et le champ, par exemple :

```
/content/races/elfe.json (« elfe ») : champ obligatoire manquant : « stats »
/content/races/elfe.json (« elfe ») : champ inconnu « statz » (faute de frappe ?)
/content/classes/necro.json (« necro ») : « skills[0].skill » cite « drain_de_vie », qui n’existe pas dans /content/skills
```

Les erreurs s’affichent dans la console du serveur **et** en haut de l’écran de choix du personnage. L’élément fautif est ignoré, le reste du jeu fonctionne.

### Ajouter une nouvelle classe en 5 minutes

1. **Copiez une classe proche** : `content/classes/mage.json` → `content/classes/necro.json`.
2. **Modifiez l’en-tête** : `id` (unique, sans espace), `name`, `description`, `color`, `role` (`tank`, `dps` ou `healer`), `resource` (`mana`, `energy` ou `rage`), `primary` (la caractéristique principale), `attack` (`melee` ou `ranged`) et `weaponType` (`epee`, `baton`, `arc` ou `dagues`).
3. **Créez ses pouvoirs** dans `content/skills/necro.json` :

   ```json
   [
     { "id": "drain_de_vie", "name": "Drain de vie", "icon": "🩸", "cost": 10, "cooldown": 0, "range": 360,
       "target": "enemy", "kind": "damage", "school": "magic", "base": 12, "ratio": 1,
       "description": "Draine la vie de la cible.", "projectile": true }
   ]
   ```

   - `target` : `enemy`, `self`, `ally`, `allies`, `area` (autour de soi) ou `point` (à l’endroit visé) ;
   - `kind` : `damage`, `heal` ou `buff` ;
   - options : `radius`, `effects` (`dot`, `hot`, `slow`, `stun`, `shield`, `buff`, `drain`), `dash`, `execute`, `alwaysCrit`, `gain`.
4. **Reliez les pouvoirs à la classe** dans `skills` avec le niveau de déblocage : `{ "skill": "drain_de_vie", "level": 1 }`.
5. **Ajustez les talents** (`talents` : 3 arbres de nœuds `{ id, name, description, max, per }`, où `per` donne le bonus par point, par exemple `{ "dmgPct": 3 }`).
6. Redémarrez le serveur (`npm start`) et lancez `npm test` : le test « le contenu de /content se charge sans erreur » doit passer. La classe apparaît dans l’écran de création.

Pour que des objets lui soient réservés, ajoutez son `id` dans le champ `classes` des objets voulus (`content/items/*.json`).

### Le reste du contenu

Le principe est le même pour chaque dossier. Le plus simple est de copier un élément existant :

| Dossier | Contenu | Champs importants |
|---|---|---|
| `races` | races jouables | `stats` (bonus), `ability` (capacité spéciale, avec `mods`) |
| `mobs` | monstres | `level`, `hp`, `dmg`, `armor`, `behavior` (`aggressive`, `passive`, `cowardly`), `xp`, `gold` [min, max], `loot` |
| `bosses` | boss | `phases` (`at` = % de vie, `attacks`, `say`), `attacks` (`circle`, `line`, `nova`, `summon`) |
| `dungeons` | donjons instanciés | `entrance` (zone, x, y), `maxPlayers`, `boss`, `bossPos`, `packs` (groupes de monstres) |
| `quests` | quêtes | `type` (`main`, `side`, `daily`), `giver`, `turnIn`, `objectives` (`kill`, `collect`, `deliver`, `explore`, `talk`, `dungeon`), `rewards` |
| `items` | objets | `type`, `slot`, `rarity` (`common` → `legendary`), `stats`, `price`, `stack` |
| `zones` | zones du monde | `rect`, `level`, `theme`, `safe`, `spawns` (quels monstres et combien), `nodes` (ressources à récolter) |
| `npcs` | PNJ | `zone`, `x`, `y`, `role` (`quest` ou `merchant`), `greeting`, `shop` (objets vendus) |

### Faire évoluer les sauvegardes

Si une mise à jour change la forme des personnages sauvegardés, ajoutez une étape en fin de liste dans `games/mmo/migrations.js` :

```js
{ v: 4, up: s => { for (const c of s.chars) c.monture ||= null; } },
```

Les anciennes sauvegardes passent par chaque étape au chargement, une seule fois.

## Commandes du jeu

| Action | Touche par défaut (position physique) |
|---|---|
| Se déplacer | ZQSD en AZERTY, WASD en QWERTY (flèches aussi) |
| Pouvoirs | 1 à 8 (& é " ' ( - è _ en AZERTY) |
| Cible suivante | Tab, ou clic sur un monstre |
| Parler / récolter / entrer | F |
| Sac et personnage, quêtes, carte, talents, social | I, L, M, N, O |

Toutes les touches se changent dans ⚙️ **Options** : les conflits sont signalés, un bouton remet les touches par défaut, et le réglage est enregistré sur votre compte. Sur téléphone : joystick à gauche, pouvoirs à droite, toucher un monstre pour le cibler.

## Administration

Dans le panneau admin (compte listé dans `ADMINS`), section **Bonus de jeu** → Royaumes d’Éther :
- **Donner** : or, niveaux, changement de classe ou de race, tous les pouvoirs, n’importe quel objet, équipement légendaire complet, potions, invulnérabilité, soin, points de talent ;
- **Retirer** : or, niveaux, vider le sac, retirer l’équipement, effacer les quêtes ou les talents, retirer l’invulnérabilité, tuer le personnage.

Ça marche que le joueur soit connecté (effet immédiat) ou non (sa sauvegarde est modifiée).
