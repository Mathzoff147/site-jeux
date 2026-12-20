// Étages des bâtiments de Zombie Survival — partagé par le serveur (require) et le client (import).
// Un bâtiment : { x, y, w, h, st: { x, y, w, h } } ; l'escalier monte vers -y (bas = rez-de-chaussée).
// Une entité : { x, y, r, lv (0 ou 1), onSt (indice du bâtiment si sur l'escalier), tw (bâtiment de l'étage) }.
export const FLOOR = 110, TWALL = 18;
export const LOW = new Set(['car', 'crate', 'barrel', 'log', 'sandbag', 'rock', 'bed', 'labtable']);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// un obstacle gêne-t-il à ce niveau ? (à l'étage, on passe au-dessus des obstacles bas)
export const blocks = (o, lv) => o.lv != null ? o.lv === lv : !(lv === 1 && LOW.has(o.kind));
const prog = (s, y) => clamp((s.y + s.h - y) / s.h, 0, 1);
export function heightOf(e, towers) {
  if (e.onSt != null && towers[e.onSt]) return prog(towers[e.onSt].st, e.y) * FLOOR;
  return e.lv === 1 ? FLOOR : 0;
}
export const levelOf = (e, towers) => heightOf(e, towers) > FLOOR / 2 ? 1 : 0;
export const inTower = (x, y, towers) => towers.findIndex(t => x > t.x && x < t.x + t.w && y > t.y && y < t.y + t.h);
function pushOut(c, o) {
  const nx = clamp(c.x, o.x, o.x + o.w), ny = clamp(c.y, o.y, o.y + o.h), dx = c.x - nx, dy = c.y - ny, d = Math.hypot(dx, dy);
  if (d >= c.r) return;
  if (d === 0) { const l = c.x - o.x, r = o.x + o.w - c.x, t = c.y - o.y, b = o.y + o.h - c.y, m = Math.min(l, r, t, b); if (m === l) c.x = o.x - c.r; else if (m === r) c.x = o.x + o.w + c.r; else if (m === t) c.y = o.y - c.r; else c.y = o.y + o.h + c.r; return; }
  c.x = nx + dx / d * c.r; c.y = ny + dy / d * c.r;
}
// à appeler après chaque déplacement : escaliers (entrée seulement par leurs extrémités), confinement à l'étage
export function stepLevel(e, towers) {
  if (e.lv !== 1) e.lv = 0;
  if (e.onSt != null) {
    const t = towers[e.onSt];
    if (!t) { e.onSt = null; e.lv = 0; e.tw = null; }
    else {
      const s = t.st, m = Math.min(e.r, s.w / 2 - 1);
      e.x = clamp(e.x, s.x + m, s.x + s.w - m);
      if (e.y < s.y) { e.lv = 1; e.tw = e.onSt; e.onSt = null; }
      else if (e.y > s.y + s.h) { e.lv = 0; e.tw = null; e.onSt = null; }
      else return;
    }
  }
  for (let i = 0; i < towers.length; i++) {
    if (e.lv === 1 && e.tw !== i) continue;
    const s = towers[i].st;
    if (e.x + e.r <= s.x || e.x - e.r >= s.x + s.w || e.y + e.r <= s.y || e.y - e.r >= s.y + s.h) continue;
    const p = prog(s, e.y), ok = (e.lv === 0 ? p < 0.25 : p > 0.75) && e.r <= s.w / 2 + 4;
    if (!ok) pushOut(e, s);
    else if (e.x > s.x && e.x < s.x + s.w && e.y > s.y && e.y < s.y + s.h) { e.onSt = i; return; }
  }
  if (e.lv === 1) {
    const t = towers[e.tw];
    if (!t) { e.lv = 0; e.tw = null; return; }
    const m = TWALL + Math.min(e.r, 40);
    e.x = clamp(e.x, t.x + m, t.x + t.w - m); e.y = clamp(e.y, t.y + m, t.y + t.h - m);
  }
}
// point d'accès au sol d'une entité (le bas de l'escalier si elle est à l'étage)
export function groundPoint(e, towers) {
  const i = e.onSt != null ? e.onSt : e.lv === 1 ? e.tw : null, t = towers[i];
  if (i == null || !t) return e;
  return { x: t.st.x + t.st.w / 2, y: t.st.y + t.st.h + 14 };
}
// trajet d'une entité (sol, escalier ou étage) vers une cible ; null = déplacement normal au sol
export function navStep(e, tgt, towers) {
  const eh = heightOf(e, towers), th = heightOf(tgt, towers), ti = tgt.onSt != null ? tgt.onSt : tgt.lv === 1 ? tgt.tw : null;
  if (e.onSt != null) { const s = towers[e.onSt].st, up = ti === e.onSt ? th > eh : false; return { x: s.x + s.w / 2, y: up ? s.y - 40 : s.y + s.h + 40, direct: true }; }
  if (e.lv === 1) {
    if (ti === e.tw) return { x: tgt.x, y: tgt.y, direct: true };
    const s = towers[e.tw].st; return { x: s.x + s.w / 2, y: s.y + s.h * 0.1, direct: true };
  }
  if (ti != null && towers[ti]) {
    const s = towers[ti].st, bx = s.x + s.w / 2, by = s.y + s.h + 14;
    if (Math.hypot(e.x - bx, e.y - by) < 40 && e.r <= s.w / 2 + 4) return { x: bx, y: s.y + s.h * 0.5, direct: true };
    return { x: bx, y: by, direct: false };
  }
  return null;
}
