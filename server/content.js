// =====================================================================
//  Illustrations vectorielles des jeux (cartes du site, bannières).
//  gameArt(id, color) → <svg> 320×180 qui s'étire sur toute la carte.
// =====================================================================
let uid = 0;
const card = (x, y, w, h, fill, txt, rot = 0, txtCol = '#fff', fs = 26) => `<g transform="rotate(${rot} ${x + w / 2} ${y + h})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="#fff"/><rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="5" fill="${fill}"/><ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w * 0.34}" ry="${h * 0.3}" fill="#fff" transform="rotate(-25 ${x + w / 2} ${y + h / 2})"/><text x="${x + w / 2}" y="${y + h / 2 + fs * 0.36}" font-size="${fs}" font-weight="900" text-anchor="middle" fill="${txtCol}" font-family="Sora,Inter,sans-serif">${txt}</text></g>`;
const pcard = (x, y, rank, suit, red, rot = 0) => `<g transform="rotate(${rot} ${x + 24} ${y + 68})"><rect x="${x}" y="${y}" width="48" height="68" rx="6" fill="#fffdf7" stroke="#0002"/><text x="${x + 6}" y="${y + 17}" font-size="15" font-weight="800" fill="${red ? '#dc2626' : '#111'}" font-family="Sora,Inter">${rank}</text><text x="${x + 24}" y="${y + 47}" font-size="24" text-anchor="middle" fill="${red ? '#dc2626' : '#111'}">${suit}</text></g>`;
const chip = (x, y, c, r = 13) => `<g><ellipse cx="${x}" cy="${y + 3}" rx="${r}" ry="${r * 0.45}" fill="#0006"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.45}" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="${r * 0.62}" ry="${r * 0.28}" fill="none" stroke="#fff" stroke-dasharray="3 3" stroke-width="2"/></g>`;
const stack = (x, y, c, n) => Array.from({ length: n }, (_, i) => chip(x, y - i * 4, c)).join('');
const stars = n => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 97 + 13) % 320}" cy="${(i * 53 + 7) % 90}" r="${i % 3 ? 0.8 : 1.4}" fill="#fff" opacity="${0.3 + (i % 5) * 0.12}"/>`).join('');
const sky = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

const SCENES = {
  cards: k => `<defs>${sky('s' + k, '#ff3d6e', '#5b0f2e')}<radialGradient id="r${k}"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="180" fill="url(#s${k})"/><circle cx="160" cy="110" r="120" fill="url(#r${k})"/>
    ${card(84, 50, 62, 92, '#2563eb', '7', -24, '#2563eb')}${card(114, 38, 62, 92, '#16a34a', '⟲', -8, '#16a34a')}${card(144, 38, 62, 92, '#eab308', '+2', 8, '#b45309', 22)}${card(174, 50, 62, 92, '#111827', '+4', 24, '#7c3aed', 22)}
    <circle cx="205" cy="74" r="0" fill="none"/>`,
  empire: k => `<defs>${sky('s' + k, '#10b981', '#064e3b')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <g transform="translate(160 118) skewX(-30) scale(1 .5)"><rect x="-150" y="-110" width="300" height="220" fill="#e7f5e9" stroke="#065f46" stroke-width="6"/>
    ${[...Array(6)].map((_, i) => `<rect x="${-150 + i * 50}" y="-110" width="50" height="30" fill="${['#dc2626', '#f59e0b', '#2563eb', '#16a34a', '#db2777', '#7c3aed'][i]}" stroke="#065f46" stroke-width="3"/>`).join('')}
    <rect x="-60" y="-40" width="120" height="80" fill="#c7f0d0" stroke="#065f46" stroke-width="3"/></g>
    <g transform="translate(120 70)"><path d="M0 22 L16 6 L32 22 V44 H0Z" fill="#16a34a" stroke="#052e16" stroke-width="2"/><rect x="11" y="30" width="10" height="14" fill="#052e16"/></g>
    <g transform="translate(160 56)"><rect x="0" y="12" width="40" height="42" fill="#dc2626" stroke="#450a0a" stroke-width="2"/><path d="M-4 14 L20 0 L44 14Z" fill="#991b1b"/>${[0, 1, 2].map(i => `<rect x="${6 + i * 11}" y="22" width="7" height="8" fill="#fde68a"/>`).join('')}</g>
    <g transform="translate(232 108) rotate(14)"><rect width="32" height="32" rx="7" fill="#fff" stroke="#0003"/><circle cx="9" cy="9" r="3.4" fill="#111"/><circle cx="23" cy="23" r="3.4" fill="#111"/><circle cx="16" cy="16" r="3.4" fill="#111"/></g>
    <g transform="translate(262 128) rotate(-10)"><rect width="30" height="30" rx="7" fill="#fff" stroke="#0003"/><circle cx="8" cy="8" r="3.2" fill="#dc2626"/><circle cx="22" cy="22" r="3.2" fill="#dc2626"/></g>
    <g transform="translate(36 120) rotate(-12)"><rect width="70" height="34" rx="4" fill="#bbf7d0" stroke="#166534" stroke-width="2"/><text x="35" y="23" text-anchor="middle" font-size="15" font-weight="900" fill="#166534" font-family="Sora,Inter">500 €</text></g>`,
  impostor: k => `<defs>${sky('s' + k, '#1e1b4b', '#0b0a1f')}<radialGradient id="l${k}" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#fef3c7" stop-opacity=".55"/><stop offset=".6" stop-color="#fef3c7" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="180" fill="url(#s${k})"/>${stars(30)}<path d="M160 0 L250 180 H70Z" fill="url(#l${k})"/>
    ${[['#38bdf8', 40], ['#a3e635', 92], ['#ef4444', 160], ['#f472b6', 228], ['#facc15', 280]].map(([c, x], i) => `<g transform="translate(${x} ${i === 2 ? 92 : 104})"><ellipse cx="0" cy="${i === 2 ? 70 : 58}" rx="26" ry="6" fill="#0008"/><path d="M-20 ${i === 2 ? 68 : 56} V10 a20 20 0 0 1 40 0 V${i === 2 ? 68 : 56}Z" fill="${c}" stroke="#0006" stroke-width="2"/><rect x="-6" y="0" width="24" height="12" rx="6" fill="#cbeafe" stroke="#0005" stroke-width="2"/>${i === 2 ? '<text x="0" y="-18" text-anchor="middle" font-size="30" font-weight="900" fill="#fff" font-family="Sora,Inter">?</text>' : ''}</g>`).join('')}`,
  tcg: k => `<defs>${sky('s' + k, '#4c1d95', '#0c0718')}<radialGradient id="g${k}"><stop offset="0" stop-color="#c084fc" stop-opacity=".7"/><stop offset="1" stop-color="#c084fc" stop-opacity="0"/></radialGradient></defs><rect width="320" height="180" fill="url(#s${k})"/>${stars(30)}<circle cx="160" cy="100" r="90" fill="url(#g${k})"/>
    ${[[-28, 70, '#f97316', '🔥'], [-9, 115, '#38bdf8', '❄️'], [9, 165, '#22c55e', '🌿'], [28, 210, '#a855f7', '🌑']].map(([r, x, c, e]) => `<g transform="rotate(${r} ${x} 170)"><rect x="${x - 30}" y="52" width="60" height="86" rx="8" fill="#1e1433" stroke="${c}" stroke-width="4"/><rect x="${x - 24}" y="58" width="48" height="40" rx="5" fill="${c}" opacity=".5"/><text x="${x}" y="88" font-size="26" text-anchor="middle">${e}</text><circle cx="${x - 26}" cy="56" r="9" fill="#2563eb" stroke="#dbeafe" stroke-width="2"/></g>`).join('')}`,
  mine: k => `<defs>${sky('s' + k, '#38bdf8', '#7dd3fc')}</defs><rect width="320" height="50" fill="url(#s${k})"/><rect y="48" width="320" height="8" fill="#65a30d"/><rect y="56" width="320" height="124" fill="#3f2a14"/>
    ${[0, 1, 2].map(i => `<rect x="60" y="${72 + i * 36}" width="230" height="26" rx="6" fill="#2a1708" stroke="#78350f" stroke-width="2"/><text x="${110 + i * 40}" y="${92 + i * 36}" font-size="18">👷</text><text x="${250}" y="${92 + i * 36}" font-size="16">🪙</text>`).join('')}<rect x="22" y="40" width="26" height="140" fill="#1e293b" stroke="#64748b" stroke-width="2"/><rect x="24" y="110" width="22" height="22" fill="#94a3b8"/><text x="240" y="44" font-size="34">🏭</text><text x="150" y="40" font-size="26">⛏️</text>`,
  loupgarou: k => `<defs>${sky('s' + k, '#1e1b4b', '#020617')}</defs><rect width="320" height="180" fill="url(#s${k})"/>${stars(40)}<circle cx="240" cy="48" r="30" fill="#fef9c3"/><circle cx="240" cy="48" r="44" fill="#fef9c3" opacity=".15"/>
    <path d="M0 150 L40 120 L80 140 L130 100 L180 135 L230 110 L280 140 L320 120 V180 H0Z" fill="#0b0a1f"/>
    ${[[30, 128], [70, 138], [210, 132], [270, 136]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-14" y="-16" width="28" height="22" fill="#1e1b4b"/><path d="M-18 -16 L0 -30 L18 -16Z" fill="#312e81"/><rect x="-4" y="-10" width="8" height="8" fill="#facc15" opacity=".8"/></g>`).join('')}
    <g transform="translate(150 118)" fill="#0f0a1e"><path d="M-30 30 Q-34 0 -16 -14 L-22 -40 L-6 -22 Q0 -26 6 -22 L22 -40 L16 -14 Q34 0 30 30Z"/><circle cx="-8" cy="-10" r="3" fill="#ef4444"/><circle cx="8" cy="-10" r="3" fill="#ef4444"/></g>`,
  chess: k => `<defs>${sky('s' + k, '#475569', '#0f172a')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <g transform="translate(160 132) scale(1 .42) rotate(45)">${[...Array(64)].map((_, i) => `<rect x="${(i % 8) * 22 - 88}" y="${Math.floor(i / 8) * 22 - 88}" width="22" height="22" fill="${(i + Math.floor(i / 8)) % 2 ? '#7c5a3a' : '#e8d5b5'}"/>`).join('')}</g>
    <text x="120" y="118" font-size="78" text-anchor="middle" fill="#f8fafc" stroke="#0007" stroke-width="2">♔</text><text x="196" y="124" font-size="70" text-anchor="middle" fill="#111827" stroke="#ffffff55" stroke-width="2">♞</text>
    <text x="252" y="132" font-size="40" text-anchor="middle" fill="#111827" stroke="#ffffff55" stroke-width="1.5">♟</text><text x="66" y="138" font-size="40" text-anchor="middle" fill="#f8fafc" stroke="#0007" stroke-width="1.5">♙</text>`,
  fallrace: k => `<defs>${sky('s' + k, '#60a5fa', '#c4b5fd')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <circle cx="270" cy="34" r="18" fill="#fde047" opacity=".9"/>${[[40, 30], [210, 60]].map(([x, y]) => `<g fill="#fff" opacity=".85"><ellipse cx="${x}" cy="${y}" rx="28" ry="10"/><ellipse cx="${x + 18}" cy="${y - 6}" rx="18" ry="10"/></g>`).join('')}
    <path d="M-10 140 Q80 110 160 130 T330 120 V180 H-10Z" fill="#f472b6"/><path d="M-10 150 Q80 120 160 140 T330 130" stroke="#fde047" stroke-width="5" fill="none" stroke-dasharray="14 10"/>
    <rect x="96" y="96" width="120" height="10" rx="5" fill="#facc15" transform="rotate(-14 156 101)"/><circle cx="156" cy="101" r="8" fill="#7c3aed"/>
    ${[['#f97316', 70, 118], ['#22c55e', 150, 122], ['#3b82f6', 230, 112]].map(([c, x, y]) => `<g transform="translate(${x} ${y})"><rect x="-10" y="-26" width="20" height="30" rx="10" fill="${c}" stroke="#0005" stroke-width="2"/><rect x="-6" y="-20" width="12" height="7" rx="3.5" fill="#fff"/><circle cx="-2" cy="-16.5" r="2" fill="#111"/><circle cx="3" cy="-16.5" r="2" fill="#111"/></g>`).join('')}
    <text x="286" y="104" font-size="28">🏁</text>`,
  royale: k => `<defs>${sky('s' + k, '#0ea5e9', '#082f49')}<radialGradient id="z${k}"><stop offset=".55" stop-color="#7c3aed" stop-opacity="0"/><stop offset=".75" stop-color="#7c3aed" stop-opacity=".55"/><stop offset="1" stop-color="#4c1d95" stop-opacity=".85"/></radialGradient></defs>
    <rect width="320" height="180" fill="url(#s${k})"/><path d="M30 120 Q60 70 140 80 Q220 60 280 100 Q300 140 230 150 Q150 170 70 150 Q20 140 30 120Z" fill="#65a30d"/><path d="M30 120 Q60 70 140 80 Q220 60 280 100" stroke="#fde68a" stroke-width="6" fill="none"/>
    ${[[90, 100], [150, 95], [220, 110], [120, 130], [190, 135]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#166534"/>`).join('')}<rect x="160" y="112" width="24" height="18" fill="#92400e"/>
    <rect width="320" height="180" fill="url(#z${k})"/>
    <g transform="translate(236 24)"><path d="M-26 0 Q0 -26 26 0Z" fill="#f97316" stroke="#7c2d12" stroke-width="2"/><path d="M-24 0 L-2 34 M24 0 L2 34 M0 0 V34" stroke="#fff" stroke-width="1.4"/><circle cx="0" cy="38" r="6" fill="#facc15"/></g>`,
  tactical: k => `<defs>${sky('s' + k, '#f59e0b', '#431407')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <rect x="0" y="118" width="320" height="62" fill="#78350f"/><rect x="20" y="70" width="70" height="60" fill="#a16207" stroke="#451a03" stroke-width="3"/><rect x="230" y="60" width="80" height="70" fill="#92400e" stroke="#451a03" stroke-width="3"/>
    <rect x="120" y="96" width="40" height="34" fill="#57534e" stroke="#1c1917" stroke-width="3"/><text x="140" y="120" text-anchor="middle" font-size="20" font-weight="900" fill="#fde047" font-family="Sora,Inter">A</text>
    ${[[60, 70], [260, 60]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle cx="0" cy="-10" r="8" fill="#1c1917"/><path d="M-10 16 V0 a10 10 0 0 1 20 0 V16Z" fill="#1c1917"/><rect x="6" y="-2" width="22" height="4" fill="#1c1917"/></g>`).join('')}
    <g stroke="#ef4444" stroke-width="3" fill="none"><circle cx="196" cy="90" r="22"/><path d="M196 60 V78 M196 102 V120 M166 90 H184 M208 90 H226"/></g><circle cx="196" cy="90" r="2.5" fill="#ef4444"/>`,
  draw: k => `<defs>${sky('s' + k, '#fbcfe8', '#f9a8d4')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <rect x="70" y="22" width="180" height="128" rx="6" fill="#fff" stroke="#9d174d" stroke-width="4" transform="rotate(-3 160 86)"/>
    <path d="M100 110 Q120 50 150 90 T210 70" stroke="#2563eb" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="196" cy="58" r="16" fill="none" stroke="#f59e0b" stroke-width="5"/><path d="M110 128 L150 126 L190 130" stroke="#16a34a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <g transform="translate(238 120) rotate(-40)"><rect x="0" y="-6" width="64" height="12" fill="#facc15" stroke="#854d0e" stroke-width="2"/><path d="M64 -6 L80 0 L64 6Z" fill="#fde68a"/><path d="M74 -2.4 L80 0 L74 2.4Z" fill="#111"/><rect x="-10" y="-6" width="10" height="12" fill="#f472b6"/></g>
    <g transform="translate(40 140)"><ellipse cx="0" cy="0" rx="30" ry="20" fill="#fde68a" stroke="#92400e" stroke-width="2"/>${['#ef4444', '#3b82f6', '#22c55e', '#a855f7'].map((c, i) => `<circle cx="${-14 + i * 9}" cy="${-6 + (i % 2) * 8}" r="5" fill="${c}"/>`).join('')}</g>
    <text x="250" y="40" font-size="26" font-weight="900" fill="#9d174d" font-family="Sora,Inter">?!</text>`,
  quest: k => `<defs>${sky('s' + k, '#312e81', '#7c3aed')}</defs><rect width="320" height="180" fill="url(#s${k})"/>${stars(26)}<circle cx="250" cy="40" r="20" fill="#fef9c3"/><circle cx="242" cy="34" r="20" fill="#3730a3" opacity=".4"/>
    <path d="M0 150 L70 80 L120 120 L180 60 L250 130 L320 90 V180 H0Z" fill="#1e1b4b"/>
    <g transform="translate(150 54)" fill="#4c1d95" stroke="#1e1b4b" stroke-width="2"><rect x="0" y="20" width="60" height="50"/><rect x="-10" y="0" width="16" height="70"/><rect x="54" y="0" width="16" height="70"/><path d="M-12 0 L-2 -16 L8 0Z M52 0 L62 -16 L72 0Z" fill="#dc2626"/><rect x="24" y="46" width="12" height="24" rx="6" fill="#facc15"/></g>
    <g transform="translate(70 50)" fill="#111"><path d="M0 10 Q20 -14 40 6 L56 -6 L48 12 Q30 26 10 18 Z"/><path d="M14 8 L-4 -18 L26 2Z M26 6 L40 -20 L36 8Z" opacity=".85"/></g>
    <path d="M0 165 Q160 140 320 165 V180 H0Z" fill="#0f0a2a"/>`,
  zombie: k => `<defs>${sky('s' + k, '#14532d', '#020617')}</defs><rect width="320" height="180" fill="url(#s${k})"/><circle cx="240" cy="44" r="26" fill="#d9f99d" opacity=".9"/>
    ${[[10, 60, 40], [50, 80, 30], [90, 50, 36], [140, 70, 44], [196, 56, 30], [236, 84, 40], [286, 62, 34]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${180 - y}" fill="#0b1220"/>${[0, 1, 2].map(r => `<rect x="${x + 6}" y="${y + 10 + r * 18}" width="6" height="8" fill="${(x + r) % 3 ? '#1e293b' : '#facc1588'}"/>`).join('')}`).join('')}
    <rect y="140" width="320" height="40" fill="#1a2e05"/>
    ${[[70, 1], [150, 1.3], [236, 0.9]].map(([x, s]) => `<g transform="translate(${x} 150) scale(${s})"><path d="M-10 0 V-40 L-16 -60 M-10 -40 L-2 -64 M-10 -40 L4 -56" stroke="#65a30d" stroke-width="7" stroke-linecap="round" fill="none"/></g>`).join('')}
    <g transform="translate(118 160)"><circle cx="0" cy="-58" r="14" fill="#84cc16"/><circle cx="-5" cy="-60" r="2.6" fill="#ef4444"/><circle cx="5" cy="-60" r="2.6" fill="#ef4444"/><path d="M-12 -44 H12 V0 H-12Z" fill="#3f6212"/><path d="M12 -38 H40 M12 -30 H38" stroke="#84cc16" stroke-width="7" stroke-linecap="round"/></g>`,
  poker: k => `<defs><radialGradient id="f${k}" cx=".5" cy=".55" r=".75"><stop offset="0" stop-color="#16a34a"/><stop offset="1" stop-color="#052e16"/></radialGradient></defs><rect width="320" height="180" fill="url(#f${k})"/>
    <ellipse cx="160" cy="98" rx="140" ry="70" fill="none" stroke="#fde68a55" stroke-width="2"/>
    ${pcard(70, 48, 'A', '♠', 0, -12)}${pcard(106, 40, 'K', '♥', 1, -4)}${pcard(142, 38, 'Q', '♦', 1, 4)}${pcard(178, 40, 'J', '♣', 0, 12)}${pcard(214, 48, '10', '♠', 0, 20)}
    ${stack(56, 152, '#dc2626', 4)}${stack(84, 158, '#2563eb', 3)}${stack(250, 154, '#111827', 5)}${stack(278, 158, '#16a34a', 2)}`,
  blackjack: k => `<defs><radialGradient id="f${k}" cx=".5" cy="-.1" r="1.1"><stop offset="0" stop-color="#0f766e"/><stop offset="1" stop-color="#042f2e"/></radialGradient></defs><rect width="320" height="180" fill="url(#f${k})"/>
    <path d="M10 10 Q160 90 310 10" stroke="#fde68a" stroke-width="2" fill="none" opacity=".6"/><text x="160" y="40" text-anchor="middle" font-size="11" fill="#fde68a" opacity=".7" font-family="Sora,Inter" letter-spacing="2">BLACKJACK PAIE 3 POUR 2</text>
    ${pcard(116, 66, 'A', '♠', 0, -10)}${pcard(152, 62, 'K', '♥', 1, 10)}
    <g transform="translate(240 92)"><circle r="24" fill="#111827" stroke="#facc15" stroke-width="3"/><text y="8" text-anchor="middle" font-size="22" font-weight="900" fill="#facc15" font-family="Sora,Inter">21</text></g>
    ${stack(60, 150, '#7c3aed', 5)}${stack(90, 156, '#dc2626', 3)}${stack(262, 158, '#f59e0b', 4)}`,
  towers: k => `<defs>${sky('s' + k, '#38bdf8', '#14532d')}</defs><rect width="320" height="180" fill="url(#s${k})"/><rect y="70" width="320" height="110" fill="#3f6212"/>
    <path d="M-10 120 H90 V80 H200 V140 H330" stroke="#a16207" stroke-width="22" fill="none" stroke-linejoin="round"/>
    ${[[60, 96], [150, 116], [240, 110]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><rect x="-12" y="-30" width="24" height="34" fill="${['#64748b', '#7c3aed', '#dc2626'][i]}" stroke="#0007" stroke-width="2"/><rect x="-15" y="-36" width="30" height="8" fill="#334155"/><circle cx="0" cy="-42" r="5" fill="${['#e2e8f0', '#c4b5fd', '#fca5a5'][i]}"/></g>`).join('')}
    ${[[20, 120], [110, 80], [170, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#ef4444" stroke="#450a0a" stroke-width="2"/>`).join('')}
    <g transform="translate(290 112)"><rect x="-22" y="-40" width="44" height="40" fill="#e2e8f0" stroke="#334155" stroke-width="2"/><path d="M-22 -40 v-8 h8 v8 h8 v-8 h8 v8 h8 v-8 h8 v8 h8 v-8 h6 v8" fill="#e2e8f0" stroke="#334155" stroke-width="2"/><rect x="-6" y="-16" width="12" height="16" rx="6" fill="#334155"/></g>
    <path d="M150 86 L120 82" stroke="#c4b5fd" stroke-width="3"/>`,
  arena: k => `<defs>${sky('s' + k, '#0c0a2a', '#3b0764')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <g stroke="#22d3ee" stroke-opacity=".5" stroke-width="1.2">${[...Array(12)].map((_, i) => `<line x1="160" y1="90" x2="${-200 + i * 65}" y2="180"/>`).join('')}${[0, 1, 2, 3, 4].map(i => `<line x1="0" y1="${100 + i * i * 4 + i * 6}" x2="320" y2="${100 + i * i * 4 + i * 6}"/>`).join('')}</g>
    <rect y="0" width="320" height="90" fill="#0c0a2a" opacity=".55"/><circle cx="160" cy="88" r="40" fill="#ec4899" opacity=".35"/><circle cx="160" cy="88" r="24" fill="#f472b6" opacity=".6"/>
    <path d="M40 150 L150 100" stroke="#22d3ee" stroke-width="4" stroke-linecap="round"/><path d="M40 150 L150 100" stroke="#fff" stroke-width="1.5"/>
    ${[[230, 120, '#a855f7'], [90, 76, '#22d3ee'], [270, 64, '#facc15']].map(([x, y, c]) => `<g><circle cx="${x}" cy="${y}" r="11" fill="${c}"/><circle cx="${x}" cy="${y}" r="18" fill="${c}" opacity=".25"/></g>`).join('')}`,
};

export function gameArt(id, color = '#6366f1') {
  const k = 'a' + (++uid);
  const body = SCENES[id] ? SCENES[id](k) : `<rect width="320" height="180" fill="${color}"/>`;
  return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}
// =====================================================================
//  Illustrations vectorielles des jeux (cartes du site, bannières).
//  gameArt(id, color) → <svg> 320×180 qui s'étire sur toute la carte.
// =====================================================================
let uid = 0;
const card = (x, y, w, h, fill, txt, rot = 0, txtCol = '#fff', fs = 26) => `<g transform="rotate(${rot} ${x + w / 2} ${y + h})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="#fff"/><rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="5" fill="${fill}"/><ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w * 0.34}" ry="${h * 0.3}" fill="#fff" transform="rotate(-25 ${x + w / 2} ${y + h / 2})"/><text x="${x + w / 2}" y="${y + h / 2 + fs * 0.36}" font-size="${fs}" font-weight="900" text-anchor="middle" fill="${txtCol}" font-family="Sora,Inter,sans-serif">${txt}</text></g>`;
const pcard = (x, y, rank, suit, red, rot = 0) => `<g transform="rotate(${rot} ${x + 24} ${y + 68})"><rect x="${x}" y="${y}" width="48" height="68" rx="6" fill="#fffdf7" stroke="#0002"/><text x="${x + 6}" y="${y + 17}" font-size="15" font-weight="800" fill="${red ? '#dc2626' : '#111'}" font-family="Sora,Inter">${rank}</text><text x="${x + 24}" y="${y + 47}" font-size="24" text-anchor="middle" fill="${red ? '#dc2626' : '#111'}">${suit}</text></g>`;
const chip = (x, y, c, r = 13) => `<g><ellipse cx="${x}" cy="${y + 3}" rx="${r}" ry="${r * 0.45}" fill="#0006"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.45}" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="${r * 0.62}" ry="${r * 0.28}" fill="none" stroke="#fff" stroke-dasharray="3 3" stroke-width="2"/></g>`;
const stack = (x, y, c, n) => Array.from({ length: n }, (_, i) => chip(x, y - i * 4, c)).join('');
const stars = n => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 97 + 13) % 320}" cy="${(i * 53 + 7) % 90}" r="${i % 3 ? 0.8 : 1.4}" fill="#fff" opacity="${0.3 + (i % 5) * 0.12}"/>`).join('');
const sky = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

const SCENES = {
  cards: k => `<defs>${sky('s' + k, '#ff3d6e', '#5b0f2e')}<radialGradient id="r${k}"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="180" fill="url(#s${k})"/><circle cx="160" cy="110" r="120" fill="url(#r${k})"/>
    ${card(84, 50, 62, 92, '#2563eb', '7', -24, '#2563eb')}${card(114, 38, 62, 92, '#16a34a', '⟲', -8, '#16a34a')}${card(144, 38, 62, 92, '#eab308', '+2', 8, '#b45309', 22)}${card(174, 50, 62, 92, '#111827', '+4', 24, '#7c3aed', 22)}
    <circle cx="205" cy="74" r="0" fill="none"/>`,
  empire: k => `<defs>${sky('s' + k, '#10b981', '#064e3b')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <g transform="translate(160 118) skewX(-30) scale(1 .5)"><rect x="-150" y="-110" width="300" height="220" fill="#e7f5e9" stroke="#065f46" stroke-width="6"/>
    ${[...Array(6)].map((_, i) => `<rect x="${-150 + i * 50}" y="-110" width="50" height="30" fill="${['#dc2626', '#f59e0b', '#2563eb', '#16a34a', '#db2777', '#7c3aed'][i]}" stroke="#065f46" stroke-width="3"/>`).join('')}
    <rect x="-60" y="-40" width="120" height="80" fill="#c7f0d0" stroke="#065f46" stroke-width="3"/></g>
    <g transform="translate(120 70)"><path d="M0 22 L16 6 L32 22 V44 H0Z" fill="#16a34a" stroke="#052e16" stroke-width="2"/><rect x="11" y="30" width="10" height="14" fill="#052e16"/></g>
    <g transform="translate(160 56)"><rect x="0" y="12" width="40" height="42" fill="#dc2626" stroke="#450a0a" stroke-width="2"/><path d="M-4 14 L20 0 L44 14Z" fill="#991b1b"/>${[0, 1, 2].map(i => `<rect x="${6 + i * 11}" y="22" width="7" height="8" fill="#fde68a"/>`).join('')}</g>
    <g transform="translate(232 108) rotate(14)"><rect width="32" height="32" rx="7" fill="#fff" stroke="#0003"/><circle cx="9" cy="9" r="3.4" fill="#111"/><circle cx="23" cy="23" r="3.4" fill="#111"/><circle cx="16" cy="16" r="3.4" fill="#111"/></g>
    <g transform="translate(262 128) rotate(-10)"><rect width="30" height="30" rx="7" fill="#fff" stroke="#0003"/><circle cx="8" cy="8" r="3.2" fill="#dc2626"/><circle cx="22" cy="22" r="3.2" fill="#dc2626"/></g>
    <g transform="translate(36 120) rotate(-12)"><rect width="70" height="34" rx="4" fill="#bbf7d0" stroke="#166534" stroke-width="2"/><text x="35" y="23" text-anchor="middle" font-size="15" font-weight="900" fill="#166534" font-family="Sora,Inter">500 €</text></g>`,
  impostor: k => `<defs>${sky('s' + k, '#1e1b4b', '#0b0a1f')}<radialGradient id="l${k}" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#fef3c7" stop-opacity=".55"/><stop offset=".6" stop-color="#fef3c7" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="180" fill="url(#s${k})"/>${stars(30)}<path d="M160 0 L250 180 H70Z" fill="url(#l${k})"/>
    ${[['#38bdf8', 40], ['#a3e635', 92], ['#ef4444', 160], ['#f472b6', 228], ['#facc15', 280]].map(([c, x], i) => `<g transform="translate(${x} ${i === 2 ? 92 : 104})"><ellipse cx="0" cy="${i === 2 ? 70 : 58}" rx="26" ry="6" fill="#0008"/><path d="M-20 ${i === 2 ? 68 : 56} V10 a20 20 0 0 1 40 0 V${i === 2 ? 68 : 56}Z" fill="${c}" stroke="#0006" stroke-width="2"/><rect x="-6" y="0" width="24" height="12" rx="6" fill="#cbeafe" stroke="#0005" stroke-width="2"/>${i === 2 ? '<text x="0" y="-18" text-anchor="middle" font-size="30" font-weight="900" fill="#fff" font-family="Sora,Inter">?</text>' : ''}</g>`).join('')}`,
  tcg: k => `<defs>${sky('s' + k, '#4c1d95', '#0c0718')}<radialGradient id="g${k}"><stop offset="0" stop-color="#c084fc" stop-opacity=".7"/><stop offset="1" stop-color="#c084fc" stop-opacity="0"/></radialGradient></defs><rect width="320" height="180" fill="url(#s${k})"/>${stars(30)}<circle cx="160" cy="100" r="90" fill="url(#g${k})"/>
    ${[[-28, 70, '#f97316', '🔥'], [-9, 115, '#38bdf8', '❄️'], [9, 165, '#22c55e', '🌿'], [28, 210, '#a855f7', '🌑']].map(([r, x, c, e]) => `<g transform="rotate(${r} ${x} 170)"><rect x="${x - 30}" y="52" width="60" height="86" rx="8" fill="#1e1433" stroke="${c}" stroke-width="4"/><rect x="${x - 24}" y="58" width="48" height="40" rx="5" fill="${c}" opacity=".5"/><text x="${x}" y="88" font-size="26" text-anchor="middle">${e}</text><circle cx="${x - 26}" cy="56" r="9" fill="#2563eb" stroke="#dbeafe" stroke-width="2"/></g>`).join('')}`,
  mine: k => `<defs>${sky('s' + k, '#38bdf8', '#7dd3fc')}</defs><rect width="320" height="50" fill="url(#s${k})"/><rect y="48" width="320" height="8" fill="#65a30d"/><rect y="56" width="320" height="124" fill="#3f2a14"/>
    ${[0, 1, 2].map(i => `<rect x="60" y="${72 + i * 36}" width="230" height="26" rx="6" fill="#2a1708" stroke="#78350f" stroke-width="2"/><text x="${110 + i * 40}" y="${92 + i * 36}" font-size="18">👷</text><text x="${250}" y="${92 + i * 36}" font-size="16">🪙</text>`).join('')}<rect x="22" y="40" width="26" height="140" fill="#1e293b" stroke="#64748b" stroke-width="2"/><rect x="24" y="110" width="22" height="22" fill="#94a3b8"/><text x="240" y="44" font-size="34">🏭</text><text x="150" y="40" font-size="26">⛏️</text>`,
  loupgarou: k => `<defs>${sky('s' + k, '#1e1b4b', '#020617')}</defs><rect width="320" height="180" fill="url(#s${k})"/>${stars(40)}<circle cx="240" cy="48" r="30" fill="#fef9c3"/><circle cx="240" cy="48" r="44" fill="#fef9c3" opacity=".15"/>
    <path d="M0 150 L40 120 L80 140 L130 100 L180 135 L230 110 L280 140 L320 120 V180 H0Z" fill="#0b0a1f"/>
    ${[[30, 128], [70, 138], [210, 132], [270, 136]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-14" y="-16" width="28" height="22" fill="#1e1b4b"/><path d="M-18 -16 L0 -30 L18 -16Z" fill="#312e81"/><rect x="-4" y="-10" width="8" height="8" fill="#facc15" opacity=".8"/></g>`).join('')}
    <g transform="translate(150 118)" fill="#0f0a1e"><path d="M-30 30 Q-34 0 -16 -14 L-22 -40 L-6 -22 Q0 -26 6 -22 L22 -40 L16 -14 Q34 0 30 30Z"/><circle cx="-8" cy="-10" r="3" fill="#ef4444"/><circle cx="8" cy="-10" r="3" fill="#ef4444"/></g>`,
  chess: k => `<defs>${sky('s' + k, '#475569', '#0f172a')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <g transform="translate(160 132) scale(1 .42) rotate(45)">${[...Array(64)].map((_, i) => `<rect x="${(i % 8) * 22 - 88}" y="${Math.floor(i / 8) * 22 - 88}" width="22" height="22" fill="${(i + Math.floor(i / 8)) % 2 ? '#7c5a3a' : '#e8d5b5'}"/>`).join('')}</g>
    <text x="120" y="118" font-size="78" text-anchor="middle" fill="#f8fafc" stroke="#0007" stroke-width="2">♔</text><text x="196" y="124" font-size="70" text-anchor="middle" fill="#111827" stroke="#ffffff55" stroke-width="2">♞</text>
    <text x="252" y="132" font-size="40" text-anchor="middle" fill="#111827" stroke="#ffffff55" stroke-width="1.5">♟</text><text x="66" y="138" font-size="40" text-anchor="middle" fill="#f8fafc" stroke="#0007" stroke-width="1.5">♙</text>`,
  fallrace: k => `<defs>${sky('s' + k, '#60a5fa', '#c4b5fd')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <circle cx="270" cy="34" r="18" fill="#fde047" opacity=".9"/>${[[40, 30], [210, 60]].map(([x, y]) => `<g fill="#fff" opacity=".85"><ellipse cx="${x}" cy="${y}" rx="28" ry="10"/><ellipse cx="${x + 18}" cy="${y - 6}" rx="18" ry="10"/></g>`).join('')}
    <path d="M-10 140 Q80 110 160 130 T330 120 V180 H-10Z" fill="#f472b6"/><path d="M-10 150 Q80 120 160 140 T330 130" stroke="#fde047" stroke-width="5" fill="none" stroke-dasharray="14 10"/>
    <rect x="96" y="96" width="120" height="10" rx="5" fill="#facc15" transform="rotate(-14 156 101)"/><circle cx="156" cy="101" r="8" fill="#7c3aed"/>
    ${[['#f97316', 70, 118], ['#22c55e', 150, 122], ['#3b82f6', 230, 112]].map(([c, x, y]) => `<g transform="translate(${x} ${y})"><rect x="-10" y="-26" width="20" height="30" rx="10" fill="${c}" stroke="#0005" stroke-width="2"/><rect x="-6" y="-20" width="12" height="7" rx="3.5" fill="#fff"/><circle cx="-2" cy="-16.5" r="2" fill="#111"/><circle cx="3" cy="-16.5" r="2" fill="#111"/></g>`).join('')}
    <text x="286" y="104" font-size="28">🏁</text>`,
  royale: k => `<defs>${sky('s' + k, '#0ea5e9', '#082f49')}<radialGradient id="z${k}"><stop offset=".55" stop-color="#7c3aed" stop-opacity="0"/><stop offset=".75" stop-color="#7c3aed" stop-opacity=".55"/><stop offset="1" stop-color="#4c1d95" stop-opacity=".85"/></radialGradient></defs>
    <rect width="320" height="180" fill="url(#s${k})"/><path d="M30 120 Q60 70 140 80 Q220 60 280 100 Q300 140 230 150 Q150 170 70 150 Q20 140 30 120Z" fill="#65a30d"/><path d="M30 120 Q60 70 140 80 Q220 60 280 100" stroke="#fde68a" stroke-width="6" fill="none"/>
    ${[[90, 100], [150, 95], [220, 110], [120, 130], [190, 135]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#166534"/>`).join('')}<rect x="160" y="112" width="24" height="18" fill="#92400e"/>
    <rect width="320" height="180" fill="url(#z${k})"/>
    <g transform="translate(236 24)"><path d="M-26 0 Q0 -26 26 0Z" fill="#f97316" stroke="#7c2d12" stroke-width="2"/><path d="M-24 0 L-2 34 M24 0 L2 34 M0 0 V34" stroke="#fff" stroke-width="1.4"/><circle cx="0" cy="38" r="6" fill="#facc15"/></g>`,
  tactical: k => `<defs>${sky('s' + k, '#f59e0b', '#431407')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <rect x="0" y="118" width="320" height="62" fill="#78350f"/><rect x="20" y="70" width="70" height="60" fill="#a16207" stroke="#451a03" stroke-width="3"/><rect x="230" y="60" width="80" height="70" fill="#92400e" stroke="#451a03" stroke-width="3"/>
    <rect x="120" y="96" width="40" height="34" fill="#57534e" stroke="#1c1917" stroke-width="3"/><text x="140" y="120" text-anchor="middle" font-size="20" font-weight="900" fill="#fde047" font-family="Sora,Inter">A</text>
    ${[[60, 70], [260, 60]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle cx="0" cy="-10" r="8" fill="#1c1917"/><path d="M-10 16 V0 a10 10 0 0 1 20 0 V16Z" fill="#1c1917"/><rect x="6" y="-2" width="22" height="4" fill="#1c1917"/></g>`).join('')}
    <g stroke="#ef4444" stroke-width="3" fill="none"><circle cx="196" cy="90" r="22"/><path d="M196 60 V78 M196 102 V120 M166 90 H184 M208 90 H226"/></g><circle cx="196" cy="90" r="2.5" fill="#ef4444"/>`,
  draw: k => `<defs>${sky('s' + k, '#fbcfe8', '#f9a8d4')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <rect x="70" y="22" width="180" height="128" rx="6" fill="#fff" stroke="#9d174d" stroke-width="4" transform="rotate(-3 160 86)"/>
    <path d="M100 110 Q120 50 150 90 T210 70" stroke="#2563eb" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="196" cy="58" r="16" fill="none" stroke="#f59e0b" stroke-width="5"/><path d="M110 128 L150 126 L190 130" stroke="#16a34a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <g transform="translate(238 120) rotate(-40)"><rect x="0" y="-6" width="64" height="12" fill="#facc15" stroke="#854d0e" stroke-width="2"/><path d="M64 -6 L80 0 L64 6Z" fill="#fde68a"/><path d="M74 -2.4 L80 0 L74 2.4Z" fill="#111"/><rect x="-10" y="-6" width="10" height="12" fill="#f472b6"/></g>
    <g transform="translate(40 140)"><ellipse cx="0" cy="0" rx="30" ry="20" fill="#fde68a" stroke="#92400e" stroke-width="2"/>${['#ef4444', '#3b82f6', '#22c55e', '#a855f7'].map((c, i) => `<circle cx="${-14 + i * 9}" cy="${-6 + (i % 2) * 8}" r="5" fill="${c}"/>`).join('')}</g>
    <text x="250" y="40" font-size="26" font-weight="900" fill="#9d174d" font-family="Sora,Inter">?!</text>`,
  quest: k => `<defs>${sky('s' + k, '#312e81', '#7c3aed')}</defs><rect width="320" height="180" fill="url(#s${k})"/>${stars(26)}<circle cx="250" cy="40" r="20" fill="#fef9c3"/><circle cx="242" cy="34" r="20" fill="#3730a3" opacity=".4"/>
    <path d="M0 150 L70 80 L120 120 L180 60 L250 130 L320 90 V180 H0Z" fill="#1e1b4b"/>
    <g transform="translate(150 54)" fill="#4c1d95" stroke="#1e1b4b" stroke-width="2"><rect x="0" y="20" width="60" height="50"/><rect x="-10" y="0" width="16" height="70"/><rect x="54" y="0" width="16" height="70"/><path d="M-12 0 L-2 -16 L8 0Z M52 0 L62 -16 L72 0Z" fill="#dc2626"/><rect x="24" y="46" width="12" height="24" rx="6" fill="#facc15"/></g>
    <g transform="translate(70 50)" fill="#111"><path d="M0 10 Q20 -14 40 6 L56 -6 L48 12 Q30 26 10 18 Z"/><path d="M14 8 L-4 -18 L26 2Z M26 6 L40 -20 L36 8Z" opacity=".85"/></g>
    <path d="M0 165 Q160 140 320 165 V180 H0Z" fill="#0f0a2a"/>`,
  zombie: k => `<defs>${sky('s' + k, '#14532d', '#020617')}</defs><rect width="320" height="180" fill="url(#s${k})"/><circle cx="240" cy="44" r="26" fill="#d9f99d" opacity=".9"/>
    ${[[10, 60, 40], [50, 80, 30], [90, 50, 36], [140, 70, 44], [196, 56, 30], [236, 84, 40], [286, 62, 34]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${180 - y}" fill="#0b1220"/>${[0, 1, 2].map(r => `<rect x="${x + 6}" y="${y + 10 + r * 18}" width="6" height="8" fill="${(x + r) % 3 ? '#1e293b' : '#facc1588'}"/>`).join('')}`).join('')}
    <rect y="140" width="320" height="40" fill="#1a2e05"/>
    ${[[70, 1], [150, 1.3], [236, 0.9]].map(([x, s]) => `<g transform="translate(${x} 150) scale(${s})"><path d="M-10 0 V-40 L-16 -60 M-10 -40 L-2 -64 M-10 -40 L4 -56" stroke="#65a30d" stroke-width="7" stroke-linecap="round" fill="none"/></g>`).join('')}
    <g transform="translate(118 160)"><circle cx="0" cy="-58" r="14" fill="#84cc16"/><circle cx="-5" cy="-60" r="2.6" fill="#ef4444"/><circle cx="5" cy="-60" r="2.6" fill="#ef4444"/><path d="M-12 -44 H12 V0 H-12Z" fill="#3f6212"/><path d="M12 -38 H40 M12 -30 H38" stroke="#84cc16" stroke-width="7" stroke-linecap="round"/></g>`,
  poker: k => `<defs><radialGradient id="f${k}" cx=".5" cy=".55" r=".75"><stop offset="0" stop-color="#16a34a"/><stop offset="1" stop-color="#052e16"/></radialGradient></defs><rect width="320" height="180" fill="url(#f${k})"/>
    <ellipse cx="160" cy="98" rx="140" ry="70" fill="none" stroke="#fde68a55" stroke-width="2"/>
    ${pcard(70, 48, 'A', '♠', 0, -12)}${pcard(106, 40, 'K', '♥', 1, -4)}${pcard(142, 38, 'Q', '♦', 1, 4)}${pcard(178, 40, 'J', '♣', 0, 12)}${pcard(214, 48, '10', '♠', 0, 20)}
    ${stack(56, 152, '#dc2626', 4)}${stack(84, 158, '#2563eb', 3)}${stack(250, 154, '#111827', 5)}${stack(278, 158, '#16a34a', 2)}`,
  blackjack: k => `<defs><radialGradient id="f${k}" cx=".5" cy="-.1" r="1.1"><stop offset="0" stop-color="#0f766e"/><stop offset="1" stop-color="#042f2e"/></radialGradient></defs><rect width="320" height="180" fill="url(#f${k})"/>
    <path d="M10 10 Q160 90 310 10" stroke="#fde68a" stroke-width="2" fill="none" opacity=".6"/><text x="160" y="40" text-anchor="middle" font-size="11" fill="#fde68a" opacity=".7" font-family="Sora,Inter" letter-spacing="2">BLACKJACK PAIE 3 POUR 2</text>
    ${pcard(116, 66, 'A', '♠', 0, -10)}${pcard(152, 62, 'K', '♥', 1, 10)}
    <g transform="translate(240 92)"><circle r="24" fill="#111827" stroke="#facc15" stroke-width="3"/><text y="8" text-anchor="middle" font-size="22" font-weight="900" fill="#facc15" font-family="Sora,Inter">21</text></g>
    ${stack(60, 150, '#7c3aed', 5)}${stack(90, 156, '#dc2626', 3)}${stack(262, 158, '#f59e0b', 4)}`,
  towers: k => `<defs>${sky('s' + k, '#38bdf8', '#14532d')}</defs><rect width="320" height="180" fill="url(#s${k})"/><rect y="70" width="320" height="110" fill="#3f6212"/>
    <path d="M-10 120 H90 V80 H200 V140 H330" stroke="#a16207" stroke-width="22" fill="none" stroke-linejoin="round"/>
    ${[[60, 96], [150, 116], [240, 110]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><rect x="-12" y="-30" width="24" height="34" fill="${['#64748b', '#7c3aed', '#dc2626'][i]}" stroke="#0007" stroke-width="2"/><rect x="-15" y="-36" width="30" height="8" fill="#334155"/><circle cx="0" cy="-42" r="5" fill="${['#e2e8f0', '#c4b5fd', '#fca5a5'][i]}"/></g>`).join('')}
    ${[[20, 120], [110, 80], [170, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#ef4444" stroke="#450a0a" stroke-width="2"/>`).join('')}
    <g transform="translate(290 112)"><rect x="-22" y="-40" width="44" height="40" fill="#e2e8f0" stroke="#334155" stroke-width="2"/><path d="M-22 -40 v-8 h8 v8 h8 v-8 h8 v8 h8 v-8 h8 v8 h8 v-8 h6 v8" fill="#e2e8f0" stroke="#334155" stroke-width="2"/><rect x="-6" y="-16" width="12" height="16" rx="6" fill="#334155"/></g>
    <path d="M150 86 L120 82" stroke="#c4b5fd" stroke-width="3"/>`,
  arena: k => `<defs>${sky('s' + k, '#0c0a2a', '#3b0764')}</defs><rect width="320" height="180" fill="url(#s${k})"/>
    <g stroke="#22d3ee" stroke-opacity=".5" stroke-width="1.2">${[...Array(12)].map((_, i) => `<line x1="160" y1="90" x2="${-200 + i * 65}" y2="180"/>`).join('')}${[0, 1, 2, 3, 4].map(i => `<line x1="0" y1="${100 + i * i * 4 + i * 6}" x2="320" y2="${100 + i * i * 4 + i * 6}"/>`).join('')}</g>
    <rect y="0" width="320" height="90" fill="#0c0a2a" opacity=".55"/><circle cx="160" cy="88" r="40" fill="#ec4899" opacity=".35"/><circle cx="160" cy="88" r="24" fill="#f472b6" opacity=".6"/>
    <path d="M40 150 L150 100" stroke="#22d3ee" stroke-width="4" stroke-linecap="round"/><path d="M40 150 L150 100" stroke="#fff" stroke-width="1.5"/>
    ${[[230, 120, '#a855f7'], [90, 76, '#22d3ee'], [270, 64, '#facc15']].map(([x, y, c]) => `<g><circle cx="${x}" cy="${y}" r="11" fill="${c}"/><circle cx="${x}" cy="${y}" r="18" fill="${c}" opacity=".25"/></g>`).join('')}`,
};

export function gameArt(id, color = '#6366f1') {
  const k = 'a' + (++uid);
  const body = SCENES[id] ? SCENES[id](k) : `<rect width="320" height="180" fill="${color}"/>`;
  return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}
