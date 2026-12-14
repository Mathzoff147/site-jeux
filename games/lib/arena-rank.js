// Classé solo de l'Arène : cote propre au jeu, rangs et niveau des bots.
const TIERS = [
  { id: 'bronze', name: 'Bronze', icon: '🥉', min: 0, color: '#c2773a' },
  { id: 'argent', name: 'Argent', icon: '🥈', min: 1100, color: '#cbd5e1' },
  { id: 'or', name: 'Or', icon: '🥇', min: 1250, color: '#facc15' },
  { id: 'platine', name: 'Platine', icon: '💠', min: 1400, color: '#2dd4bf' },
  { id: 'diamant', name: 'Diamant', icon: '💎', min: 1600, color: '#60a5fa' },
  { id: 'maitre', name: 'Maître', icon: '👑', min: 1850, color: '#c084fc' },
];
const START = 1000;
const tierOf = r => TIERS.slice().reverse().find(t => r >= t.min);
const nextTier = r => TIERS.find(t => t.min > r) || null;
// plus la cote monte, plus les bots sont forts
const botSkillFor = r => Math.max(0.55, Math.min(1.25, 0.55 + (r - START) / 900));
// place 1 = meilleur ; n = nombre de joueurs (bots compris)
function delta(place, n, kills, deaths) {
  const perf = n > 1 ? 1 - 2 * (place - 1) / (n - 1) : 0;
  return Math.round(24 * perf + Math.max(-6, Math.min(6, (kills - deaths) / 2)));
}
module.exports = { TIERS, START, tierOf, nextTier, botSkillFor, delta };
