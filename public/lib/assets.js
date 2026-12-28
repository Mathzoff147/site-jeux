// =====================================================================
//  Chargeur d'assets 3D (GLB/GLTF) — personnages, monstres, armes, décors
//  - lit /assets/manifest.json (écrit par `node tools/assets.js check`)
//  - ne charge que les fichiers validés (status "ok") : pas de 404 en boucle
//  - compression Draco et meshopt prises en charge
//  - animations : clips du modèle + bibliothèque partagée (squelette commun),
//    fondus enchaînés, repli vers une animation proche si un clip manque
//  - tout asset absent est NOTÉ (placeholders) pour être affiché au joueur
// =====================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

const BASE = '/assets/';
const entries = new Map(), recs = new Map();
let ready = null, loader = null;
export const placeholders = new Set(); // ids d'assets remplacés par un modèle provisoire

// animation demandée → animations proches si elle n'existe pas dans le modèle
const FALLBACK = {
  sprint: ['run', 'walk'], run: ['walk'], attack_2: ['attack_1'], attack_heavy: ['attack_2', 'attack_1'], cast: ['attack_1'], phase: ['cast', 'attack_1'],
  fall: ['jump', 'idle'], jump: ['idle'], land: ['idle'], dodge: ['run', 'walk'], block: ['idle'], hit: ['idle'], victory: ['idle'], defeat: ['death'], interact: ['idle'], walk: ['idle'],
};

export function init(url = BASE + 'manifest.json') {
  return ready ||= fetch(url).then(r => r.ok ? r.json() : { assets: [] }).catch(() => ({ assets: [] }))
    .then(m => { for (const a of m.assets || []) entries.set(a.id, a); return m; });
}
export const entry = id => entries.get(id);
export const usable = id => entries.get(id)?.status === 'ok';
function rec(id) {
  let r = recs.get(id); if (r) return r;
  r = {}; recs.set(id, r);
  loader ||= new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/vendor/three/examples/jsm/libs/draco/')).setMeshoptDecoder(MeshoptDecoder);
  r.p = loader.loadAsync(BASE + entries.get(id).file).then(g => { r.g = g; }).catch(e => { r.err = e; console.error(`[assets] échec du chargement de ${id} :`, e); });
  return r;
}
// le GLTF chargé, ou null (absent, pas encore chargé ou en erreur) ; lance le chargement au premier appel
export function get(id) { return usable(id) ? rec(id).g || null : null; }
// prêt à être instancié tout de suite (modèle + bibliothèque d'animations)
export function loaded(id) { const e = entries.get(id); return !!get(id) && (!e.anims || !usable(e.anims) || !!get(e.anims)); }
export function note(id) { if (!placeholders.has(id)) { placeholders.add(id); console.warn(`[assets] modèle provisoire affiché : ${id} (voir public/assets/PRODUCTION.md)`); } }

// Copie animable d'un asset : { o, mixer, play(nom, {once, fade}), clip(nom), bone(regex) } ou null
export function instance(id, { height } = {}) {
  if (!loaded(id)) { if (!usable(id)) note(id); return null; }
  const e = entries.get(id), g = get(id), lib = e.anims ? get(e.anims) : null;
  const o = skClone(g.scene);
  o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; c.frustumCulled = !c.isSkinnedMesh; } });
  const k = e.scale || (height ? height / Math.max(1e-3, new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y) : 1);
  o.scale.multiplyScalar(k);
  const mixer = new THREE.AnimationMixer(o), clips = new Map();
  for (const c of [...(lib?.animations || []), ...g.animations]) clips.set(c.name, c);
  let cur = null, curName = '';
  const clip = name => clips.has(name) ? name : (FALLBACK[name] || []).find(n => clips.has(n)) || null;
  return {
    o, mixer, clips, clip,
    play(name, { once = false, fade = 0.2 } = {}) {
      const n = clip(name); if (!n || (n === curName && !once)) return n;
      const a = mixer.clipAction(clips.get(n)); a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once;
      a.fadeIn(fade).play(); if (cur && cur !== a) cur.fadeOut(fade); cur = a; curName = n; return n;
    },
    get current() { return curName; },
    bone(re) { let b = null; o.traverse(c => { if (!b && c.isBone && re.test(c.name)) b = c; }); return b; },
  };
}
export const HAND_R = /(right.?hand|hand[._ ]?r)$/i;
// nœuds d'un kit de décor (environnement) nommés comme les types d'obstacles du serveur : tree, rock, house…
export function kitParts(id, name) {
  const g = get(id); if (!g) return null;
  const node = g.scene.getObjectByName(name); if (!node) return null;
  node.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(node.matrixWorld).invert(), out = [];
  node.traverse(c => { if (c.isMesh) out.push({ geo: c.geometry, mat: c.material, m: new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld) }); });
  return out.length ? out : null;
}
