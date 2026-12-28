// =====================================================================
//  Caméra 3e personne d'Aethoria (sans THREE : testable dans Node).
//  Le point suivi est la position au sol du héros, lissée par un ressort
//  amorti critique (aucun dépassement, aucune oscillation). Le saut, les
//  animations et le squelette ne bougent jamais la caméra.
// =====================================================================
export const CAM_DEFAULTS = { smooth: 0.12, shake: false, dist: 9 };
export function camOpts() { try { return { ...CAM_DEFAULTS, ...JSON.parse(localStorage.getItem('ae-cam') || '{}') }; } catch { return { ...CAM_DEFAULTS }; } }
export function saveCamOpts(o) { try { localStorage.setItem('ae-cam', JSON.stringify(o)); } catch { } }

// ressort amorti critique : renvoie [position, vitesse] (smooth = temps de réponse en s)
export function spring(cur, vel, target, smooth, dt) {
  const w = 2 / Math.max(0.001, smooth), x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const ch = cur - target, tmp = (vel + w * ch) * dt;
  return [target + (ch + tmp) * e, (vel - w * tmp) * e];
}
// c : état { x, y, z, vx, vy, vz, d } ; (tx, ty, tz) : point au sol du héros + hauteur des yeux
export function follow(c, tx, ty, tz, dt, smooth) {
  if (c.x == null || Math.hypot(tx - c.x, tz - c.z) > 30) { Object.assign(c, { x: tx, y: ty, z: tz, vx: 0, vy: 0, vz: 0 }); return c; }
  [c.x, c.vx] = spring(c.x, c.vx, tx, smooth, dt);
  [c.z, c.vz] = spring(c.z, c.vz, tz, smooth, dt);
  [c.y, c.vy] = spring(c.y, c.vy, ty, smooth * 2.5, dt); // la hauteur suit plus lentement : le relief ne secoue pas l'image
  return c;
}
// distance caméra : se rapproche tout de suite devant un mur, s'éloigne doucement ensuite
export function camDist(c, want, free, dt) { const lim = Math.min(want, free); c.d = c.d == null || lim < c.d ? lim : c.d + (lim - c.d) * Math.min(1, dt * 3); return c.d; }
