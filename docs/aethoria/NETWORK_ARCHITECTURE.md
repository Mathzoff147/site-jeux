# Architecture réseau

- **Serveur faisant autorité**, 20 mises à jour/s. Le navigateur n'envoie que des **intentions** : direction de déplacement (`in`), compétence choisie (`skill`), cible (`target`), etc.
- **Jamais de valeurs de dégâts venant du navigateur** : le serveur calcule tout (niveau requis, recharge, ressource, portée, cible vivante). Un point visé hors de portée est ramené à la portée. Test : `tests/aethoria.test.js`.
- Mouvement : le serveur applique `W.move` (pentes, eau, lave, bâtiments, murs de donjon) avec la vitesse du personnage ; le client prédit avec **le même code** (`world.mjs`) puis se recale sur la position serveur (téléportation si l'écart dépasse 6 m).
- Vue : chaque joueur reçoit les entités à moins de 150 m ; le serveur du site n'envoie que les différences.
- Événements ponctuels (`dmg`, `cast`, `proj`, `kill`, `loot`, `level`, `zone`, `dialog`, `quest`…) envoyés seulement aux joueurs proches.
- Chat limité à 200 caractères et 1 message / 0,7 s.
- Commande de test `tp` (téléportation) **désactivée** sauf si le serveur est lancé avec `AE_DEBUG=1`.
- Limite : 50 joueurs par salon ; plusieurs salons possibles, sans monde partagé entre salons.
