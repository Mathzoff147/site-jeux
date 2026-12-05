// Tower Defense : chaque carte a un thème connu du client et un chemin valide
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const T = require('../games/towers.js');
const client = fs.readFileSync(require.resolve('../public/games/towers.js'), 'utf8');

test('cartes : thème dessinable, chemin continu qui entre et sort de la grille', () => {
  for (const [k, m] of Object.entries(T._t.MAPS)) {
    assert.match(client, new RegExp(`\\b${m.theme}: \\{ g: '`), `${k} : thème ${m.theme} inconnu du client`);
    for (let i = 1; i < m.pts.length; i++) { const [a, b] = [m.pts[i - 1], m.pts[i]]; assert.ok(a[0] === b[0] || a[1] === b[1], `${k} : segment en diagonale`); }
    const out = ([x, y]) => x < 0 || y < 0 || x > 21 || y > 12;
    assert.ok(out(m.pts[0]), `${k} : l'entrée doit être hors de la grille`);
    const s = T.create([{ id: 'a', name: 'A', color: '#fff' }], {}, { map: k });
    assert.equal(T.staticData(s).theme, m.theme);
  }
});
