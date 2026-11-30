# 🎮 Salle de Jeux — 14 jeux multijoueur dans le navigateur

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
- **Pages** : Accueil, Jeux, Nouveautés, Classement, Tournois, Boutique, Amis, Profil, Actualités, Aide.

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
| Couleurs Express | cartes (UNO-like), bots, règle 7-0, interception, cartes Bombe/Tornade | 1–10 | `cards.js` |
| Empire Immobilier | plateau, 3 plateaux (classique/espace/médiéval), bots, événements | 1–8 | `empire.js` |
| Imposteur | déduction, 16 thèmes, mode mixte avec Mister White | 3–12 | `impostor.js` |
| Échecs | règles complètes, IA 4 niveaux, 5 variantes, indices | 1–2 (+ spectateurs) | `chess.js` |
| Fall Race | course d'obstacles éliminatoire, 11 obstacles (+ bots) | 1–16 | `fallrace.js` |
| Mini Battle Royale | survie, 8 armes, largages, île géante (+ bots) | 1–16 | `royale.js` |
| Tactical Strike | FPS 3D 5 contre 5, agents, 2 cartes (+ bots) | 1–10 | `tactical.js` |
| Draw & Guess | dessin (formes, remplissage) et devinettes, 470 mots | 2–12 | `draw.js` |
| Fantasy Quest | mini-MMORPG, 8 régions, 3 boss, 11 quêtes | 1–12 | `quest.js` |
| Zombie Survival | coopération, campagne 6 chapitres, 18 armes, 6 boss | 1–8 | `zombie.js` |
| Poker Hold'em | Texas Hold'em, bots, probabilité de gagner | 1–9 | `poker.js` |
| Blackjack | casino, paris annexes, comptage Hi-Lo, conseils | 1–7 | `blackjack.js` |
| Tower Defense | coopération, 7 cartes, 11 tours, 4 boss | 1–6 | `towers.js` |
| Arène Néon | FPS 3D match à mort, 3 cartes, 5 armes, bonus (+ bots) | 1–16 | `arena.js` |

Chaque jeu = `games/<id>.js` (règles, serveur) + `public/games/<id>.js` (affichage, navigateur).
Avant de lancer, l'hôte règle les **paramètres** de la partie dans le salon (déclarés dans `settings` de chaque jeu).

## Structure
- `server.js` : site, salons, paramètres, WebSocket, comptes, relais vocal.
- `server/platform.js` : base de données et règles de la plateforme ; `server/content.js` : boutique, succès, défis, tournois, actualités.
- Chaque jeu peut exposer `results(state)` (fin de partie) et `records(state)` pour enregistrer la progression.
- `games/lib/` : outils serveur partagés (`util.js`, `words.js`, moteur FPS `fps.js`).
- `public/lib/` : outils navigateur partagés (`kit.js` : interface, sons, 2D temps réel ; `fps.js` : moteur 3D).
- `public/index.html`, `app.js`, `pages.js`, `voice.js`, `style.css`, `platform.css` : site, pages, salon d'attente, vocal.
