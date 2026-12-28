// Textures dessinées au chargement (canvas) : pierre, bois, tuiles, enduit, nuages, eau, visages.
// Pas de fichier image externe : rien à licencier, poids nul au téléchargement.
import * as THREE from 'three';
import { rng } from './world.mjs';

const cache = new Map();
function canvas(w, h, draw, { repeat = true, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const once = (k, f) => cache.get(k) || (cache.set(k, f()), cache.get(k));
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
function grain(g, w, h, r, a = 0.08) { for (let i = 0; i < w * h / 30; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a * r()})` : `rgba(255,255,255,${a * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }

export const stone = (col = '#9a958c') => once('stone' + col, () => canvas(256, 256, (g, w, h) => {
  const r = rng(11); g.fillStyle = shade(col, 0.55); g.fillRect(0, 0, w, h);
  for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = -(row % 2) * 24; x < w; x += 48) {
    const k = 0.82 + r() * 0.3; g.fillStyle = shade(col, k); g.fillRect(x + 2, y + 2, 44, 28);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 2, y + 2, 44, 3); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 2, y + 27, 44, 3);
  }
  grain(g, w, h, r, 0.12);
}));
export const wood = (col = '#7a5433') => once('wood' + col, () => canvas(128, 256, (g, w, h) => {
  const r = rng(5); for (let x = 0; x < w; x += 32) { g.fillStyle = shade(col, 0.85 + r() * 0.3); g.fillRect(x, 0, 31, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 31, 0, 1, h);
    for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(0,0,0,${0.06 + r() * 0.08})`; g.beginPath(); const xx = x + r() * 30; g.moveTo(xx, 0); g.bezierCurveTo(xx + 4, h / 3, xx - 4, h * 2 / 3, xx + 2, h); g.stroke(); } }
  grain(g, w, h, r);
}));
export const roof = (col = '#8b2e1f') => once('roof' + col, () => canvas(128, 128, (g, w, h) => {
  const r = rng(7); g.fillStyle = shade(col, 0.5); g.fillRect(0, 0, w, h);
  for (let y = 0, row = 0; y < h; y += 16, row++) for (let x = -(row % 2) * 8; x < w; x += 16) { g.fillStyle = shade(col, 0.8 + r() * 0.35); g.beginPath(); g.ellipse(x + 8, y + 10, 8, 9, 0, 0, Math.PI); g.fill(); g.fillRect(x, y, 16, 10); }
  grain(g, w, h, r);
}));
// enduit clair avec colombages (maisons de Valoria et Clairval)
export const plaster = (col = '#e9dfc8', beam = '#4a3020') => once('pl' + col + beam, () => canvas(256, 256, (g, w, h) => {
  const r = rng(9); g.fillStyle = col; g.fillRect(0, 0, w, h); grain(g, w, h, r, 0.1);
  g.fillStyle = beam; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); g.fillRect(w / 2 - 7, 0, 14, h);
  g.save(); g.translate(w / 4, h / 2); g.rotate(0.9); g.fillRect(-90, -6, 180, 12); g.restore(); g.save(); g.translate(w * 3 / 4, h / 2); g.rotate(-0.9); g.fillRect(-90, -6, 180, 12); g.restore();
}));
// fenêtre (émissive la nuit)
export const windowTex = () => once('win', () => canvas(64, 64, (g, w, h) => { g.fillStyle = '#2b1d12'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd27a'; g.fillRect(8, 8, 21, 21); g.fillRect(35, 8, 21, 21); g.fillRect(8, 35, 21, 21); g.fillRect(35, 35, 21, 21); }));
export const cloud = () => once('cloud', () => canvas(256, 128, (g, w, h) => {
  const r = rng(3); for (let i = 0; i < 40; i++) { const x = 40 + r() * 176, y = 50 + r() * 40, rad = 18 + r() * 34, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
}, { repeat: false }));
// carte de normales pour l'eau (vaguelettes)
export const waterNormal = () => once('wn', () => canvas(256, 256, (g, w, h) => {
  const img = g.createImageData(w, h), f = (x, y) => Math.sin(x * 0.11 + Math.sin(y * 0.07) * 2) + Math.sin(y * 0.13 + Math.sin(x * 0.05) * 3) * 0.7 + Math.sin((x + y) * 0.21) * 0.3;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = f(x + 1, y) - f(x - 1, y), dy = f(x, y + 1) - f(x, y - 1), i = (y * w + x) * 4; img.data[i] = 128 + dx * 40; img.data[i + 1] = 128 + dy * 40; img.data[i + 2] = 255; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
}, { srgb: false }));
// visage de style anime : grands yeux, reflets, sourcils, bouche
export function face(eyes = '#2563eb', skin = '#f3d2b5', sex = 'm') {
  return once('face' + eyes + skin + sex, () => canvas(256, 128, (g, w, h) => {
    g.fillStyle = skin; g.fillRect(0, 0, w, h);
    const ex = [w / 2 - 30, w / 2 + 30], ey = h * 0.52;
    for (const x of ex) {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, ey, 15, sex === 'f' ? 19 : 16, 0, 0, 6.29); g.fill();
      const gr = g.createLinearGradient(0, ey - 16, 0, ey + 16); gr.addColorStop(0, shade(eyes, 0.5)); gr.addColorStop(1, eyes); g.fillStyle = gr; g.beginPath(); g.ellipse(x, ey + 2, 11, sex === 'f' ? 15 : 13, 0, 0, 6.29); g.fill();
      g.fillStyle = '#0b0b10'; g.beginPath(); g.ellipse(x, ey + 3, 5, 7, 0, 0, 6.29); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 4, ey - 4, 4, 0, 6.29); g.fill(); g.beginPath(); g.arc(x + 4, ey + 7, 2, 0, 6.29); g.fill();
      g.strokeStyle = '#1a1210'; g.lineWidth = sex === 'f' ? 4 : 3; g.beginPath(); g.ellipse(x, ey, 16, sex === 'f' ? 20 : 17, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      if (sex === 'f') { g.beginPath(); g.moveTo(x + (x < w / 2 ? -16 : 16), ey - 6); g.lineTo(x + (x < w / 2 ? -22 : 22), ey - 12); g.stroke(); }
      g.lineWidth = 3; g.beginPath(); g.moveTo(x - 12, ey - 26); g.quadraticCurveTo(x, ey - (sex === 'f' ? 32 : 30), x + 12, ey - 27); g.stroke();
    }
    g.fillStyle = 'rgba(240,120,120,.35)'; for (const x of ex) { g.beginPath(); g.ellipse(x + (x < w / 2 ? -6 : 6), ey + 24, 9, 4, 0, 0, 6.29); g.fill(); }
    g.strokeStyle = '#7a3b30'; g.lineWidth = 2.5; g.beginPath(); g.arc(w / 2, h * 0.8, 7, 0.2, Math.PI - 0.2); g.stroke();
  }, { repeat: false }));
}
// sprite rond doux (étincelles, lueurs)
export const glowDot = () => once('dot', () => canvas(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, { repeat: false }));
// étendard (drapeau aux couleurs de Valoria)
export const banner = (a = '#1e3a8a', b = '#eab308') => once('ban' + a + b, () => canvas(64, 128, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.beginPath(); g.moveTo(w / 2, 30); g.lineTo(w / 2 + 16, 60); g.lineTo(w / 2, 90); g.lineTo(w / 2 - 16, 60); g.fill(); g.fillRect(0, 0, w, 8); }));

// feuillage (atlas 2 cases) : gauche = grappe de feuilles, droite = fronde de fougère. Fond transparent (alphaTest).
export const leaves = () => once('leaves', () => canvas(512, 256, (g, w, h) => {
  const r = rng(77), leaf = (x, y, s, a, l) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `hsl(${95 + r() * 30},${45 + r() * 20}%,${l}%)`; g.beginPath(); g.ellipse(0, 0, s * 0.42, s, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(20,40,10,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.stroke(); g.restore(); };
  // grappe : plus sombre au centre, plus claire au bord (lumière qui traverse)
  for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 110, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; leaf(x, y, 7 + r() * 8, a + 1.57 + (r() - 0.5), 22 + d / 110 * 30 + r() * 8); }
  // fougère : tige courbée + folioles
  g.strokeStyle = '#3f5f1f'; g.lineWidth = 3; g.beginPath(); g.moveTo(384, 250); g.quadraticCurveTo(370, 120, 400, 8); g.stroke();
  for (let i = 0; i < 30; i++) { const t = i / 30, y = 245 - t * 235, x = 384 - Math.sin(t * 2) * 8 + t * 16, s = (1 - t) * 34 + 6; for (const sd of [-1, 1]) { g.save(); g.translate(x, y); g.rotate(sd * 1.15 - 0.2); g.fillStyle = `hsl(${100 + r() * 15},50%,${28 + t * 18}%)`; g.beginPath(); g.ellipse(0, -s / 2, 4 + (1 - t) * 3, s / 2, 0, 0, 6.283); g.fill(); g.restore(); } }
}, { repeat: false }));
