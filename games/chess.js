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
function evaluate(t, variant) { // positif = avantage pour le camp au trait
  let sc = 0, mat = 0, kw = 0, kb = 0, pieces = 0;
  for (let i = 0; i < 64; i++) {
    const p = t.board[i]; if (p === '.') continue;
    const P = p.toUpperCase(), w = p === P;
    if (P === 'K') { if (w) kw = i; else kb = i; }
    else pieces++;
    const v = VAL[P] + (variant === 'hill' && P === 'K' ? 0 : PST[P][w ? i : (7 - Math.floor(i / 8)) * 8 + i % 8]);
    sc += w ? v : -v; mat += w ? VAL[P] : -VAL[P];
    if (variant === 'hill' && P === 'K') sc += (w ? 1 : -1) * (120 - cdist(i) * 40);
  }
  // finale : repousser le roi adverse au bord et rapprocher le sien
  if (Math.abs(mat) > 250 && pieces <= 10) {
    const win = mat > 0 ? 1 : -1, loser = win > 0 ? kb : kw, kd = Math.abs(Math.floor(kw / 8) - Math.floor(kb / 8)) + Math.abs(kw % 8 - kb % 8);
    sc += win * (cdist(loser) * 12 + (14 - kd) * 5);
  }
  return t.turn === 'w' ? sc : -sc;
}
const order = (t, ms) => ms.map(m => [m, (t.board[m.to] !== '.' ? 10 * VAL[t.board[m.to].toUpperCase()] - VAL[t.board[m.from].toUpperCase()] : 0) + (m.promo ? 800 : 0)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
function search(t, depth, alpha, beta, ctx) {
  if (++ctx.nodes % 512 === 0 && Date.now() > ctx.deadline) ctx.stop = true;
  if (ctx.stop) return 0;
  const side = t.turn, opp = side === 'w' ? 'b' : 'w';
  if (depth <= 0) { // recherche de calme : seulement les captures
    const stand = evaluate(t, ctx.variant); if (stand >= beta || ctx.q++ > 40000) return stand;
    if (stand > alpha) alpha = stand;
    for (const m of order(t, pseudo(t, side).filter(m => t.board[m.to] !== '.'))) {
      const c = clone(t); apply(c, m); if (attacked(c.board, kingIdx(c.board, side), opp)) continue;
      const v = -search(c, depth - 1, -beta, -alpha, ctx); if (v >= beta) return v; if (v > alpha) alpha = v;
    }
    return alpha;
  }
  let any = false;
  for (const m of order(t, pseudo(t, side))) {
    const c = clone(t); apply(c, m); if (attacked(c.board, kingIdx(c.board, side), opp)) continue;
    any = true;
    if (ctx.variant === 'hill' && c.board[m.to].toUpperCase() === 'K' && HILL.includes(m.to)) return 90000;
    const v = -search(c, depth - 1, -beta, -alpha, ctx);
    if (v >= beta) return v; if (v > alpha) alpha = v;
  }
  if (!any) return inCheck(t, side) ? -100000 - depth : 0;
  return alpha;
}
function bestMove(s, level) {
  const moves = legal(s); if (!moves.length) return null;
  if (level === 1 && Math.random() < 0.35) return U.pick(moves);
  const maxDepth = [0, 1, 2, 3, 4][level] || 2, ctx = { nodes: 0, q: 0, stop: false, deadline: Date.now() + [0, 200, 500, 900, 1400][level], variant: s.variant };
  let best = moves[0];
  for (let d = 1; d <= maxDepth; d++) {
    let bestV = -Infinity, cand = null;
    const scored = [];
    for (const m of order(s, moves)) {
      const c = clone(s); apply(c, m);
      const noisy = level <= 2;
      let v = -search(c, d - 1, -Infinity, noisy ? Infinity : -bestV, ctx);
      if (s.variant === 'hill' && c.board[m.to].toUpperCase() === 'K' && HILL.includes(m.to)) v = 99999;
      if (ctx.stop) break;
      if (s.reps[posKey(c)]) v -= bestV > -200 ? 300 : 0; // éviter les répétitions quand on n'est pas perdant
      v += noisy ? Math.random() * (level === 1 ? 60 : 20) : 0;
      scored.push([m, v]); if (v > bestV) { bestV = v; cand = m; }
    }
    if (cand && !ctx.stop) best = cand; else break;
  }
  return best;
}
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
// ---------------- Elo, analyse, puzzle du jour ----------------
const AI_ELO = [0, 800, 1200, 1600, 2000];
const dayOf = now => Math.floor(now / 86400000);
const expected = (a, b) => 1 / (1 + Math.pow(10, (b - a) / 400));
function prof(s, id) { return s.prof?.[id]; }
function rateGame(s, ctx) {
  if (s.rated || s.puz || !s.prof) return; s.rated = true;
  const W = s.white, B = s.black, pw = prof(s, W.id), pb = prof(s, B.id);
  const score = s.result === '1-0' ? 1 : s.result === '0-1' ? 0 : 0.5;
  const ew = pw ? pw.elo : AI_ELO[s.ai] || 1200, eb = pb ? pb.elo : AI_ELO[s.ai] || 1200;
  if (s.moves.length < 4) return; // partie trop courte
  s.deltas = {};
  const upd = (P, id, mine, opp, sc) => { if (!P) return; const K = P.games < 20 ? 40 : 24, d = Math.round(K * (sc - expected(mine, opp)) * (s.ai ? 0.6 : 1)); P.elo = Math.max(100, P.elo + d); P.peak = Math.max(P.peak || 0, P.elo); P.games++; sc === 1 ? P.w++ : sc === 0 ? P.l++ : P.d++; s.deltas[id] = d; ctx.save?.(id, P); };
  upd(pw, W.id, ew, eb, score); upd(pb, B.id, eb, ew, 1 - score);
}
// analyse : pour chaque coup, écart entre le meilleur coup (recherche courte) et le coup joué
function analyzeStep(s, budget = 3) {
  const A = s.analysis; if (!A || A.done) return;
  const t0 = Date.now();
  while (A.i < s.snaps.length - 1 && Date.now() - t0 < 120 && budget-- > 0) {
    const pos = s.snaps[A.i], next = s.snaps[A.i + 1], side = pos.turn;
    const moves = legal(pos); let best = -Infinity, bestM = null; const ctx = { nodes: 0, q: 0, stop: false, deadline: Date.now() + 400, variant: s.variant };
    for (const m of order(pos, moves)) { const c = clone(pos); apply(c, m); const v = -search(c, 1, -Infinity, Infinity, ctx); if (v > best) { best = v; bestM = m; } }
    const c2 = clone(next); const played = -search(c2, 1, -Infinity, Infinity, { nodes: 0, q: 0, stop: false, deadline: Date.now() + 400, variant: s.variant });
    const loss = Math.max(0, Math.min(1500, best - played));
    const tag = loss >= 300 ? '??' : loss >= 130 ? '?' : loss >= 60 ? '?!' : '';
    A.list.push({ i: A.i, side, loss: Math.round(loss), tag, best: bestM && tag ? san(pos, bestM, moves) : null });
    A.i++;
  }
  if (A.i >= s.snaps.length - 1) {
    A.done = true;
    for (const side of ['w', 'b']) { const L = A.list.filter(x => x.side === side); const avg = L.length ? L.reduce((a, x) => a + Math.min(400, x.loss), 0) / L.length : 0; A.sum[side] = { acc: Math.max(0, Math.round(100 - avg / 3.2)), blunders: L.filter(x => x.tag === '??').length, mistakes: L.filter(x => x.tag === '?').length, inacc: L.filter(x => x.tag === '?!').length }; }
  }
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
    <li>Seul ? Affrontez l’<b>IA</b> (4 niveaux) · 5 <b>variantes</b> : 960, Roi de la colline, Trois échecs, Pions en folie.</li></ul>`,
  settings: [
    { key: 'board', label: 'Plateau', type: 'select', default: 'bois', options: [{ v: 'bois', l: 'Bois' }, { v: 'vert', l: 'Tournoi (vert)' }, { v: 'bleu', l: 'Glace (bleu)' }, { v: 'marbre', l: 'Marbre' }] },
    { key: 'time', label: 'Cadence', type: 'select', default: '10+0', options: [{ v: '0', l: 'Sans pendule' }, { v: '3+2', l: 'Blitz 3+2' }, { v: '5+0', l: '5 min' }, { v: '10+0', l: '10 min' }, { v: '15+10', l: '15+10' }, { v: '30+0', l: '30 min' }] },
    { key: 'opponent', label: 'Adversaire', type: 'select', default: 'auto', options: [{ v: 'auto', l: 'Joueur (ou IA si seul)' }, { v: 'ia1', l: '🤖 IA Débutant' }, { v: 'ia2', l: '🤖 IA Amateur' }, { v: 'ia3', l: '🤖 IA Confirmé' }, { v: 'ia4', l: '🤖 IA Maître' }] },
    { key: 'variant', label: 'Variante', type: 'select', default: 'classique', options: Object.entries(VARIANTS).map(([v, l]) => ({ v, l })), help: '960 : pièces mélangées (sans roque) · Colline : amenez votre roi au centre · Trois échecs : 3 échecs donnés = victoire · Pions en folie : une rangée de pions en plus.' },
    { key: 'puzzles', label: 'Nombre de puzzles', type: 'select', default: 10, options: [{ v: 5, l: '5' }, { v: 10, l: '10' }, { v: 20, l: '20' }, { v: 40, l: '40' }], help: 'Pour la variante Puzzles.' },
    { key: 'hints', label: 'Indices', type: 'toggle', default: true, help: 'Bouton « Indice » qui montre un bon coup (contre l’IA uniquement).' },
    { key: 'white', label: 'Blancs pour', type: 'select', default: 'random', options: [{ v: 'random', l: 'Au hasard' }, { v: 'host', l: 'L’hôte' }, { v: 'guest', l: 'L’invité' }] },
  ],
  minPlayers: 1, maxPlayers: 12, tickRate: 4, joinInProgress: true,

  create(players, ctx, o) {
    const aiLevel = o.variant === 'puzzles' || o.variant === 'daily' ? 3 : o.opponent?.startsWith('ia') ? +o.opponent[2] : players.length < 2 ? 2 : 0;
    let [a, b] = players;
    if (aiLevel) b = { id: 'ai', name: `🤖 IA ${['', 'Débutant', 'Amateur', 'Confirmé', 'Maître'][aiLevel]}`, color: '#64748b' };
    if ((o.white === 'guest' && !aiLevel) || (o.white === 'random' && Math.random() < 0.5)) [a, b] = [b, a];
    const [base, inc] = String(o.time || '0').split('+').map(Number);
    const s = {
      variant: VARIANTS[o.variant] ? o.variant : 'classique', ai: aiLevel, hints: o.hints !== false && !!aiLevel, hint: null, checks: { w: 0, b: 0 }, aiAt: 0,
      board: (o.variant === '960' ? start960() : o.variant === 'horde' ? START.slice(0, 16) + 'pppppppp' + '.'.repeat(16) + 'PPPPPPPP' + START.slice(48) : START).split(''), turn: 'w', castling: o.variant === '960' ? '' : 'KQkq', ep: null, half: 0,
      white: { id: a.id, name: a.name, color: a.color }, black: { id: b.id, name: b.name, color: b.color },
      spectators: players.slice(aiLevel ? 1 : 2).map(p => p.name),
      moves: [], last: null, captured: { w: [], b: [] }, reps: {}, drawOffer: null,
      clock: base ? { w: base * 60000, b: base * 60000, inc: (inc || 0) * 1000, last: null } : null,
      phase: 'play', result: null, reason: '',
    };
    s.reps[posKey(s)] = 1; s.hist = [s.board.join('')]; s.snaps = [clone(s)];
    s.prof = {}; for (const p of players) { const sv = ctx.load?.(p.id); if (sv || !ctx.isGuest?.(p.id)) s.prof[p.id] = { elo: 1200, peak: 1200, games: 0, w: 0, l: 0, d: 0, ...(sv || {}) }; if (ctx.isGuest?.(p.id)) delete s.prof[p.id]; }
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
    if (s.phase === 'over') { if (s.puz) recordDaily(s, ctx); else { rateGame(s, ctx); if (!s.analysis && s.snaps.length > 2) s.analysis = { i: 0, list: [], sum: {}, done: false }; analyzeStep(s); } return; }
    if (s.phase === 'play' && s.ai && !s.puz?.state && s[s.turn === 'w' ? 'white' : 'black'].id === 'ai' && Date.now() > s.aiAt) {
      const m = bestMove(s, s.ai);
      if (m) this.onAction(s, 'ai', { type: 'move', from: m.from, to: m.to, promo: m.promo }, ctx);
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
        s.hint = null; s.aiAt = Date.now() + 500; s.hist.push(s.board.join('')); if (!s.puz && s.snaps.length < 300) s.snaps.push(clone(s));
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
        const m = bestMove(s, 3); if (m) s.hint = { from: m.from, to: m.to, side };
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
      variant: s.variant, variantName: VARIANTS[s.variant], hist: s.phase === 'over' ? s.hist : null,
      elo: { w: prof(s, s.white.id)?.elo ?? (s.white.id === 'ai' ? AI_ELO[s.ai] : null), b: prof(s, s.black.id)?.elo ?? (s.black.id === 'ai' ? AI_ELO[s.ai] : null) }, deltas: s.deltas || null,
      myStats: prof(s, id) ? { elo: prof(s, id).elo, peak: prof(s, id).peak, games: prof(s, id).games, w: prof(s, id).w, l: prof(s, id).l, d: prof(s, id).d, streak: prof(s, id).dailyStreak || 0 } : null,
      analysis: s.analysis && { done: s.analysis.done, pct: Math.round(s.analysis.i / Math.max(1, s.snaps.length - 1) * 100), list: s.analysis.list.filter(x => x.tag), sum: s.analysis.sum },
      daily: s.variant === 'daily' ? { count: s.dailyCount || 0, board: s.dailyBoard || [], already: s.dailyAlready || null } : null,
      puz: s.puz && { i: s.puz.i + 1, total: s.puz.list.length, solved: s.puz.solved, failed: s.puz.failed, n: s.puz.n, left: s.puz.left, state: s.puz.state, streak: s.puz.streak }, checks: s.checks, ai: s.ai, hints: s.hints, hint: s.hint && s.hint.side === side ? s.hint : null,
    };
  },
};
module.exports._ai = { evaluate, bestMove, search, legal, clone, apply, inCheck };
