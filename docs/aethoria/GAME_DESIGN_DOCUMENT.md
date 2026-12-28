# Aethoria — document de conception

## Monde
Continent de 1 600 × 1 600 m, généré de façon déterministe (même relief chez tous les joueurs et sur le serveur) : `public/games/aethoria/world.mjs`.

| Région | Niveaux | Ambiance |
|---|---|---|
| Valoria, la Cité Royale | zone sûre | capitale fortifiée, château, fontaine, PNJ principaux |
| Plaines de l'Aube | 1–9 | prairies, village de Clairval, chemins de terre |
| Forêt de Sylvaine | 10–22 | arbres géants, fougères, ruines elfiques, Sylvebourg |
| Marais des Brumes | 20–34 | saules, roseaux, crypte, village des Roseaux |
| Désert d'Ocre | 34–50 | dunes, oasis, temple du Soleil Noir |
| Monts Givrefer | 50–72 | neige, sapins, Fort-Givre, cavernes de givre |
| Terres de Braise | 72–110 | volcan, lave, obsidienne, Cendrebourg |

Routes pavées en ville, chemins de terre ailleurs, ponts sur la rivière, cycle jour/nuit de 20 minutes, brume propre à chaque région.

## Races (6)
Humain (+5 % XP), Elfe (+4 % critique), Nain (+8 % défense), Orc (+6 % dégâts physiques), Sylvain (+6 % vitesse), Draconien (+10 % résistance élémentaire). Homme ou femme, coiffure (6), couleurs de cheveux, peau et yeux.

## Classes (10)
Guerrier, Paladin, Berserker, Assassin, Archer, Mage, Nécromancien, Prêtre, Druide, Lancier runique. Chacune a sa ressource (rage, mana, énergie), son arme et **5 compétences** débloquées aux niveaux 1, 3, 6, 10 et 20 : dégâts, zone, zone visée, projectile, soin, bouclier, renforcement, ruée ; effets étourdissement, ralentissement, racines, poison, saignement, chaîne, vol de vie, perforation.
Classes secrètes prévues (feuille de route) : Lame du Néant, Archonte.

## Combat
Ciblage (clic, Tab), compétences 1–5, attaque automatique, esquive roulade (invulnérabilité courte), parade (maintenir X), saut, potions. Éléments : feu, glace, foudre, terre, nature, lumière, ombre, physique — un élément fort fait ×1,5, faible ×0,7. Critiques, armure, recharge globale.
Boss : phases, enrage à 25 %, attaques annoncées au sol (cercle, anneau, cône) à éviter, invocations.

## Progression
Niveaux 1 → 200, XP nécessaire = 60·n^1,75 + 50·n. Rangs : F (1), E (10), D (25), C (45), B (70), A (100), S (130), SS (160), SSS (185), DIVIN (200).

## Butin et objets
Raretés : commun, inhabituel, rare, épique, légendaire, mythique. 8 emplacements (arme, tête, torse, mains, jambes, pieds, anneau, amulette), armure visible sur le personnage, couleur selon rareté. 10 armes légendaires avec effet lumineux. Forge : amélioration +1 à +10 (l'échec ne détruit pas l'objet). Vente aux marchands.

## Quêtes et PNJ
35 quêtes enchaînées (parler, tuer, récolter, explorer, boss, donjon), 12 PNJ (marchands, forgeron, écuyer, reine). « ! » = quête disponible, « ? » = quête à rendre.

## Donjons
Cavernes de Givre (niv. 58), Crypte des Brumes (30), Temple du Soleil Noir (46) : 6 salles, couloirs, torches, boss final. Instance partagée par le salon (pas une instance par groupe — voir feuille de route).

## Montures
Cheval bai (niv. 10, 200 or), Loup de guerre (35, 1 500), Griffon royal (70, 8 000).
