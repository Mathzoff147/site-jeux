// =====================================================================
//  AETHORIA — règles partagées serveur/navigateur (minerais, gisements,
//  formules de forge). Le serveur décide ; le navigateur s'en sert pour
//  afficher (positions des gisements, aperçu avant amélioration).
// =====================================================================
import * as W from './world.mjs';

// tier = pioche minimale · hp = résistance · yield = quantité obtenue · value = prix de revente
const O = (id, name, rarity, color, tier, hp, yield_, value) => ({ id, name, rarity, color, tier, hp, yield: yield_, value });
export const ORES = Object.fromEntries([
  O('pierre', 'Pierre', 'commun', '#9ca3af', 1, 30, [2, 4], 1), O('charbon', 'Charbon', 'commun', '#3f3f46', 1, 40, [1, 3], 2),
  O('cuivre', 'Cuivre', 'commun', '#c2703d', 1, 50, [1, 3], 3), O('fer', 'Fer', 'inhabituel', '#b8b1a8', 2, 70, [1, 3], 5),
  O('argent', 'Argent', 'inhabituel', '#e5e7eb', 2, 80, [1, 2], 9), O('or', 'Or', 'rare', '#facc15', 3, 100, [1, 2], 15),
  O('emeraude', 'Émeraude', 'rare', '#10b981', 3, 110, [1, 1], 25), O('saphir', 'Saphir', 'epique', '#3b82f6', 4, 130, [1, 1], 30),
  O('rubis', 'Rubis', 'epique', '#e11d48', 4, 130, [1, 1], 30), O('diamant', 'Diamant', 'legendaire', '#a5f3fc', 5, 170, [1, 1], 60),
  O('magique', 'Minerai magique', 'epique', '#c084fc', 5, 150, [1, 2], 45), O('legendaire', 'Minerai légendaire', 'mythique', '#f59e0b', 6, 250, [1, 1], 150),
].map(o => [o.id, o]));
// où pousse chaque minerai (poids par région)
export const ORE_REGIONS = {
  aube: { pierre: 30, charbon: 15, cuivre: 15, fer: 8 }, sylve: { pierre: 20, charbon: 12, fer: 15, argent: 6, emeraude: 3 },
  brume: { pierre: 15, fer: 15, argent: 10, or: 4, emeraude: 4 }, ocre: { pierre: 15, cuivre: 15, or: 8, rubis: 3 },
  givre: { pierre: 15, fer: 12, argent: 10, saphir: 4, diamant: 2 }, braise: { pierre: 10, charbon: 15, rubis: 5, diamant: 3, magique: 4 },
};
// gisements rares (amas fixes)
export const DEPOSITS = [{ x: -560, z: 60, ores: ['emeraude', 'magique'] }, { x: 120, z: -640, ores: ['diamant', 'saphir'] }, { x: -470, z: -470, ores: ['legendaire', 'magique', 'diamant'] }, { x: 640, z: -330, ores: ['rubis', 'or'] }];
export const PICKAXES = [
  { tier: 1, name: 'Pioche en bois', power: 10, cd: 0.7 }, { tier: 2, name: 'Pioche de cuivre', power: 16, cd: 0.65, mats: { cuivre: 6, pierre: 10 }, gold: 40 },
  { tier: 3, name: 'Pioche de fer', power: 24, cd: 0.6, mats: { fer: 8, charbon: 6 }, gold: 120 }, { tier: 4, name: 'Pioche d’or renforcée', power: 34, cd: 0.55, mats: { or: 6, fer: 10 }, gold: 400 },
  { tier: 5, name: 'Pioche de gemmes', power: 46, cd: 0.5, mats: { saphir: 4, rubis: 4, or: 6 }, gold: 1200 }, { tier: 6, name: 'Pioche runique', power: 60, cd: 0.45, mats: { diamant: 4, magique: 6 }, gold: 4000 },
];
export const RESPAWN = [180, 300]; // secondes : un gisement épuisé revient entre 3 et 5 minutes

// gisements : positions déterministes (identiques sur le serveur et chez chaque joueur)
export const NODES = [];
(function gen() {
  const ok = (x, z) => W.height(x, z) > 0.6 && W.slope(x, z) < 0.8 && !W.isLava(x, z) && W.roadDist(x, z) > 5 && Math.hypot(x - W.CITY.x, z - W.CITY.z) > W.CITY.r + 15
    && (() => { const [px, pz] = W.pushOut(x, z, 2.5); return px === x && pz === z; })() && !NODES.some(n => Math.hypot(n.x - x, n.z - z) < 7);
  const pickW = (r, w) => { let t = Object.values(w).reduce((a, b) => a + b, 0), v = r() * t; for (const [k, n] of Object.entries(w)) { v -= n; if (v <= 0) return k; } return Object.keys(w)[0]; };
  W.REGIONS.forEach((rg, i) => {
    const w = ORE_REGIONS[rg.id]; if (!w) return; const r = W.rng(9001 + i * 77);
    for (let k = 0, tries = 0; k < 40 && tries < 900; tries++) { const a = r() * 6.283, d = Math.sqrt(r()) * 280, x = rg.c[0] + Math.sin(a) * d, z = rg.c[1] + Math.cos(a) * d;
      if (W.regionAt(x, z).id !== rg.id || !ok(x, z)) continue; NODES.push({ id: NODES.length, ore: pickW(r, w), x: +x.toFixed(2), z: +z.toFixed(2), s: 0.8 + r() * 0.5 }); k++; }
  });
  DEPOSITS.forEach((dp, i) => { const r = W.rng(555 + i); for (let k = 0, tries = 0; k < 6 && tries < 200; tries++) { const a = r() * 6.283, d = 4 + r() * 16, x = dp.x + Math.sin(a) * d, z = dp.z + Math.cos(a) * d; if (!ok(x, z)) continue; NODES.push({ id: NODES.length, ore: dp.ores[k % dp.ores.length], x: +x.toFixed(2), z: +z.toFixed(2), s: 1.1, rare: true }); k++; } });
  // mine de cristal au fond des Cavernes de Givre (il faut une torche)
  const G = W.DUNGEONS.grotte; G.rooms.slice(1, 5).forEach((rm, i) => { for (const sgn of [-1, 1]) NODES.push({ id: NODES.length, ore: ['saphir', 'diamant', 'magique', 'argent'][(i + (sgn > 0)) % 4], x: +(rm.x + sgn * (rm.w / 2 - 3)).toFixed(2), z: +(rm.z + sgn * 2).toFixed(2), s: 1 }); });
})();

// ---------------------------------------------------------------- forge
export const MAX_PLUS = 10;
export function upgradeCost(it) {
  const p = it.plus || 0, mats = p < 3 ? { fer: 2 + p } : p < 6 ? { fer: 3, or: p - 2 } : p < 9 ? { or: 2, diamant: p - 5 } : { diamant: 3, magique: 2 };
  return { mats, gold: Math.round((10 + it.lv * 3) * (p + 1)) };
}
export const upgradeChance = (it, stone) => Math.max(0.1, Math.min(1, 1 - (it.plus || 0) * 0.07 + (stone ? 0.15 : 0)));
export const upgradedStats = st => Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Math.round(v * 1.08 + 1)]));
export const repairCost = it => ({ gold: Math.ceil((100 - (it.dur ?? 100)) * (1 + it.lv * 0.2) * 0.3), mats: it.lv >= 20 && (it.dur ?? 100) < 100 ? { fer: 1 } : {} });
export function recycleYield(it, ri) { const m = { fer: 1 + ri }; if (ri >= 2) m.pierre_amel = ri - 1; if (ri >= 3) m.essence = ri - 2; if (it.lv >= 30) m.or = 1 + (ri >> 1); if (ri >= 4) m.diamant = 1; return m; }
export const enchantCost = it => ({ mats: { magique: 2 + Math.floor(it.lv / 40) }, gold: 50 + it.lv * 5 });
export const hasMats = (have, need) => Object.entries(need).every(([k, n]) => (have[k] || 0) >= n);
