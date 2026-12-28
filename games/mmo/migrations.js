// =====================================================================
//  Migrations des sauvegardes : chaque mise à jour du jeu qui change la
//  forme d'une sauvegarde ajoute une étape ici. Les anciennes sauvegardes
//  sont mises à niveau au chargement, une étape après l'autre.
//  Pour ajouter une migration : { v: N+1, up(save) { … } } en fin de liste.
// =====================================================================
const MIGRATIONS = [
  { v: 1, up: s => { s.chars ||= []; s.last = 0; } },
  { v: 2, up: s => { s.keys ||= {}; s.friends ||= []; } }, // touches personnalisées et amis
  { v: 3, up: s => { for (const c of s.chars) { c.quests ||= { active: {}, done: [], daily: null }; c.talents ||= {}; c.god ||= false; } } },
  { v: 4, up: s => { for (const c of s.chars) c.sex ||= 'm'; } }, // apparence homme / femme (modèles 3D)
];
const VERSION = MIGRATIONS[MIGRATIONS.length - 1].v;
function migrate(save) {
  const s = save && typeof save === 'object' ? save : {};
  s.v ||= 0;
  for (const m of MIGRATIONS) if (s.v < m.v) { m.up(s); s.v = m.v; }
  return s;
}
module.exports = { migrate, VERSION, MIGRATIONS };
