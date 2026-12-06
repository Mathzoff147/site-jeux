// Thread de calcul du moteur d'échecs (voir engine() dans games/chess.js)
const { parentPort } = require('worker_threads');
const C = require('../chess.js')._ai;
parentPort.on('message', ({ id, kind, arg }) => {
  let r = null;
  try { r = kind === 'think' ? C.think(arg.pos, arg.bot) : C.review(arg.snaps, arg.variant, arg.moves); } catch (e) { console.error('moteur échecs :', e); }
  parentPort.postMessage({ id, r });
});
