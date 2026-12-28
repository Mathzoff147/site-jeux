# Sauvegarde

Stockée par le serveur du site dans SQLite (table `game_saves`, une ligne par compte et par jeu, `game = 'aethoria'`). Les invités ne sont pas sauvegardés.

```json
{
  "v": 1,
  "last": 0,
  "chars": [{
    "id": "…", "name": "Lyanna", "race": "elfe", "cls": "mage", "sex": "f",
    "look": { "hair": 0, "hairColor": "#3b2a20", "skin": 0, "eyes": "#2563eb" },
    "lvl": 1, "xp": 0, "gold": 0, "x": 30, "z": 330,
    "equip": { "arme": { "uid": "…", "slot": "arme", "rarity": "commun", "lv": 1, "stats": {}, "plus": 0, "weapon": "baton", "name": "…", "price": 3 } },
    "inv": [], "pots": { "potion_vie": 5, "potion_mana": 3 },
    "bar": ["…5 compétences…"], "mounts": [], "explored": [], "kills": 0, "played": 0,
    "quests": { "active": { "q_id": 0 }, "done": [] }
  }]
}
```

`migrate()` (dans `games/aethoria.js`) remet les champs manquants et met à jour `v`. Toute nouvelle version ajoute une étape de migration, jamais de suppression silencieuse.
