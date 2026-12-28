// =====================================================================
//  AETHORIA — décor : terrain texturé, eau, ciel, végétation, bâtiments,
//  ponts, donjons. Tout est construit au chargement à partir de world.mjs
//  (aucun fichier 3D externe nécessaire, poids de téléchargement minimal).
// =====================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as W from './world.mjs';
import * as T from './textures.mjs';
import { mat } from './models.mjs';

const loader = new THREE.TextureLoader();
const groundTex = n => { const t = loader.load(`/img/mmo/sol-${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const C = h => new THREE.Color(h);
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const uniforms = { uTime: { value: 0 }, uNight: { value: 0 } };

// ---------------------------------------------------------------- terrain
export function terrain(seg = 320) {
  const S = W.SIZE + 400, geo = new THREE.PlaneGeometry(S, S, seg, seg); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, n = p.count, col = new Float32Array(n * 3), sa = new Float32Array(n * 4), sb = new Float32Array(n * 3);
  const regCol = W.REGIONS.map(r => [C(r.ground), C(r.ground2)]), tmp = new THREE.Color();
  // index des textures : 0 herbe · 1 sable · 2 neige · 3 roche   |   4 marais · 5 cendre/lave · 6 pavés
  const TEX = { aube: 0, valoria: 0, sylve: 0, brume: 4, ocre: 1, givre: 2, braise: 5 };
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), z = p.getZ(i), h = W.height(x, z), w = W.weights(x, z), sl = W.slope(x, z);
    p.setY(i, h);
    const v = W.fbm(x * 0.02, z * 0.02, 33), splat = [0, 0, 0, 0, 0, 0, 0]; let r = 0, g = 0, b = 0;
    W.REGIONS.forEach((R, k) => { if (w[k] < 0.001) return; tmp.copy(regCol[k][0]).lerp(regCol[k][1], v); r += tmp.r * w[k]; g += tmp.g * w[k]; b += tmp.b * w[k]; splat[TEX[R.id]] += w[k]; });
    // roche sur les pentes, neige en altitude, sable sur les rives, pavés sur les routes
    const rock = smooth(0.55, 1.0, sl), snow = smooth(62, 85, h) * (1 - rock * 0.6), shore = smooth(2.2, 0.4, h) * (1 - splat[2]) * (1 - splat[4] * 0.7), road = smooth(6, 3.5, W.roadDist(x, z)) * (W.inDungeon(x) ? 0 : 1);
    const rest = 1 - Math.max(rock, snow, shore, road);
    for (let k = 0; k < 7; k++) splat[k] *= rest;
    splat[3] += rock; splat[2] += snow; splat[1] += shore; splat[6] += road * (1 - rock);
    const t = splat.reduce((a, c) => a + c, 0) || 1;
    sa.set([splat[0] / t, splat[1] / t, splat[2] / t, splat[3] / t], i * 4); sb.set([splat[4] / t, splat[5] / t, splat[6] / t], i * 3);
    tmp.setRGB(r, g, b); if (rock > 0.1) tmp.lerp(C('#8a8178'), rock * 0.5); if (snow > 0.05) tmp.lerp(C('#c9d6e6'), snow); if (shore > 0.05) tmp.lerp(C('#d9c69a'), shore * 0.8);
    if (h < -0.4) tmp.multiplyScalar(0.55 + Math.max(0, 1 + h / 6) * 0.45);
    const ao = 0.85 + v * 0.3; col.set([tmp.r * ao, tmp.g * ao, tmp.b * ao], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('splatA', new THREE.BufferAttribute(sa, 4)); geo.setAttribute('splatB', new THREE.BufferAttribute(sb, 3));
  geo.computeVertexNormals();
  const tx = ['herbe', 'sable', 'neige', 'donjon', 'marais', 'lave', 'paves'].map(groundTex);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  m.onBeforeCompile = sh => {
    tx.forEach((t, i) => { sh.uniforms['tG' + i] = { value: t }; });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splatA; attribute vec3 splatB; varying vec4 vSA; varying vec3 vSB; varying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSA = splatA; vSB = splatB; vWP = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tG0, tG1, tG2, tG3, tG4, tG5, tG6; varying vec4 vSA; varying vec3 vSB; varying vec3 vWP;')
      .replace('#include <color_fragment>', `
        vec2 uv = vWP.xz / 7.0, uv2 = vWP.xz / 31.0;
        vec3 s = texture2D(tG0, uv).rgb * vSA.x * (0.75 + 0.5 * texture2D(tG0, uv2).g) + texture2D(tG1, uv).rgb * vSA.y + texture2D(tG2, uv).rgb * vec3(0.66, 0.72, 0.8) * vSA.z + texture2D(tG3, uv * 0.6).rgb * vSA.w
               + texture2D(tG4, uv).rgb * vSB.x + texture2D(tG5, uv).rgb * vSB.y * 0.7
               + mix(texture2D(tG1, uv * 0.8).rgb * vec3(0.78, 0.6, 0.42), texture2D(tG6, uv * 1.3).rgb, step(length(vWP.xz - vec2(${W.CITY.x.toFixed(1)}, ${W.CITY.z.toFixed(1)})), 150.0)) * vSB.z;
        float lum = dot(s, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb = min(vColor * mix(vec3(lum) * 1.9, s * 1.6, 0.45), vec3(0.82));`);
  };
  const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; mesh.name = 'terrain';
  return mesh;
}

// ---------------------------------------------------------------- eau et lave
export function water(envMap) {
  const nm = T.waterNormal(); nm.repeat.set(220, 220);
  const m = new THREE.MeshStandardMaterial({ color: '#1d5f7a', roughness: 0.06, metalness: 0.2, normalMap: nm, normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.86, envMap, envMapIntensity: 1.2 });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(W.SIZE + 4000, W.SIZE + 4000), m); g.rotation.x = -Math.PI / 2; g.position.y = W.SEA - 0.15; g.receiveShadow = true;
  g.userData.tick = t => { nm.offset.set(t * 0.004, t * 0.0027); };
  const lt = groundTex('lave'); lt.repeat.set(6, 6);
  const lava = new THREE.Mesh(new THREE.CircleGeometry(40, 40), new THREE.MeshStandardMaterial({ map: lt, emissive: '#ff5a1f', emissiveMap: lt, emissiveIntensity: 2.2, color: '#ff7b2e', roughness: 0.6 }));
  lava.rotation.x = -Math.PI / 2; lava.position.set(W.VOLCANO.x, W.height(W.VOLCANO.x, W.VOLCANO.z) + 2, W.VOLCANO.z); lava.userData.tick = t => { lt.offset.set(t * 0.01, Math.sin(t * 0.2) * 0.02); };
  return [g, lava];
}

// ---------------------------------------------------------------- végétation (instances par morceaux de 200 m)
const vc = (geo, c) => { const n = geo.attributes.position.count, a = new Float32Array(n * 3), cc = C(c); for (let i = 0; i < n; i++) { const k = 0.85 + Math.random() * 0.3; a.set([cc.r * k, cc.g * k, cc.b * k], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
const tf = (geo, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) => { geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))); return geo; };
const clean = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k); return n; };
const merge = parts => mergeGeometries(parts.map(clean));
const blob = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => vc(tf(new THREE.IcosahedronGeometry(r, 1), x, y, z, sx, sy, sz), c);
// cartes de feuillage : quads texturés en grappe, normales orientées vers l'extérieur (ombrage doux et rond)
function cards(cx, cy, cz, r, n, col, seed = 1) {
  const rr = W.rng(seed), out = [], cc = C(col);
  for (let i = 0; i < n; i++) {
    const a = rr() * 6.283, b = Math.acos(rr() * 1.6 - 0.6), d = r * (0.35 + rr() * 0.6), px = cx + Math.sin(b) * Math.cos(a) * d, py = cy + Math.cos(b) * d * 0.75, pz = cz + Math.sin(b) * Math.sin(a) * d, sz = r * (0.75 + rr() * 0.45);
    const q = new THREE.PlaneGeometry(sz, sz); q.rotateZ(rr() * 6.283); q.rotateX(rr() * 3.14); q.rotateY(rr() * 3.14); q.translate(px, py, pz);
    const p = q.attributes.position, nr = q.attributes.normal, uv = q.attributes.uv, col3 = new Float32Array(12);
    for (let k = 0; k < 4; k++) { const v = new THREE.Vector3(p.getX(k) - cx, (p.getY(k) - cy) * 1.4 + r * 0.3, p.getZ(k) - cz).normalize(); nr.setXYZ(k, v.x, v.y, v.z); uv.setX(k, uv.getX(k) * 0.5); const sh = 0.75 + rr() * 0.4; col3.set([cc.r * sh, cc.g * sh, cc.b * sh], k * 3); }
    q.setAttribute('color', new THREE.BufferAttribute(col3, 3)); out.push(q.toNonIndexed());
  }
  return out;
}
function fern(n = 7, len = 1.3, seed = 3) {
  const rr = W.rng(seed), out = [];
  for (let i = 0; i < n; i++) { const q = new THREE.PlaneGeometry(len * 0.55, len); q.translate(0, len / 2, 0); q.rotateX(-0.5 - rr() * 0.5); q.rotateY(i / n * 6.283 + rr() * 0.4);
    const uv = q.attributes.uv, nr = q.attributes.normal, col = new Float32Array(12); for (let k = 0; k < 4; k++) { uv.setX(k, 0.5 + uv.getX(k) * 0.5); nr.setXYZ(k, 0, 1, 0); const sh = 0.8 + rr() * 0.3; col.set([0.55 * sh, 0.75 * sh, 0.4 * sh], k * 3); }
    q.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.push(q.toNonIndexed()); }
  return out;
}
const leafy = (trunk, clusters, seed) => ({ g: merge(trunk), l: mergeGeometries(clusters.flatMap(([x, y, z, r, n, c], i) => cards(x, y, z, r, n, c, seed * 31 + i))) });
export const SPECIES = {
  chene: () => leafy([vc(tf(new THREE.CylinderGeometry(0.35, 0.6, 5.4, 8), 0, 2.7, 0), '#5b4128'), vc(tf(new THREE.CylinderGeometry(0.12, 0.25, 3, 5), 1, 5, 0, 1, 1, 1, 0, 0, -0.7), '#5b4128'), vc(tf(new THREE.CylinderGeometry(0.12, 0.25, 3, 5), -0.9, 5.2, 0.3, 1, 1, 1, 0, 0.3, 0.7), '#5b4128'), blob(2.2, '#2c5a1f', 0, 6.3, 0, 1, 0.7, 1)],
    [[0, 6.4, 0, 3, 18, '#5a9a3a'], [2, 5.6, 0.8, 2.2, 10, '#66a842'], [-1.8, 5.9, -0.9, 2.2, 10, '#4f8c33'], [0.3, 8.1, 0.2, 2, 8, '#74b44a']], 1),
  bouleau: () => leafy([vc(tf(new THREE.CylinderGeometry(0.16, 0.26, 7.5, 7), 0, 3.75, 0), '#ebe6da'), blob(1.1, '#5e8f2e', 0, 6.8, 0, 1, 1.5, 1)], [[0, 7, 0, 1.9, 12, '#9ccc55'], [0.5, 5.8, 0.4, 1.4, 7, '#a9d65f']], 2),
  sapin: () => merge([vc(tf(new THREE.CylinderGeometry(0.2, 0.35, 3, 6), 0, 1.5, 0), '#4a3420'), ...[0, 1, 2, 3].map(i => vc(tf(new THREE.ConeGeometry(2.6 - i * 0.55, 3.2, 8), 0, 3 + i * 1.9, 0), i % 2 ? '#2b5e3a' : '#1f4d2c'))]),
  sapin_neige: () => merge([vc(tf(new THREE.CylinderGeometry(0.2, 0.35, 3, 6), 0, 1.5, 0), '#4a3420'), ...[0, 1, 2, 3].flatMap(i => [vc(tf(new THREE.ConeGeometry(2.6 - i * 0.55, 3.2, 8), 0, 3 + i * 1.9, 0), '#284f3a'), vc(tf(new THREE.ConeGeometry(2.4 - i * 0.55, 1.4, 8), 0, 3.9 + i * 1.9, 0), '#f1f5f9')])]),
  geant: () => leafy([vc(tf(new THREE.CylinderGeometry(1.1, 1.9, 14, 9), 0, 7, 0), '#4a3524'), ...[0, 1, 2, 3, 4].map(i => vc(tf(new THREE.CylinderGeometry(0.25, 0.6, 4, 5), Math.sin(i * 1.3) * 1.8, 1, Math.cos(i * 1.3) * 1.8, 1, 1, 1, 0, Math.cos(i * 1.3) * 0.9, -Math.sin(i * 1.3) * 0.9), '#3f2c1d')),
    blob(4.5, '#1f4419', 0, 16, 0, 1, 0.55, 1)],
    [[0, 16, 0, 6, 26, '#3f7a2c'], [4, 14, 1.6, 4.4, 14, '#4b8a33'], [-3.6, 14.5, -1.5, 4.4, 14, '#356b27'], [0.5, 19.5, 0.5, 3.6, 10, '#5a9a3a']], 3),
  mort: () => merge([vc(tf(new THREE.CylinderGeometry(0.2, 0.45, 6, 5), 0, 3, 0), '#3b3328'), ...[0, 1, 2, 3].map(i => vc(tf(new THREE.CylinderGeometry(0.05, 0.16, 2.6, 4), Math.sin(i * 1.7) * 0.8, 4.6 + i * 0.4, Math.cos(i * 1.7) * 0.8, 1, 1, 1, 0, Math.cos(i * 1.7) * 0.9, -Math.sin(i * 1.7) * 0.9), '#3b3328'))]),
  saule: () => merge([vc(tf(new THREE.CylinderGeometry(0.3, 0.55, 5, 6), 0, 2.5, 0), '#4b3d2a'), blob(2.8, '#55702f', 0, 6, 0, 1.1, 0.6, 1.1), ...[0, 1, 2, 3, 4, 5].map(i => vc(tf(new THREE.CylinderGeometry(0.9, 0.3, 4, 5, 1, true), Math.sin(i) * 2, 4, Math.cos(i) * 2), '#64803a'))]),
  palmier: () => merge([...[0, 1, 2, 3, 4, 5].map(i => vc(tf(new THREE.CylinderGeometry(0.22, 0.28, 1.4, 6), i * 0.12, 0.7 + i * 1.3, 0, 1, 1, 1, 0, 0, -i * 0.04), '#8b6a40')), ...[0, 1, 2, 3, 4, 5, 6].map(i => vc(tf(new THREE.BoxGeometry(0.6, 0.06, 3.6), 0.7 + Math.sin(i * 0.9) * 1.6, 8.1, Math.cos(i * 0.9) * 1.6, 1, 1, 1, i * 0.9, 0.35, 0), '#3f8f3a'))]),
  cactus: () => merge([vc(tf(new THREE.CapsuleGeometry(0.4, 3, 4, 8), 0, 2, 0), '#4d7c0f'), vc(tf(new THREE.CapsuleGeometry(0.25, 1.2, 4, 8), 0.8, 2.6, 0), '#4d7c0f'), vc(tf(new THREE.CapsuleGeometry(0.25, 0.6, 4, 8), 0.55, 2, 0, 1, 1, 1, 0, 0, 1.57), '#4d7c0f'), vc(tf(new THREE.CapsuleGeometry(0.22, 0.9, 4, 8), -0.7, 2.2, 0), '#4d7c0f')]),
  calcine: () => merge([vc(tf(new THREE.CylinderGeometry(0.18, 0.45, 5, 5), 0, 2.5, 0), '#1c1917'), ...[0, 1, 2].map(i => vc(tf(new THREE.CylinderGeometry(0.05, 0.14, 2, 4), Math.sin(i * 2) * 0.6, 3.8 + i * 0.4, Math.cos(i * 2) * 0.6, 1, 1, 1, 0, Math.cos(i * 2) * 0.9, -Math.sin(i * 2) * 0.9), '#292524'))]),
  rocher: () => merge([vc(tf(new THREE.DodecahedronGeometry(1.4, 1), 0, 0.6, 0, 1.3, 0.8, 1), '#8a8580'), vc(tf(new THREE.DodecahedronGeometry(0.8, 1), 1.2, 0.3, 0.5), '#7a756f')]),
  buisson: () => merge([blob(0.9, '#3f6f2a', 0, 0.6, 0, 1.2, 0.8, 1), blob(0.7, '#4d8233', 0.7, 0.5, 0.2), blob(0.6, '#a8c55a', -0.5, 0.7, -0.3)]),
  fleurs: () => merge([0, 1, 2, 3, 4, 5].flatMap(i => [vc(tf(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 3), Math.sin(i * 2.4) * 0.5, 0.25, Math.cos(i * 2.4) * 0.5), '#3f6212'), vc(tf(new THREE.IcosahedronGeometry(0.09, 0), Math.sin(i * 2.4) * 0.5, 0.52, Math.cos(i * 2.4) * 0.5), ['#f472b6', '#fde047', '#fff', '#a78bfa', '#fb7185', '#60a5fa'][i])])),
  champignon: () => merge([vc(tf(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 6), 0, 0.35, 0), '#f5f5dc'), vc(tf(new THREE.SphereGeometry(0.45, 10, 6, 0, 6.29, 0, 1.6), 0, 0.68, 0, 1, 0.6, 1), '#c2410c'), vc(tf(new THREE.CylinderGeometry(0.08, 0.1, 0.4, 6), 0.5, 0.2, 0.2), '#f5f5dc'), vc(tf(new THREE.SphereGeometry(0.26, 10, 6, 0, 6.29, 0, 1.6), 0.5, 0.4, 0.2, 1, 0.6, 1), '#7dd3fc')]),
  roseaux: () => merge([0, 1, 2, 3, 4, 5, 6, 7].map(i => vc(tf(new THREE.CylinderGeometry(0.025, 0.04, 1.8 + (i % 3) * 0.4, 3), Math.sin(i * 2.2) * 0.4, 0.9, Math.cos(i * 2.2) * 0.4, 1, 1, 1, 0, Math.sin(i) * 0.12, Math.cos(i) * 0.12), i % 3 ? '#6b7f3a' : '#8a6d3b'))),
  cristal: () => merge([0, 1, 2, 3].map(i => vc(tf(new THREE.OctahedronGeometry(0.6, 0), Math.sin(i * 1.6) * 0.5, 1 + i * 0.2, Math.cos(i * 1.6) * 0.5, 0.6, 2.2 - i * 0.3, 0.6, i, Math.sin(i) * 0.3, Math.cos(i) * 0.3), '#9be7ff'))),
  obsidienne: () => merge([0, 1, 2].map(i => vc(tf(new THREE.ConeGeometry(0.7, 4 - i, 5), Math.sin(i * 2) * 0.8, (4 - i) / 2, Math.cos(i * 2) * 0.8, 1, 1, 1, i, Math.sin(i) * 0.2, 0), '#1c1626'))),
  os: () => merge([vc(tf(new THREE.CapsuleGeometry(0.1, 1.2, 3, 6), 0, 0.15, 0, 1, 1, 1, 0, 0, 1.57), '#e7e5d8'), vc(tf(new THREE.SphereGeometry(0.3, 8, 6), 0.9, 0.25, 0.2), '#e7e5d8'), ...[0, 1, 2].map(i => vc(tf(new THREE.TorusGeometry(0.5, 0.05, 4, 10, 3), -0.3 + i * 0.3, 0.3, 0, 1, 1, 1, 1.57, 0, 0), '#e7e5d8'))]),
  fougere: () => ({ g: null, l: mergeGeometries(fern(8, 1.4, 5)) }),
  nenuphar: () => merge([vc(tf(new THREE.CircleGeometry(0.7, 10), 0, 0.02, 0, 1, 1, 1, 0, -1.57), '#3f8f3a'), vc(tf(new THREE.IcosahedronGeometry(0.12, 0), 0.2, 0.1, 0.1), '#fbcfe8')]),
};
// probabilité de chaque espèce par région (par point de grille de 7 m)
const FLORA = {
  aube: [['chene', 0.06], ['bouleau', 0.025], ['fougere', 0.05], ['buisson', 0.06], ['fleurs', 0.14], ['rocher', 0.015]],
  valoria: [['chene', 0.02], ['buisson', 0.04], ['fleurs', 0.1]],
  sylve: [['geant', 0.035], ['chene', 0.09], ['sapin', 0.06], ['fougere', 0.16], ['buisson', 0.08], ['champignon', 0.06], ['rocher', 0.02], ['fleurs', 0.04]],
  brume: [['saule', 0.05], ['mort', 0.05], ['roseaux', 0.16], ['buisson', 0.03]],
  ocre: [['cactus', 0.03], ['palmier', 0.006], ['rocher', 0.03], ['os', 0.008]],
  givre: [['sapin_neige', 0.09], ['rocher', 0.04], ['cristal', 0.012]],
  braise: [['calcine', 0.05], ['obsidienne', 0.04], ['rocher', 0.03]],
};
export function vegetation(scene, foliageMat, leafMat) {
  const CH = 200, step = 7, byChunk = new Map(), rnd = W.rng(2024), near = [];
  const blocked = (x, z) => { for (const b of W.BUILDINGS) { const r = Math.hypot(b.w, b.d) / 2 + 3; if (Math.abs(x - b.x) < r && Math.abs(z - b.z) < r) return true; } return false; };
  for (let gx = -W.HALF + 20; gx < W.HALF - 20; gx += step) for (let gz = -W.HALF + 20; gz < W.HALF - 20; gz += step) {
    const x = gx + (rnd() - 0.5) * step, z = gz + (rnd() - 0.5) * step, roll = rnd(), sc = 0.7 + rnd() * 0.6, ry = rnd() * 6.28;
    const R = W.regionAt(x, z), h = W.height(x, z);
    if (R.id === 'brume' && h < -0.3 && h > -1.6 && roll < 0.06) { push('nenuphar', x, -0.1, z, 1, ry); continue; }
    if (h < 0.4 || W.slope(x, z) > 0.8 || W.roadDist(x, z) < 5 || Math.hypot(x - W.CITY.x, z - W.CITY.z) < W.CITY.r + 8) continue;
    let acc = 0; for (const [sp, p] of FLORA[R.id] || []) { acc += p; if (roll < acc) { if (!blocked(x, z)) push(sp, x, h - 0.15, z, sc, ry); break; } }
  }
  function push(sp, x, y, z, s, ry) { const k = Math.floor((x + W.HALF) / CH) + ',' + Math.floor((z + W.HALF) / CH); let c = byChunk.get(k); if (!c) byChunk.set(k, c = {}); (c[sp] ||= []).push([x, y, z, s, ry]); }
  const geos = {}, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), groups = [];
  const glowMat = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#5fd4ff', emissiveIntensity: 0.9, roughness: 0.3 });
  for (const [k, c] of byChunk) {
    const grp = new THREE.Group(); const [ci, cj] = k.split(',').map(Number); grp.userData.cx = -W.HALF + (ci + 0.5) * CH; grp.userData.cz = -W.HALF + (cj + 0.5) * CH;
    for (const [sp, list] of Object.entries(c)) {
      const def = geos[sp] ||= SPECIES[sp](), parts = def.isBufferGeometry ? [[def, sp === 'cristal' ? glowMat : sp === 'rocher' || sp === 'os' || sp === 'obsidienne' ? rockMat : foliageMat]] : [[def.g, foliageMat], [def.l, leafMat]];
      for (const [geo, mat] of parts) { if (!geo) continue;
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach(([x, y, z, s, ry], i) => { q.setFromEuler(e.set(0, ry, 0)); M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, M); });
        im.castShadow = !['fleurs', 'nenuphar', 'roseaux', 'fougere'].includes(sp); im.receiveShadow = true; im.computeBoundingSphere(); grp.add(im); }
    }
    scene.add(grp); groups.push(grp);
  }
  return groups;
}
const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
// matériau du feuillage : ondulation au vent dans le vertex shader
export function foliage(map) {
  const m = new THREE.MeshStandardMaterial(map ? { vertexColors: true, roughness: 0.8, map, alphaTest: 0.45, side: THREE.DoubleSide } : { vertexColors: true, roughness: 0.85 });
  m.onBeforeCompile = sh => { sh.uniforms.uTime = uniforms.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      float sway = sin(uTime * 1.3 + ip.x * 0.11 + ip.z * 0.07) * 0.06 + sin(uTime * 2.7 + ip.z * 0.3) * 0.02;
      transformed.x += sway * max(0.0, position.y - 1.5); transformed.z += sway * 0.6 * max(0.0, position.y - 1.5);
    #endif`); };
  return m;
}
// herbe : touffes autour du joueur, replacées quand il se déplace (grille fixe : pas d'effet de glissement)
export function grass(count) {
  const b = new THREE.PlaneGeometry(0.09, 0.5, 1, 3); b.translate(0, 0.25, 0);
  { const p = b.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 0.5; p.setX(i, p.getX(i) * (1 - t * 0.92)); p.setZ(i, t * t * 0.08); } }
  const parts = [0, 1, 2].map(i => tf(b.clone(), 0, 0, 0, 1, 1, 1, i * 1.05, 0, 0)); const geo = mergeGeometries(parts);
  const cols = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < geo.attributes.position.count; i++) { const y = geo.attributes.position.getY(i) / 0.5; cols.set([0.3 + y * 0.75, 0.45 + y * 0.6, 0.2 + y * 0.18], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
  m.onBeforeCompile = sh => { sh.uniforms.uTime = uniforms.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]); float w = sin(uTime * 2.2 + ip.x * 0.4 + ip.z * 0.3) * 0.18 * position.y; transformed.x += w; transformed.z += w * 0.5;`); };
  const im = new THREE.InstancedMesh(geo, m, count); im.frustumCulled = false; im.receiveShadow = true; im.count = 0;
  // petites fleurs sauvages mêlées à l'herbe
  const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 0), new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: '#222', emissiveIntensity: 0.4 }), Math.ceil(count / 12)); fl.frustumCulled = false; fl.count = 0; im.add(fl);
  const FC = ['#ffffff', '#fff7c2', '#fde047', '#f9a8d4', '#c4b5fd'];
  const GRASSY = { aube: [1, '#7fb547'], valoria: [0.7, '#86b04c'], sylve: [1, '#4f8a33'], brume: [0.6, '#7d8f45'], ocre: [0.08, '#c8b06a'], givre: [0, ''], braise: [0, ''] }, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  let lx = 1e9, lz = 1e9;
  im.userData.update = (px, pz) => {
    if (Math.hypot(px - lx, pz - lz) < 8) return; lx = px; lz = pz;
    let n = 0, nf = 0; const cell = 0.7, R = Math.sqrt(count * cell * cell / Math.PI) * 0.98;
    for (let gx = Math.floor((px - R) / cell); gx <= (px + R) / cell && n < count; gx++) for (let gz = Math.floor((pz - R) / cell); gz <= (pz + R) / cell && n < count; gz++) {
      const hsh = Math.abs(Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453) % 1, x = (gx + hsh) * cell, z = (gz + (hsh * 7.31) % 1) * cell;
      if (Math.hypot(x - px, z - pz) > R) continue;
      const reg = W.regionAt(x, z), gs = GRASSY[reg.id]; if (!gs || hsh > gs[0]) continue;
      const h = W.height(x, z); if (h < 0.3 || W.slope(x, z) > 0.7 || W.roadDist(x, z) < 4 || Math.hypot(x - W.CITY.x, z - W.CITY.z - 20) < 60) continue;
      const s = 0.6 + hsh * 0.6; q.setFromEuler(e.set(0, hsh * 6.28, 0)); M.compose(new THREE.Vector3(x, h - 0.05, z), q, new THREE.Vector3(s, s * (0.8 + (hsh * 3.7) % 0.6), s)); im.setMatrixAt(n, M);
      c.set(gs[1]).multiplyScalar(0.85 + (hsh * 5.3) % 0.3); im.setColorAt(n, c); n++;
      if ((hsh * 97.1) % 1 < 0.07 && nf < fl.instanceMatrix.count && reg.id !== 'ocre') { M.compose(new THREE.Vector3(x + 0.05, h + 0.4 * s, z), q, new THREE.Vector3(1, 0.6, 1)); fl.setMatrixAt(nf, M); fl.setColorAt(nf, c.set(FC[Math.floor((hsh * 13.7) % 1 * FC.length)])); nf++; }
    }
    fl.count = nf; fl.instanceMatrix.needsUpdate = true; if (fl.instanceColor) fl.instanceColor.needsUpdate = true;
    im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  };
  return im;
}

// ---------------------------------------------------------------- bâtiments (fusionnés par matériau : très peu d'appels de dessin)
export function buildings() {
  const out = new THREE.Group(), buckets = new Map(), M = new THREE.Matrix4();
  const put = (m, geo, mx) => { let b = buckets.get(m); if (!b) buckets.set(m, b = []); b.push(geo.clone().applyMatrix4(mx)); };
  const mats = {
    stone: new THREE.MeshStandardMaterial({ map: T.stone('#a39d92'), roughness: 0.9 }), stoneDark: new THREE.MeshStandardMaterial({ map: T.stone('#6f6a63'), roughness: 0.9 }), sand: new THREE.MeshStandardMaterial({ map: T.stone('#d8b77e'), roughness: 0.95 }),
    plaster: new THREE.MeshStandardMaterial({ map: T.plaster(), roughness: 0.9 }), wood: new THREE.MeshStandardMaterial({ map: T.wood(), roughness: 0.85 }), woodDark: new THREE.MeshStandardMaterial({ map: T.wood('#4a3322'), roughness: 0.85 }),
    roofR: new THREE.MeshStandardMaterial({ map: T.roof('#8b2e1f'), roughness: 0.8 }), roofB: new THREE.MeshStandardMaterial({ map: T.roof('#2f4a6b'), roughness: 0.8 }), roofS: new THREE.MeshStandardMaterial({ map: T.roof('#5b5450'), roughness: 0.8 }),
    thatch: mat('#9a7b45', { roughness: 1 }), moss: mat('#4d6b2c', { roughness: 1 }), cloth: mat('#c0392b', { roughness: 0.9, side: THREE.DoubleSide }), cloth2: mat('#e8dcc0', { roughness: 0.9, side: THREE.DoubleSide }),
    gold: mat('#d4af37', { metalness: 0.8, roughness: 0.3 }), win: new THREE.MeshStandardMaterial({ map: T.windowTex(), emissive: '#ffb347', emissiveMap: T.windowTex(), emissiveIntensity: 0, roughness: 0.6 }),
    rune: mat('#7dd3fc', { emissive: '#38bdf8', emissiveIntensity: 1.6 }), portal: new THREE.MeshBasicMaterial({ color: '#a855f7', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), black: new THREE.MeshBasicMaterial({ color: '#050505' }),
    water: mat('#3b82c4', { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 }), banner: new THREE.MeshStandardMaterial({ map: T.banner(), side: THREE.DoubleSide, roughness: 0.9 }),
  };
  mats.win.userData.night = true;
  const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 16), cone = new THREE.ConeGeometry(1, 1, 16), cone4 = new THREE.ConeGeometry(1, 1, 4);
  const prism = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0, 0.5); s.lineTo(0.5, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 3); return g; })();
  const part = (b, geo, m, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => {
    const local = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    M.compose(new THREE.Vector3(b.x, b.y, b.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, b.a, 0)), new THREE.Vector3(1, 1, 1)).multiply(local); put(m, geo, M);
  };
  const uvBox = (sx, sy, sz, k = 0.25) => { const g = box.clone(), uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const w = ax > 0.5 ? sz : sx, h = ay > 0.5 ? sz : sy; uv.setXY(i, uv.getX(i) * w * k, uv.getY(i) * h * k); } return g; };
  for (const b of W.BUILDINGS) {
    const { w, d, h } = b, st = b.style || 0;
    switch (b.t) {
      case 'maison': {
        part(b, uvBox(w + 0.4, 1.2, d + 0.4), mats.stone, 0, 0.1, 0, w + 0.4, 1.6, d + 0.4);
        part(b, uvBox(w, h, d, 0.12), mats.plaster, 0, h / 2 + 0.6, 0, w, h, d);
        part(b, prism, [mats.roofR, mats.roofB, mats.roofS, mats.roofR][st], 0, h + 0.6, 0, w + 1.4, Math.min(w, d) * 0.75, d + 1.2, Math.PI / 2 * (w > d ? 0 : 1) * 0);
        part(b, box, mats.woodDark, 0, 1.7, d / 2 + 0.02, 1.4, 2.4, 0.15); part(b, box, mats.win, w / 4, h * 0.6 + 0.6, d / 2 + 0.03, 1.1, 1.1, 0.08); part(b, box, mats.win, -w / 4, h * 0.6 + 0.6, d / 2 + 0.03, 1.1, 1.1, 0.08);
        part(b, box, mats.win, w / 2 + 0.03, h * 0.6 + 0.6, 0, 0.08, 1.1, 1.1);
        part(b, uvBox(1, 3, 1), mats.stone, w / 3, h + Math.min(w, d) * 0.5, -d / 4, 1, 3, 1);
        break;
      }
      case 'cabane': part(b, uvBox(w, 0.8, d), mats.woodDark, 0, 0.4, 0, w, 0.8, d); part(b, uvBox(w, h, d), mats.wood, 0, h / 2 + 0.8, 0, w * 0.9, h, d * 0.9); part(b, prism, mats.moss, 0, h + 0.8, 0, w + 1.2, w * 0.7, d + 1); part(b, box, mats.win, 0, h * 0.55 + 0.8, d * 0.45 + 0.03, 1.2, 1, 0.08); break;
      case 'hutte': for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(b, cyl, mats.woodDark, x * w * 0.35, 1, z * d * 0.35, 0.18, 3, 0.18);
        part(b, uvBox(w, 0.3, d), mats.wood, 0, 2.3, 0, w, 0.3, d); part(b, cyl, mats.wood, 0, 2.3 + h * 0.35, 0, w * 0.4, h * 0.7, w * 0.4); part(b, cone, mats.thatch, 0, 2.3 + h * 0.7 + 1.4, 0, w * 0.55, 3, w * 0.55); part(b, box, mats.win, 0, 3.6, w * 0.4, 0.8, 0.8, 0.1); break;
      case 'tente': part(b, cone4, st % 2 ? mats.cloth : mats.cloth2, 0, h / 2, 0, w * 0.7, h, d * 0.7, Math.PI / 4); part(b, cyl, mats.woodDark, 0, h / 2 + 0.6, 0, 0.08, h + 1.2, 0.08); break;
      case 'rempart': {
        part(b, uvBox(w, h, d), mats.stone, 0, h / 2 - 1, 0, w, h + 2, d);
        for (let k = -w / 2 + 0.8; k < w / 2; k += 1.8) part(b, uvBox(0.9, 1.2, d), mats.stone, k, h + 1.6 - 1, d * 0.35, 0.9, 1.2, d * 0.3);
        break;
      }
      case 'tour': part(b, cyl, mats.stone, 0, h / 2 - 1, 0, w / 2, h + 2, w / 2); part(b, cyl, mats.stoneDark, 0, h, 0, w / 2 + 0.6, 1.4, w / 2 + 0.6); part(b, cone, mats.roofB, 0, h + 0.7 + w * 0.5, 0, w / 2 + 0.9, w * 1.0, w / 2 + 0.9);
        part(b, cyl, mats.woodDark, 0, h + w + 2.5, 0, 0.08, 3.5, 0.08); part(b, box, mats.banner, 0.8, h + w + 3.3, 0, 1.6, 1.0, 0.02); part(b, box, mats.win, 0, h * 0.7, w / 2 + 0.02, 0.6, 1.2, 0.1); break;
      case 'donjon': {
        part(b, uvBox(w, h, d), mats.stone, 0, h / 2, 0, w, h, d); for (let k = -w / 2 + 1; k < w / 2; k += 2.2) for (const s of [-1, 1]) part(b, box, mats.stone, k, h + 0.7, s * d / 2, 1.1, 1.4, 1);
        part(b, cyl, mats.stone, 0, h + 7, 0, 5, 14, 5); part(b, cone, mats.roofB, 0, h + 18, 0, 6.2, 9, 6.2); part(b, box, mats.gold, 0, h + 23, 0, 0.3, 2.5, 0.3);
        part(b, uvBox(8, 10, 1), mats.woodDark, 0, 5, d / 2 + 0.1, 7, 10, 0.4); part(b, cyl, mats.stone, 0, 10, d / 2 + 0.2, 3.5, 0.4, 3.5, 0, Math.PI / 2);
        for (const s of [-1, 1]) { part(b, box, mats.banner, s * 7, h - 5, d / 2 + 0.15, 3, 9, 0.05); for (let k = 0; k < 3; k++) part(b, box, mats.win, s * (5 + k * 4), h * 0.6, d / 2 + 0.05, 1.2, 2.2, 0.1); }
        break;
      }
      case 'fontaine': part(b, cyl, mats.stone, 0, 0.6, 0, 5, 1.2, 5); part(b, cyl, mats.water, 0, 1.05, 0, 4.5, 0.2, 4.5); part(b, cyl, mats.stone, 0, 2.5, 0, 0.7, 4, 0.7); part(b, cyl, mats.stone, 0, 3.6, 0, 1.8, 0.4, 1.8); part(b, new THREE.IcosahedronGeometry(1, 2), mats.rune, 0, 5.2, 0, 0.7, 0.7, 0.7); break;
      case 'temple': {
        for (let k = 0; k < 5; k++) part(b, uvBox(w - k * 6, 4, d - k * 6, 0.15), mats.sand, 0, 2 + k * 4, 0, w - k * 6, 4, d - k * 6);
        part(b, uvBox(6, 20, 10), mats.sand, 0, 6, d / 2 + 2, 6, 12, 10, 0, -0.75); part(b, box, mats.black, 0, 2.6, d / 2 + 0.05, 4, 5, 0.1);
        part(b, cone4, mats.gold, 0, 22 + 3, 0, 4, 6, 4, Math.PI / 4); part(b, new THREE.TorusGeometry(2.3, 0.3, 8, 24), mats.portal, 0, 2.8, d / 2 + 0.3, 1, 1, 1);
        break;
      }
      case 'colonne': { const hh = b.broken ? h * 0.6 : h; part(b, cyl, mats.sand, 0, hh / 2, 0, b.w / 2 * 0.8, hh, b.w / 2 * 0.8); part(b, box, mats.sand, 0, 0.25, 0, b.w * 1.1, 0.5, b.w * 1.1); if (!b.broken) part(b, box, mats.sand, 0, hh + 0.3, 0, b.w * 1.2, 0.6, b.w * 1.2); break; }
      case 'ruine': part(b, uvBox(w, h, d), mats.stoneDark, 0, h / 2, 0, w, h, d); part(b, box, mats.moss, 0, h + 0.05, 0, w * 0.9, 0.12, d * 1.1); break;
      case 'grotte': {
        for (let k = 0; k < 9; k++) { const a = -1.4 + k * 0.35; part(b, new THREE.DodecahedronGeometry(1, 0), mats.stoneDark, Math.sin(a) * 9, 3 + Math.cos(a) * 7, -2, 3 + (k % 3), 3 + (k % 2) * 2, 4); }
        part(b, new THREE.CircleGeometry(5, 24), mats.black, 0, 5, 1.9, 1, 1.3, 1); part(b, new THREE.TorusGeometry(5, 0.35, 8, 32), mats.rune, 0, 5, 2.2, 1, 1.3, 1);
        for (let k = 0; k < 6; k++) part(b, new THREE.OctahedronGeometry(1, 0), mats.rune, -8 + k * 3.2, 0.8, 5 + (k % 2) * 2, 0.5, 1.8, 0.5, k);
        break;
      }
      case 'crypte': part(b, uvBox(w, h, d), mats.stoneDark, 0, h / 2, 0, w, h, d); part(b, prism, mats.roofS, 0, h, 0, w + 1, 4, d + 1); for (const s of [-1, 1]) part(b, cyl, mats.stone, s * 3.5, h / 2, d / 2 + 1.2, 0.6, h, 0.6);
        part(b, box, mats.black, 0, 2.5, d / 2 + 0.05, 3.4, 5, 0.1); part(b, new THREE.TorusGeometry(2, 0.25, 8, 24), mats.portal, 0, 2.6, d / 2 + 0.3, 1, 1.25, 1); break;
      case 'obelisque': part(b, cone4, mats.stoneDark, 0, h / 2, 0, w, h, w, Math.PI / 4); part(b, box, mats.rune, 0, h * 0.5, w * 0.36, 0.3, h * 0.5, 0.05); break;
      case 'menhir': part(b, new THREE.DodecahedronGeometry(1, 0), mats.stoneDark, 0, h / 2, 0, w / 2, h / 2, d / 2); part(b, box, mats.rune, 0, h * 0.55, d / 2 - 0.1, 0.15, 1.2, 0.05); break;
    }
  }
  // ponts de bois là où les routes traversent la rivière
  for (const R of W.ROADS) for (let i = 0; i < R.length - 1; i++) {
    const [ax, az] = R[i], [bx, bz] = R[i + 1], L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az);
    for (let s = 0; s < L; s += 1.2) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; if (!W.bridgeAt(x, z)) continue; const y = W.height(x, z) + 0.05;
      put(mats.wood, box, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0)), new THREE.Vector3(7, 0.25, 1.1)));
      if (Math.round(s / 1.2) % 3 === 0) for (const k of [-1, 1]) put(mats.woodDark, box, new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * k * 3.4, y + 0.6, z - Math.sin(a) * k * 3.4), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0)), new THREE.Vector3(0.2, 1.2, 0.2)));
      for (const k of [-1, 1]) put(mats.woodDark, box, new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * k * 3.4, y + 1.15, z - Math.sin(a) * k * 3.4), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0)), new THREE.Vector3(0.15, 0.15, 1.25)));
    }
  }
  for (const [m, list] of buckets) { const mesh = new THREE.Mesh(mergeGeometriesUV(list), m); mesh.castShadow = m !== mats.portal && m !== mats.black; mesh.receiveShadow = true; out.add(mesh); }
  out.userData.mats = mats;
  return out;
}
// fusion qui garde les coordonnées de texture (les bâtiments en ont besoin)
function mergeGeometriesUV(list) { return mergeGeometries(list.map(g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; })); }

// ---------------------------------------------------------------- donjons (murs le long des salles et des couloirs, ouverts aux jonctions)
const nonIdx = g => g.index ? g.toNonIndexed() : g;
export function dungeons() {
  const out = new THREE.Group(), THEME = { glace: ['#9fb8c9', '#7dd3fc', '#bfe3ff'], crypte: ['#5b5750', '#86efac', '#3f3a36'], temple: ['#c9a66b', '#fbbf24', '#e8d3a3'] };
  const lights = [];
  for (const Dg of Object.values(W.DUNGEONS)) {
    const [wc, lc, fc] = THEME[Dg.theme], wm = new THREE.MeshStandardMaterial({ map: T.stone(wc), roughness: 0.85 }), fm = new THREE.MeshStandardMaterial({ map: T.stone(fc), roughness: 0.9 }), glowM = mat(lc, { emissive: lc, emissiveIntensity: 2 });
    const inHall = (x, z) => Dg.halls.some(H => { const dx = H.bx - H.ax, dz = H.bz - H.az, L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - H.ax) * dx + (z - H.az) * dz) / L)); return Math.hypot(x - H.ax - dx * t, z - H.az - dz * t) < H.w / 2 + 0.3; });
    const inRoom = (x, z) => Dg.rooms.some(R => Math.abs(x - R.x) < R.w / 2 + 0.2 && Math.abs(z - R.z) < R.d / 2 + 0.2);
    const walls = [], floors = [], deco = [];
    const wallRun = (x0, z0, x1, z1, skip) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); let st = null;
      for (let s = 0; s <= L; s += 1) { const x = x0 + (x1 - x0) * s / L, z = z0 + (z1 - z0) * s / L, open = skip(x, z) || s >= L;
        if (!open && st == null) st = s; if ((open || s + 1 > L) && st != null) { const e = open ? s : L, m = (st + e) / 2, len = e - st + 0.5; walls.push(nonIdx(new THREE.BoxGeometry(1, 1, 1).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x0 + (x1 - x0) * m / L, 5, z0 + (z1 - z0) * m / L), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0)), new THREE.Vector3(1.4, 10, len))))); st = null; } } };
    for (const R of Dg.rooms) {
      floors.push(nonIdx(new THREE.PlaneGeometry(R.w, R.d).rotateX(-Math.PI / 2).translate(R.x, 0.01, R.z)));
      const hx = R.w / 2 + 0.7, hz = R.d / 2 + 0.7;
      wallRun(R.x - hx, R.z - hz, R.x + hx, R.z - hz, inHall); wallRun(R.x - hx, R.z + hz, R.x + hx, R.z + hz, inHall); wallRun(R.x - hx, R.z - hz, R.x - hx, R.z + hz, inHall); wallRun(R.x + hx, R.z - hz, R.x + hx, R.z + hz, inHall);
      for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { deco.push([R.x + cx * (R.w / 2 - 1.5), R.z + cz * (R.d / 2 - 1.5)]); }
    }
    for (const H of Dg.halls) {
      const dx = H.bx - H.ax, dz = H.bz - H.az, L = Math.hypot(dx, dz), nx = dz / L * (H.w / 2 + 0.7), nz = -dx / L * (H.w / 2 + 0.7);
      floors.push(nonIdx(new THREE.PlaneGeometry(H.w + 1, L).rotateX(-Math.PI / 2).rotateY(Math.atan2(dx, dz)).translate((H.ax + H.bx) / 2, 0.005, (H.az + H.bz) / 2)));
      for (const s of [-1, 1]) wallRun(H.ax + nx * s, H.az + nz * s, H.bx + nx * s, H.bz + nz * s, inRoom);
    }
    const uvFix = list => list.map(g => { const uv = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)) > 0.5; uv.setXY(i, (ax ? p.getZ(i) : p.getX(i)) / 4 + (Math.abs(n.getY(i)) > 0.5 ? 0 : 0), (Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i)) / 4); } return g; });
    const keepUV = list => list.map(g => { const n = g.index ? g.toNonIndexed() : g; return n; });
    const wall = new THREE.Mesh(mergeGeometries(uvFix(keepUV(walls.map(w => w)))), wm); wall.castShadow = wall.receiveShadow = true; out.add(wall);
    const fl = new THREE.Mesh(mergeGeometries(floors.map(g => { const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); return g; })), fm); fl.receiveShadow = true; out.add(fl);
    for (const [x, z] of deco) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2.4, 8), wm); t.position.set(x, 1.2, z); out.add(t); const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 1), glowM); f.position.set(x, 2.7, z); out.add(f); lights.push({ x, z, c: lc }); }
    const exit = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.3, 10, 32), mat('#60a5fa', { emissive: '#60a5fa', emissiveIntensity: 2 })); exit.position.set(Dg.exit.x, 2.6, Dg.exit.z); exit.rotation.y = Math.PI / 2; out.add(exit);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), new THREE.MeshBasicMaterial({ color: '#93c5fd', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); disc.position.copy(exit.position); disc.rotation.y = Math.PI / 2; out.add(disc);
  }
  out.userData.lights = lights;
  return out;
}
