// =====================================================================
//  Deltas d'état : au lieu de renvoyer tout l'état du jeu, on n'envoie
//  que ce qui a changé depuis le dernier envoi à ce joueur.
//  Format d'un « patch » : un objet { $p: 1 (objet) | 2 (tableau),
//  $l: nouvelle longueur (tableau), $d: [clés supprimées], clé: sous-patch }.
//  Toute autre valeur remplace simplement l'ancienne.
//  Le client applique le patch avec public/lib/delta.js (même format).
// =====================================================================
const isObj = v => v !== null && typeof v === 'object';
function diff(a, b) {
  if (a === b) return undefined;
  if (!isObj(a) || !isObj(b) || Array.isArray(a) !== Array.isArray(b)) return b === undefined ? null : b;
  const arr = Array.isArray(b), p = { $p: arr ? 2 : 1 }; let n = 0;
  if (arr) {
    if (a.length !== b.length) { p.$l = b.length; n++; }
    for (let i = 0; i < b.length; i++) { const d = diff(a[i], b[i]); if (d !== undefined) { p[i] = d; n++; } }
  } else {
    for (const k in b) { const d = diff(a[k], b[k]); if (d !== undefined) { p[k] = d; n++; } }
    const del = Object.keys(a).filter(k => !(k in b)); if (del.length) { p.$d = del; n++; }
  }
  return n ? p : undefined;
}
// Même logique que le client (servi aussi pour les tests)
function patch(a, p) {
  if (!isObj(p) || p.$p === undefined) return p;
  if (p.$p === 2) { const r = a.slice(0, p.$l ?? a.length); for (const k in p) if (k[0] !== '$') r[+k] = patch(r[+k], p[k]); return r; }
  const r = { ...a }; if (p.$d) for (const k of p.$d) delete r[k];
  for (const k in p) if (k[0] !== '$') r[k] = patch(r[k], p[k]);
  return r;
}
module.exports = { diff, patch };
