// Génère public/assets/_dev/pipeline-test.glb : maillage skinné minimal + animations aux noms attendus.
// SERT UNIQUEMENT À TESTER LE PIPELINE (chargement, squelette, animations). Ce n'est pas un asset du jeu.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import fs from 'node:fs';
globalThis.FileReader ??= class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend?.(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend?.(); }); } };
const geo = new THREE.CylinderGeometry(8, 8, 60, 8, 4); geo.translate(0, 30, 0);
const pos = geo.attributes.position, si = [], sw = [];
for (let i = 0; i < pos.count; i++) { const w = pos.getY(i) / 60; si.push(0, 1, 0, 0); sw.push(1 - w, w, 0, 0); }
geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
const root = new THREE.Bone(), top = new THREE.Bone(); root.name = 'hips'; top.name = 'hand_R'; top.position.y = 40; root.add(top);
const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ color: '#c084fc' })); mesh.name = 'body'; mesh.add(root); mesh.bind(new THREE.Skeleton([root, top]));
const scene = new THREE.Scene(); scene.add(mesh);
const clip = (name, amp) => new THREE.AnimationClip(name, 1, [new THREE.QuaternionKeyframeTrack('hand_R.quaternion', [0, 0.5, 1], [0, 0, 0, 1, ...new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), amp).toArray(), 0, 0, 0, 1])]);
const clips = ['idle', 'walk', 'run', 'sprint', 'jump', 'fall', 'land', 'attack_1', 'attack_2', 'attack_heavy', 'cast', 'dodge', 'block', 'hit', 'death', 'victory', 'defeat', 'interact', 'phase'].map((n, i) => clip(n, 0.2 + i * 0.05));
new GLTFExporter().parse(scene, glb => { fs.writeFileSync(new URL('../public/assets/_dev/pipeline-test.glb', import.meta.url), Buffer.from(glb)); console.log('ok', glb.byteLength, 'octets'); }, e => { console.error(e); process.exit(1); }, { binary: true, animations: clips });
