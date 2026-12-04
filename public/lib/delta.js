// Applique un delta d'état envoyé par le serveur (voir server/delta.js pour le format).
// Ne modifie pas l'ancien état : renvoie un nouvel objet qui partage les parties inchangées.
const isObj = v => v !== null && typeof v === 'object';
export function patch(a, p) {
  if (!isObj(p) || p.$p === undefined) return p;
  if (p.$p === 2) { const r = a.slice(0, p.$l ?? a.length); for (const k in p) if (k[0] !== '$') r[+k] = patch(r[+k], p[k]); return r; }
  const r = { ...a }; if (p.$d) for (const k of p.$d) delete r[k];
  for (const k in p) if (k[0] !== '$') r[k] = patch(r[k], p[k]);
  return r;
}
