# Liste de production des assets 3D

> Générée par `node tools/assets.js check`. Ne pas modifier à la main.

**269** assets nécessaires · **0** définitifs (validés + approuvés) · **0** valides en attente d’approbation · **0** refusés · **269** manquants.

Tant qu’un asset manque, le jeu affiche un **modèle provisoire signalé** (badge « Modèles provisoires » en jeu), jamais en silence.

## Priorité 1 — première région jouable (50)

| Fichier | Contenu | Budget | Animations |
|---|---|---|---|
| `animations/humanoid.glb` | Animations du squelette humanoïde commun (toutes races, deux sexes) | 6 Mo | idle, walk, run, sprint, jump, fall, land, attack_1, attack_2, attack_heavy, cast, dodge, block, hit, death, victory, defeat, interact |
| `characters/humain_f.glb` | Humain (femme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/humain_m.glb` | Humain (homme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/elfe_f.glb` | Elfe (femme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/elfe_m.glb` | Elfe (homme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/nain_f.glb` | Nain (femme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/nain_m.glb` | Nain (homme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/orc_f.glb` | Orc (femme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/orc_m.glb` | Orc (homme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/sylvain_f.glb` | Sylvain (femme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/sylvain_m.glb` | Sylvain (homme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/draconien_f.glb` | Draconien (femme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/draconien_m.glb` | Draconien (homme), style anime : corps, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `monsters/lapin.glb` | Lapin cornu (forme « quadru ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/loup.glb` | Loup des plaines (forme « quadru ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/sanglier.glb` | Sanglier (forme « quadru ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/bandit.glb` | Bandit de grand chemin (forme « biped ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/araignee.glb` | Tisseuse des bois (forme « araignee ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `weapons/epee.glb` | Arme de base : Épée (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/marteau.glb` | Arme de base : Marteau (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/hache.glb` | Arme de base : Hache de guerre (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/dagues.glb` | Arme de base : Dagues (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/arc.glb` | Arme de base : Arc (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/baton.glb` | Arme de base : Bâton (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/faux.glb` | Arme de base : Faux (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/sceptre.glb` | Arme de base : Sceptre (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/baton_nature.glb` | Arme de base : Bâton noueux (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/lance.glb` | Arme de base : Lance (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/baguette.glb` | Arme de base : Baguette (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/grimoire.glb` | Arme de base : Grimoire (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/orbe.glb` | Arme de base : Orbe (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `weapons/poings.glb` | Arme de base : Poings de combat (chargement en jeu à brancher quand le fichier existe) | 3000 tris, 0.6 Mo | — |
| `environments/aube.glb` | Kit de décor « Plaines de l’Aube » : arbres, buissons, rochers, bâtiments de la région | 150000 tris, 20 Mo | — |
| `environments/valoria.glb` | Kit de décor « Valoria, la Cité Royale » : arbres, buissons, rochers, bâtiments de la région | 150000 tris, 20 Mo | — |
| `characters/mortvivant_f.glb` | Mort-vivant (femme) : corps de base, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/mortvivant_m.glb` | Mort-vivant (homme) : corps de base, visage, cheveux, squelette commun | 25000 tris, 4 Mo | via animations/humanoid |
| `monsters/ours.glb` | Ours brun (niv. 7, forme « beast ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/feu_follet.glb` | Feu follet (niv. 6, forme « elemental ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/gobelin.glb` | Gobelin pillard (niv. 8, forme « humanoid ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `weapons/epee_1.glb` | Épée Rouillée (epee, common) | 3000 tris, 0.6 Mo | — |
| `weapons/epee_5.glb` | Épée de Fer (epee, uncommon) | 3000 tris, 0.6 Mo | — |
| `weapons/baton_1.glb` | Bâton Rouillé (baton, common) | 3000 tris, 0.6 Mo | — |
| `weapons/baton_5.glb` | Bâton de Fer (baton, uncommon) | 3000 tris, 0.6 Mo | — |
| `weapons/arc_1.glb` | Arc Rouillé (arc, common) | 3000 tris, 0.6 Mo | — |
| `weapons/arc_5.glb` | Arc de Fer (arc, uncommon) | 3000 tris, 0.6 Mo | — |
| `weapons/dagues_1.glb` | Dagues Rouillées (dagues, common) | 3000 tris, 0.6 Mo | — |
| `weapons/dagues_5.glb` | Dagues de Fer (dagues, uncommon) | 3000 tris, 0.6 Mo | — |
| `environments/foret.glb` | Kit de décor « Bois-Murmure » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |
| `environments/plaines.glb` | Kit de décor « Plaines d’Émeraude » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |
| `environments/ville.glb` | Kit de décor « Havre-Clair » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |

## Priorité 2 (181)

| Fichier | Contenu | Budget | Animations |
|---|---|---|---|
| `monsters/follet.glb` | Feu follet (forme « flotteur ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/treant.glb` | Sylvanien corrompu (forme « golem ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/garou.glb` | Loup-garou (forme « biped ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/crapaud.glb` | Crapaud géant (forme « blob ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/noye.glb` | Noyé des brumes (forme « biped ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/sorciere.glb` | Sorcière des marais (forme « biped ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/scorpion.glb` | Scorpion des sables (forme « araignee ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/momie.glb` | Momie (forme « biped ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/golem_sable.glb` | Golem de sable (forme « golem ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/loup_glace.glb` | Loup de givre (forme « quadru ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/yeti.glb` | Yéti (forme « golem ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/geant_givre.glb` | Géant de givre (forme « biped ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/salamandre.glb` | Salamandre (forme « quadru ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/diablotin.glb` | Diablotin (forme « biped ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/elem_lave.glb` | Élémentaire de lave (forme « golem ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/stalag.glb` | Rôdeur des glaces (forme « araignee ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/squelette.glb` | Squelette (forme « biped ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/gardien.glb` | Gardien solaire (forme « golem ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/roi_sanglier.glb` | Boss Groin-de-Fer, roi des sangliers | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/ancien.glb` | Boss L’Ancien Corrompu | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/reine.glb` | Boss Morgase, Reine des Brumes | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/liche.glb` | Boss Le Roi Noyé | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/pharaon.glb` | Boss Ankhet, le Pharaon Sombre | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/colosse.glb` | Boss Colosse du Soleil Noir | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/wyrm.glb` | Boss Vyrkhal, Wyrm de Givre | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/reine_glace.glb` | Boss Reine des Stalactites | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/ignir.glb` | Boss Ignir, Seigneur de Braise | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `mounts/cheval.glb` | Monture Cheval de selle | 15000 tris, 3 Mo | idle, walk, run |
| `mounts/cerf.glb` | Monture Cerf des clairières | 15000 tris, 3 Mo | idle, walk, run |
| `mounts/loup.glb` | Monture Loup de guerre | 15000 tris, 3 Mo | idle, walk, run |
| `mounts/rhino.glb` | Monture Rhinocéros cuirassé | 15000 tris, 3 Mo | idle, walk, run |
| `mounts/balai.glb` | Monture Balai enchanté | 15000 tris, 3 Mo | idle, walk, run |
| `mounts/griffon.glb` | Monture Griffon royal | 15000 tris, 3 Mo | idle, walk, run |
| `mounts/wyverne.glb` | Monture Wyverne de braise | 15000 tris, 3 Mo | idle, walk, run |
| `mounts/dragon.glb` | Monture Dragon ancestral | 15000 tris, 3 Mo | idle, walk, run |
| `monsters/pet_squelette.glb` | Invocation Squelette | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/pet_revenant.glb` | Invocation Guerrier mort-vivant | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/pet_spectre.glb` | Invocation Mage spectral | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/pet_loup_druide.glb` | Invocation Loup sauvage | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/pet_loup_spectral.glb` | Invocation Loup spectral | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/pet_fee.glb` | Invocation Fée | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/pet_esprit.glb` | Invocation Esprit protecteur | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/pet_elementaire.glb` | Invocation Élémentaire de feu | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/pet_feu_follet.glb` | Invocation Feu follet | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `props/ore_pierre.glb` | Gisement de Pierre (rocher + cristaux, couleur #9ca3af) | 2000 tris, 0.5 Mo | — |
| `props/ore_charbon.glb` | Gisement de Charbon (rocher + cristaux, couleur #3f3f46) | 2000 tris, 0.5 Mo | — |
| `props/ore_cuivre.glb` | Gisement de Cuivre (rocher + cristaux, couleur #c2703d) | 2000 tris, 0.5 Mo | — |
| `props/ore_fer.glb` | Gisement de Fer (rocher + cristaux, couleur #b8b1a8) | 2000 tris, 0.5 Mo | — |
| `props/ore_argent.glb` | Gisement de Argent (rocher + cristaux, couleur #e5e7eb) | 2000 tris, 0.5 Mo | — |
| `props/ore_or.glb` | Gisement de Or (rocher + cristaux, couleur #facc15) | 2000 tris, 0.5 Mo | — |
| `props/ore_emeraude.glb` | Gisement de Émeraude (rocher + cristaux, couleur #10b981) | 2000 tris, 0.5 Mo | — |
| `props/ore_saphir.glb` | Gisement de Saphir (rocher + cristaux, couleur #3b82f6) | 2000 tris, 0.5 Mo | — |
| `props/ore_rubis.glb` | Gisement de Rubis (rocher + cristaux, couleur #e11d48) | 2000 tris, 0.5 Mo | — |
| `props/ore_diamant.glb` | Gisement de Diamant (rocher + cristaux, couleur #a5f3fc) | 2000 tris, 0.5 Mo | — |
| `props/ore_magique.glb` | Gisement de Minerai magique (rocher + cristaux, couleur #c084fc) | 2000 tris, 0.5 Mo | — |
| `props/ore_legendaire.glb` | Gisement de Minerai légendaire (rocher + cristaux, couleur #f59e0b) | 2000 tris, 0.5 Mo | — |
| `props/torche.glb` | Torche tenue en main (la flamme et la lumière restent gérées par le jeu) | 3000 tris, 0.6 Mo | — |
| `props/sac_butin.glb` | Sac de butin posé au sol | 2000 tris, 0.5 Mo | — |
| `environments/sylve.glb` | Kit de décor « Forêt de Sylvaine » : arbres, buissons, rochers, bâtiments de la région | 150000 tris, 20 Mo | — |
| `environments/brume.glb` | Kit de décor « Marais des Brumes » : arbres, buissons, rochers, bâtiments de la région | 150000 tris, 20 Mo | — |
| `environments/ocre.glb` | Kit de décor « Désert d’Ocre » : arbres, buissons, rochers, bâtiments de la région | 150000 tris, 20 Mo | — |
| `environments/givre.glb` | Kit de décor « Monts Givrefer » : arbres, buissons, rochers, bâtiments de la région | 150000 tris, 20 Mo | — |
| `environments/braise.glb` | Kit de décor « Terres de Braise » : arbres, buissons, rochers, bâtiments de la région | 150000 tris, 20 Mo | — |
| `monsters/goule.glb` | Goule affamée (niv. 21, forme « undead ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/spectre.glb` | Spectre hurlant (niv. 23, forme « ghost ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/chevalier_maudit.glb` | Chevalier maudit (niv. 25, forme « humanoid ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/crabe.glb` | Crabe des récifs (niv. 6, forme « crab ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/pirate.glb` | Pirate naufragé (niv. 8, forme « humanoid ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/chacal.glb` | Chacal du désert (niv. 10, forme « beast ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/elementaire_sable.glb` | Élémentaire de sable (niv. 12, forme « elemental ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/chien_enfer.glb` | Chien des enfers (niv. 26, forme « beast ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/cultiste.glb` | Cultiste infernal (niv. 27, forme « humanoid ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/gargouille.glb` | Gargouille (niv. 28, forme « dragon ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/abomination.glb` | Abomination infernale (niv. 29, forme « troll ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/panthere.glb` | Panthère noire (niv. 18, forme « beast ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/serpent_geant.glb` | Serpent géant (niv. 19, forme « serpent ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/homme_lezard.glb` | Homme-lézard (niv. 20, forme « humanoid ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/plante_carnivore.glb` | Plante carnivore (niv. 21, forme « plant ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/sangsue.glb` | Sangsue des tourbières (niv. 11, forme « slime ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/hydre.glb` | Jeune hydre (niv. 14, forme « dragon ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/harpie.glb` | Harpie des cimes (niv. 15, forme « humanoid ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/golem_givre.glb` | Golem de givre (niv. 16, forme « elemental ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/elem_cristal.glb` | Élémentaire de cristal (niv. 24, forme « elemental ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/araignee_cristal.glb` | Araignée de cristal (niv. 24, forme « spider ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/griffon.glb` | Griffon des cimes (niv. 25, forme « dragon ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/sentinelle_cristal.glb` | Sentinelle de cristal (niv. 26, forme « golem ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/golem_lave.glb` | Golem de lave (niv. 20, forme « elemental ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/drake.glb` | Drake de braise (niv. 21, forme « dragon ») | 15000 tris, 3 Mo | idle, walk, attack_1, hit, death |
| `monsters/boss_akhet.glb` | Boss Pharaon Akhet : modèle unique, 3 phases | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/boss_demon_enfers.glb` | Boss Azgaroth, Démon des Enfers : modèle unique, 3 phases | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/boss_golem_cristal.glb` | Boss Golem de Cristal ancestral : modèle unique, 3 phases | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/boss_grokk.glb` | Boss Grokk le Contremaître : modèle unique, 2 phases | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/boss_ignarok.glb` | Boss Ignarok, Seigneur des Flammes : modèle unique, 3 phases | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `monsters/boss_reine_liche.glb` | Boss La Reine Liche : modèle unique, 3 phases | 40000 tris, 8 Mo | idle, walk, attack_1, attack_2, cast, hit, death, phase |
| `weapons/epee_10.glb` | Épée d’Acier (epee, uncommon) | 3000 tris, 0.6 Mo | — |
| `weapons/epee_15.glb` | Épée Runique (epee, rare) | 3000 tris, 0.6 Mo | — |
| `weapons/epee_20.glb` | Épée de Mithril (epee, epic) | 3000 tris, 0.6 Mo | — |
| `weapons/epee_25.glb` | Épée Draconique (epee, epic) | 3000 tris, 0.6 Mo | — |
| `weapons/baton_10.glb` | Bâton d’Acier (baton, uncommon) | 3000 tris, 0.6 Mo | — |
| `weapons/baton_15.glb` | Bâton Runique (baton, rare) | 3000 tris, 0.6 Mo | — |
| `weapons/baton_20.glb` | Bâton de Mithril (baton, epic) | 3000 tris, 0.6 Mo | — |
| `weapons/baton_25.glb` | Bâton Draconique (baton, epic) | 3000 tris, 0.6 Mo | — |
| `weapons/arc_10.glb` | Arc d’Acier (arc, uncommon) | 3000 tris, 0.6 Mo | — |
| `weapons/arc_15.glb` | Arc Runique (arc, rare) | 3000 tris, 0.6 Mo | — |
| `weapons/arc_20.glb` | Arc de Mithril (arc, epic) | 3000 tris, 0.6 Mo | — |
| `weapons/arc_25.glb` | Arc Draconique (arc, epic) | 3000 tris, 0.6 Mo | — |
| `weapons/dagues_10.glb` | Dagues d’Acier (dagues, uncommon) | 3000 tris, 0.6 Mo | — |
| `weapons/dagues_15.glb` | Dagues Runiques (dagues, rare) | 3000 tris, 0.6 Mo | — |
| `weapons/dagues_20.glb` | Dagues de Mithril (dagues, epic) | 3000 tris, 0.6 Mo | — |
| `weapons/dagues_25.glb` | Dagues Draconique (dagues, epic) | 3000 tris, 0.6 Mo | — |
| `armor/head_1.glb` | Casque usé (head, common) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/chest_1.glb` | Plastron usé (chest, common) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/legs_1.glb` | Jambières usées (legs, common) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/feet_1.glb` | Bottes usées (feet, common) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/hands_1.glb` | Gants usés (hands, common) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/head_5.glb` | Casque de Fer (head, uncommon) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/chest_5.glb` | Plastron de Fer (chest, uncommon) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/legs_5.glb` | Jambières de Fer (legs, uncommon) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/feet_5.glb` | Bottes de Fer (feet, uncommon) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/hands_5.glb` | Gants de Fer (hands, uncommon) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/head_10.glb` | Casque d’Acier (head, uncommon) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/chest_10.glb` | Plastron d’Acier (chest, uncommon) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/legs_10.glb` | Jambières d’Acier (legs, uncommon) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/feet_10.glb` | Bottes d’Acier (feet, uncommon) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/hands_10.glb` | Gants d’Acier (hands, uncommon) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/head_15.glb` | Casque Runique (head, rare) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/chest_15.glb` | Plastron Runique (chest, rare) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/legs_15.glb` | Jambières runiques (legs, rare) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/feet_15.glb` | Bottes runiques (feet, rare) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/hands_15.glb` | Gants runiques (hands, rare) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/head_20.glb` | Casque de Mithril (head, epic) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/chest_20.glb` | Plastron de Mithril (chest, epic) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/legs_20.glb` | Jambières de Mithril (legs, epic) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/feet_20.glb` | Bottes de Mithril (feet, epic) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/hands_20.glb` | Gants de Mithril (hands, epic) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/head_25.glb` | Casque Draconique (head, epic) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/chest_25.glb` | Plastron Draconique (chest, epic) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/legs_25.glb` | Jambières Draconique (legs, epic) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/feet_25.glb` | Bottes Draconique (feet, epic) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `armor/hands_25.glb` | Gants Draconique (hands, epic) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `weapons/pioche_de_grokk.glb` | Pioche de Grokk (epee, rare) | 3000 tris, 0.6 Mo | — |
| `weapons/sceptre_d_akhet.glb` | Sceptre d’Akhet (baton, epic) | 3000 tris, 0.6 Mo | — |
| `weapons/arc_du_scarabee.glb` | Arc du Scarabée (arc, epic) | 3000 tris, 0.6 Mo | — |
| `weapons/crocs_d_ignarok.glb` | Crocs d’Ignarok (dagues, legendary) — légendaire : silhouette unique + effet | 3000 tris, 0.6 Mo | — |
| `effects/crocs_d_ignarok.glb` | Effet visuel de Crocs d’Ignarok | 2000 tris, 0.5 Mo | — |
| `weapons/lame_d_ignarok.glb` | Lame d’Ignarok (epee, legendary) — légendaire : silhouette unique + effet | 3000 tris, 0.6 Mo | — |
| `effects/lame_d_ignarok.glb` | Effet visuel de Lame d’Ignarok | 2000 tris, 0.5 Mo | — |
| `armor/couronne_de_la_liche.glb` | Couronne de la Reine Liche (head, legendary) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `effects/couronne_de_la_liche.glb` | Effet visuel de Couronne de la Reine Liche | 2000 tris, 0.5 Mo | — |
| `weapons/baton_de_la_liche.glb` | Bâton de la Reine Liche (baton, legendary) — légendaire : silhouette unique + effet | 3000 tris, 0.6 Mo | — |
| `effects/baton_de_la_liche.glb` | Effet visuel de Bâton de la Reine Liche | 2000 tris, 0.5 Mo | — |
| `weapons/arc_de_la_liche.glb` | Arc des Âmes perdues (arc, legendary) — légendaire : silhouette unique + effet | 3000 tris, 0.6 Mo | — |
| `effects/arc_de_la_liche.glb` | Effet visuel de Arc des Âmes perdues | 2000 tris, 0.5 Mo | — |
| `weapons/marteau_du_golem.glb` | Marteau du Golem (epee, legendary) — légendaire : silhouette unique + effet | 3000 tris, 0.6 Mo | — |
| `effects/marteau_du_golem.glb` | Effet visuel de Marteau du Golem | 2000 tris, 0.5 Mo | — |
| `effects/coeur_de_cristal.glb` | Effet visuel de Cœur de cristal | 2000 tris, 0.5 Mo | — |
| `armor/bouclier_de_cristal.glb` | Garde-mains de cristal (hands, legendary) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `effects/bouclier_de_cristal.glb` | Effet visuel de Garde-mains de cristal | 2000 tris, 0.5 Mo | — |
| `weapons/lame_infernale.glb` | Lames infernales (dagues, legendary) — légendaire : silhouette unique + effet | 3000 tris, 0.6 Mo | — |
| `effects/lame_infernale.glb` | Effet visuel de Lames infernales | 2000 tris, 0.5 Mo | — |
| `weapons/baton_infernal.glb` | Bâton du Seigneur démon (baton, legendary) — légendaire : silhouette unique + effet | 3000 tris, 0.6 Mo | — |
| `effects/baton_infernal.glb` | Effet visuel de Bâton du Seigneur démon | 2000 tris, 0.5 Mo | — |
| `weapons/arc_infernal.glb` | Arc des Abysses (arc, legendary) — légendaire : silhouette unique + effet | 3000 tris, 0.6 Mo | — |
| `effects/arc_infernal.glb` | Effet visuel de Arc des Abysses | 2000 tris, 0.5 Mo | — |
| `armor/couronne_infernale.glb` | Couronne de cornes (head, legendary) — pièce modulaire skinnée sur le squelette commun | 6000 tris, 1.2 Mo | — |
| `effects/couronne_infernale.glb` | Effet visuel de Couronne de cornes | 2000 tris, 0.5 Mo | — |
| `environments/cimetiere.glb` | Kit de décor « Marches Funestes » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |
| `environments/cote.glb` | Kit de décor « Rivage des Naufragés » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |
| `environments/desert.glb` | Kit de décor « Dunes Ardentes » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |
| `environments/enfers.glb` | Kit de décor « Terres infernales » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |
| `environments/jungle.glb` | Kit de décor « Jungle d’Émeraude » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |
| `environments/marais.glb` | Kit de décor « Marais Brumeux » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |
| `environments/montagnes.glb` | Kit de décor « Crêtes de Givre » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |
| `environments/pics.glb` | Kit de décor « Pics de Cristal » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |
| `environments/volcan.glb` | Kit de décor « Terres de Braise » : sol, végétation, rochers, bâtiments propres à la région | 150000 tris, 20 Mo | — |
| `environments/donjon_citadelle.glb` | Kit du donjon Citadelle de Braise | 150000 tris, 20 Mo | — |
| `environments/donjon_coeur_cristal.glb` | Kit du donjon Cœur de Cristal | 150000 tris, 20 Mo | — |
| `environments/donjon_crypte.glb` | Kit du donjon Crypte des Rois | 150000 tris, 20 Mo | — |
| `environments/donjon_mine_abandonnee.glb` | Kit du donjon Mine abandonnée | 150000 tris, 20 Mo | — |
| `environments/donjon_portes_enfers.glb` | Kit du donjon Portes des Enfers | 150000 tris, 20 Mo | — |
| `environments/donjon_pyramide.glb` | Kit du donjon Pyramide de Sable-Noir | 150000 tris, 20 Mo | — |

## Priorité 3 (38)

| Fichier | Contenu | Budget | Animations |
|---|---|---|---|
| `characters/npc_aldric.glb` | PNJ Capitaine Aldric (Garde de Valoria) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_mirelle.glb` | PNJ Mirelle (Marchande) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_brann.glb` | PNJ Brann (Forgeron) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_ecuyer.glb` | PNJ Odo (Maître des écuries) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_reine.glb` | PNJ Reine Elyndra (Souveraine de Valoria) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_tomas.glb` | PNJ Tomas (Fermier de Clairval) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_lyra.glb` | PNJ Lyra (Gardienne de Sylvebourg) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_vesna.glb` | PNJ Vesna (Herboriste des Roseaux) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_kesh.glb` | PNJ Kesh (Caravanier) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_hilda.glb` | PNJ Hilda (Commandante de Fort-Givre) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_varn.glb` | PNJ Varn (Éclaireur des Cendres) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_marchand_sud.glb` | PNJ Pip (Colporteur) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_garrick.glb` | PNJ Garrick (Forgeron de Clairval) | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_torvald.glb` | PNJ Torvald (Forgeron de Fort-Givre) | 25000 tris, 4 Mo | via animations/humanoid |
| `weapons/leg_aurore.glb` | Arme légendaire Aurore Éternelle : silhouette unique + effet lumineux (chargement à brancher) | 3000 tris, 0.6 Mo | — |
| `weapons/leg_brisemonde.glb` | Arme légendaire Brise-Monde : silhouette unique + effet lumineux (chargement à brancher) | 3000 tris, 0.6 Mo | — |
| `weapons/leg_crocsang.glb` | Arme légendaire Croc-de-Sang : silhouette unique + effet lumineux (chargement à brancher) | 3000 tris, 0.6 Mo | — |
| `weapons/leg_murmure.glb` | Arme légendaire Murmure du Néant : silhouette unique + effet lumineux (chargement à brancher) | 3000 tris, 0.6 Mo | — |
| `weapons/leg_souffle.glb` | Arme légendaire Souffle des Cieux : silhouette unique + effet lumineux (chargement à brancher) | 3000 tris, 0.6 Mo | — |
| `weapons/leg_ignis.glb` | Arme légendaire Cœur d’Ignis : silhouette unique + effet lumineux (chargement à brancher) | 3000 tris, 0.6 Mo | — |
| `weapons/leg_faucheuse.glb` | Arme légendaire Dernière Moisson : silhouette unique + effet lumineux (chargement à brancher) | 3000 tris, 0.6 Mo | — |
| `weapons/leg_sainte.glb` | Arme légendaire Larme Sainte : silhouette unique + effet lumineux (chargement à brancher) | 3000 tris, 0.6 Mo | — |
| `weapons/leg_yggdra.glb` | Arme légendaire Racine-Mère : silhouette unique + effet lumineux (chargement à brancher) | 3000 tris, 0.6 Mo | — |
| `weapons/leg_tonnerre.glb` | Arme légendaire Lance du Tonnerre Bleu : silhouette unique + effet lumineux (chargement à brancher) | 3000 tris, 0.6 Mo | — |
| `fx/zone.glb` | Zone de sort au sol (blizzard, tempête…) | 2000 tris, 0.5 Mo | — |
| `fx/wall.glb` | Mur de sort (glace, flammes, terre) | 2000 tris, 0.5 Mo | — |
| `characters/npc_sylve.glb` | PNJ Garde forestière Sylve | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_marin.glb` | PNJ Vieux Marin | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_zahir.glb` | PNJ Zahir le nomade | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_mara.glb` | PNJ Mara l’herboriste | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_bran.glb` | PNJ Sire Bran | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_ysolde.glb` | PNJ Prêtresse Ysolde | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_tala.glb` | PNJ Chasseuse Tala | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_brynja.glb` | PNJ Éclaireuse Brynja | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_varek.glb` | PNJ Inquisiteur Varek | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_elsa.glb` | PNJ Elsa la marchande | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_brom.glb` | PNJ Brom le forgeron | 25000 tris, 4 Mo | via animations/humanoid |
| `characters/npc_liora.glb` | PNJ Liora l’archiviste | 25000 tris, 4 Mo | via animations/humanoid |

