// =====================================================================
//  ZOMBIE 3D — règles (serveur)
//  Survie en coopération à la première personne : le moteur FPS de
//  l'Arène (games/lib/fps.js, mode « horde ») envoie des vagues de
//  zombies de plus en plus dures, avec un Mastodonte toutes les 5 vagues.
// =====================================================================
const makeFps = require('./lib/fps');
const MAPS = require('./arena')._maps;

const game = makeFps({
  id: 'zombie3d', name: 'Zombie 3D', mode: 'ffa', theme: 'industrial',
  description: 'Survie zombie à la première personne, seul ou à plusieurs : tenez le plus de vagues possible.',
  category: 'Action', icon: '🧟', color: '#65a30d', order: 15,
  tags: ['🎯 FPS 3D', '🤝 Coop', '🧟 Vagues'],
  rules: `<ul><li><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> bouger · <kbd>Maj</kbd> sprint · <kbd>C</kbd> s’accroupir · <kbd>Espace</kbd> sauter (×2 en l’air) · <b>clic</b> tirer · <b>clic droit</b> viser</li>
    <li><kbd>R</kbd> recharger · <kbd>1</kbd>–<kbd>6</kbd> ou molette : changer d’arme · <kbd>G</kbd> grenade · <kbd>Tab</kbd> scores</li>
    <li>Les zombies arrivent par vagues : 🧟 <b>Rôdeurs</b>, 🏃 <b>Coureurs</b> rapides et fragiles, 💪 <b>Brutes</b> très résistantes, et un ☠️ <b>Mastodonte</b> toutes les 5 vagues.</li>
    <li>Tirs à la tête ×2. Séries : 3 éliminations = radar, 5 = drone, 7 = frappe orbitale.</li>
    <li>Entre deux vagues (12 s) : la vie remonte et les joueurs tombés reviennent. Si toute l’équipe tombe, la partie recommence à la vague 1.</li></ul>`,
  settings: [
    { key: 'map', label: 'Carte', type: 'select', default: 'ruines', options: [{ v: 'ruines', l: '🏜️ Ruines du désert' }, { v: 'temple', l: '🌿 Temple de la jungle' }, { v: 'glacier', l: '🧊 Glacier' }, { v: 'station', l: '🛰️ Station orbitale' }, { v: 'neon', l: '⚡ Arène Néon' }] },
    { key: 'zdiff', label: 'Difficulté', type: 'select', default: 'normal', options: [{ v: 'facile', l: 'Facile' }, { v: 'normal', l: 'Normal' }, { v: 'difficile', l: 'Difficile' }] },
  ],
  minPlayers: 1, maxPlayers: 6,
  buildMap: o => (MAPS[o.map] || MAPS.ruines)(),
});
const create = game.create;
game.create = function (players, ctx, o) { return create.call(this, players, ctx, { ...o, amode: 'horde', botLevel: 'normal' }); };
// classement : vague atteinte par l'équipe
game.results = s => s.phase === 'end' ? { key: 'm' + s.matchNo, players: s.players.filter(p => !p.bot).map(p => ({ id: p.id, place: 1, win: false, score: `Vague ${s.hw.best} · ${p.kills} 🧟` })), records: s.players.filter(p => !p.bot).map(p => ({ id: p.id, key: 'zombie3d:wave', value: s.hw.best })) } : null;
module.exports = game;
