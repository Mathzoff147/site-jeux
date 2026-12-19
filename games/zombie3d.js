// =====================================================================
//  ZOMBIE 3D — règles (serveur)
//  Exactement le même jeu que Zombie Survival (mêmes modes, cartes,
//  armes, atouts, classes, boss…) : seul l'affichage change, en 3D
//  (public/games/zombie3d.js). La progression du labo est partagée.
// =====================================================================
const Z = require('./zombie');

module.exports = {
  ...Z,
  id: 'zombie3d',
  name: 'Zombie 3D',
  saveKey: 'zombie', // mêmes points de survie et améliorations que la version 2D
  description: 'Zombie Survival en 3D, à la première ou à la troisième personne : mêmes modes, cartes, armes et boss.',
  order: 13,
  tags: ['🎯 3D', '🤝 Coopération', '🔫 23 armes', '👹 9 boss'],
  rules: Z.rules.replace('souris viser', 'souris viser (cliquez pour capturer la souris)')
    .replace('</ul>', '<li><b>3D</b> : clic droit viser (lunette sur le fusil de précision) · <kbd>P</kbd> vue première / troisième personne · lampe torche automatique la nuit · regardez vers le sol pour lancer grenades et capacités plus près.</li></ul>'),
  results(s) {
    const r = Z.results(s);
    if (r) r.records = r.records.map(x => ({ ...x, key: 'zombie3d:wave' }));
    return r;
  },
};
