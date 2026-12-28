// =====================================================================
//  Touches personnalisées + sensibilité souris, pour tous les jeux.
//  Les jeux lisent toujours leurs touches par défaut (e.code) : on traduit
//  ici la touche physique choisie par le joueur en touche « par défaut »
//  avant que le jeu ne voie l'événement (écoute en phase de capture).
// =====================================================================
const MOVE = [['KeyW', 'Avancer / haut'], ['KeyS', 'Reculer / bas'], ['KeyA', 'Gauche'], ['KeyD', 'Droite']];
const digits = (n, label) => Array.from({ length: n }, (_, i) => [`Digit${i + 1}`, `${label} ${i + 1}`]);
const ZB = [...MOVE, ['ShiftLeft', 'Sprint'], ['Space', 'Saut'], ['KeyQ', 'S’accroupir'], ['KeyR', 'Recharger'], ['KeyE', 'Capacité'],
  ['KeyB', 'Boutique'], ['KeyG', 'Grenade'], ['KeyV', 'Molotov'], ['KeyX', 'Mine'], ['KeyT', 'Tourelle'], ['KeyF', 'Barricade'], ['KeyH', 'Soin'],
  ['KeyC', 'Véhicule'], ['Enter', 'Passer l’attente'], ['KeyN', 'Construire un mur (défense)'], ['KeyK', 'Construire un piège (défense)'],
  ['KeyL', 'Construire un projecteur (défense)'], ['KeyU', 'Réparer (défense)'], ...digits(9, 'Arme')];
const FPS = [...MOVE, ['ShiftLeft', 'Sprint'], ['Space', 'Saut'], ['KeyC', 'S’accroupir / glissade'], ['KeyR', 'Recharger'], ['KeyE', 'Capacité'],
  ['KeyG', 'Grenade'], ['KeyB', 'Agents (manches)'], ['Tab', 'Scores'], ...digits(6, 'Arme')];
export const ACTIONS = {
  zombie: ZB, zombie3d: [...ZB, ['KeyP', 'Vue 1re / 3e personne']], arena: FPS, tactical: FPS,
  royale: [...MOVE, ['KeyE', 'Ramasser / ouvrir'], ['KeyF', 'Véhicule'], ['KeyR', 'Recharger'], ['Digit1', 'Arme 1'], ['Digit2', 'Arme 2'], ['KeyH', 'Bandage'], ['KeyJ', 'Trousse de soin']],
  quest: [...MOVE, ['KeyQ', 'Compétence 1'], ['KeyE', 'Compétence 2'], ['Digit1', 'Potion de vie'], ['Digit2', 'Potion de mana'], ['KeyI', 'Inventaire'],
    ['KeyT', 'Talents'], ['KeyM', 'Monture'], ['KeyP', 'Métiers'], ['KeyO', 'Familiers'], ['Enter', 'Discussion']],
  fallrace: [...MOVE, ['Space', 'Saut'], ['ShiftLeft', 'Plongeon'], ['KeyC', 'Costumes']],
  towers: [['Space', 'Lancer la vague'], ['KeyH', 'Pouvoir du héros']],
  chess: [['ArrowLeft', 'Coup précédent'], ['ArrowRight', 'Coup suivant'], ['KeyF', 'Retourner l’échiquier']],
  blackjack: [['Enter', 'Prêt (mise)']],
  aethoria: [...MOVE, ['ShiftLeft', 'Courir / galoper'], ['Space', 'Sauter (maintenir = saut chargé, en vol = monter)'], ['KeyQ', 'Descendre (vol)'], ['KeyZ', 'Dash'], ['KeyF', 'Esquive'], ['KeyX', 'Parer (maintenir)'], ...digits(9, 'Barre, case'), ['Digit0', 'Barre, case 10'],
    ['KeyR', 'Monture : capacité 1'], ['KeyY', 'Monture : capacité 2'], ['KeyU', 'Monture : capacité 3'], ['KeyT', 'Torche'], ['KeyH', 'Potion de vie'], ['KeyJ', 'Potion de mana'],
    ['KeyB', 'Parchemin de retour'], ['KeyE', 'Parler / entrer / miner / ramasser'], ['KeyG', 'Monter / descendre'], ['KeyN', 'Montures'], ['KeyP', 'Grimoire et barre'], ['KeyO', 'Invocations'], ['KeyK', 'Menu développeur (monde de test)'], ['Tab', 'Cible suivante'], ['KeyI', 'Sac et équipement'], ['KeyC', 'Personnage'], ['KeyL', 'Quêtes'], ['KeyM', 'Carte et options'], ['KeyV', 'Emote victoire'], ['Enter', 'Discussion']],
};
// Jeux où la souris (ou le glisser) tourne la caméra
export const SENS_GAMES = new Set(['arena', 'tactical', 'zombie3d', 'mmo', 'aethoria']);

let game = null, map = {}, waiting = null, layout = null;
navigator.keyboard?.getLayoutMap?.().then(m => { layout = m; }).catch(() => {});
const get = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
export const binds = (g = game) => { try { return JSON.parse(get('kb:' + g, '{}')) || {}; } catch { return {}; } };

// Table touche physique → touche par défaut (null = touche désactivée car déplacée ailleurs)
export function buildMap(acts, b) {
  const m = {};
  for (const [d] of acts) if (b[d] && b[d] !== d) m[d] = null;
  for (const [d] of acts) if (b[d] && b[d] !== d) m[b[d]] = d;
  return m;
}
// Change la touche d'une action ; si la touche est déjà prise, les deux actions échangent leurs touches
export function rebind(acts, b, def, code) {
  const cur = d => b[d] ?? d, old = cur(def), other = acts.find(([d]) => d !== def && cur(d) === code);
  const n = { ...b, [def]: code };
  if (other) n[other[0]] = old;
  for (const k in n) if (n[k] === k) delete n[k];
  return n;
}
export function setGame(id) { game = id; map = ACTIONS[id] && id !== 'mmo' ? buildMap(ACTIONS[id], binds(id)) : {}; }
export const has = (g = game) => !!ACTIONS[g] || SENS_GAMES.has(g);
export const sens = (g = game) => +get('kb-sens:' + g, g === 'arena' || g === 'tactical' ? get('ar-sens', 1) : 1) || 1;
// Nom lisible de la touche que le joueur utilise pour l'action « code »
export const kn = code => keyName(binds()[code] ?? code);
export function keyName(c) {
  const N = { Space: 'Espace', ShiftLeft: 'Maj', ShiftRight: 'Maj droite', ControlLeft: 'Ctrl', ControlRight: 'Ctrl droite', AltLeft: 'Alt', Tab: 'Tab', Enter: 'Entrée',
    Escape: 'Échap', Backspace: 'Retour', CapsLock: 'Verr. maj', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  if (N[c]) return N[c];
  if (/^Digit\d$/.test(c)) return c.slice(5);
  if (/^Numpad/.test(c)) return 'Pavé ' + c.slice(6);
  const l = layout?.get(c);
  return (l && l.trim() ? l : c.replace(/^Key/, '')).toUpperCase();
}
const KEYV = c => /^Key[A-Z]$/.test(c) ? c.slice(3).toLowerCase() : /^Digit\d$/.test(c) ? c.slice(5) : c === 'Space' ? ' ' : c.replace(/(Left|Right)$/, '');

let synth = false;
function remap(e) {
  if (synth) return;
  if (waiting) { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown') waiting(e.code); return; }
  if (!(e.code in map) || e.target.closest?.('input,textarea,[contenteditable]')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const v = map[e.code];
  if (!v) return;
  synth = true;
  try { e.target.dispatchEvent(new KeyboardEvent(e.type, { code: v, key: KEYV(v), repeat: e.repeat, bubbles: true, cancelable: true, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey })); }
  finally { synth = false; }
}
if (typeof window !== 'undefined') { addEventListener('keydown', remap, true); addEventListener('keyup', remap, true); }

// ---------------- Panneau « Touches & sensibilité » ----------------
export function openPanel(parent = document.body) {
  if (!has()) return;
  document.exitPointerLock?.();
  document.querySelector('.kb-panel')?.remove();
  const g = game, acts = ACTIONS[g] && g !== 'mmo' ? ACTIONS[g] : [];
  const el = document.createElement('div'); el.className = 'kb-panel';
  const draw = () => {
    const b = binds(g), s = sens(g);
    el.innerHTML = `<div class="kb-box" role="dialog" aria-label="Touches et sensibilité"><h2>⌨️ Touches et sensibilité</h2>
      ${SENS_GAMES.has(g) ? `<label class="kb-sens">Sensibilité de la souris <input type="range" min="0.2" max="3" step="0.05" value="${s}"><b>${s.toFixed(2)}</b></label>` : ''}
      ${g === 'mmo' ? '<p class="kb-note">Les touches de ce jeu se changent dans son menu Options.</p>' : ''}
      ${acts.length ? `<p class="kb-note">Clique sur une touche puis appuie sur la nouvelle. Si elle est déjà prise, les deux actions échangent leurs touches.</p>
      <div class="kb-list">${acts.map(([d, label]) => `<div class="kb-row"><span>${label}</span><button class="kb-key ${b[d] ? 'mod' : ''}" data-d="${d}">${keyName(b[d] ?? d)}</button></div>`).join('')}</div>` : ''}
      <div class="kb-foot">${acts.length ? '<button class="gk-btn ghost" data-reset>Touches par défaut</button>' : ''}<button class="gk-btn primary" data-ok>Fermer</button></div></div>`;
    el.querySelectorAll('[data-d]').forEach(btn => btn.onclick = () => {
      btn.textContent = 'Appuie…'; btn.classList.add('wait');
      waiting = code => {
        waiting = null;
        if (code !== 'Escape') { put('kb:' + g, JSON.stringify(rebind(acts, binds(g), btn.dataset.d, code))); setGame(g); dispatchEvent(new Event('kb-change')); }
        draw();
      };
    });
    const r = el.querySelector('input[type=range]');
    if (r) r.oninput = () => { put('kb-sens:' + g, r.value); r.nextElementSibling.textContent = (+r.value).toFixed(2); };
    el.querySelector('[data-reset]')?.addEventListener('click', () => { put('kb:' + g, null); setGame(g); dispatchEvent(new Event('kb-change')); draw(); });
    el.querySelector('[data-ok]').onclick = close;
  };
  const close = () => { waiting = null; el.remove(); };
  el.onclick = e => { if (e.target === el) close(); };
  draw();
  parent.appendChild(el);
}
if (typeof document !== 'undefined' && !document.getElementById('kb-css')) {
  const st = document.createElement('style'); st.id = 'kb-css';
  st.textContent = `.kb-panel { position:fixed; inset:0; z-index:9999; background:rgba(0,0,0,.6); display:grid; place-items:center; padding:16px; }
.kb-box { background:#17181c; color:#efe9de; border:1px solid #2c2e35; border-radius:14px; padding:18px; width:min(460px,100%); max-height:88vh; overflow:auto; font:14px system-ui,sans-serif; }
.kb-box h2 { margin:0 0 10px; font-size:18px; } .kb-note { color:#a1a1aa; margin:6px 0 10px; font-size:13px; }
.kb-sens { display:flex; align-items:center; gap:10px; margin:6px 0 12px; } .kb-sens input { flex:1; } .kb-sens b { width:38px; text-align:right; }
.kb-row { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:5px 0; border-bottom:1px solid #24262c; }
.kb-key { min-width:76px; padding:6px 10px; border-radius:8px; border:1px solid #3a3d46; background:#22242a; color:inherit; font:600 13px system-ui; cursor:pointer; }
.kb-key.mod { border-color:#e0a84a; color:#e0a84a; } .kb-key.wait { background:#e0a84a; color:#17181c; }
.kb-foot { display:flex; gap:8px; justify-content:flex-end; margin-top:14px; }`;
  document.head.appendChild(st);
}
