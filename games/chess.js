// =====================================================================
//  ÉCHECS — règles complètes (serveur)
//  Roque, prise en passant, promotion, échec/mat/pat, règle des 50 coups,
//  triple répétition, matériel insuffisant, pendules, abandon, nulle.
// =====================================================================
const U = require('./lib/util');
const FILES = 'abcdefgh';
const START = 'rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR';
const isW = p => p !== '.' && p === p.toUpperCase();
const colorOf = p => p === '.' ? null : (isW(p) ? 'w' : 'b');
const sq = i => FILES[i % 8] + (8 - Math.floor(i / 8));
const FR = { P: '', N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' }; // notation française

function attacked(b, i, by) { // la case i est-elle attaquée par la couleur "by" ?
  const r = Math.floor(i / 8), c = i % 8;
  const at = (rr, cc) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8 ? b[rr * 8 + cc] : null;
  const own = p => p && p !== '.' && colorOf(p) === by;
  const pd = by === 'w' ? 1 : -1; // un pion blanc attaque vers le haut (rangée -1), donc il se trouve en r+1
  for (const dc of [-1, 1]) { const p = at(r + pd, c + dc); if (own(p) && p.toUpperCase() === 'P') return true; }
  for (const [dr, dc] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) { const p = at(r + dr, c + dc); if (own(p) && p.toUpperCase() === 'N') return true; }
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const p = at(r + dr, c + dc); if (own(p) && p.toUpperCase() === 'K') return true; }
  for (const [dr, dc, kinds] of [[1, 0, 'RQ'], [-1, 0, 'RQ'], [0, 1, 'RQ'], [0, -1, 'RQ'], [1, 1, 'BQ'], [1, -1, 'BQ'], [-1, 1, 'BQ'], [-1, -1, 'BQ']]) {
    let rr = r + dr, cc = c + dc;
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
      const p = b[rr * 8 + cc];
      if (p !== '.') { if (own(p) && kinds.includes(p.toUpperCase())) return true; break; }
      rr += dr; cc += dc;
    }
  }
  return false;
}

function pseudo(s, side) {
  const b = s.board, out = [];
  for (let i = 0; i < 64; i++) {
    const p = b[i]; if (colorOf(p) !== side) continue;
    const r = Math.floor(i / 8), c = i % 8, P = p.toUpperCase();
    const add = (to, extra = {}) => out.push({ from: i, to, ...extra });
    const empty = (rr, cc) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === '.';
    const enemy = (rr, cc) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && colorOf(b[rr * 8 + cc]) === (side === 'w' ? 'b' : 'w');
    if (P === 'P') {
      const d = side === 'w' ? -1 : 1, startR = side === 'w' ? 6 : 1, lastR = side === 'w' ? 0 : 7;
      const pushPromo = (to, extra = {}) => { if (Math.floor(to / 8) === lastR) for (const pr of 'QRBN') add(to, { ...extra, promo: pr }); else add(to, extra); };
      if (empty(r + d, c)) { pushPromo((r + d) * 8 + c); if (r === startR && empty(r + 2 * d, c)) add((r + 2 * d) * 8 + c, { double: true }); }
      for (const dc of [-1, 1]) {
        if (enemy(r + d, c + dc)) pushPromo((r + d) * 8 + c + dc);
        if (s.ep != null && (r + d) * 8 + c + dc === s.ep && c + dc >= 0 && c + dc < 8) add(s.ep, { ep: true });
      }
    } else if (P === 'N' || P === 'K') {
      const deltas = P === 'N' ? [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      for (const [dr, dc] of deltas) if (empty(r + dr, c + dc) || enemy(r + dr, c + dc)) add((r + dr) * 8 + c + dc);
      if (P === 'K') {
        const opp = side === 'w' ? 'b' : 'w', row = side === 'w' ? 7 : 0;
        if (i === row * 8 + 4 && !attacked(b, i, opp)) {
          const K = side === 'w' ? 'K' : 'k', Q = side === 'w' ? 'Q' : 'q';
          if (s.castling.includes(K) && b[row * 8 + 5] === '.' && b[row * 8 + 6] === '.' && !attacked(b, row * 8 + 5, opp) && !attacked(b, row * 8 + 6, opp)) add(row * 8 + 6, { castle: 'K' });
          if (s.castling.includes(Q) && b[row * 8 + 3] === '.' && b[row * 8 + 2] === '.' && b[row * 8 + 1] === '.' && !attacked(b, row * 8 + 3, opp) && !attacked(b, row * 8 + 2, opp)) add(row * 8 + 2, { castle: 'Q' });
        }
      }
    } else {
      const dirs = P === 'R' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : P === 'B' ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc;
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
          if (empty(rr, cc)) add(rr * 8 + cc);
          else { if (enemy(rr, cc)) add(rr * 8 + cc); break; }
          rr += dr; cc += dc;
        }
      }
    }
  }
  return out;
}

function apply(s, m) { // modifie l'état ; retourne la pièce capturée
  const b = s.board, p = b[m.from], side = colorOf(p);
  let cap = b[m.to];
  b[m.to] = m.promo ? (side === 'w' ? m.promo : m.promo.toLowerCase()) : p; b[m.from] = '.';
  if (m.ep) { const ci = m.to + (side === 'w' ? 8 : -8); cap = b[ci]; b[ci] = '.'; }
  if (m.castle) { const row = side === 'w' ? 7 : 0; if (m.castle === 'K') { b[row * 8 + 5] = b[row * 8 + 7]; b[row * 8 + 7] = '.'; } else { b[row * 8 + 3] = b[row * 8]; b[row * 8] = '.'; } }
  s.ep = m.double ? (m.from + m.to) / 2 : null;
  const strip = chars => { s.castling = s.castling.split('').filter(x => !chars.includes(x)).join(''); };
  if (p === 'K') strip('KQ'); if (p === 'k') strip('kq');
  for (const [idx, ch] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (m.from === idx || m.to === idx) strip(ch);
  s.half = (p.toUpperCase() === 'P' || cap !== '.') ? 0 : s.half + 1;
  s.turn = side === 'w' ? 'b' : 'w';
  return cap;
}
const clone = s => ({ board: s.board.slice(), castling: s.castling, ep: s.ep, half: s.half, turn: s.turn });
const kingIdx = (b, side) => b.indexOf(side === 'w' ? 'K' : 'k');
function legal(s, side = s.turn) {
  return pseudo(s, side).filter(m => { const t = clone(s); apply(t, m); return !attacked(t.board, kingIdx(t.board, side), side === 'w' ? 'b' : 'w'); });
}
const inCheck = (s, side) => attacked(s.board, kingIdx(s.board, side), side === 'w' ? 'b' : 'w');
const posKey = s => s.board.join('') + s.turn + s.castling + (s.ep ?? '-');
function insufficient(b) {
  const pcs = b.filter(p => p !== '.' && p.toUpperCase() !== 'K').map(p => p.toUpperCase());
  return pcs.length === 0 || (pcs.length === 1 && 'BN'.includes(pcs[0]));
}
function san(s, m, moves) {
  const p = s.board[m.from], P = p.toUpperCase();
  if (m.castle) return m.castle === 'K' ? 'O-O' : 'O-O-O';
  const cap = s.board[m.to] !== '.' || m.ep;
  let t = FR[P];
  if (P === 'P') { if (cap) t += FILES[m.from % 8]; }
  else {
    const others = moves.filter(o => o.to === m.to && o.from !== m.from && s.board[o.from] === p);
    if (others.length) t += others.some(o => o.from % 8 === m.from % 8) ? sq(m.from)[1] : FILES[m.from % 8];
  }
  return t + (cap ? 'x' : '') + sq(m.to) + (m.promo ? '=' + FR[m.promo] : '');
}

function finish(s, result, reason) { s.result = result; s.reason = reason; s.phase = 'over'; }

// ---------------- Intelligence artificielle ----------------
const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
const PST = { // tables de position (point de vue des Blancs, case 0 = a8)
  P: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  N: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  B: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  R: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  Q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  K: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
};
const HILL = [27, 28, 35, 36];
const cdist = i => Math.max(3 - Math.floor(i / 8), Math.floor(i / 8) - 4) + Math.max(3 - i % 8, i % 8 - 4);
const KEND = [-50,-30,-30,-30,-30,-30,-30,-50, -30,-10,0,0,0,0,-10,-30, -30,0,20,30,30,20,0,-30, -30,0,30,40,40,30,0,-30, -30,0,30,40,40,30,0,-30, -30,0,20,30,30,20,0,-30, -30,-20,0,0,0,0,-20,-30, -50,-40,-30,-20,-20,-30,-40,-50];
const PASSED = [0, 10, 18, 30, 50, 80, 120, 0]; // bonus d'un pion passé selon son avance
function evaluate(t, variant) { // positif = avantage pour le camp au trait
  const b = t.board; let sc = 0, mat = 0, kw = 0, kb = 0, pieces = 0, npm = 0, bw = 0, bbn = 0;
  const pf = { w: [0, 0, 0, 0, 0, 0, 0, 0], b: [0, 0, 0, 0, 0, 0, 0, 0] };
  for (let i = 0; i < 64; i++) { const p = b[i]; if (p === 'P') pf.w[i % 8]++; else if (p === 'p') pf.b[i % 8]++; }
  for (let i = 0; i < 64; i++) {
    const p = b[i]; if (p === '.') continue;
    const P = p.toUpperCase(), w = p === P, r = Math.floor(i / 8), c = i % 8;
    if (P === 'K') { if (w) kw = i; else kb = i; continue; }
    pieces++; if (P !== 'P') npm += VAL[P];
    if (P === 'B') w ? bw++ : bbn++;
    let v = VAL[P] + PST[P][w ? i : (7 - r) * 8 + c];
    if (P === 'P') {
      const mine = w ? pf.w : pf.b, opp = w ? pf.b : pf.w, adv = w ? 7 - r : r;
      if (mine[c] > 1) v -= 12; // pions doublés
      if (!(c > 0 && mine[c - 1]) && !(c < 7 && mine[c + 1])) v -= 14; // pion isolé
      let passed = true; // aucun pion adverse devant lui sur sa colonne ou les voisines
      for (let rr = w ? r - 1 : r + 1; passed && rr >= 0 && rr < 8; rr += w ? -1 : 1) for (let cc = Math.max(0, c - 1); cc <= Math.min(7, c + 1); cc++) if (b[rr * 8 + cc] === (w ? 'p' : 'P')) { passed = false; break; }
      if (passed) v += PASSED[adv];
    } else if (P === 'R') { const mine = w ? pf.w : pf.b, opp = w ? pf.b : pf.w; if (!mine[c]) v += opp[c] ? 12 : 25; } // tour sur colonne (semi-)ouverte
    sc += w ? v : -v; mat += w ? VAL[P] : -VAL[P];
  }
  if (bw >= 2) sc += 30; if (bbn >= 2) sc -= 30; // paire de fous
  // roi : à l'abri en milieu de partie, au centre en finale
  const endg = npm <= 2600, kt = endg ? KEND : PST.K;
  if (variant !== 'hill') { sc += kt[kw] - kt[(7 - Math.floor(kb / 8)) * 8 + kb % 8]; }
  else { sc += (120 - cdist(kw) * 40) - (120 - cdist(kb) * 40); }
  // finale gagnante : repousser le roi adverse au bord et rapprocher le sien
  if (Math.abs(mat) > 250 && pieces <= 10) {
    const win = mat > 0 ? 1 : -1, loser = win > 0 ? kb : kw, kd = Math.abs(Math.floor(kw / 8) - Math.floor(kb / 8)) + Math.abs(kw % 8 - kb % 8);
    sc += win * (cdist(loser) * 12 + (14 - kd) * 5);
  }
  return t.turn === 'w' ? sc : -sc;
}
// ordre des coups : coup de la table de transposition, captures (MVV-LVA), promotions, coups « killer »
function order(t, ms, ttm, killers) {
  return ms.map(m => [m, (ttm && m.from === ttm[0] && m.to === ttm[1] ? 1e6 : 0) + (t.board[m.to] !== '.' ? 10 * VAL[t.board[m.to].toUpperCase()] - VAL[t.board[m.from].toUpperCase()] + 1000 : 0) + (m.promo ? 900 : 0) + (killers && killers.some(k => k[0] === m.from && k[1] === m.to) ? 500 : 0)])
    .sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
const MATE = 100000;
function search(t, depth, alpha, beta, ctx, ply = 1) {
  if (++ctx.nodes % 512 === 0 && Date.now() > ctx.deadline) ctx.stop = true;
  if (ctx.stop) return 0;
  const side = t.turn, opp = side === 'w' ? 'b' : 'w';
  if (depth <= 0) { // recherche de calme : seulement les captures
    const stand = evaluate(t, ctx.variant); if (stand >= beta || ctx.q++ > 60000) return stand;
    if (stand > alpha) alpha = stand;
    for (const m of order(t, pseudo(t, side).filter(m => t.board[m.to] !== '.' || m.promo))) {
      const c = clone(t); apply(c, m); if (attacked(c.board, kingIdx(c.board, side), opp)) continue;
      const v = -search(c, depth - 1, -beta, -alpha, ctx, ply + 1); if (v >= beta) return v; if (v > alpha) alpha = v;
    }
    return alpha;
  }
  const key = t.board.join('') + side + t.castling + (t.ep ?? '-'), killers = ctx.killers[ply] ||= [];
  let any = false, bestM = null;
  for (const m of order(t, pseudo(t, side), ctx.tt.get(key), killers)) {
    const c = clone(t); apply(c, m); if (attacked(c.board, kingIdx(c.board, side), opp)) continue;
    any = true;
    if (ctx.variant === 'hill' && c.board[m.to].toUpperCase() === 'K' && HILL.includes(m.to)) return MATE - ply;
    const ext = depth === 1 && attacked(c.board, kingIdx(c.board, opp), side) ? 1 : 0; // ne pas rater un mat juste derrière l'horizon
    const v = -search(c, depth - 1 + ext, -beta, -alpha, ctx, ply + 1);
    if (v >= beta) { if (t.board[m.to] === '.') { killers.unshift([m.from, m.to]); killers.length = Math.min(2, killers.length); } ctx.tt.set(key, [m.from, m.to]); return v; }
    if (v > alpha) { alpha = v; bestM = m; }
  }
  if (!any) return inCheck(t, side) ? -(MATE - ply) : 0;
  if (bestM) ctx.tt.set(key, [bestM.from, bestM.to]);
  if (ctx.tt.size > 300000) ctx.tt.clear();
  return alpha;
}

// ---------------- Bots : 11 niveaux, chacun avec son caractère ----------------
// depth/ms : profondeur et temps de calcul · rand : part de coups au hasard · noise : imprécision (centipions) · book : joue les ouvertures connues
const BOTS = {
  pepin:   { name: 'Pépin', emoji: '🐣', elo: 250, depth: 1, ms: 150, rand: 0.6, noise: 300, desc: 'Vient d’apprendre comment bougent les pièces.', hi: 'Coucou ! Le cheval, il saute, c’est ça ?', win: 'J’ai gagné ?! Pour de vrai ?', lose: 'Bien joué ! Tu m’apprends ?' },
  lili:    { name: 'Lili', emoji: '🐰', elo: 450, depth: 1, ms: 200, rand: 0.35, noise: 200, desc: 'Adore attaquer… même quand ce n’est pas une bonne idée.', hi: 'J’attaque tout ce qui bouge !', win: 'Hop hop hop, victoire !', lose: 'Oups, j’ai trop attaqué…' },
  gaston:  { name: 'Gaston', emoji: '🧔', elo: 650, depth: 2, ms: 300, rand: 0.2, noise: 120, desc: 'Joueur du dimanche au café du village.', hi: 'Un petit café et une partie ?', win: 'Comme au bon vieux temps !', lose: 'Tu me paies le café, champion.' },
  margaux: { name: 'Margaux', emoji: '👩‍🎓', elo: 850, depth: 2, ms: 400, rand: 0.1, noise: 80, desc: 'Étudiante, apprend les ouvertures entre deux cours.', hi: 'J’ai révisé mes ouvertures, attention !', win: 'Les révisions ont payé !', lose: 'Je retourne à mes livres.' },
  basile:  { name: 'Basile', emoji: '🧑‍🌾', elo: 1050, depth: 2, ms: 500, rand: 0.05, noise: 50, book: 1, desc: 'Patient et solide, il attend votre erreur.', hi: 'Prenons notre temps.', win: 'La patience paie toujours.', lose: 'Belle partie, sincèrement.' },
  ines:    { name: 'Inès', emoji: '🦊', elo: 1250, depth: 3, ms: 600, rand: 0.03, noise: 35, book: 1, desc: 'Rusée : elle adore les pièges tactiques.', hi: 'Tu aimes les pièges ? Moi oui.', win: 'Tu es tombé dans le panneau !', lose: 'Tu as vu clair dans mon jeu.' },
  victor:  { name: 'Victor', emoji: '🎩', elo: 1450, depth: 3, ms: 900, rand: 0.01, noise: 20, book: 1, desc: 'Gentleman du club d’échecs, jeu classique et propre.', hi: 'Que le meilleur gagne.', win: 'Merci pour cette belle partie.', lose: 'Chapeau bas !' },
  clara:   { name: 'Clara', emoji: '⚡', elo: 1650, depth: 4, ms: 1300, noise: 12, book: 1, desc: 'Championne de blitz, rapide et agressive.', hi: 'J’espère que tu es rapide.', win: 'Trop lent !', lose: 'Ok… tu es fort.' },
  hugo:    { name: 'Hugo', emoji: '🧠', elo: 1850, depth: 5, ms: 1900, noise: 6, book: 1, desc: 'Calcule tout, ne laisse rien au hasard.', hi: 'J’ai déjà calculé dix coups.', win: 'Comme prévu.', lose: 'Je n’avais pas vu ce coup…' },
  sacha:   { name: 'Sacha', emoji: '🐉', elo: 2050, depth: 6, ms: 2600, noise: 0, book: 1, desc: 'Maître de club, redoutable en finale.', hi: 'Montre-moi ce que tu vaux.', win: 'Il faudra travailler tes finales.', lose: 'Impressionnant. Respect.' },
  kasimir: { name: 'Maître Kasimir', emoji: '👑', elo: 2250, depth: 7, ms: 3800, noise: 0, book: 1, desc: 'Le boss final de la salle de jeux.', hi: 'Tu oses me défier ?', win: 'Reviens quand tu seras prêt.', lose: 'Incroyable… tu m’as battu !' },
};
const DEFENDER = { depth: 4, ms: 900, noise: 0 }, HINT = { depth: 4, ms: 900, noise: 0 };
// Ouvertures connues (notation française) : les bots à partir de 1050 les jouent, la revue les marque « livre »
const BOOK = ['e4 e5 Cf3 Cc6 Fb5 a6 Fa4 Cf6 O-O Fe7 Te1 b5', 'e4 e5 Cf3 Cc6 Fc4 Fc5 c3 Cf6 d3 d6 O-O O-O', 'e4 e5 Cf3 Cc6 d4 exd4 Cxd4 Cf6 Cxc6 bxc6',
  'e4 e5 Cf3 Cf6 Cxe5 d6 Cf3 Cxe4 d4 d5 Fd3 Fd6', 'e4 c5 Cf3 d6 d4 cxd4 Cxd4 Cf6 Cc3 a6 Fe2 e5', 'e4 c5 Cf3 Cc6 d4 cxd4 Cxd4 Cf6 Cc3 e5 Cdb5 d6',
  'e4 c5 Cc3 Cc6 g3 g6 Fg2 Fg7 d3 d6', 'e4 e6 d4 d5 Cc3 Cf6 Fg5 Fe7 e5 Cfd7', 'e4 e6 d4 d5 e5 c5 c3 Cc6 Cf3 Db6', 'e4 c6 d4 d5 Cc3 dxe4 Cxe4 Ff5 Cg3 Fg6',
  'e4 d5 exd5 Dxd5 Cc3 Da5 d4 Cf6 Cf3 Ff5', 'd4 d5 c4 e6 Cc3 Cf6 Fg5 Fe7 e3 O-O Cf3 h6', 'd4 d5 c4 c6 Cf3 Cf6 Cc3 dxc4 a4 Ff5', 'd4 d5 c4 dxc4 Cf3 Cf6 e3 e6 Fxc4 c5',
  'd4 Cf6 c4 g6 Cc3 Fg7 e4 d6 Cf3 O-O Fe2 e5', 'd4 Cf6 c4 e6 Cc3 Fb4 e3 O-O Fd3 d5', 'd4 Cf6 c4 e6 Cf3 b6 g3 Fb7 Fg2 Fe7', 'd4 d5 Cf3 Cf6 Ff4 e6 e3 c5 c3 Cc6',
  'c4 e5 Cc3 Cf6 Cf3 Cc6 g3 d5 cxd5 Cxd5', 'Cf3 d5 g3 Cf6 Fg2 e6 O-O Fe7 d3 O-O'].map(l => l.split(' '));
const plain = mv => mv.replace(/[+#]/g, '');
const inBook = moves => { const p = moves.map(plain); return BOOK.some(l => p.length <= l.length && p.every((m, i) => l[i] === m)); };
function bookMove(pos, moves) {
  if (pos.variant !== 'classique') return null;
  const p = (pos.moves || []).map(plain), next = BOOK.filter(l => l.length > p.length && p.every((m, i) => l[i] === m)).map(l => l[p.length]);
  if (!next.length) return null;
  const want = U.pick(next); return moves.find(m => san(pos, m, moves) === want) || null;
}
// le bot choisit son coup (appelé dans un thread à part, voir engine())
function think(pos, B) {
  const moves = legal(pos); if (!moves.length) return null;
  if (B.book) { const bm = bookMove(pos, moves); if (bm) return { ...bm, book: 1 }; }
  if (B.rand && Math.random() < B.rand) return U.pick(moves);
  const ctx = { nodes: 0, q: 0, stop: false, deadline: Date.now() + B.ms, variant: pos.variant, tt: new Map(), killers: [] };
  let scored = order(pos, moves).map(m => [m, 0]), done = false;
  for (let d = 1; d <= B.depth && !done; d++) {
    const out = []; let alpha = -Infinity;
    for (const [m] of scored) {
      const c = clone(pos); apply(c, m);
      let v = -search(c, d - 1, -Infinity, B.noise ? Infinity : -alpha, ctx);
      if (ctx.stop) break;
      if (pos.variant === 'hill' && c.board[m.to].toUpperCase() === 'K' && HILL.includes(m.to)) v = MATE;
      if (pos.reps?.[posKey(c)] && alpha > -200) v -= 300; // éviter les répétitions quand on n'est pas perdant
      out.push([m, v]); if (v > alpha) alpha = v;
    }
    if (out.length === scored.length) { scored = out.sort((a, b) => b[1] - a[1]); if (scored[0][1] > MATE - 100) done = true; } else done = true;
  }
  let best = scored[0][0], bv = -Infinity;
  for (const [m, v] of scored) { const nv = v + (B.noise ? Math.random() * B.noise : 0); if (nv > bv) { bv = nv; best = m; } }
  return { ...best, score: scored[0][1] };
}
const bestMove = (s, key = 'victor') => think({ ...clone(s), reps: s.reps, variant: s.variant, moves: s.moves }, BOTS[key] || key);
// valeur d'une position pour le camp au trait (recherche courte)
function value(pos, variant, ms = 350) {
  const moves = legal(pos); if (!moves.length) return { v: inCheck(pos, pos.turn) ? -MATE : 0, m: null };
  const ctx = { nodes: 0, q: 0, stop: false, deadline: Date.now() + ms, variant, tt: new Map(), killers: [] };
  let v = -Infinity, m = null;
  for (let d = 1; d <= 3; d++) { let a = -Infinity, bm = null; for (const mv of order(pos, moves, m && [m.from, m.to])) { const c = clone(pos); apply(c, mv); const x = -search(c, d - 1, -Infinity, -a, ctx); if (ctx.stop) break; if (x > a) { a = x; bm = mv; } } if (ctx.stop && d > 1) break; v = a; m = bm; }
  return { v, m };
}
const winP = cp => 1 / (1 + Math.exp(-0.00368208 * Math.max(-2000, Math.min(2000, cp)))); // même courbe que les sites d'analyse courants
const CLS = ['brillant', 'meilleur', 'excellent', 'bon', 'livre', 'imprecision', 'erreur', 'gaffe'];
// revue de partie : évaluation de chaque position, classement de chaque coup, précision des deux camps
function review(snaps, variant, moves) {
  const vals = snaps.map(p => value(p, variant)), list = [], evals = [];
  const white = (i, v) => snaps[i].turn === 'w' ? v : -v;
  evals.push(white(0, vals[0].v));
  for (let i = 0; i < snaps.length - 1; i++) {
    const pos = snaps[i], side = pos.turn, before = vals[i].v, after = -vals[i + 1].v, drop = Math.max(0, winP(before) - winP(after));
    const legalMs = legal(pos), best = vals[i].m, playedSan = plain(moves[i] || '');
    const isBest = best && san(pos, best, legalMs) === playedSan;
    let cls;
    if (i < 20 && inBook(moves.slice(0, i + 1))) cls = 'livre';
    else if (isBest || drop < 0.02) {
      // brillant : meilleur coup qui laisse une pièce en prise sans être perdant
      const m = legalMs.find(x => san(pos, x, legalMs) === playedSan), c = m && clone(pos); if (c) apply(c, m);
      const sac = m && VAL[pos.board[m.from].toUpperCase()] > (pos.board[m.to] === '.' ? 0 : VAL[pos.board[m.to].toUpperCase()]) + 150 && attacked(c.board, m.to, side === 'w' ? 'b' : 'w') && !attacked(c.board, m.to, side) && after > -50 && pos.board[m.from].toUpperCase() !== 'P';
      cls = sac ? 'brillant' : isBest ? 'meilleur' : 'excellent';
    }
    else cls = drop < 0.05 ? 'bon' : drop < 0.1 ? 'imprecision' : drop < 0.2 ? 'erreur' : 'gaffe';
    const acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * drop * 100) - 3.1669));
    list.push({ i, side, cls, acc, best: best && !isBest ? san(pos, best, legalMs) : null, bm: best && !isBest ? [best.from, best.to] : null });
    evals.push(white(i + 1, vals[i + 1].v));
  }
  const sum = {};
  for (const side of ['w', 'b']) {
    const L = list.filter(x => x.side === side), acc = L.length ? L.reduce((a, x) => a + x.acc, 0) / L.length : 100;
    sum[side] = { acc: Math.round(acc * 10) / 10, n: Object.fromEntries(CLS.map(k => [k, L.filter(x => x.cls === k).length])) };
  }
  return { list: list.map(x => ({ ...x, acc: Math.round(x.acc) })), evals: evals.map(v => Math.max(-MATE, Math.min(MATE, Math.round(v)))), sum };
}
// Le moteur tourne dans des threads à part : un bot qui réfléchit 4 s ne gèle pas les autres parties du serveur.
const pool = [], pend = new Map(); let wid = 0;
function engine(kind, arg) {
  const local = () => Promise.resolve(kind === 'think' ? think(arg.pos, arg.bot) : review(arg.snaps, arg.variant, arg.moves));
  try {
    const { Worker } = require('worker_threads');
    if (pool.length < 2) { const w = new Worker(require('path').join(__dirname, 'lib', 'chess-worker.js')); w.busy = 0;
      w.on('message', ({ id, r }) => { w.busy--; pend.get(id)?.(r); pend.delete(id); });
      w.on('error', e => { console.error('moteur échecs :', e.message); pool.splice(pool.indexOf(w), 1); for (const [id, f] of pend) if (f.w === w) { f(null); pend.delete(id); } });
      w.unref(); pool.push(w); } // unref après les écouteurs : le thread ne retient pas l'arrêt du serveur
    const w = pool.reduce((a, b) => a.busy <= b.busy ? a : b); w.busy++;
    return new Promise(res => { const id = ++wid; res.w = w; pend.set(id, res); w.postMessage({ id, kind, arg }); });
  } catch { return local(); }
}
const posOf = s => ({ ...clone(s), reps: s.reps, variant: s.variant, moves: s.moves });
// Fischer Random (Chess 960) : pièces de la dernière rangée mélangées
function start960() {
  const r = Array(8).fill('');
  const free = () => r.map((x, i) => x ? -1 : i).filter(i => i >= 0);
  r[U.pick([0, 2, 4, 6])] = 'B'; r[U.pick([1, 3, 5, 7])] = 'B';
  r[U.pick(free())] = 'Q'; r[U.pick(free())] = 'N'; r[U.pick(free())] = 'N';
  const [a, b, c] = free(); r[a] = 'R'; r[b] = 'K'; r[c] = 'R';
  const back = r.join('');
  return back.toLowerCase() + 'pppppppp' + '.'.repeat(32) + 'PPPPPPPP' + back;
}
// Puzzles générés et vérifiés par le moteur (mat en 1 ou en 2)
const PUZZLES = [{"b":"..k......................Q....p....P.R....P.P.P...........B....K","t":"w","n":2},{"b":"...k..............Q...........p....PP.R...P.B.P...............K.","t":"w","n":1},{"b":"...r....pkp....p.p.rp.......q.p.......P.P.R......P...PP..R....K.","t":"b","n":2},{"b":".k.r....p.R....p.p.rp.......q.p.......P.P........P...PP..R....K.","t":"b","n":2},{"b":"...r....p.k....p.p.rp.......q.p.P.....P..........P...PP..R....K.","t":"b","n":2},{"b":".k.r....p......p........R..rp.p......PP.......P..q............K.","t":"b","n":1},{"b":".k.r.....pp..p.pp......P...p.p...P...P........P.r..............K","t":"b","n":2},{"b":".k.......pp....p.........p...p.......Pp....pK...r..............r","t":"b","n":2},{"b":".k.......pp....p..........K..p......rP.....p..p....r............","t":"b","n":2},{"b":".k.......pp....p.............p.......q...K.p.......rr...........","t":"b","n":2},{"b":".r..k..rQ.pn.pbp..Bq..p.....p.B....P....P....N...PP..PPPR...K..R","t":"w","n":1},{"b":".........k.............R........P..N..P...P......P...P.P....R.K.","t":"w","n":2},{"b":".k...................R..........P.PN..P..........P...P.P....R.K.","t":"w","n":2},{"b":".........k...........R....P.....P..N..P..........P...P.P....R.K.","t":"w","n":2},{"b":"........k........R........P.....P..N..P..........P...P.P....R.K.","t":"w","n":2},{"b":"k................R........P.....P..N..P..P...........P.P....R.K.","t":"w","n":2},{"b":"........k........R......P.P........N..P..P...........P.P....R.K.","t":"w","n":2},{"b":".......kR.....p....QR..p.P.P.....P...p.........P.n...rPK........","t":"w","n":2},{"b":"....r.kr.....pp........pp............P..P.pB.P.P......K.....R..R","t":"w","n":1},{"b":".r....k..pp...p.....p.....P.....p.N....pP...rb.........K........","t":"b","n":2},{"b":".r....k..pp...p.....p.....P.....p.r....pP....b.........K........","t":"b","n":2},{"b":"...r..k..pp...p.....p.....P.....p.r...bpP....................K..","t":"b","n":2},{"b":"...r..k..pp...p.....p.....r.....p.....bpP.....................K.","t":"b","n":2},{"b":"...r..k..pp...p...........r.p...p.....bpP....................K..","t":"b","n":2},{"b":"...r..k..pp...p.............p...p.....b.P.r....p............K...","t":"b","n":2},{"b":".k........p..rp...P.p...R..pP.P....P...p...P...P.....P.K....R...","t":"w","n":2},{"b":"......k.......p.p..............p.q..n.b......r..K......P........","t":"b","n":1},{"b":"......k.R.........r.p......pP.p..R.............PPP...PP.......K.","t":"w","n":2},{"b":"......k.R...........p......pP.p.PR.............P.Pr..PP.......K.","t":"w","n":2},{"b":"...r..k..p....p.p...p..p.p.p...................P.....q.........K","t":"b","n":2},{"b":"....r.k...p...p..n............r....P.................P.........K","t":"b","n":2},{"b":"....r.k...p...p..n.................P.Pr........................K","t":"b","n":2},{"b":"......k...p...p..n.................P.r..............r..........K","t":"b","n":1},{"b":"Q.........k.p..p.pp.P...p.Np....P..P.r....N......PP...PPR.....KR","t":"w","n":2},{"b":".........Q..p..p.ppkP...p.Np....P..P.r....N......PP...PPR.....KR","t":"w","n":1},{"b":"....kb.r.rp...pp....qp....Pn....p..P....P...BN..K....PPPR...R...","t":"b","n":1},{"b":"......k.pp....pp.........r.q............................K.......","t":"b","n":2},{"b":"rk....r.....RpR.p....P.p...b...B.........P.......P...P..K.......","t":"w","n":1},{"b":".........k.............p.p.....P.p........p...p........r.....K..","t":"b","n":2},{"b":"r....k..pr...p.p.....bp.....p.......P.N.P..q...PK...............","t":"b","n":1}];
function loadPuzzle(s) {
  const P = s.puz; P.i++;
  if (P.i >= P.list.length) { finish(s, P.solved >= P.list.length / 2 ? (P.side === 'w' ? '1-0' : '0-1') : '½-½', `Puzzles : ${P.solved} / ${P.list.length} réussis`); P.done = true; return; }
  const q = P.list[P.i]; P.side = q.t; P.left = q.n; P.n = q.n; P.state = null; P.nextAt = 0;
  Object.assign(s, { board: q.b.split(''), turn: q.t, castling: '', ep: null, half: 0, moves: [], last: null, captured: { w: [], b: [] }, reps: {}, drawOffer: null, hint: null, phase: 'play', result: null, reason: '' });
  const H = { id: P.human.id, name: P.human.name, color: P.human.color }, A = { id: 'ai', name: '🤖 Défenseur', color: '#64748b' };
  if (q.t === 'w') { s.white = H; s.black = A; } else { s.white = A; s.black = H; }
  s.hist = [s.board.join('')];
}
// ---------------- Elo (par cadence), historique, puzzle du jour ----------------
const dayOf = now => Math.floor(now / 86400000);
const expected = (a, b) => 1 / (1 + Math.pow(10, (b - a) / 400));
const CATS = { bullet: '🚀 Bullet', blitz: '⚡ Blitz', rapide: '⏱ Rapide' };
const catOf = base => base && base < 3 ? 'bullet' : base && base <= 5 ? 'blitz' : 'rapide';
const newCat = () => ({ elo: 1200, peak: 1200, games: 0, w: 0, l: 0, d: 0, hist: [] });
function cats(P) { // ancienne sauvegarde : un seul Elo -> devient l'Elo « Rapide »
  if (!P.cats) P.cats = { rapide: { ...newCat(), elo: P.elo ?? 1200, peak: P.peak ?? 1200, games: P.games || 0, w: P.w || 0, l: P.l || 0, d: P.d || 0 }, blitz: newCat(), bullet: newCat() };
  for (const k in CATS) P.cats[k] ||= newCat();
  return P.cats;
}
function prof(s, id) { return s.prof?.[id]; }
const ratingOf = (s, id) => { const P = prof(s, id); return P ? cats(P)[s.cat].elo : id === 'ai' && s.bot ? BOTS[s.bot].elo : null; };
function rateGame(s, ctx) {
  if (s.rated || s.puz || !s.prof) return; s.rated = true;
  if (s.moves.length < 4) return; // partie trop courte
  const W = s.white, B = s.black, pw = prof(s, W.id), pb = prof(s, B.id);
  const score = s.result === '1-0' ? 1 : s.result === '0-1' ? 0 : 0.5;
  const ew = ratingOf(s, W.id) || 1200, eb = ratingOf(s, B.id) || 1200;
  s.deltas = {};
  const upd = (P, id, mine, opp, sc) => {
    if (!P) return; const c = cats(P)[s.cat], K = c.games < 10 ? 40 : c.games < 30 ? 28 : 20, d = Math.round(K * (sc - expected(mine, opp)) * (s.bot ? 0.6 : 1));
    c.elo = Math.max(100, c.elo + d); c.peak = Math.max(c.peak, c.elo); c.games++; sc === 1 ? c.w++ : sc === 0 ? c.l++ : c.d++;
    c.hist.push(c.elo); if (c.hist.length > 60) c.hist.shift();
    if (s.bot) { const r = (P.bots ||= {})[s.bot] ||= { w: 0, l: 0, d: 0 }; sc === 1 ? r.w++ : sc === 0 ? r.l++ : r.d++; }
    P.elo = P.cats.rapide.elo; s.deltas[id] = d; ctx.save?.(id, P);
  };
  upd(pw, W.id, ew, eb, score); upd(pb, B.id, eb, ew, 1 - score);
}
function recordDaily(s, ctx) {
  const P = s.puz; if (!P || s.variant !== 'daily' || P.recorded) return; P.recorded = true;
  const ok = P.solved === 1, id = P.human.id, me = prof(s, id);
  if (me) { const today = dayOf(Date.now()); if (me.dailyDay !== today) { me.dailyStreak = ok ? (me.dailyDay === today - 1 ? (me.dailyStreak || 0) + 1 : 1) : 0; me.dailyDay = today; me.dailyOk = ok; ctx.save?.(id, me); } }
  if (ok && ctx.shared) { const D = ctx.shared('daily'); if (D.day !== P.day) { D.day = P.day; D.solvers = []; } if (!D.solvers.some(x => x.name === P.human.name)) { D.solvers.push({ name: P.human.name, ms: Date.now() - P.t0 }); D.solvers.sort((a, b) => a.ms - b.ms); D.solvers = D.solvers.slice(0, 100); ctx.saveShared('daily'); } s.dailyBoard = D.solvers.slice(0, 10); s.dailyCount = D.solvers.length; }
}
const VARIANTS = { daily: '📅 Puzzle du jour', puzzles: '🧩 Puzzles (mat en 1 ou 2)', classique: 'Classique', '960': 'Fischer 960', hill: 'Roi de la colline', '3check': 'Trois échecs', horde: 'Pions en folie' };

module.exports = {
  id: 'chess',
  name: 'Échecs',
  description: 'Le grand classique : mettez le roi adverse échec et mat. Les autres joueurs regardent.',
  category: 'Réflexion', icon: '♞', color: '#a16207', order: 4,
  tags: ['🧠 Stratégie', '⏱ Pendule'],
  rules: `<ul><li>Cliquez sur une pièce puis sur une case en surbrillance (ou glissez-la).</li>
    <li>Toutes les règles officielles : roque, prise en passant, promotion, pat, nulle…</li>
    <li>Les 2 premiers joueurs du salon jouent, les suivants regardent la partie.</li>
    <li>Vous pouvez proposer la nulle ou abandonner.</li>
    <li>Seul ? Affrontez l’un des <b>11 bots</b>, de 250 à 2250 Elo, chacun avec son caractère · 5 <b>variantes</b> : 960, Roi de la colline, Trois échecs, Pions en folie.</li>
    <li><b>Elo</b> séparé en Bullet, Blitz et Rapide, avec votre courbe de progression. Après chaque partie : <b>revue</b> avec précision, coups brillants, gaffes et meilleurs coups.</li>
    <li>Clic droit sur le plateau : surligner une case ou tracer une flèche. Flèches ← → : revoir les coups.</li></ul>`,
  settings: [
    { key: 'board', label: 'Plateau', type: 'select', default: 'vert', options: [{ v: 'vert', l: 'Tournoi (vert)' }, { v: 'bois', l: 'Bois' }, { v: 'bleu', l: 'Glace (bleu)' }, { v: 'marbre', l: 'Marbre' }] },
    { key: 'time', label: 'Cadence', type: 'select', default: '10+0', options: [{ v: '0', l: 'Sans pendule' }, { v: '1+0', l: '🚀 Bullet 1 min' }, { v: '2+1', l: '🚀 Bullet 2+1' }, { v: '3+0', l: '⚡ Blitz 3 min' }, { v: '3+2', l: '⚡ Blitz 3+2' }, { v: '5+0', l: '⚡ Blitz 5 min' }, { v: '10+0', l: '⏱ Rapide 10 min' }, { v: '15+10', l: '⏱ Rapide 15+10' }, { v: '30+0', l: '⏱ Rapide 30 min' }] },
    { key: 'opponent', label: 'Adversaire', type: 'select', default: 'auto', options: [{ v: 'auto', l: 'Joueur (ou bot Victor si seul)' }, ...Object.entries(BOTS).map(([k, b]) => ({ v: k, l: `${b.emoji} ${b.name} (${b.elo})` }))], help: 'Les bots les plus forts réfléchissent quelques secondes.' },
    { key: 'variant', label: 'Variante', type: 'select', default: 'classique', options: Object.entries(VARIANTS).map(([v, l]) => ({ v, l })), help: '960 : pièces mélangées (sans roque) · Colline : amenez votre roi au centre · Trois échecs : 3 échecs donnés = victoire · Pions en folie : une rangée de pions en plus.' },
    { key: 'puzzles', label: 'Nombre de puzzles', type: 'select', default: 10, options: [{ v: 5, l: '5' }, { v: 10, l: '10' }, { v: 20, l: '20' }, { v: 40, l: '40' }], help: 'Pour la variante Puzzles.' },
    { key: 'hints', label: 'Indices', type: 'toggle', default: true, help: 'Bouton « Indice » qui montre un bon coup (contre l’IA uniquement).' },
    { key: 'white', label: 'Blancs pour', type: 'select', default: 'random', options: [{ v: 'random', l: 'Au hasard' }, { v: 'host', l: 'L’hôte' }, { v: 'guest', l: 'L’invité' }] },
  ],
  minPlayers: 1, maxPlayers: 12, tickRate: 4, joinInProgress: true,

  create(players, ctx, o) {
    const puzzle = o.variant === 'puzzles' || o.variant === 'daily';
    const legacy = { ia1: 'gaston', ia2: 'ines', ia3: 'clara', ia4: 'sacha' }[o.opponent]; // anciens réglages enregistrés
    const bot = puzzle ? null : BOTS[o.opponent] ? o.opponent : legacy || (players.length < 2 ? 'victor' : null), aiLevel = puzzle || bot ? 1 : 0;
    let [a, b] = players;
    if (bot) b = { id: 'ai', name: `${BOTS[bot].emoji} ${BOTS[bot].name}`, color: '#64748b' };
    if ((o.white === 'guest' && !aiLevel) || (o.white === 'random' && Math.random() < 0.5)) [a, b] = [b, a];
    const [base, inc] = String(o.time || '0').split('+').map(Number);
    const s = {
      variant: VARIANTS[o.variant] ? o.variant : 'classique', ai: aiLevel, bot, cat: catOf(base), seq: 0, hints: o.hints !== false && !!aiLevel, hint: null, checks: { w: 0, b: 0 }, aiAt: 0,
      board: (o.variant === '960' ? start960() : o.variant === 'horde' ? START.slice(0, 16) + 'pppppppp' + '.'.repeat(16) + 'PPPPPPPP' + START.slice(48) : START).split(''), turn: 'w', castling: o.variant === '960' ? '' : 'KQkq', ep: null, half: 0,
      white: { id: a.id, name: a.name, color: a.color }, black: { id: b.id, name: b.name, color: b.color },
      spectators: players.slice(bot || puzzle ? 1 : 2).map(p => p.name),
      moves: [], last: null, captured: { w: [], b: [] }, reps: {}, drawOffer: null,
      clock: base ? { w: base * 60000, b: base * 60000, inc: (inc || 0) * 1000, last: null } : null,
      phase: 'play', result: null, reason: '',
    };
    s.reps[posKey(s)] = 1; s.hist = [s.board.join('')]; s.snaps = [clone(s)];
    s.prof = {}; for (const p of players) { const sv = ctx.load?.(p.id); if (sv || !ctx.isGuest?.(p.id)) { s.prof[p.id] = { elo: 1200, peak: 1200, games: 0, w: 0, l: 0, d: 0, ...(sv || {}) }; cats(s.prof[p.id]); } if (ctx.isGuest?.(p.id)) delete s.prof[p.id]; }
    if (s.variant === 'daily') { const day = dayOf(Date.now()), q = PUZZLES[(day * 7919) % PUZZLES.length]; s.clock = null; s.puz = { list: [q], i: -1, solved: 0, failed: 0, human: players[0], streak: 0, day, t0: Date.now() }; loadPuzzle(s); const D = ctx.shared?.('daily'); s.dailyCount = D?.day === day ? D.solvers.length : 0; s.dailyBoard = D?.day === day ? D.solvers.slice(0, 10) : []; const me = s.prof[players[0].id]; if (me?.dailyDay === day) s.dailyAlready = me.dailyOk ? 'ok' : 'ko'; }
    else if (s.variant === 'puzzles') { s.clock = null; s.puz = { list: U.shuffle(PUZZLES.slice()).slice(0, o.puzzles || 10), i: -1, solved: 0, failed: 0, human: players[0], streak: 0 }; loadPuzzle(s); }
    return s;
  },
  onJoin(s, p) { s.spectators.push(p.name); },
  onLeave(s, id) {
    if (s.phase !== 'play') return;
    if (s.white.id === id) finish(s, '0-1', `${s.white.name} a quitté la partie`);
    if (s.black.id === id) finish(s, '1-0', `${s.black.name} a quitté la partie`);
  },
  tick(s, dt, ctx) {
    if (s.puz && s.puz.state && Date.now() > s.puz.nextAt) loadPuzzle(s);
    if (s.phase === 'over') {
      if (s.puz) recordDaily(s, ctx);
      else { rateGame(s, ctx); if (!s.analysis && s.snaps.length > 2) { s.analysis = { done: false }; engine('review', { snaps: s.snaps, variant: s.variant, moves: s.moves }).then(r => { s.analysis = r ? { done: true, ...r } : { done: true, failed: true }; }); } }
      return;
    }
    if (s.botMove) { const m = s.botMove; s.botMove = null; this.onAction(s, 'ai', { type: 'move', from: m.from, to: m.to, promo: m.promo }, ctx); }
    else if (s.phase === 'play' && s.ai && !s.thinking && !s.puz?.state && s[s.turn === 'w' ? 'white' : 'black'].id === 'ai' && Date.now() > s.aiAt) {
      const seq = s.seq; s.thinking = true;
      engine('think', { pos: posOf(s), bot: s.bot ? BOTS[s.bot] : DEFENDER }).then(m => { s.thinking = false; if (m && s.phase === 'play' && s.seq === seq) s.botMove = m; });
    }
    if (s.phase !== 'play' || !s.clock || s.clock.last == null) return;
    const now = Date.now(), side = s.turn, left = s.clock[side] - (now - s.clock.last);
    if (left <= 0) {
      s.clock[side] = 0;
      const other = side === 'w' ? 'b' : 'w';
      const mat = s.board.some(p => colorOf(p) === other && p.toUpperCase() !== 'K');
      finish(s, mat ? (side === 'w' ? '0-1' : '1-0') : '½-½', mat ? 'Temps écoulé' : 'Temps écoulé, matériel insuffisant');
    }
  },
  broadcastOnAction: true,

  onAction(s, id, a, ctx) {
    if (s.phase !== 'play') return;
    const side = s.white.id === id ? 'w' : s.black.id === id ? 'b' : null;
    if (!side) return { error: 'Vous regardez la partie' };
    if (s.ai && id !== 'ai' && ['offerDraw', 'acceptDraw', 'declineDraw'].includes(a.type)) return { error: 'L’IA refuse la nulle 😄' };
    switch (a.type) {
      case 'move': {
        if (s.turn !== side) return { error: "Ce n'est pas votre tour" };
        const moves = legal(s);
        const m = moves.find(x => x.from === +a.from && x.to === +a.to && (!x.promo || x.promo === (a.promo || 'Q')));
        if (!m) return { error: 'Coup illégal' };
        const now = Date.now();
        if (s.clock) {
          if (s.clock.last != null) s.clock[side] -= now - s.clock.last;
          s.clock[side] += s.clock.inc; s.clock.last = now;
        }
        let txt = san(s, m, moves);
        const cap = apply(s, m);
        if (cap !== '.') s.captured[side].push(cap);
        const opp = s.turn, oppMoves = legal(s), chk = inCheck(s, opp);
        txt += !oppMoves.length && chk ? '#' : chk ? '+' : '';
        s.moves.push(txt); s.last = { from: m.from, to: m.to }; s.drawOffer = null;
        const k = posKey(s); s.reps[k] = (s.reps[k] || 0) + 1;
        ctx.emit({ type: 'moved', cap: cap !== '.', check: chk, castle: !!m.castle });
        s.hint = null; s.seq++; s.aiAt = Date.now() + (s.bot ? 250 + Math.random() * 700 : 500); s.hist.push(s.board.join('')); if (!s.puz && s.snaps.length < 300) s.snaps.push(clone(s));
        if (chk) s.checks[side]++;
        if (s.variant === 'hill' && s.board[m.to].toUpperCase() === 'K' && HILL.includes(m.to)) finish(s, side === 'w' ? '1-0' : '0-1', 'Le roi atteint la colline !');
        else if (s.variant === '3check' && s.checks[side] >= 3) finish(s, side === 'w' ? '1-0' : '0-1', 'Troisième échec !');
        else if (!oppMoves.length) finish(s, chk ? (side === 'w' ? '1-0' : '0-1') : '½-½', chk ? 'Échec et mat' : 'Pat');
        else if (s.half >= 100) finish(s, '½-½', 'Règle des 50 coups');
        else if (s.reps[k] >= 3) finish(s, '½-½', 'Triple répétition');
        else if (insufficient(s.board)) finish(s, '½-½', 'Matériel insuffisant');
        if (s.puz && !s.puz.done) {
          const P = s.puz;
          if (s.phase === 'over') { const ok = s.result === (P.side === 'w' ? '1-0' : '0-1'); ok ? (P.solved++, P.streak++) : (P.failed++, P.streak = 0); P.state = ok ? 'ok' : 'ko'; P.nextAt = Date.now() + 1800; s.phase = 'play'; }
          else if (side === P.side && --P.left <= 0) { P.failed++; P.streak = 0; P.state = 'ko'; P.nextAt = Date.now() + 1800; }
        }
        return;
      }
      case 'skipPuzzle': if (s.puz && !s.puz.state) { s.puz.failed++; s.puz.state = 'ko'; s.puz.nextAt = Date.now() + 300; } return;
      case 'hint': {
        if (!s.hints || s.turn !== side) return;
        if (s.hintBusy) return; s.hintBusy = true; const seq = s.seq;
        engine('think', { pos: posOf(s), bot: HINT }).then(m => { s.hintBusy = false; if (m && s.seq === seq) { s.hint = { from: m.from, to: m.to, side }; } });
        return;
      }
      case 'resign': finish(s, side === 'w' ? '0-1' : '1-0', `${side === 'w' ? s.white.name : s.black.name} abandonne`); return;
      case 'offerDraw': s.drawOffer = side; return;
      case 'acceptDraw': if (s.drawOffer && s.drawOffer !== side) finish(s, '½-½', 'Nulle par accord mutuel'); return;
      case 'declineDraw': if (s.drawOffer && s.drawOffer !== side) s.drawOffer = null; return;
    }
  },

  results(s) {
    if (s.phase !== 'over') return null;
    const draw = s.result === '½-½', w = s.result === '1-0';
    return { key: 'over', players: [{ id: s.white.id, place: draw || w ? 1 : 2, win: !draw && w, score: s.result }, { id: s.black.id, place: draw || !w ? 1 : 2, win: !draw && !w, score: s.result }] };
  },
  view(s, id) {
    const side = s.white.id === id ? 'w' : s.black.id === id ? 'b' : null;
    let clock = null;
    if (s.clock) {
      clock = { w: s.clock.w, b: s.clock.b };
      if (s.phase === 'play' && s.clock.last != null) clock[s.turn] = Math.max(0, clock[s.turn] - (Date.now() - s.clock.last));
    }
    const legalMoves = side && s.turn === side && s.phase === 'play' ? legal(s).map(m => [m.from, m.to, m.promo || '']) : [];
    return {
      board: s.board.join(''), turn: s.turn, me: side, white: s.white, black: s.black, spectators: s.spectators,
      moves: s.moves, last: s.last, captured: s.captured, check: s.phase === 'play' && inCheck(s, s.turn) ? kingIdx(s.board, s.turn) : null,
      clock, drawOffer: s.drawOffer, phase: s.phase, result: s.result, reason: s.reason, legal: legalMoves,
      variant: s.variant, variantName: VARIANTS[s.variant], hist: s.hist,
      elo: { w: ratingOf(s, s.white.id), b: ratingOf(s, s.black.id) }, deltas: s.deltas || null, cat: s.cat, catName: CATS[s.cat],
      bot: s.bot ? { key: s.bot, name: BOTS[s.bot].name, emoji: BOTS[s.bot].emoji, elo: BOTS[s.bot].elo, desc: BOTS[s.bot].desc, hi: BOTS[s.bot].hi, win: BOTS[s.bot].win, lose: BOTS[s.bot].lose } : null, thinking: !!s.thinking,
      myStats: prof(s, id) ? (() => { const P = prof(s, id), c = cats(P); return { cat: s.cat, ...c[s.cat], all: Object.fromEntries(Object.keys(CATS).map(k => [k, { elo: c[k].elo, games: c[k].games }])), streak: P.dailyStreak || 0, botRec: s.bot ? P.bots?.[s.bot] || null : null }; })() : null,
      analysis: s.analysis || null,
      daily: s.variant === 'daily' ? { count: s.dailyCount || 0, board: s.dailyBoard || [], already: s.dailyAlready || null } : null,
      puz: s.puz && { i: s.puz.i + 1, total: s.puz.list.length, solved: s.puz.solved, failed: s.puz.failed, n: s.puz.n, left: s.puz.left, state: s.puz.state, streak: s.puz.streak }, checks: s.checks, ai: s.ai, hints: s.hints, hint: s.hint && s.hint.side === side ? s.hint : null,
    };
  },
};
module.exports._ai = { evaluate, bestMove, search, legal, clone, apply, inCheck, think, review, BOTS };
