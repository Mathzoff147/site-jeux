// =====================================================================
//  Icônes au trait (dessins inspirés de lucide, 24×24, trait 1,5).
//  iconify() remplace les emoji d'interface (titres, boutons, filtres,
//  étiquettes) par ces icônes. Le contenu (avatars, objets, succès,
//  jeux) n'est pas touché, et l'intérieur des jeux (#game) non plus.
// =====================================================================
const P = {
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6 6 0 0 1 3.5 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6v4H9z"/>',
  medal: '<circle cx="12" cy="15" r="5"/><path d="M8.5 11 6 3h4l2 5 2-5h4l-2.5 8"/>',
  gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8H8.5a2.5 2.5 0 1 1 0-5C11 3 12 8 12 8zM12 8h3.5a2.5 2.5 0 1 0 0-5C13 3 12 8 12 8z"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 0 0-4V6H3z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
  news: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  send: '<path d="M21 3 3 10.5l7 2.5 2.5 7z"/><path d="m21 3-11 10"/>',
  save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
  pencil: '<path d="m4 20 1-5L16 4l4 4L9 19z"/><path d="m14 6 4 4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  gamepad: '<path d="M7 8h10a5 5 0 0 1 4.6 7l-.8 2a2.5 2.5 0 0 1-4.3.5L15 16H9l-1.5 1.5a2.5 2.5 0 0 1-4.3-.5l-.8-2A5 5 0 0 1 7 8z"/><path d="M8 11v3M6.5 12.5h3M15.5 12h.01M17.5 13.5h.01"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7M3 11v4c0 1.7 2.7 3 6 3 1 0 2-.1 2.8-.4"/><ellipse cx="16" cy="15" rx="5" ry="2.5"/><path d="M11 15v3c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-3"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 0-5.4 5.2L4 16.8 7.2 20l5.1-5.1a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-2.4z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  folder: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.5 18.3 12 21c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01"/>',
  trending: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  share: '<path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v8h14v-8"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/>',
  hammer: '<path d="m14 10-9.5 9.5a1.4 1.4 0 0 1-2-2L12 8"/><path d="M11 7l4-4 6 6-4 4z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  volume: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  spade: '<path d="M12 3C9 7 4 9.5 4 13.5a4 4 0 0 0 7 2.6L10 21h4l-1-4.9a4 4 0 0 0 7-2.6C20 9.5 15 7 12 3z"/>',
  party: '<path d="m4 20 4-11 7 7z"/><path d="M14 4v2M19 9h2M17.5 5.5 16 7M12 9c1-2 3-3 3-3M15 12c2-1 3-3 3-3"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
  crosshair: '<circle cx="12" cy="12" r="8"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  castle: '<path d="M4 21V9h3V6h3v3h4V6h3v3h3v12z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  life: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m5.6 5.6 3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  volumeOff: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="m17 9 5 6M22 9l-5 6"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  musicOff: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path d="M3 3l18 18"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
};
export const ico = (n, s = 16) => P[n] ? `<svg class="ico" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>` : '';

// Emoji d'interface → icône ('' = simplement retiré)
const MAP = {
  '▶': 'play', '▶️': 'play', '⚡': 'zap', '👥': 'users', '👤': 'user', '⏱': 'clock', '⏱️': 'clock', '🔎': 'search', '🔍': 'search', '⭐': 'star', '★': 'star', '☆': 'star',
  '🏆': 'trophy', '🏅': 'medal', '🥇': 'medal', '🎁': 'gift', '🎟️': 'ticket', '🎟': 'ticket', '📰': 'news', '💬': 'chat', '➤': 'send', '💾': 'save', '✏️': 'pencil', '✏': 'pencil',
  '🎯': 'target', '🎲': 'dice', '📲': 'download', '🎮': 'gamepad', '🛍️': 'bag', '🛒': 'bag', '✔': 'check', '✅': 'check', '🪙': 'coins', '🔔': 'bell', '📊': 'chart', '🛠️': 'wrench',
  '🗑️': 'trash', '📁': 'folder', '🌍': 'globe', '✕': 'x', '❌': 'x', '🛟': 'life', '❓': 'help', '🔥': 'trending', '🔗': 'link', '📤': 'share', '🎙️': 'mic', '✉️': 'mail', '📨': 'mail',
  '🛡️': 'shield', '🔨': 'hammer', '🔑': 'key', '←': 'arrowLeft', '☰': 'menu', '🔒': 'lock', '⚙️': 'settings', '📅': 'calendar', '🏁': 'flag', '🃏': 'spade', '🎉': 'party',
  '🧠': 'brain', '💥': 'crosshair', '🗺️': 'map', '🏰': 'castle', '🎰': 'coins', '🔄': 'refresh', '📋': 'copy', '➕': 'plus', '🚪': 'logout', '👁️': 'eye',
  '🔫': 'crosshair', '⚔️': 'medal', '📈': 'trending', '🎨': '', '🖼️': '', '😺': '', '🏷️': '', '✒️': 'pencil', '🕘': 'clock', '🕹️': 'gamepad', '🧱': '', '📦': '', '🟪': '', '🏛️': '', '🧍': '',
  '✨': '', '🟢': '', '🔴': '', '🆕': '', '🚀': '', '👋': '', '💡': '', '🔊': 'volume', '📢': 'news', '📜': 'news', '🧾': 'news',
};
const KEYS = Object.keys(MAP).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const RE = new RegExp(`(${KEYS.join('|')})\\uFE0F?\\s?`, 'g'), HAS = new RegExp(KEYS.join('|'));
// Éléments d'interface concernés (le contenu des cartes d'objets, avatars, etc. n'en fait pas partie)
const SEL = 'h1,h2,h3,h4,.kicker,button,.btn,.coins,.status,.chip,.cat,.badge,.tag,.links a,label,.section-head,.more,.tabs a,.tabs2 button,th,summary,.seg button,.side-title,.panel-title,.empty-rooms b';
const SKIP = '#game, .uav, .item .em, .art-icon, .gicon, .ach-ic, .emoji-pick, input, textarea';

function fix(el) {
  if (el.closest(SKIP)) return;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = []; for (let n; (n = w.nextNode());) if (HAS.test(n.nodeValue)) nodes.push(n);
  for (const n of nodes) {
    if (n.parentElement?.closest(SKIP)) continue;
    const parts = n.nodeValue.split(RE); if (parts.length < 2) continue;
    const frag = document.createDocumentFragment();
    parts.forEach((p, i) => {
      if (i % 2 === 0) { if (p) frag.appendChild(document.createTextNode(p)); return; }
      const name = MAP[p]; if (!name) return;
      const t = document.createElement('template'); t.innerHTML = ico(name); frag.appendChild(t.content.firstChild);
    });
    n.replaceWith(frag);
  }
}
// étiquettes (tags) : on retire tout emoji décoratif restant en tête
const LEAD = /^\s*(?:[\u2600-\u27BF\u2B00-\u2BFF]|[\uD83C-\uDBFF][\uDC00-\uDFFF])(?:\uFE0F|\u200D(?:[\u2600-\u27BF]|[\uD83C-\uDBFF][\uDC00-\uDFFF]))*\s*/;
function stripTag(el) { if (el.closest(SKIP)) return; const t = [...el.childNodes].find(n => n.nodeType !== 3 || n.nodeValue.trim()); if (t?.nodeType === 3 && LEAD.test(t.nodeValue)) t.nodeValue = t.nodeValue.replace(LEAD, ''); }
function scan(root) { if (root.nodeType !== 1 || root.closest('#game')) return; if (root.matches(SEL)) fix(root); root.querySelectorAll(SEL).forEach(fix); (root.matches('.tag,h1,h2,h3,h4') ? [root] : root.querySelectorAll('.tag,h1,h2,h3,h4')).forEach(stripTag); }

// shortcut: remplace les emoji au rendu plutôt que dans chaque gabarit ; à retirer page par page si on réécrit les gabarits
export function iconify() {
  scan(document.body);
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType === 1) scan(n); else if (n.nodeType === 3 && n.parentElement) scan(n.parentElement); } })
    .observe(document.body, { childList: true, subtree: true, characterData: false });
}
