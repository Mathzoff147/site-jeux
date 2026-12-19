// =====================================================================
//  Sons réalistes des jeux zombie (2D et 3D) — tout est synthétisé
//  (aucun fichier) : coups de feu en couches (claquement, corps, souffle
//  grave, écho), voix de zombies par formants, explosions, rechargements
//  calés sur la durée réelle, pas selon le sol, ambiance (vent, pluie,
//  feu, bourdonnement), stéréo selon la position et réverbération.
//  Réutilise le contexte audio et le bouton muet de kit.sfx.
// =====================================================================
import { sfx } from './kit.js';

let A = null, out, verbIn, white, brown, amb = null;
const R = (a, b) => a + Math.random() * (b - a);

function ctx() {
  if (sfx.muted) return null;
  const a = sfx.init(); if (!a) return null;
  if (a.state === 'suspended') a.resume();
  if (A !== a) setup(a);
  return a;
}
function buf(a, sec, fill) { const b = a.createBuffer(2, a.sampleRate * sec, a.sampleRate); for (let c = 0; c < 2; c++) fill(b.getChannelData(c), a.sampleRate); return b; }
function setup(a) {
  A = a; out = a.createGain(); out.gain.value = 1.1;
  const comp = a.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2; // évite la saturation quand tout tire
  out.connect(comp).connect(sfx.master);
  white = buf(a, 2, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  brown = buf(a, 2, d => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } });
  // réverbération : réponse impulsionnelle synthétique (bruit à décroissance exponentielle)
  const verb = a.createConvolver(); verb.buffer = buf(a, 2.4, (d, sr) => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2) * (i < sr * 0.01 ? i / (sr * 0.01) : 1); });
  verbIn = a.createGain(); verbIn.gain.value = 0.5; verbIn.connect(verb).connect(out);
}
// bus d'un son : volume, stéréo, filtre de distance, part de réverbération
function bus(a, vol, pan = 0, wet = 0.25) {
  const g = a.createGain(); g.gain.value = vol;
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700 + 18000 * Math.pow(Math.min(1, vol * 1.4), 1.6); // loin = étouffé
  const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
  g.connect(lp).connect(p).connect(out);
  const s = a.createGain(); s.gain.value = wet * (1.4 - Math.min(1, vol)); p.connect(s).connect(verbIn); // plus c'est loin, plus on entend l'écho
  return g;
}
function env(a, node, dst, t, g, att, dec) { const e = a.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + att); e.gain.exponentialRampToValueAtTime(0.0001, t + att + dec); node.connect(e).connect(dst); return e; }
function noise(a, dst, { t, f = 1000, f1, q = 1, type = 'bandpass', g = 0.5, att = 0.001, d = 0.1, b = white }) {
  const n = a.createBufferSource(); n.buffer = b; n.loop = true; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + att + d); fl.Q.value = q;
  n.connect(fl); env(a, fl, dst, t, g, att, d); n.start(t, Math.random() * 1.5); n.stop(t + att + d + 0.05);
}
function tone(a, dst, { t, type = 'sine', f = 200, f1, g = 0.3, att = 0.002, d = 0.1 }) {
  const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + att + d);
  env(a, o, dst, t, g, att, d); o.start(t); o.stop(t + att + d + 0.05);
}

// ---------------- armes ----------------
// [claquement Hz, gain, durée] · [corps Hz, Q, gain, durée] · [grave Hz départ, arrivée, gain, durée] · [écho Hz, gain, durée]
const GUN = {
  pistolet: [[4500, 0.5, 0.02], [1600, 0.9, 0.7, 0.09], [160, 50, 0.5, 0.08], [900, 0.25, 0.35]],
  revolver: [[3500, 0.7, 0.03], [1100, 0.8, 1, 0.14], [120, 40, 0.9, 0.14], [700, 0.4, 0.7]],
  smg: [[5200, 0.35, 0.015], [1900, 1, 0.5, 0.055], [180, 60, 0.35, 0.05], [1000, 0.14, 0.2]],
  doubleuzi: [[5600, 0.32, 0.014], [2100, 1, 0.45, 0.05], [190, 60, 0.3, 0.045], [1100, 0.12, 0.18]],
  fusil: [[6000, 0.7, 0.02], [1400, 0.8, 0.8, 0.08], [140, 45, 0.6, 0.09], [800, 0.35, 0.5]],
  minigun: [[5000, 0.3, 0.012], [1300, 0.9, 0.45, 0.045], [130, 50, 0.35, 0.05], [800, 0.1, 0.15]],
  pompe: [[3000, 0.6, 0.03], [700, 0.6, 1.1, 0.22], [90, 35, 1, 0.2], [500, 0.5, 0.9]],
  pompeauto: [[3200, 0.55, 0.025], [760, 0.6, 1, 0.18], [95, 35, 0.9, 0.16], [550, 0.4, 0.6]],
  sniper: [[7000, 1, 0.03], [1000, 0.7, 1.1, 0.16], [100, 30, 1, 0.22], [600, 0.6, 1.5]],
};
function gun(w, vol = 1, pan = 0) {
  const a = ctx(); if (!a || vol < 0.02) return;
  const t = a.currentTime, o = bus(a, vol, pan, w === 'sniper' ? 0.6 : 0.3), P = GUN[w], j = R(0.94, 1.06);
  if (P) {
    const [c, b, l, e] = P;
    noise(a, o, { t, f: c[0] * j, type: 'highpass', q: 0.7, g: c[1], d: c[2] });
    noise(a, o, { t, f: b[0] * j, f1: b[0] * 0.45, q: b[1], g: b[2], d: b[3] });
    tone(a, o, { t, f: l[0] * j, f1: l[1], g: l[2], d: l[3] });
    noise(a, o, { t: t + 0.01, f: e[0], type: 'lowpass', g: e[1], att: 0.02, d: e[2], b: brown });
    if (w === 'pompe') { mech(a, o, t + 0.38, 0.5); mech(a, o, t + 0.52, 0.6); } // pompe qu'on arme
    if (w === 'sniper') { mech(a, o, t + 0.55, 0.4); mech(a, o, t + 0.75, 0.5); } // culasse
    if (Math.random() < 0.6 && w !== 'pompe' && w !== 'pompeauto') { const tt = t + R(0.28, 0.5); tone(a, o, { t: tt, f: R(3200, 4800), g: 0.05, d: 0.05 }); tone(a, o, { t: tt + R(0.06, 0.12), f: R(3000, 4500), g: 0.03, d: 0.04 }); } // douille qui tinte
    return;
  }
  switch (w) {
    case 'clouteuse': noise(a, o, { t, f: 2500, q: 2, g: 0.5, d: 0.05 }); tone(a, o, { t, f: 2200, g: 0.12, d: 0.1 }); noise(a, o, { t: t + 0.03, f: 6000, type: 'highpass', g: 0.18, d: 0.12 }); break;
    case 'arbalete': tone(a, o, { t, type: 'triangle', f: 230, f1: 170, g: 0.35, d: 0.22 }); noise(a, o, { t, f: 1600, f1: 500, q: 1.5, g: 0.3, d: 0.25 }); mech(a, o, t, 0.4); break;
    case 'lanceflammes': noise(a, o, { t, f: 700, type: 'lowpass', g: 0.35, att: 0.02, d: 0.12, b: brown }); noise(a, o, { t, f: 2500, q: 1, g: 0.08, d: 0.06 }); if (Math.random() < 0.4) noise(a, o, { t: t + R(0, 0.05), f: 4000, type: 'highpass', g: 0.15, d: 0.01 }); break;
    case 'lancegrenades': tone(a, o, { t, f: 190, f1: 60, g: 0.8, d: 0.15 }); noise(a, o, { t, f: 400, type: 'lowpass', g: 0.5, d: 0.12 }); mech(a, o, t + 0.3, 0.4); break;
    case 'roquette': tone(a, o, { t, f: 120, f1: 40, g: 0.9, d: 0.2 }); noise(a, o, { t, f: 900, f1: 2500, q: 0.8, g: 0.55, att: 0.04, d: 0.9 }); noise(a, o, { t, f: 300, type: 'lowpass', g: 0.6, d: 0.5, b: brown }); break;
    case 'scie': tone(a, o, { t, type: 'sawtooth', f: 320, f1: 260, g: 0.12, d: 0.3 }); noise(a, o, { t, f: 3200, q: 3, g: 0.2, d: 0.3 }); break;
    case 'acide': tone(a, o, { t, f: 420, f1: 180, g: 0.3, d: 0.15 }); noise(a, o, { t, f: 900, type: 'lowpass', g: 0.4, d: 0.2 }); for (let i = 0; i < 3; i++) tone(a, o, { t: t + 0.05 + i * 0.05, f: R(500, 900), f1: R(900, 1400), g: 0.08, d: 0.04 }); break;
    case 'laser': tone(a, o, { t, type: 'sawtooth', f: 2200, f1: 280, g: 0.16, d: 0.16 }); tone(a, o, { t, f: 140, f1: 70, g: 0.3, d: 0.12 }); noise(a, o, { t, f: 5000, type: 'highpass', g: 0.1, d: 0.05 }); break;
    case 'plasma': tone(a, o, { t, f: 680, f1: 110, g: 0.4, d: 0.22 }); tone(a, o, { t, type: 'square', f: 90, f1: 50, g: 0.12, d: 0.18 }); noise(a, o, { t, f: 1800, q: 2, g: 0.15, d: 0.15 }); break;
    case 'tesla': for (let i = 0; i < 7; i++) noise(a, o, { t: t + R(0, 0.25), f: R(3000, 7000), type: 'highpass', g: R(0.15, 0.35), d: R(0.005, 0.02) }); tone(a, o, { t, type: 'sawtooth', f: 60, g: 0.12, att: 0.01, d: 0.3 }); break;
    case 'railgun': tone(a, o, { t, f: 380, f1: 3200, g: 0.12, att: 0.01, d: 0.12 }); noise(a, o, { t: t + 0.1, f: 7000, type: 'highpass', g: 0.9, d: 0.04 }); tone(a, o, { t: t + 0.1, f: 90, f1: 28, g: 1, d: 0.4 }); noise(a, o, { t: t + 0.12, f: 600, type: 'lowpass', g: 0.6, att: 0.02, d: 1.2, b: brown }); break;
    case 'cryo': noise(a, o, { t, f: 6000, type: 'highpass', g: 0.25, d: 0.09 }); tone(a, o, { t, f: R(2400, 3600), g: 0.05, d: 0.2 }); break;
    case 'katana': case 'machette': case 'swish': noise(a, o, { t, f: 600, f1: 2600, q: 2.5, g: 0.45, att: 0.05, d: 0.16 }); break;
    case 'turret': gun('smg', vol * 0.8, pan); break;
    default: gun('pistolet', vol, pan);
  }
}
// petit bruit mécanique (culasse, déclic, chargeur)
function mech(a, o, t, g = 0.4) { noise(a, o, { t, f: R(2200, 3400), q: 6, g, d: 0.02 }); noise(a, o, { t: t + 0.015, f: R(900, 1400), q: 4, g: g * 0.6, d: 0.03 }); }
// rechargement découpé sur sa vraie durée
function reload(dur = 1.5, melee = false) {
  const a = ctx(); if (!a || melee) return; const t = a.currentTime, o = bus(a, 0.7, 0, 0.1);
  mech(a, o, t, 0.35); noise(a, o, { t: t + 0.12, f: 1600, q: 2, g: 0.15, att: 0.02, d: 0.1 }); // chargeur qui sort
  mech(a, o, t + dur * 0.62, 0.55); noise(a, o, { t: t + dur * 0.62, f: 900, q: 3, g: 0.3, d: 0.05 }); // chargeur qui rentre
  mech(a, o, t + dur * 0.86, 0.5); mech(a, o, t + dur * 0.93, 0.6); // culasse
}

// ---------------- voix (formants) ----------------
const VOW = { o: [[450, 8, 1], [800, 9, 0.6], [2500, 12, 0.2]], a: [[750, 7, 1], [1200, 8, 0.7], [2600, 12, 0.25]], u: [[350, 8, 1], [650, 9, 0.5], [2300, 12, 0.15]], i: [[350, 9, 0.6], [2200, 10, 1], [3000, 12, 0.5]] };
function voice(a, o, { t, f0, f1 = f0 * 0.8, d, vow = 'o', growl = 28, breath = 0.3, g = 0.5, dist = 0 }) {
  const src = a.createOscillator(); src.type = 'sawtooth'; src.frequency.setValueAtTime(f0, t); src.frequency.exponentialRampToValueAtTime(f1, t + d);
  const jit = a.createOscillator(), jg = a.createGain(); jit.frequency.value = R(4, 9); jg.gain.value = f0 * 0.06; jit.connect(jg).connect(src.frequency); // voix chevrotante
  const am = a.createGain(), lfo = a.createOscillator(), lg = a.createGain(); lfo.type = 'square'; lfo.frequency.value = growl; lg.gain.value = 0.35; am.gain.value = 0.65; lfo.connect(lg).connect(am.gain); // grognement
  const sum = a.createGain(); src.connect(am);
  const n = a.createBufferSource(); n.buffer = white; n.loop = true; const ng = a.createGain(); ng.gain.value = breath; n.connect(ng);
  let shp = am; if (dist) { const ws = a.createWaveShaper(), c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * dist); } ws.curve = c; am.connect(ws); shp = ws; }
  for (const [f, q, k] of VOW[vow]) { const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * R(0.92, 1.08); bp.Q.value = q; const kg = a.createGain(); kg.gain.value = k * 3; shp.connect(bp); ng.connect(bp); bp.connect(kg).connect(sum); }
  const e = a.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + Math.min(0.12, d * 0.3)); e.gain.setValueAtTime(g, t + d * 0.6); e.gain.exponentialRampToValueAtTime(0.0001, t + d); sum.connect(e).connect(o);
  for (const s of [src, jit, lfo, n]) { s.start(t); s.stop(t + d + 0.05); }
}
function groan(type = 'normal', vol = 0.5, pan = 0) {
  const a = ctx(); if (!a || vol < 0.02) return; const t = a.currentTime, o = bus(a, vol, pan, 0.35);
  switch (type) {
    case 'chien': for (let i = 0; i < 2; i++) voice(a, o, { t: t + i * R(0.16, 0.22), f0: R(280, 340), f1: 200, d: 0.14, vow: 'a', growl: 45, breath: 0.6, g: 0.6 }); break;
    case 'rats': for (let i = 0; i < 4; i++) tone(a, o, { t: t + R(0, 0.4), f: R(3000, 4200), f1: R(4200, 5200), g: 0.08, d: 0.05 }); break;
    case 'rapide': case 'enrage': voice(a, o, { t, f0: R(130, 170), f1: R(90, 110), d: R(0.4, 0.6), vow: 'a', growl: 38, breath: 0.7, g: 0.55 }); break;
    case 'hurleur': case 'scream': voice(a, o, { t, f0: R(520, 640), f1: R(800, 950), d: 0.9, vow: 'i', growl: 0.1, breath: 0.4, g: 0.7, dist: 2 }); break;
    case 'boss': case 'roar': voice(a, o, { t, f0: R(48, 62), f1: 38, d: 1.8, vow: 'o', growl: 22, breath: 0.5, g: 0.9, dist: 4 }); tone(a, o, { t, f: 50, f1: 32, g: 0.6, att: 0.1, d: 1.6 }); break;
    case 'death': voice(a, o, { t, f0: R(110, 130), f1: 60, d: 0.8, vow: 'u', growl: 18, breath: 0.4, g: 0.55 }); break;
    case 'zdie': voice(a, o, { t, f0: R(80, 110), f1: 45, d: R(0.4, 0.6), vow: 'u', growl: 16, breath: 0.6, g: 0.4 }); noise(a, o, { t: t + 0.05, f: 600, type: 'lowpass', g: 0.25, d: 0.15 }); break;
    case 'hurt': voice(a, o, { t, f0: R(140, 170), f1: 110, d: 0.18, vow: 'u', growl: 0.1, breath: 0.3, g: 0.6 }); break;
    case 'snarl': voice(a, o, { t, f0: R(150, 200), f1: 110, d: 0.35, vow: 'a', growl: 50, breath: 0.8, g: 0.5 }); break;
    default: voice(a, o, { t, f0: R(72, 110), f1: R(55, 80), d: R(0.8, 1.4), vow: Math.random() < 0.5 ? 'o' : 'u', growl: R(20, 32), breath: 0.35, g: 0.5 });
  }
}

// ---------------- impacts, explosions, divers ----------------
function play(kind, vol = 1, pan = 0) {
  const a = ctx(); if (!a || vol < 0.02) return; const t = a.currentTime;
  switch (kind) {
    case 'boom': { const o = bus(a, vol, pan, 0.55);
      tone(a, o, { t, f: 58, f1: 26, g: 1, att: 0.005, d: 1.3 }); noise(a, o, { t, f: 260, type: 'lowpass', g: 1, att: 0.004, d: 1.6, b: brown }); noise(a, o, { t, f: 2200, type: 'highpass', g: 0.5, d: 0.06 });
      for (let i = 0; i < 12; i++) noise(a, o, { t: t + R(0.15, 1.3), f: R(1800, 5000), q: 3, g: R(0.04, 0.12), d: R(0.01, 0.04) }); break; } // débris qui retombent
    case 'flesh': { const o = bus(a, vol, pan, 0.05); noise(a, o, { t, f: R(700, 1100), f1: 300, q: 1.2, g: 0.35, d: 0.06 }); noise(a, o, { t, f: 220, type: 'lowpass', g: 0.35, d: 0.08 }); break; }
    case 'empty': { const o = bus(a, vol, pan, 0.05); noise(a, o, { t, f: 3200, q: 6, g: 0.4, d: 0.015 }); tone(a, o, { t, f: 2600, g: 0.04, d: 0.03 }); break; }
    case 'spit': { const o = bus(a, vol, pan, 0.2); noise(a, o, { t, f: 1200, f1: 400, q: 1, g: 0.4, d: 0.18 }); break; }
    case 'dirt': { const o = bus(a, vol, pan, 0.3); noise(a, o, { t, f: 300, type: 'lowpass', g: 0.8, att: 0.02, d: 0.7, b: brown }); for (let i = 0; i < 6; i++) noise(a, o, { t: t + R(0.05, 0.5), f: R(800, 2000), q: 2, g: 0.12, d: 0.03 }); break; }
    case 'horde': for (let i = 0; i < 5; i++) setTimeout(() => groan('normal', vol * R(0.15, 0.35), R(-0.9, 0.9)), i * R(150, 350)); break; // chœur lointain
  }
}

// pas du joueur selon le sol
function step(surface, vol = 0.3) {
  const a = ctx(); if (!a) return; const t = a.currentTime, o = bus(a, vol, 0, 0.05);
  if (surface === 'snow') { for (let i = 0; i < 3; i++) noise(a, o, { t: t + i * 0.018, f: R(2500, 4000), type: 'highpass', g: 0.18, d: 0.03 }); }
  else if (surface === 'forest') { noise(a, o, { t, f: 500, type: 'lowpass', g: 0.3, d: 0.06 }); for (let i = 0; i < 2; i++) noise(a, o, { t: t + R(0, 0.04), f: R(3000, 5000), q: 4, g: 0.06, d: 0.01 }); }
  else if (surface === 'indoor') { noise(a, o, { t, f: 1900, q: 3, g: 0.2, d: 0.025 }); noise(a, o, { t, f: 180, type: 'lowpass', g: 0.25, d: 0.05 }); }
  else { noise(a, o, { t, f: 420, type: 'lowpass', g: 0.32, d: 0.06 }); noise(a, o, { t, f: 3000, type: 'highpass', g: 0.04, d: 0.03 }); }
}

// ---------------- ambiance continue ----------------
function loopSrc(a, b, dst, type, f, g) { const n = a.createBufferSource(); n.buffer = b; n.loop = true; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const gg = a.createGain(); gg.gain.value = g; n.connect(fl).connect(gg).connect(dst); n.start(0, Math.random()); return { n, fl, gg }; }
function ambience(theme, night = 0) {
  const a = ctx(); if (!a) return;
  if (!amb) {
    const o = a.createGain(); o.gain.value = 0; o.gain.setTargetAtTime(1, a.currentTime, 1.5); o.connect(out);
    amb = { o, wind: loopSrc(a, brown, o, 'lowpass', 380, 0), rain: loopSrc(a, white, o, 'highpass', 1400, 0), fire: loopSrc(a, brown, o, 'lowpass', 900, 0), hum: null, next: 0, crack: 0 };
    const h = a.createOscillator(), h2 = a.createOscillator(), hg = a.createGain(); h.frequency.value = 60; h2.frequency.value = 120; hg.gain.value = 0; h.connect(hg); h2.connect(hg); hg.connect(o); h.start(); h2.start(); amb.hum = { h, h2, hg };
  }
  const T = a.currentTime, inside = ['lab', 'zero', 'hospital'].includes(theme), set = (p, v) => p.setTargetAtTime(v, T, 0.8);
  set(amb.wind.gg.gain, inside ? 0.01 : theme === 'snow' ? 0.09 : 0.05); amb.wind.fl.frequency.setTargetAtTime(300 + Math.sin(T * 0.13) * 150 + Math.sin(T * 0.41) * 60, T, 0.5); // rafales
  set(amb.rain.gg.gain, !inside && theme !== 'snow' && night > 0.5 ? 0.045 * night : 0);
  set(amb.fire.gg.gain, theme === 'fire' ? 0.06 : 0);
  set(amb.hum.hg.gain, inside ? 0.012 : 0);
  if (theme === 'fire' && T > amb.crack) { amb.crack = T + R(0.05, 0.3); noise(a, amb.o, { t: T, f: R(2000, 6000), type: 'highpass', g: R(0.02, 0.06), d: R(0.005, 0.02) }); } // crépitements
  if (T > amb.next) { amb.next = T + R(6, 14); if (amb.next > 8) groan(Math.random() < 0.15 ? 'scream' : 'normal', R(0.05, 0.12), R(-1, 1)); } // grognements lointains
}
function stopAmbience() { if (!amb || !A) return; const o = amb.o, x = amb; o.gain.setTargetAtTime(0, A.currentTime, 0.3); setTimeout(() => { for (const s of [x.wind.n, x.rain.n, x.fire.n, x.hum.h, x.hum.h2]) try { s.stop(); } catch { } o.disconnect(); }, 1500); amb = null; }

export const zsound = { gun, reload, groan, play, step, ambience, stopAmbience };
