// =====================================================================
//  AETHORIA — client (interface, contrôles, prédiction du mouvement)
//  Le serveur décide de tout ; ici on dessine et on envoie des intentions.
// =====================================================================
import { shell, sfx, esc, css, clamp } from '../lib/kit.js';
import * as KB from '../lib/keybind.js';
import * as A from '../lib/assets.js';
import * as THREE from 'three';
import * as W from './aethoria/world.mjs';
import { create as createRenderer, mapCanvas, elColor } from './aethoria/render.mjs';
import * as M from './aethoria/models.mjs';
import * as RU from './aethoria/rules.mjs';
import * as CAM from './aethoria/camera.mjs';

css('ae-css', `
.ae { position:absolute; inset:0; overflow:hidden; background:#07090d; color:#f2ede4; user-select:none; font-family:system-ui,sans-serif; }
.ae canvas.ae-3d { position:absolute; inset:0; width:100%; height:100%; touch-action:none; }
.ae-ui { position:absolute; inset:0; pointer-events:none; } .ae-ui > * { pointer-events:auto; }
.ae-panel { background:linear-gradient(180deg,rgba(22,24,32,.92),rgba(12,13,18,.92)); border:1px solid rgba(214,178,94,.35); border-radius:12px; box-shadow:0 8px 30px #0008; }
.ae-frame { position:absolute; left:12px; top:12px; width:270px; padding:9px 11px; }
.ae-frame .nm { display:flex; align-items:center; gap:8px; font-weight:700; } .ae-frame .nm small { color:#b9b2a4; font-weight:500; margin-left:auto; }
.ae-rank { display:inline-grid; place-items:center; min-width:26px; height:22px; padding:0 5px; border-radius:6px; font:800 12px system-ui; color:#111; background:linear-gradient(#fde68a,#d4a017); box-shadow:0 0 10px #d4a01788; }
.ae-bar { position:relative; height:15px; border-radius:8px; background:#000a; overflow:hidden; margin-top:6px; } .ae-bar i { position:absolute; inset:0 auto 0 0; transition:width .15s; border-radius:8px; }
.ae-bar b { position:absolute; inset:0; display:grid; place-items:center; font-size:10.5px; text-shadow:0 1px 2px #000; font-variant-numeric:tabular-nums; }
.ae-hp i { background:linear-gradient(#4ade80,#15803d); } .ae-mana i { background:linear-gradient(#60a5fa,#1d4ed8); } .ae-rage i { background:linear-gradient(#f87171,#b91c1c); } .ae-energie i { background:linear-gradient(#fde047,#ca8a04); } .ae-ehp i { background:linear-gradient(#f87171,#991b1b); }
.ae-target { position:absolute; left:296px; top:12px; width:250px; padding:8px 10px; } .ae-target .el { font-size:11px; color:#b9b2a4; }
.ae-boss { position:absolute; left:50%; top:14px; transform:translateX(-50%); width:min(520px,60vw); text-align:center; padding:8px 12px; } .ae-boss .ae-bar { height:18px; }
.ae-fx { display:flex; gap:4px; flex-wrap:wrap; margin-top:6px; } .ae-fx span { font-size:11px; padding:1px 6px; border-radius:6px; background:#ffffff14; }
.ae-bottom { position:absolute; left:50%; bottom:10px; transform:translateX(-50%); display:flex; flex-direction:column; align-items:center; gap:6px; }
.ae-xp { width:min(640px,80vw); height:7px; border-radius:4px; background:#000a; overflow:hidden; } .ae-xp i { display:block; height:100%; background:linear-gradient(90deg,#a78bfa,#f0abfc); }
.ae-act { display:flex; gap:6px; padding:7px; }
.ae-sk { position:relative; width:54px; height:54px; border-radius:11px; border:1px solid rgba(214,178,94,.45); background:radial-gradient(circle at 50% 30%,#3a3326,#16130e); display:grid; place-items:center; font-size:25px; cursor:pointer; color:#fff; padding:0; overflow:hidden; }
.ae-sk:hover { border-color:#fde68a; } .ae-sk kbd { position:absolute; left:4px; top:2px; font:700 10px system-ui; color:#fde68a; } .ae-sk em { position:absolute; right:4px; bottom:2px; font:700 11px system-ui; font-style:normal; }
.ae-sk .cd { position:absolute; inset:0; background:#000b; display:grid; place-items:center; font:800 15px system-ui; } .ae-sk.lock { filter:grayscale(1) brightness(.5); } .ae-sk.small { width:44px; height:44px; font-size:20px; }
.ae-mini { position:absolute; right:12px; top:12px; width:190px; padding:7px; text-align:center; } .ae-mini canvas { width:176px; height:176px; border-radius:50%; display:block; margin:0 auto; border:2px solid rgba(214,178,94,.5); }
.ae-mini .rg { font-weight:700; font-size:13px; margin-top:4px; color:#fde68a; } .ae-mini .sub { font-size:11px; color:#b9b2a4; }
.ae-track { position:absolute; right:12px; top:250px; width:230px; padding:8px 10px; font-size:12.5px; max-height:40vh; overflow:auto; } .ae-track b { color:#fde68a; display:block; margin-top:5px; } .ae-track span { color:#d6d0c4; }
.ae-chat { position:absolute; left:12px; bottom:12px; width:min(360px,40vw); } .ae-log { max-height:170px; overflow-y:auto; font-size:12.5px; padding:7px 9px; display:flex; flex-direction:column; gap:2px; text-shadow:0 1px 2px #000; }
.ae-log .sys { color:#fde68a; } .ae-log .loot { color:#86efac; } .ae-log .boss { color:#fca5a5; } .ae-chat input { width:100%; box-sizing:border-box; margin-top:5px; padding:7px 9px; border-radius:9px; border:1px solid #fde68a66; background:#0b0c10ee; color:#fff; display:none; }
.ae-plates { position:absolute; inset:0; pointer-events:none; overflow:hidden; } .ae-plate { position:absolute; transform:translate(-50%,-100%); text-align:center; white-space:nowrap; font-size:12px; font-weight:700; text-shadow:0 1px 3px #000,0 0 2px #000; }
.ae-plate .hb { width:64px; height:5px; margin:2px auto 0; background:#000a; border-radius:3px; overflow:hidden; } .ae-plate .hb i { display:block; height:100%; background:#ef4444; } .ae-plate.boss .hb { width:110px; height:7px; } .ae-plate .q { color:#fde047; font-size:20px; display:block; }
.ae-float { position:absolute; transform:translate(-50%,-50%); font-weight:900; pointer-events:none; text-shadow:0 2px 3px #000,0 0 2px #000; white-space:nowrap; }
.ae-banner { position:absolute; left:50%; top:22%; transform:translateX(-50%); text-align:center; pointer-events:none; animation:aeB 3.2s forwards; } .ae-banner h2 { margin:0; font:800 34px Georgia,serif; color:#fde68a; letter-spacing:1px; text-shadow:0 3px 12px #000; } .ae-banner p { margin:4px 0 0; color:#e7e2d6; text-shadow:0 2px 6px #000; }
@keyframes aeB { 0% { opacity:0; transform:translate(-50%,10px); } 12%,80% { opacity:1; transform:translate(-50%,0); } 100% { opacity:0; } }
.ae-win { position:absolute; left:50%; top:calc(50% - 55px); transform:translate(-50%,-50%); width:min(760px,94vw); max-height:calc(100% - 200px); overflow:auto; padding:16px 18px; z-index:5; } .ae-win h2 { margin:0 0 10px; font:700 21px Georgia,serif; color:#fde68a; display:flex; justify-content:space-between; }
.ae-win h2 button { background:none; border:0; color:#fff; font-size:20px; cursor:pointer; } .ae-grid { display:grid; grid-template-columns:repeat(8,1fr); gap:5px; } .ae-it { aspect-ratio:1; border-radius:9px; border:2px solid #444; background:#14151b; display:grid; place-items:center; font-size:22px; cursor:pointer; position:relative; }
.ae-it small { position:absolute; right:3px; bottom:1px; font-size:9px; color:#ddd; } .ae-two { display:grid; grid-template-columns:1fr 1.6fr; gap:16px; } .ae-eq { display:grid; grid-template-columns:repeat(2,1fr); gap:6px; } .ae-eq .ae-it { aspect-ratio:auto; height:54px; display:flex; gap:6px; justify-content:flex-start; padding:0 7px; font-size:11px; text-align:left; }
.ae-btn { padding:8px 13px; border-radius:9px; border:1px solid #fde68a77; background:linear-gradient(#4a3b1c,#2a2112); color:#fde68a; font-weight:700; cursor:pointer; } .ae-btn:hover { filter:brightness(1.2); } .ae-btn.alt { background:#1f2430; color:#e5e7eb; border-color:#64748b; }
.ae-tip { position:fixed; z-index:20; max-width:270px; padding:9px 11px; font-size:12.5px; pointer-events:none; } .ae-tip b { display:block; font-size:13.5px; }
.ae-mapw canvas { width:100%; max-width:640px; display:block; margin:0 auto; border-radius:10px; }
.ae-ph { position:absolute; left:12px; top:118px; padding:4px 9px; border-radius:8px; background:#78350fdd; color:#fde68a; font:600 11px system-ui; cursor:help; }
.ae-load { position:absolute; inset:0; display:grid; place-items:center; background:radial-gradient(circle at 50% 40%,#1b2236,#07090d); z-index:9; text-align:center; } .ae-load h1 { font:800 48px Georgia,serif; color:#fde68a; margin:0; letter-spacing:3px; text-shadow:0 0 30px #d4a01766; } .ae-load p { color:#cbd5e1; }
.ae-dead { position:absolute; inset:0; display:grid; place-items:center; background:radial-gradient(transparent,#450a0a99); pointer-events:none; font:800 30px Georgia,serif; color:#fecaca; text-shadow:0 2px 10px #000; }
/* écran de personnages */
.ae-cs { position:absolute; inset:0; display:grid; grid-template-columns:300px 1fr 330px; gap:14px; padding:14px; background:radial-gradient(circle at 50% 20%,#1d2a44,#07090d 70%); overflow:auto; }
.ae-cs h1 { font:800 30px Georgia,serif; color:#fde68a; margin:0 0 6px; letter-spacing:2px; } .ae-cs .ae-panel { padding:12px; } .ae-chars button { width:100%; text-align:left; margin-bottom:6px; padding:9px 11px; border-radius:10px; border:1px solid #fde68a44; background:#151820; color:#fff; cursor:pointer; } .ae-chars button.on { border-color:#fde68a; background:#2a2414; }
.ae-prev { position:relative; min-height:320px; } .ae-prev canvas { width:100%; height:100%; display:block; border-radius:12px; }
.ae-opts { display:flex; flex-wrap:wrap; gap:5px; margin:4px 0 9px; } .ae-opts button { padding:6px 9px; border-radius:8px; border:1px solid #475569; background:#151820; color:#e5e7eb; cursor:pointer; font-size:12.5px; } .ae-opts button.on { border-color:#fde68a; color:#fde68a; background:#2a2414; }
.ae-cs label { font-size:12px; color:#b9b2a4; display:block; margin-top:6px; } .ae-cs input[type=text] { width:100%; box-sizing:border-box; padding:8px; border-radius:8px; border:1px solid #475569; background:#0b0c10; color:#fff; }
.ae-desc { font-size:12.5px; color:#cbd5e1; line-height:1.4; } .ae-sw { width:26px; height:26px; border-radius:50%; border:2px solid #0006; cursor:pointer; padding:0; } .ae-sw.on { border-color:#fde68a; }
.ae-joy { position:absolute; left:24px; bottom:120px; width:120px; height:120px; border-radius:50%; background:#ffffff14; border:2px solid #ffffff33; display:none; touch-action:none; } .ae-joy i { position:absolute; left:35px; top:35px; width:50px; height:50px; border-radius:50%; background:#fde68a88; }
.ae-sta i { background:linear-gradient(#fcd34d,#b45309); } .ae-sk.nores { box-shadow:inset 0 0 0 2px #ef4444aa; } .ae-sk.empty { opacity:.45; } .ae-sk.over { border-color:#22d3ee; }
.ae-mab { display:flex; gap:5px; } .ae-tabs { display:flex; gap:5px; flex-wrap:wrap; margin-bottom:9px; } .ae-tabs button.on { border-color:#fde68a; color:#fde68a; }
.ae-card { display:flex; gap:9px; align-items:flex-start; padding:8px; border:1px solid #ffffff1a; border-radius:10px; margin-bottom:6px; background:#ffffff08; } .ae-card .ic { font-size:26px; width:38px; text-align:center; } .ae-card .bd { flex:1; font-size:12.5px; color:#d6d0c4; } .ae-card b { color:#fde68a; }
.ae-cols { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:6px; } .ae-dev input, .ae-dev select { background:#0b0c10; color:#fff; border:1px solid #475569; border-radius:6px; padding:4px 6px; width:70px; }
.ae-dev h3 { color:#fde68a; margin:10px 0 4px; font-size:14px; } .ae-dev .ae-btn { padding:5px 9px; margin:2px; font-size:12px; }
.ae-touch { position:absolute; right:14px; bottom:120px; display:none; flex-direction:column; gap:8px; } .ae-touch button { width:58px; height:58px; border-radius:50%; border:2px solid #ffffff44; background:#ffffff18; color:#fff; font-size:22px; }
@media (pointer:coarse) { .ae-joy { display:block; } .ae-touch { display:flex; } .ae-track { display:none; } .ae-chat { width:44vw; } }
@media (max-height:520px) { .ae-joy { left:18px; bottom:18px; } .ae-chat { display:none; } .ae-frame { width:200px; padding:6px 8px; } .ae-ph { top:96px; } .ae-bottom { left:auto; right:8px; transform:none; } .ae-xp { width:60vw; } .ae-act { background:none; border:0; box-shadow:none; padding:0; gap:4px; } .ae-mini .sub { display:none; } .ae-sk, .ae-sk.small { width:40px; height:40px; font-size:18px; } .ae-mini { width:120px; } .ae-mini canvas { width:106px; height:106px; } }
@media (max-width:820px) { .ae-cs { grid-template-columns:1fr; } .ae-target { left:12px; top:96px; } .ae-mini { width:120px; } .ae-mini canvas { width:106px; height:106px; } .ae-track { top:170px; } .ae-sk { width:44px; height:44px; font-size:20px; } }
`);

// touches : voir ACTIONS.aethoria dans lib/keybind.js (personnalisables avec ⌨️)

let shopTab = 'Équipement', forgeTab = 'up', devInfo = null, mining = null, mineAt = 0, jumpAt = 0, fps = 60, crackle = null, curBag = null;
let api, ST, sh, root, ui = {}, S = null, R3 = null, loading = false, raf = 0, last = 0, pred = null, held = new Set(), win = null, dialog = null, log = [], mouse = { x: 0, y: 0 }, drag = null, joy = { x: 0, z: 0 }, sentIn = '', sentAt = 0, quality, mapImg = null, preview = null, cs = {};
const send = a => api.send(a);
const IT_ICON = { arme: '⚔️', bouclier: '🛡️', tete: '⛑️', torse: '🛡️', mains: '🧤', jambes: '👖', pieds: '🥾', anneau: '💍', amulette: '📿' };
const W_ICON = { epee: '🗡️', marteau: '🔨', hache: '🪓', dagues: '🔪', arc: '🏹', baton: '🪄', faux: '⚰️', sceptre: '✨', baton_nature: '🌿', lance: '🔱', baguette: '🪄', grimoire: '📖', orbe: '🔮', poings: '🥊' };
const RC = id => ST.rarities.find(r => r.id === id)?.color || '#ccc', RN = id => ST.rarities.find(r => r.id === id)?.name || id;
const STAT_N = { dmg: 'Dégâts', armor: 'Armure', str: 'Force', agi: 'Agilité', int: 'Intelligence', vit: 'Vitalité', spi: 'Esprit', sp: 'Puissance des sorts %', mana: 'Coût en mana −%', haste: 'Recharge −%' };
const statN = k => STAT_N[k] || (k.startsWith('b_') ? 'Bonus ' + k.slice(2) + ' %' : k);
const RES_N = { mana: 'Mana', rage: 'Rage', energie: 'Énergie' };

// ------------------------------------------------------------ écran de personnages (aperçu 3D)
function charScreen() {
  stopWorld();
  const c = cs; c.race ||= 'humain'; c.cls ||= 'guerrier'; c.sex ||= 'm'; c.hair ??= 0; c.hairColor ||= '#3b2a20'; c.skin ??= 0; c.eyes ||= '#2563eb'; c.sel ??= S.chars.length ? 0 : -1;
  const Ra = ST.races, K = ST.classes, sel = S.chars[c.sel];
  root.innerHTML = `<div class="ae-cs">
    <div class="ae-panel"><h1>AETHORIA</h1><div class="ae-desc" style="margin-bottom:10px">Monde ouvert · niveaux 1 → ${ST.maxLevel} · rangs F → DIVIN</div>
      <div class="ae-chars">${S.chars.map((ch, i) => `<button data-sel="${i}" class="${i === c.sel ? 'on' : ''}"><b>${esc(ch.name)}</b> <span class="ae-rank" style="float:right">${ch.rank}</span><br><small>${Ra[ch.race].name} · ${K[ch.cls].name} · niv. ${ch.lvl} · ${esc(ch.region)}</small></button>`).join('')}
      <button data-sel="-1" class="${c.sel === -1 ? 'on' : ''}">＋ Nouveau personnage</button></div>
      ${S.guest ? '<p class="ae-desc" style="color:#fca5a5">Invité : vos personnages ne seront pas sauvegardés. Connectez-vous pour garder votre progression.</p>' : ''}
      ${sel ? `<div style="display:flex;gap:6px;margin-top:8px"><button class="ae-btn" data-play style="flex:1">▶ Jouer</button><button class="ae-btn alt" data-del>Supprimer</button></div>` : ''}</div>
    <div class="ae-panel ae-prev"><canvas></canvas></div>
    <div class="ae-panel">${sel ? `<h3 style="margin-top:0;color:#fde68a">${esc(sel.name)}</h3><p class="ae-desc">${Ra[sel.race].name} · ${K[sel.cls].name} (${K[sel.cls].role})<br>${K[sel.cls].desc}</p>` : `
      <h3 style="margin:0 0 4px;color:#fde68a">Création</h3>
      <label>Nom</label><input type="text" id="ae-name" maxlength="14" placeholder="3 à 14 lettres" value="${esc(c.name || '')}">
      <label>Sexe</label><div class="ae-opts">${[['m', 'Homme'], ['f', 'Femme']].map(([k, l]) => `<button data-k="sex" data-v="${k}" class="${c.sex === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <label>Race</label><div class="ae-opts">${Object.entries(Ra).map(([k, r]) => `<button data-k="race" data-v="${k}" class="${c.race === k ? 'on' : ''}">${r.name}</button>`).join('')}</div><div class="ae-desc">${Ra[c.race].desc}</div>
      <label>Classe</label><div class="ae-opts">${Object.entries(K).map(([k, r]) => `<button data-k="cls" data-v="${k}" class="${c.cls === k ? 'on' : ''}">${r.name}</button>`).join('')}</div><div class="ae-desc"><b>${K[c.cls].role}</b> · ${K[c.cls].desc} · ressource : ${RES_N[K[c.cls].res]}</div>
      <label>Coiffure</label><div class="ae-opts">${['Pointes', 'Longs', 'Queue', 'Carré', 'Tresses', 'Crête'].map((l, i) => `<button data-k="hair" data-v="${i}" class="${+c.hair === i ? 'on' : ''}">${l}</button>`).join('')}</div>
      <label>Cheveux</label><div class="ae-opts">${['#1c1917', '#3b2a20', '#7c2d12', '#d6b25e', '#f5f5f4', '#be123c', '#2563eb', '#7e22ce', '#16a34a', '#f472b6'].map(v => `<button class="ae-sw ${c.hairColor === v ? 'on' : ''}" data-k="hairColor" data-v="${v}" style="background:${v}"></button>`).join('')}</div>
      <label>Peau</label><div class="ae-opts">${Ra[c.race].skins.map((v, i) => `<button class="ae-sw ${+c.skin === i ? 'on' : ''}" data-k="skin" data-v="${i}" style="background:${v}"></button>`).join('')}</div>
      <label>Yeux</label><div class="ae-opts">${['#2563eb', '#16a34a', '#92400e', '#7e22ce', '#dc2626', '#f59e0b', '#0891b2'].map(v => `<button class="ae-sw ${c.eyes === v ? 'on' : ''}" data-k="eyes" data-v="${v}" style="background:${v}"></button>`).join('')}</div>
      <button class="ae-btn" data-create style="width:100%;margin-top:12px">Créer le personnage</button>
      <p class="ae-desc" style="margin-top:8px;opacity:.75">Classes secrètes à découvrir : ${Object.values(ST.secret).map(x => x.name).join(', ')}.</p>`}</div></div>`;
  root.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => { c.sel = +b.dataset.sel; charScreen(); });
  root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { c.name = root.querySelector('#ae-name')?.value; c[b.dataset.k] = b.dataset.v; if (b.dataset.k === 'race') c.skin = 0; charScreen(); });
  root.querySelector('[data-create]')?.addEventListener('click', () => { const name = root.querySelector('#ae-name').value.trim(); c.name = name; send({ type: 'create', name, race: c.race, cls: c.cls, sex: c.sex, look: { hair: +c.hair, hairColor: c.hairColor, skin: +c.skin, eyes: c.eyes } }); c.sel = S.chars.length; });
  root.querySelector('[data-play]')?.addEventListener('click', () => send({ type: 'play', i: c.sel }));
  root.querySelector('[data-del]')?.addEventListener('click', () => { if (confirm(`Supprimer définitivement ${sel.name} ?`)) { send({ type: 'delete', i: c.sel }); c.sel = -1; } });
  const look = sel ? { race: sel.race, sex: sel.sex, cls: sel.cls, look: sel.look, gear: sel.equip } : { race: c.race, sex: c.sex, cls: c.cls, look: { hair: +c.hair, hairColor: c.hairColor, skin: +c.skin, eyes: c.eyes }, gear: { arme: { r: 'commun' }, torse: { r: 'commun' } } };
  showPreview(root.querySelector('.ae-prev canvas'), look);
}
function showPreview(cv, L) {
  preview?.stop();
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 1.3, 5.2); cam.lookAt(0, 1, 0);
  sc.add(new THREE.HemisphereLight('#dbeafe', '#3b2a20', 1.4)); const key = new THREE.DirectionalLight('#fff4e0', 2.6); key.position.set(2, 4, 3); sc.add(key); const rim = new THREE.DirectionalLight('#93c5fd', 1.6); rim.position.set(-3, 2, -3); sc.add(rim);
  const K = ST.classes[L.cls], Ra = ST.races[L.race];
  const o = M.humanoid({ race: L.race, sex: L.sex, look: L.look, raceDef: Ra, skinColor: Ra.skins[L.look.skin | 0], color: K.color, weapon: K.weapon, shield: K.shield, robe: K.robe, cape: K.color, gear: L.gear || {}, hood: L.cls === 'assassin' ? '#1f2937' : null });
  sc.add(o); const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 0.12, 40), new THREE.MeshStandardMaterial({ color: '#2a2414', metalness: 0.6, roughness: 0.4 })); ped.position.y = -0.06; sc.add(ped);
  let run = true, t0 = performance.now(), yaw = 0.4; const st = { move: 0 };
  cv.onpointermove = e => { if (e.buttons) yaw += e.movementX * 0.01; };
  const loopP = () => { if (!run) return; const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== w || cv.height !== h) { r.setSize(w, h, false); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); }
    const t = (performance.now() - t0) / 1000; o.rotation.y = yaw + Math.sin(t * 0.4) * 0.3; st.emote = (t % 8) > 6.5 ? 'victoire' : null; M.animate(o, st, t, 1 / 60); r.render(sc, cam); requestAnimationFrame(loopP); };
  loopP(); preview = { stop: () => { run = false; r.dispose(); } };
}

// ------------------------------------------------------------ monde
function stopWorld() { cancelAnimationFrame(raf); raf = 0; R3?.dispose(); R3 = null; pred = null; win = null; dialog = null; }
async function startWorld() {
  preview?.stop(); preview = null; loading = true;
  root.innerHTML = `<div class="ae-load"><div><h1>AETHORIA</h1><p data-l>Préparation du monde…</p><p style="font-size:12px;opacity:.6">Qualité : ${quality} (modifiable dans la carte M)</p></div></div>`;
  await A.init();
  const lp = root.querySelector('[data-l]');
  try { R3 = await createRenderer(root, ST, quality, t => { if (lp) lp.textContent = t; }); }
  catch (e) { console.error(e); root.innerHTML = `<div class="ae-load"><div><h1>AETHORIA</h1><p>Impossible de démarrer la 3D : ${esc(e.message)}</p></div></div>`; loading = false; return; }
  window.__aeR = R3; mapImg = mapCanvas(400); buildUI(); root.querySelector('.ae-load')?.remove(); loading = false; last = performance.now(); raf = requestAnimationFrame(frame);
}
function buildUI() {
  const u = document.createElement('div'); u.className = 'ae-ui'; root.append(u);
  u.innerHTML = `<div class="ae-plates"></div>
    <div class="ae-panel ae-frame"><div class="nm"><span class="ae-rank" data-rank></span><span data-name></span><small data-lv></small></div><div class="ae-bar ae-hp"><i></i><b></b></div><div class="ae-bar" data-res><i></i><b></b></div><div class="ae-bar ae-sta" data-sta style="height:9px"><i></i><b style="font-size:9px"></b></div><div class="ae-fx" data-fx></div></div>
    <div class="ae-panel ae-target" style="display:none"><div class="nm" style="font-weight:700"><span data-tn></span> <small data-tl style="color:#b9b2a4"></small></div><div class="ae-bar ae-ehp"><i></i><b></b></div><div class="el" data-te></div></div>
    <div class="ae-panel ae-boss" style="display:none"><b data-bn style="color:#fca5a5"></b><div class="ae-bar ae-ehp"><i></i><b></b></div></div>
    <div class="ae-ph" style="display:none"></div>
    <div class="ae-panel ae-mini"><canvas width="176" height="176"></canvas><div class="rg"></div><div class="sub"></div></div>
    <div class="ae-panel ae-track" style="display:none"></div>
    <div class="ae-chat"><div class="ae-panel ae-log" style="display:none"></div><input maxlength="200" placeholder="Message (Entrée pour envoyer, Échap pour fermer)"></div>
    <div class="ae-bottom"><div class="ae-mab"></div><div class="ae-xp"><i></i></div><div class="ae-panel ae-act"></div></div>
    <div class="ae-joy"><i></i></div><div class="ae-touch"><button data-t="jump">⤴️</button><button data-t="dash">💨</button><button data-t="use">✋</button></div><div class="ae-dead" style="display:none"></div>`;
  ui = { u, plates: u.querySelector('.ae-plates'), act: u.querySelector('.ae-act'), mini: u.querySelector('.ae-mini canvas'), log: u.querySelector('.ae-log'), input: u.querySelector('.ae-chat input'), track: u.querySelector('.ae-track'), ph: u.querySelector('.ae-ph'), dead: u.querySelector('.ae-dead'), plateEls: new Map() };
  ui.input.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { const t = ui.input.value.trim(); if (t) send({ type: 'chat', text: t }); ui.input.value = ''; ui.input.style.display = 'none'; ui.input.blur(); } if (e.key === 'Escape') { ui.input.style.display = 'none'; ui.input.blur(); } };
  // souris : clic gauche = cible, glisser (gauche ou droit) = caméra, molette = zoom
  const cv = R3.canvas;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, moved: 0, b: e.button }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; const k = 0.006 * KB.sens('aethoria'); R3.yaw -= dx * k; R3.pitch = clamp(R3.pitch + dy * k, -0.15, 1.35); } });
  cv.addEventListener('pointerup', e => { if (drag && drag.moved < 6 && drag.b === 0) { const id = R3.pickMob(mouse.x, mouse.y); if (id != null) { send({ type: 'target', id }); } else { const bg = R3.pickBag(mouse.x, mouse.y), nd = R3.pickNode(mouse.x, mouse.y), B = bg && S.bags.find(x => x.id === bg); if (B && Math.hypot(B.x - pred.x, B.z - pred.z) < 6) openBag(B); else if (nd != null && Math.hypot(RU.NODES[nd].x - pred.x, RU.NODES[nd].z - pred.z) < 4.5) startMine(RU.NODES[nd]); else { send({ type: 'target', id: null }); if (dialogNearest()) openTalk(); } } } drag = null; });
  cv.addEventListener('wheel', e => { R3.dist = clamp(R3.dist * (e.deltaY > 0 ? 1.1 : 0.9), 3.5, 26); e.preventDefault(); }, { passive: false });
  // manette tactile
  const jb = u.querySelector('.ae-joy'), knob = jb.querySelector('i');
  const jm = e => { const r = jb.getBoundingClientRect(), t = e.touches?.[0] || e; let x = (t.clientX - r.left - 60) / 50, y = (t.clientY - r.top - 60) / 50; const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } joy = { x, z: y }; knob.style.transform = `translate(${x * 35}px,${y * 35}px)`; e.preventDefault(); };
  jb.addEventListener('touchstart', jm, { passive: false }); jb.addEventListener('touchmove', jm, { passive: false }); jb.addEventListener('touchend', () => { joy = { x: 0, z: 0 }; knob.style.transform = ''; });
  u.querySelector('[data-t=jump]').onclick = () => jumpPress(0, true); u.querySelector('[data-t=dash]').onclick = doDash; u.querySelector('[data-t=use]').onclick = interact;
  renderBar();
}
// ---- barre d'action : 10 cases (compétences, sorts, potions, monture, torche, dash…), glisser-déposer
const skDef = id => ST.classes[S.me.cls].skills.find(s => s.id === id) || ST.spells[id];
const mountDef = () => S.me.mount && ST.mounts.find(x => x.id === S.me.mount);
function tokInfo(t) {
  const m = S.me; if (!t) return { icon: '', name: 'Case vide', tip: 'Glissez ici une compétence depuis le grimoire (touche ' + KB.kn('KeyP') + ')' };
  if (t.startsWith('sk:')) { const id = t.slice(3), sk = skDef(id); if (!sk) return { icon: '❔', name: id };
    const lock = ST.spells[id] && !ST.classes[m.cls].skills.some(k => k.id === id) ? !(id in m.sr) : m.lvl < sk.lv; return { icon: sk.icon, name: sk.name, cd: id, cost: sk.cost || 0, lock, tip: 'sk:' + id }; }
  if (t.startsWith('pot:')) { const C = ST.consumables[t.slice(4)]; return { icon: C?.icon || '🧪', name: C?.name || t, n: m.pots[t.slice(4)] || 0, tip: `t:${C?.name}|${C?.heal ? 'Rend 40 % de la vie' : C?.mana ? 'Rend 40 % de la ressource' : 'Retour à Valoria'}` }; }
  if (t.startsWith('mab:')) { const ab = mountDef()?.abilities?.[+t[4]]; return { icon: ab?.icon || '🐾', name: ab?.name || 'Capacité de monture', cd: ab && 'mab:' + ab.id, lock: !ab, tip: `t:${ab?.name || 'Capacité de monture ' + (+t[4] + 1)}|${ab ? 'Recharge ' + ab.cd + ' s' : 'Montez une monture qui la possède'}` }; }
  return { mount: { icon: '🐎', name: 'Monture', tip: `t:Monture|Monter / descendre (${KB.kn('KeyG')}). Collection : ${KB.kn('KeyN')}` }, torch: { icon: '🔥', name: 'Torche', tip: `t:Torche|Allumer / éteindre (${KB.kn('KeyT')})` },
    dash: { icon: '💨', name: 'Dash', cd: 'dash', tip: `t:Dash — ${ST.dashes[m.dashV]?.name}|${ST.dashes[m.dashV]?.d} m, recharge ${ST.dashes[m.dashV]?.cd} s, 20 d’endurance (${KB.kn('KeyZ')})` },
    dodge: { icon: '🤸', name: 'Esquive', cd: 'dodge', tip: `t:Esquive|Roulade invulnérable (${KB.kn('KeyF')})` }, pets: { icon: '💀', name: 'Invocations', tip: `t:Invocations|Ordres à vos créatures (${KB.kn('KeyO')})` } }[t] || { icon: '❔', name: t };
}
function useTok(t) {
  if (!t) return; if (t.startsWith('sk:')) return skill(t.slice(3)); if (t.startsWith('pot:')) return send({ type: 'pot', k: t.slice(4) }); if (t.startsWith('mab:')) return send({ type: 'mab', i: +t[4] });
  ({ mount: () => send({ type: 'mount' }), torch: () => send({ type: 'torch' }), dash: doDash, dodge: doDodge, pets: () => toggleWin('pets') })[t]?.();
}
const barKey = i => KB.kn(i < 9 ? 'Digit' + (i + 1) : 'Digit0');
function setBar(i, tok, from) { const b = [...S.me.bar]; if (from != null) [b[i], b[from]] = [b[from], b[i]]; else { const j = b.indexOf(tok); if (j >= 0 && tok) b[j] = b[i]; b[i] = tok; } send({ type: 'bar', bar: b }); }
function dragTok(el) { el.draggable = true; el.ondragstart = e => { e.dataTransfer.setData('text/ae', JSON.stringify({ tok: el.dataset.tok, from: el.dataset.i ?? null })); hideTip(); }; }
function renderBar() {
  const m = S?.me; if (!m || !ui.act) return;
  ui.act.innerHTML = m.bar.map((t, i) => { const I = tokInfo(t); return `<button class="ae-sk ${I.lock ? 'lock' : ''} ${t ? '' : 'empty'}" data-i="${i}" data-tok="${t}" data-tip="${I.tip.startsWith('sk:') ? I.tip : 't:' + (I.tip.startsWith('t:') ? I.tip.slice(2) : I.name + '|' + I.tip)}"><kbd>${barKey(i)}</kbd>${I.icon}${I.n != null ? `<em>${I.n}</em>` : ''}<span class="cd" style="display:none"></span></button>`; }).join('');
  ui.act.querySelectorAll('[data-i]').forEach(b => { const i = +b.dataset.i; b.onclick = () => useTok(m.bar[i]); b.oncontextmenu = e => { e.preventDefault(); setBar(i, ''); };
    dragTok(b); b.ondragover = e => { e.preventDefault(); b.classList.add('over'); }; b.ondragleave = () => b.classList.remove('over');
    b.ondrop = e => { e.preventDefault(); b.classList.remove('over'); try { const d = JSON.parse(e.dataTransfer.getData('text/ae')); setBar(i, d.tok, d.from != null ? +d.from : null); } catch { } }; });
  ui.act._k = JSON.stringify([m.bar, m.lvl, m.known, m.mount]);
  const Mt = mountDef(), mb = ui.u.querySelector('.ae-mab'); mb.innerHTML = Mt ? Mt.abilities.map((ab, i) => `<button class="ae-sk small" data-mab="${i}" data-tip="t:${ab.name}|Capacité de ${Mt.name} · recharge ${ab.cd} s"><kbd>${KB.kn(['KeyR', 'KeyY', 'KeyU'][i])}</kbd>${ab.icon}<span class="cd" style="display:none"></span></button>`).join('') : '';
  mb.querySelectorAll('[data-mab]').forEach(b => b.onclick = () => send({ type: 'mab', i: +b.dataset.mab }));
  tips(ui.act); tips(mb);
}
function tips(el) {
  if (matchMedia('(pointer:coarse)').matches) return; // pas d'info-bulle au doigt : elle resterait collée
  el.querySelectorAll('[data-tip]').forEach(b => { b.onmouseenter = () => { const t = b.dataset.tip; let h = '';
    if (t.startsWith('sk:')) { const sk = skDef(t.slice(3)); if (!sk) return; h = `<b>${sk.icon} ${sk.name}</b>Niveau ${sk.lv} · recharge ${sk.cd} s · coût ${sk.cost}<br>${{ dmg: 'Attaque la cible', proj: 'Projectile sur la cible', aoe: 'Zone autour de vous', point: 'Zone visée (souris ou cible)', heal: 'Soin', shield: 'Bouclier', buff: 'Renforcement', dash: 'Déplacement rapide' }[sk.kind || 'dmg']}${sk.rad ? ` (rayon ${sk.rad} m)` : ''} · élément ${sk.el} · puissance ×${sk.pw}${sk.stun ? ' · étourdit' : ''}${sk.slow ? ' · ralentit' : ''}${sk.dot ? ' · poison' : ''}${sk.drain ? ' · vol de vie' : ''}`; }
    else if (t.startsWith('it:')) h = itemTip(findItem(t.slice(3)));
    else { const [a, b2] = t.slice(2).split('|'); h = `<b>${a}</b>${b2 || ''}`; }
    showTip(h, b); }; b.onmouseleave = hideTip; });
}
let tipEl = null;
function showTip(h, el) { hideTip(); tipEl = document.createElement('div'); tipEl.className = 'ae-panel ae-tip'; tipEl.innerHTML = h; document.body.append(tipEl); const r = el.getBoundingClientRect(); tipEl.style.left = Math.min(innerWidth - 290, r.left) + 'px'; tipEl.style.top = Math.max(8, r.top - tipEl.offsetHeight - 8) + 'px'; }
function hideTip() { tipEl?.remove(); tipEl = null; }
const findItem = uid => S.me.inv.find(i => i.uid === uid) || Object.values(S.me.equip).find(i => i?.uid === uid);
function itemTip(it) { if (!it) return ''; return `<b style="color:${RC(it.rarity)}">${esc(it.name)}${it.plus ? ' +' + it.plus : ''}</b><span style="color:${RC(it.rarity)}">${RN(it.rarity)}</span> · ${ST.slots[it.slot]} · niveau ${it.lv}<br>${Object.entries(it.stats).map(([k, v]) => `${statN(k)} +${v}`).join('<br>')}${it.dur != null ? `<br><span style="color:${it.dur ? '#b9b2a4' : '#f87171'}">Durabilité ${it.dur} %${it.dur ? '' : ' — cassé, sans effet'}</span>` : ''}${it.set ? `<br><span style="color:#67e8f9">${esc(ST.setNames[it.set] || it.set)} (3 pièces : armure +10 %, 6 : puissance +12 %)</span>` : ''}${it.el ? `<br><span style="color:${elColor(it.el)}">Élément : ${it.el}</span>` : ''}<br><small>Vente : ${it.price} or</small>`; }

// ------------------------------------------------------------ actions
function skill(id) {
  const sk = skDef(id); if (!sk) return;
  const a = { type: 'skill', id };
  if (['point', 'wall', 'zone', 'prison', 'leap'].includes(sk.kind) && !S.target) { const g = R3.groundAt(mouse.x || R3.w / 2, mouse.y || R3.h / 2); if (g) { a.x = +g.x.toFixed(2); a.z = +g.z.toFixed(2); } else { a.x = pred.x; a.z = pred.z; } }
  if (!S.target && ['dmg', 'proj', undefined].includes(sk.kind)) autoTarget();
  send(a);
}
function autoTarget() { const list = S.mobs.filter(m => Math.hypot(m.x - pred.x, m.z - pred.z) < 30).sort((a, b) => Math.hypot(a.x - pred.x, a.z - pred.z) - Math.hypot(b.x - pred.x, b.z - pred.z)); if (list[0]) send({ type: 'target', id: list[0].id }); }
function cycleTarget() { const list = S.mobs.filter(m => Math.hypot(m.x - pred.x, m.z - pred.z) < 35).sort((a, b) => Math.hypot(a.x - pred.x, a.z - pred.z) - Math.hypot(b.x - pred.x, b.z - pred.z)); if (!list.length) return; const i = list.findIndex(m => m.id === S.target?.id); send({ type: 'target', id: list[(i + 1) % list.length].id }); }
function moveDir() { let fx = 0, fz = 0; if (held.has('KeyW')) fz -= 1; if (held.has('KeyS')) fz += 1; if (held.has('KeyA')) fx -= 1; if (held.has('KeyD')) fx += 1; fx += joy.x; fz += joy.z;
  const L = Math.hypot(fx, fz); if (L < 0.15) return [0, 0]; const y = R3.yaw, c = Math.cos(y), s = Math.sin(y); const k = Math.min(1, L) / L; return [(fx * c + fz * s) * k, (-fx * s + fz * c) * k]; }
function doDodge() { const [x, z] = moveDir(); send({ type: 'dodge', x, z }); }
function doJump() { jumpPress(0, true); }
function doDash() { const [x, z] = moveDir(); send({ type: 'dash', x: +x.toFixed(3), z: +z.toFixed(3) }); }
// saut : au sol, Espace maintenu = saut chargé (relâcher) ; en l'air = double saut immédiat ; monture volante = décollage
function jumpPress(c, now) {
  const m = S.me, Mt = mountDef(), K = ST.classes[m.cls]; if (m.dead) return;
  if (Mt?.fly) { if (!m.fly) send({ type: 'jump' }); return; }
  if (pred.jy <= 0 && !Mt && !now) { jumpAt = performance.now(); return; }
  const max = Mt ? 1 : K.move?.jumps || 2;
  if (pred.jy <= 0) { pred.vy = Mt ? 9 : 8 + 4 * c; pred.jy = 0.01; pred.jumps = 1; } else if (pred.jumps < max) { pred.vy = 7.5; pred.jumps++; } else return;
  pred.jumpT = performance.now(); send({ type: 'jump', c: +c.toFixed(2) }); sfx.play('jump', 0.25);
}
function releaseJump() { if (!jumpAt) return; const c = clamp((performance.now() - jumpAt - 120) / 600, 0, 1); jumpAt = 0; jumpPress(c, true); }
const nearBag = () => (S.bags || []).find(b => Math.hypot(b.x - pred.x, b.z - pred.z) < 5);
const nearNode = (r = 4.2) => { let b = null, bd = r; const inD = W.inDungeon(pred.x); for (const n of RU.NODES) { if (W.inDungeon(n.x) !== inD || Math.abs(n.x - pred.x) > r || Math.abs(n.z - pred.z) > r) continue; if ((S.nodes || []).some(x => x[0] === n.id && x[2])) continue; const d = Math.hypot(n.x - pred.x, n.z - pred.z); if (d < bd) { bd = d; b = n; } } return b; };
function startMine(n) { if (!n) return; if (S.me.mount) return floater(pred.x, pred.z, 'Descendez de votre monture', '#fca5a5'); mining = n.id; mineAt = 0; }
function openBag(b) { curBag = b.id; win = 'butin'; renderWin(); }
function dialogNearest() { if (!pred || W.inDungeon(pred.x)) return null; let b = null, bd = 9; for (const [id, n] of Object.entries(ST.npcs)) { const d = Math.hypot(n.x - pred.x, n.z - pred.z); if (d < bd) { bd = d; b = id; } } return b; }
function openTalk() { const n = dialogNearest(); if (n) { send({ type: 'talk', npc: n }); return true; } return false; }
function interact() {
  if (openTalk()) return;
  const b = nearBag(); if (b) return openBag(b);
  const n = nearNode(); if (n) return startMine(n);
  const Dg = W.dungeonAt(pred.x, pred.z); if (Dg) { if (Math.hypot(pred.x - Dg.exit.x, pred.z - Dg.exit.z) < 8) send({ type: 'leave' }); return; }
  const pl = W.PLACES.find(p => p.kind === 'donjon' && Math.hypot(p.x - pred.x, p.z - pred.z) < 14); if (pl) send({ type: 'enter' });
}
function onKey(e) {
  if (!S || S.screen !== 'world' || !R3 || document.activeElement === ui.input || e.target?.tagName === 'INPUT') return;
  const c = e.code; if (c === 'Tab') e.preventDefault();
  if (e.repeat) { if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(c)) e.preventDefault(); return; }
  held.add(c);
  if (/^Digit[0-9]$/.test(c)) useTok(S.me.bar[(+c[5] + 9) % 10]);
  else if (c === 'Space') { e.preventDefault(); jumpPress(0, false); }
  else if (c === 'KeyZ') doDash(); else if (c === 'KeyT') send({ type: 'torch' }); else if (c === 'KeyR' || c === 'KeyY' || c === 'KeyU') send({ type: 'mab', i: { KeyR: 0, KeyY: 1, KeyU: 2 }[c] });
  else if (c === 'KeyN') toggleWin('montures'); else if (c === 'KeyP') toggleWin('grimoire'); else if (c === 'KeyO') toggleWin('pets');
  else if (c === 'KeyK') { if (S.me.dev && S.me.test) { send({ type: 'dev', cmd: 'info' }); toggleWin('dev'); } else floater(pred.x, pred.z, 'Menu développeur : monde de test et compte développeur requis', '#fca5a5'); }
  else if (c === 'KeyF') doDodge();
  else if (c === 'KeyH') send({ type: 'pot', k: 'potion_vie' }); else if (c === 'KeyJ') send({ type: 'pot', k: 'potion_mana' }); else if (c === 'KeyB') send({ type: 'pot', k: 'parchemin' });
  else if (c === 'KeyE') interact(); else if (c === 'KeyG') send({ type: 'mount' }); else if (c === 'Tab') cycleTarget();
  else if (c === 'KeyI') toggleWin('sac'); else if (c === 'KeyC') toggleWin('perso'); else if (c === 'KeyL') toggleWin('quetes'); else if (c === 'KeyM') toggleWin('carte');
  else if (c === 'KeyV') send({ type: 'emote', e: 'victoire' });
  else if (c === 'Enter') { ui.input.style.display = 'block'; ui.input.focus(); e.preventDefault(); }
  else if (c === 'Escape') { if (win) closeWin(); else send({ type: 'target', id: null }); }
}
const onKeyUp = e => { held.delete(e.code); if (e.code === 'Space' && S?.screen === 'world' && pred) releaseJump(); }, onBlur = () => { held.clear(); jumpAt = 0; };

// ------------------------------------------------------------ fenêtres
function toggleWin(k) { if (win === k) closeWin(); else { win = k; renderWin(); } }
function closeWin() { win = null; dialog = null; ui.u?.querySelector('.ae-win')?.remove(); hideTip(); }
function renderWin() {
  if (!win || !ui.u) return; let el = ui.u.querySelector('.ae-win'); if (!el) { el = document.createElement('div'); el.className = 'ae-panel ae-win'; ui.u.append(el); }
  const m = S.me, K = ST.classes[m.cls]; let h = '';
  if (win === 'sac') {
    const slot = s => { const it = m.equip[s]; return it ? `<div class="ae-it" style="border-color:${RC(it.rarity)}" data-uneq="${s}" data-tip="it:${it.uid}">${it.slot === 'arme' ? W_ICON[it.weapon] : IT_ICON[s]}<span style="color:${RC(it.rarity)}">${esc(it.name)}${it.plus ? ' +' + it.plus : ''}</span></div>` : `<div class="ae-it" style="opacity:.45">${IT_ICON[s]}<span>${ST.slots[s]}</span></div>`; };
    h = `<h2>Sac et équipement <button data-x>✕</button></h2><div class="ae-two"><div><div class="ae-eq">${Object.keys(ST.slots).map(slot).join('')}</div><p class="ae-desc">🪙 ${m.gold} or · 🧪 ${m.pots.potion_vie || 0} · 🔷 ${m.pots.potion_mana || 0} · 📜 ${m.pots.parchemin || 0} · ⛏️ ${ST.pickaxes[(m.tools.pioche || 1) - 1]?.name}${m.st2.set ? ` · ${esc(ST.setNames.diamant)} ${m.st2.set}/6` : ''}</p><p class="ae-desc">${matList(m.mats) || 'Aucun matériau.'}</p><label class="ae-desc"><input type="checkbox" data-auto ${m.opt.autoMats ? 'checked' : ''}> Ramasser les matériaux automatiquement</label></div>
      <div><div class="ae-grid">${Array.from({ length: ST.bag }, (_, i) => { const it = m.inv[i]; return it ? `<div class="ae-it" style="border-color:${RC(it.rarity)}" data-eq="${it.uid}" data-tip="it:${it.uid}">${it.slot === 'arme' ? W_ICON[it.weapon] : IT_ICON[it.slot]}<small>${it.lv}</small></div>` : '<div class="ae-it" style="opacity:.3"></div>'; }).join('')}</div>
      <p class="ae-desc">Clic : équiper · Clic sur un objet porté : retirer. Vendez chez un marchand (Mirelle à Valoria, Pip à Clairval).</p></div></div>`;
  } else if (win === 'perso') {
    const st = m.st; h = `<h2>${esc(m.name)} <button data-x>✕</button></h2><div class="ae-two"><div class="ae-desc"><span class="ae-rank">${m.rank}</span> ${ST.races[m.race].name} · ${K.name} · niveau ${m.lvl}/${ST.maxLevel}<br><br>${['str', 'agi', 'int', 'vit', 'spi'].map(k => `${STAT_N[k]} : <b>${st[k]}</b>`).join('<br>')}<br><br>Puissance : <b>${st.power}</b> · Soins : <b>${st.heal}</b><br>Défense : <b>${st.def}</b> · Critique : <b>${st.crit} %</b> · Vitesse : <b>${st.speed}</b></div>
      <div><h3 style="margin:0;color:#fde68a">Compétences</h3>${K.skills.map(sk => `<p class="ae-desc" style="opacity:${m.lvl >= sk.lv ? 1 : 0.5}">${sk.icon} <b>${sk.name}</b> — niv. ${sk.lv}, recharge ${sk.cd} s, élément ${sk.el}</p>`).join('')}
      <h3 style="margin:8px 0 0;color:#fde68a">Rangs</h3><p class="ae-desc">${ST.ranks.map(r => `<span style="opacity:${m.lvl >= r.lv ? 1 : 0.45}">${r.id} (${r.lv})</span>`).join(' · ')}</p></div></div>`;
  } else if (win === 'quetes') {
    const act = Object.entries(m.quests.active); h = `<h2>Journal de quêtes <button data-x>✕</button></h2>${act.length ? act.map(([id, n]) => { const q = ST.quests.find(x => x.id === id); return `<div class="ae-panel" style="padding:9px;margin-bottom:7px"><b style="color:#fde68a">${q.name}</b> <small>(niv. ${q.lv})</small><p class="ae-desc">${q.text}</p><p class="ae-desc">Objectif : ${objText(q, n)}</p><small>Récompense : ${q.xp} XP · ${q.gold} or${q.item ? ' · objet ' + RN(q.item) : ''}</small> <button class="ae-btn alt" data-ab="${id}" style="float:right;padding:3px 8px">Abandonner</button></div>`; }).join('') : '<p class="ae-desc">Aucune quête en cours. Parlez aux personnages marqués d’un « ! » doré.</p>'}<p class="ae-desc">Quêtes terminées : ${m.quests.done.length} / ${ST.quests.length}</p>`;
  } else if (win === 'carte') {
    h = `<h2>Carte d’Aethoria <button data-x>✕</button></h2><div class="ae-mapw"><canvas width="640" height="640"></canvas></div><p class="ae-desc" style="text-align:center">Qualité graphique : ${Object.keys({ basse: 1, moyenne: 1, haute: 1 }).map(q => `<button class="ae-btn ${q === quality ? '' : 'alt'}" data-q="${q}">${q}</button>`).join(' ')} (rechargement du monde)</p><p class="ae-desc" style="text-align:center">Caméra — douceur <input type="range" min="0.04" max="0.3" step="0.01" value="${R3.camOpts.smooth}" data-cs> · <label><input type="checkbox" data-csh ${R3.camOpts.shake ? 'checked' : ''}> secousses sur explosions et boss</label> · sensibilité et touches : bouton ⌨️</p>`;
  } else if (win === 'montures') {
    h = `<h2>Montures <button data-x>✕</button></h2><p class="ae-desc">Monture active : <b>${esc(ST.mounts.find(x => x.id === m.active)?.name || '')}</b> · ${KB.kn('KeyG')} monter · Espace : sauter / décoller · ${KB.kn('KeyQ')} : descendre · ${['KeyR', 'KeyY', 'KeyU'].map(k => KB.kn(k)).join('/')} : capacités</p><div class="ae-cols">${ST.mounts.map(Mt => { const own = m.mounts.includes(Mt.id);
      return `<div class="ae-card" style="opacity:${own ? 1 : 0.6}"><div class="ic">${Mt.fly ? '🪽' : '🐎'}</div><div class="bd"><b style="color:${RC(Mt.rarity)}">${esc(Mt.name)}</b> <small>${RN(Mt.rarity)}</small><br>Vitesse ×${Mt.speed} · accélération ${Mt.accel} · endurance ${Mt.stamina} · résistance ${Math.round(Mt.resist * 100)} %${Mt.fly ? ' · <b>vol</b>' : ''}${Mt.magic ? ' · lanceurs de sorts' : ''}<br>${Mt.abilities.map(a => `${a.icon} ${a.name} (${a.cd} s)`).join(' · ')}<br><i>${esc(Mt.obtain || '')}</i>
        ${own ? `<div style="margin-top:5px">${m.active === Mt.id ? '<b>✔ Active</b>' : `<button class="ae-btn" data-setm="${Mt.id}">Choisir</button>`}${Mt.looks ? ' ' + Mt.looks.map((c, i) => `<button class="ae-sw ${m.mountLook === i && m.active === Mt.id ? 'on' : ''}" data-look="${i}" style="background:${c};width:20px;height:20px"></button>`).join('') : ''}</div>` : '<div>🔒 Non obtenue</div>'}</div></div>`; }).join('')}</div>`;
  } else if (win === 'grimoire') {
    const K2 = ST.classes[m.cls], own = Object.values(ST.spells).filter(sp => K2.schools.includes(sp.school));
    const card = (sk, tok, ok) => `<div class="ae-card" ${ok ? `data-tok="${tok}" title="Glisser sur la barre"` : ''} style="opacity:${ok ? 1 : 0.5};cursor:${ok ? 'grab' : 'default'}"><div class="ic">${sk.icon}</div><div class="bd"><b>${esc(sk.name)}</b>${m.sr[sk.id] ? ` · rang ${m.sr[sk.id]}` : ''}<br>${sk.desc ? esc(sk.desc) + '<br>' : ''}Niv. ${sk.lv} · recharge ${sk.cd} s · coût ${sk.cost || 0}${sk.r ? ' · portée ' + sk.r + ' m' : ''}${sk.rad ? ' · zone ' + sk.rad + ' m' : ''}${ok ? '' : '<br>🔒 ' + (sk.school ? 'Grimoire à acheter chez un marchand' : 'Niveau ' + sk.lv)}</div></div>`;
    h = `<h2>Grimoire et barre d’action <button data-x>✕</button></h2><p class="ae-desc">Glissez une carte sur une case de la barre. Clic droit sur une case : la vider. Glisser une case sur une autre : les échanger.</p>
      <h3 style="color:#fde68a;margin:6px 0">Compétences de ${esc(K2.name)}</h3><div class="ae-cols">${K2.skills.map(sk => card(sk, 'sk:' + sk.id, m.lvl >= sk.lv)).join('')}</div>
      ${own.length ? `<h3 style="color:#fde68a;margin:6px 0">Magie (${K2.schools.map(k => ST.schools[k]).join(', ')})</h3><div class="ae-cols">${own.map(sp => card(sp, 'sk:' + sp.id, sp.id in m.sr)).join('')}</div>` : ''}
      <h3 style="color:#fde68a;margin:6px 0">Actions</h3><div class="ae-cols">${['mount', 'torch', 'dash', 'dodge', 'pets', 'mab:0', 'mab:1', 'mab:2', 'pot:potion_vie', 'pot:potion_mana', 'pot:parchemin'].map(t => { const I = tokInfo(t); return `<div class="ae-card" data-tok="${t}" style="cursor:grab"><div class="ic">${I.icon}</div><div class="bd"><b>${esc(I.name)}</b></div></div>`; }).join('')}</div>
      <h3 style="color:#fde68a;margin:6px 0">Techniques de dash</h3>${Object.entries(ST.dashes).map(([id, V]) => `<button class="ae-btn ${m.dashV === id ? '' : 'alt'}" data-dv="${id}" ${m.dashes.includes(id) ? '' : 'disabled'} style="margin:3px">${m.dashes.includes(id) ? '' : '🔒 '}${V.name} — ${V.d} m / ${V.cd} s</button>`).join('')}`;
  } else if (win === 'pets') {
    const mine = (S.pets || []).filter(q => q.o === S.pid);
    h = `<h2>Invocations (${mine.length}) <button data-x>✕</button></h2>${mine.map(q => `<div class="ae-card"><div class="ic">${ST.pets[q.k]?.undead ? '💀' : '✨'}</div><div class="bd"><b>${esc(ST.pets[q.k]?.name || q.k)}</b> · vie ${q.hp} %${q.r ? ' · ' + q.r + ' s' : ''} · ordre : ${{ attack: 'attaquer', follow: 'suivre', stay: 'rester' }[q.or] || 'suivre'}</div></div>`).join('') || '<p class="ae-desc">Aucune créature invoquée.</p>'}
      <div>${[['attack', '⚔️ Attaquer ma cible'], ['follow', '🚶 Me suivre'], ['stay', '✋ Rester ici'], ['dismiss', '✖ Renvoyer']].map(([o, l]) => `<button class="ae-btn alt" data-po="${o}" style="margin:3px">${l}</button>`).join('')}</div>`;
  } else if (win === 'butin') {
    const b = (S.bags || []).find(x => x.id === curBag); if (!b) { closeWin(); return; }
    h = `<h2>Butin <small style="font-size:12px;color:#b9b2a4">disparaît dans ${b.r} s</small><button data-x>✕</button></h2><div class="ae-grid">${b.items.map(it => `<div class="ae-it" style="border-color:${RC(it.rarity)}" data-take="${it.uid}" data-tipj="1">${it.slot === 'arme' ? W_ICON[it.weapon] : IT_ICON[it.slot]}<small>${it.lv}</small></div>`).join('')}</div>
      <p class="ae-desc">${b.items.map(it => `<span style="color:${RC(it.rarity)}">[${esc(it.name)}]</span>`).join(' ')}<br>${matList(b.mats)}</p><button class="ae-btn" data-takeall>Tout prendre</button> <span class="ae-desc">Clic sur un objet : le prendre seul</span>`;
  } else if (win === 'dev') {
    const mobs = Object.entries(ST.mobs).sort((a, b) => a[1].lv - b[1].lv), I = devInfo;
    const B = (cmd, label, extra = '') => `<button class="ae-btn alt" data-dev="${cmd}" ${extra}>${label}</button>`;
    h = `<h2>Menu développeur — monde de test <button data-x>✕</button></h2><div class="ae-dev ae-desc">Chaque commande est vérifiée et journalisée par le serveur. Rien n’est sauvegardé dans ce monde.
      <h3>A. Personnage</h3>Niveau <input data-v="lv" type="number" value="${m.lvl}" min="1" max="${ST.maxLevel}">${B('level', 'Appliquer')} XP <input data-v="xp" type="number" value="10000">${B('xp', 'Donner')} Classe <select data-v="cls">${Object.entries(ST.classes).map(([k, c]) => `<option value="${k}" ${k === m.cls ? 'selected' : ''}>${c.name}</option>`).join('')}</select>${B('class', 'Changer')}${B('skills', 'Tous les pouvoirs rang 5')}
      <h3>B. Équipement</h3>Rareté <select data-v="r">${ST.rarities.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}</select>${B('gear', 'Équipement complet')}${B('legend', 'Légendaires + diamant')} Amélioration <input data-v="plus" type="number" value="5" min="0" max="10">${B('plus', 'Appliquer')}
      <h3>C. Monstres</h3><select data-v="mob">${mobs.map(([k, d]) => `<option value="${k}">${d.name} (${d.lv})${d.boss ? ' — boss' : ''}</option>`).join('')}</select> nombre <input data-v="n" type="number" value="1" min="1" max="20"> niveau <input data-v="mlv" type="number" value="${m.lvl}">${B('spawn', 'Faire apparaître')}${B('clear', 'Supprimer les monstres de test')}
      <h3>D. Montures</h3>${B('mounts', 'Tout débloquer')} ${ST.mounts.map(Mt => `<button class="ae-btn alt" data-ride="${Mt.id}">${esc(Mt.name)}</button>`).join('')}
      <h3>E. Ressources</h3>Or <input data-v="gold" type="number" value="10000">${B('gold', 'Donner')}${B('ores', 'Minerais et matériaux ×50')}${B('nodes', 'Réinitialiser les gisements')}${B('drop', 'Poser un sac de butin')}
      <h3>F. Magie</h3>${B('spells', 'Débloquer les sorts')}${B('mana', 'Mana au maximum')}${B('nocd', 'Recharges et coûts on/off')} Effet <select data-v="el">${ST.elements.map(e => `<option>${e}</option>`).join('')}</select>${B('fx', 'Tester l’effet')}
      <h3>G. Environnement</h3>Heure <input data-v="tod" type="number" value="0.5" step="0.05" min="0" max="1">${B('time', 'Régler')} Météo <select data-v="wk">${Object.keys(ST.weather).map(k => `<option>${k}</option>`).join('')}</select>${B('weather', 'Appliquer')} Téléport x <input data-v="tx" type="number" value="${Math.round(pred.x)}"> z <input data-v="tz" type="number" value="${Math.round(pred.z)}">${B('tp', 'Aller')}
      <h3>H. Multijoueur et performances</h3>${B('info', 'Actualiser')} FPS client : <b>${Math.round(fps)}</b>${I ? ` · zone ${esc(I.zone)} (${I.x}, ${I.z}) · tick serveur ${I.tickMs} ms · vue ${I.viewKb} Ko · monstres ${I.mobs} · invocations ${I.pets} · projectiles ${I.projs} · gisements modifiés ${I.nodes} · sacs ${I.bags} · zones ${I.zones} · météo ${I.weather}<br>Joueurs : ${I.players.map(p => `${esc(p.n)} (niv. ${p.l}${p.d != null ? ', ' + p.d + ' m' : ''})`).join(', ')}` : ''}</div>`;
  } else if (win === 'npc' && dialog) {
    const n = ST.npcs[dialog.npc];
    h = `<h2>${esc(n.name)} <small style="font-size:13px;color:#b9b2a4">${esc(n.title)}</small><button data-x>✕</button></h2>`;
    for (const id of dialog.ready) { const q = ST.quests.find(x => x.id === id); h += `<div class="ae-panel" style="padding:9px;margin-bottom:7px"><b style="color:#86efac">✔ ${q.name}</b><p class="ae-desc">Vous avez accompli ma demande !</p><button class="ae-btn" data-ti="${id}">Rendre la quête (+${q.xp} XP, +${q.gold} or)</button></div>`; }
    for (const id of dialog.offer) { const q = ST.quests.find(x => x.id === id); h += `<div class="ae-panel" style="padding:9px;margin-bottom:7px"><b style="color:#fde68a">! ${q.name}</b> <small>(niv. ${q.lv})</small><p class="ae-desc">« ${q.text} »</p><button class="ae-btn" data-acc="${id}">Accepter</button></div>`; }
    if (dialog.catalog) h += shopHTML(m);
    if (dialog.shop) h += `${dialog.catalog ? '' : '<h3 style="color:#fde68a">Boutique</h3>'}${(dialog.catalog ? [] : dialog.shop).map(k => { const C = ST.consumables[k]; return `<button class="ae-btn alt" data-buy="${k}" style="margin:3px">${C.icon} ${C.name} — ${C.price} or</button><button class="ae-btn alt" data-buy5="${k}" style="margin:3px">×5</button>`; }).join('')}
      <h3 style="color:#fde68a">Vendre</h3><div class="ae-grid">${m.inv.map(it => `<div class="ae-it" style="border-color:${RC(it.rarity)}" data-sell="${it.uid}" data-tip="it:${it.uid}">${it.slot === 'arme' ? W_ICON[it.weapon] : IT_ICON[it.slot]}<small>${it.price}</small></div>`).join('') || '<p class="ae-desc">Sac vide.</p>'}</div>`;
    if (dialog.mounts) h += `<h3 style="color:#fde68a">Écuries</h3>${dialog.mounts.map(id => { const Mt = ST.mounts.find(x => x.id === id), own = m.mounts.includes(id); return `<button class="ae-btn ${own ? 'alt' : ''}" data-buy="${id}" ${own ? 'disabled' : ''} style="margin:3px">${own ? '✔ ' : ''}${Mt.name} — niv. ${Mt.lv}, ${Mt.price} or, vitesse ×${Mt.speed}</button>`; }).join('')}`;
    if (dialog.forge) h += forgeHTML(m);
    if (!dialog.ready.length && !dialog.offer.length && !dialog.shop && !dialog.mounts && !dialog.forge) h += '<p class="ae-desc">« Que la lumière d’Aethoria vous guide, voyageur. »</p>';
  }
  el.innerHTML = h;
  el.querySelector('[data-x]')?.addEventListener('click', closeWin);
  el.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => send({ type: 'equip', uid: b.dataset.eq }));
  el.querySelectorAll('[data-uneq]').forEach(b => b.onclick = () => send({ type: 'unequip', slot: b.dataset.uneq }));
  el.querySelectorAll('[data-ab]').forEach(b => b.onclick = () => send({ type: 'abandon', id: b.dataset.ab }));
  el.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => send({ type: 'accept', id: b.dataset.acc }));
  el.querySelectorAll('[data-ti]').forEach(b => b.onclick = () => send({ type: 'turnin', id: b.dataset.ti }));
  el.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => send({ type: 'buy', npc: dialog.npc, k: b.dataset.buy }));
  el.querySelectorAll('[data-buy5]').forEach(b => b.onclick = () => send({ type: 'buy', npc: dialog.npc, k: b.dataset.buy5, n: 5 }));
  el.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => { send({ type: 'sell', npc: dialog.npc, uid: b.dataset.sell }); hideTip(); });
  el.querySelectorAll('[data-up]').forEach(b => b.onclick = () => send({ type: 'upgrade', npc: dialog.npc, slot: b.dataset.up }));
  el.querySelector('[data-auto]')?.addEventListener('change', e => send({ type: 'opt', autoMats: e.target.checked }));
  el.querySelector('[data-cs]')?.addEventListener('input', e => { R3.camOpts.smooth = +e.target.value; CAM.saveCamOpts(R3.camOpts); });
  el.querySelector('[data-csh]')?.addEventListener('change', e => { R3.camOpts.shake = e.target.checked; CAM.saveCamOpts(R3.camOpts); });
  el.querySelectorAll('[data-setm]').forEach(b => b.onclick = () => send({ type: 'setmount', id: b.dataset.setm, look: m.mountLook }));
  el.querySelectorAll('[data-look]').forEach(b => b.onclick = () => send({ type: 'setmount', id: 'cheval', look: +b.dataset.look }));
  el.querySelectorAll('.ae-card[data-tok]').forEach(dragTok);
  el.querySelectorAll('[data-dv]').forEach(b => b.onclick = () => send({ type: 'dashv', id: b.dataset.dv }));
  el.querySelectorAll('[data-po]').forEach(b => b.onclick = () => send({ type: 'pet', o: b.dataset.po }));
  el.querySelector('[data-takeall]')?.addEventListener('click', () => send({ type: 'loot', id: curBag }));
  el.querySelectorAll('[data-take]').forEach(b => b.onclick = () => send({ type: 'loot', id: curBag, uid: b.dataset.take }));
  el.querySelectorAll('[data-shtab]').forEach(b => b.onclick = () => { shopTab = b.dataset.shtab; renderWin(); });
  el.querySelectorAll('[data-shop]').forEach(b => b.onclick = () => { b.disabled = true; send({ type: 'shop', npc: dialog.npc, id: b.dataset.shop, n: +b.dataset.n || 1, txn: Math.random().toString(36).slice(2) + Date.now().toString(36) }); });
  el.querySelectorAll('[data-ftab]').forEach(b => b.onclick = () => { forgeTab = b.dataset.ftab; renderWin(); });
  el.querySelectorAll('[data-fop]').forEach(b => b.onclick = () => send({ type: 'forge', npc: dialog.npc, op: b.dataset.fop, slot: b.dataset.slot || undefined, uid: b.dataset.uid || undefined, id: b.dataset.id || undefined, el: el.querySelector('[data-fel]')?.value, stone: el.querySelector('[data-stone]')?.checked ? 1 : 0, all: b.dataset.all ? 1 : 0 }));
  el.querySelectorAll('[data-dev]').forEach(b => b.onclick = () => { const v = k => el.querySelector(`[data-v="${k}"]`)?.value, c = b.dataset.dev;
    send({ type: 'dev', cmd: c, ...{ level: { n: +v('lv') }, xp: { n: +v('xp') }, class: { cls: v('cls') }, gear: { r: v('r') }, plus: { n: +v('plus') }, spawn: { t: v('mob'), n: +v('n'), lv: +v('mlv') }, gold: { n: +v('gold') }, fx: { el: v('el') }, time: { tod: +v('tod') }, weather: { k: v('wk') }, tp: { x: +v('tx'), z: +v('tz') } }[c] });
    if (c !== 'info') setTimeout(() => send({ type: 'dev', cmd: 'info' }), 300); });
  el.querySelectorAll('[data-ride]').forEach(b => b.onclick = () => send({ type: 'dev', cmd: 'ride', id: b.dataset.ride }));
  el.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { quality = b.dataset.q; try { localStorage.setItem('ae-q', quality); } catch { } stopWorld(); startWorld(); });
  const mc = el.querySelector('.ae-mapw canvas'); if (mc) drawMap(mc, 640, true);
  tips(el);
}
const matName = k => ST.ores[k]?.name || ST.mats[k]?.name || k, matIcon = k => ST.mats[k]?.icon || (ST.ores[k] ? '◆' : '•');
const matList = (mats, have) => Object.entries(mats || {}).filter(([, n]) => n > 0).map(([k, n]) => `<span style="color:${have && (have[k] || 0) < n ? '#f87171' : ST.ores[k]?.color || '#e5e7eb'}">${matIcon(k)} ${esc(matName(k))} ×${n}${have ? ` (${have[k] || 0})` : ''}</span>`).join(' · ');
function shopHTML(m) {
  const cats = [...new Set(dialog.catalog.map(e => e.cat))]; if (!cats.includes(shopTab)) shopTab = cats[0];
  return `<h3 style="color:#fde68a">Boutique — 🪙 ${m.gold} or</h3><div class="ae-tabs">${cats.map(c => `<button class="ae-btn alt ${c === shopTab ? 'on' : ''}" data-shtab="${c}">${c}</button>`).join('')}</div><div class="ae-cols">${dialog.catalog.filter(e => e.cat === shopTab).map(e => {
    const icon = e.icon || (e.weapon ? W_ICON[e.weapon] : IT_ICON[e.slot]) || '📦', can = e.ok && m.gold >= e.price;
    return `<div class="ae-card"><div class="ic" ${e.color ? `style="color:${e.color}"` : ''}>${icon}</div><div class="bd"><b ${e.rarity ? `style="color:${RC(e.rarity)}"` : ''}>${esc(e.name)}</b><br>${esc(e.desc || '')}${e.mods ? '<br>' + Object.entries(e.mods).map(([k, v]) => `${statN(k)} +${v}`).join(' · ') : ''}<br>Niveau ${e.lv} · <b>${e.price} or</b>${e.ok ? '' : ` · <span style="color:#f87171">${esc(e.why)}</span>`}<br>
      <button class="ae-btn ${can ? '' : 'alt'}" data-shop="${e.id}" ${can ? '' : 'disabled'}>Acheter</button>${e.cat === 'Consommables' ? ` <button class="ae-btn alt" data-shop="${e.id}" data-n="5" ${e.ok && m.gold >= e.price * 5 ? '' : 'disabled'}>×5</button>` : ''}</div></div>`; }).join('')}</div>`;
}
function forgeHTML(m) {
  const eq = Object.entries(m.equip).filter(([, it]) => it), name = it => `${it.slot === 'arme' ? W_ICON[it.weapon] : IT_ICON[it.slot]} <span style="color:${RC(it.rarity)}">${esc(it.name)}${it.plus ? ' +' + it.plus : ''}</span>`;
  const tabs = [['up', 'Améliorer'], ['craft', 'Fabriquer'], ['ench', 'Enchanter'], ['repair', 'Réparer'], ['recycle', 'Recycler']];
  let h = `<h3 style="color:#fde68a">Forge — 🪙 ${m.gold} or</h3><div class="ae-tabs">${tabs.map(([k, l]) => `<button class="ae-btn alt ${k === forgeTab ? 'on' : ''}" data-ftab="${k}">${l}</button>`).join('')}</div>`;
  if (forgeTab === 'up') h += `<p class="ae-desc">+8 % de statistiques par niveau (max +${RU.MAX_PLUS}). Un échec garde l’objet, les matériaux sont perdus. <label><input type="checkbox" data-stone> Utiliser une pierre d’amélioration (+15 % de chances, ${m.mats.pierre_amel || 0} en stock)</label></p>`
    + eq.map(([sl, it]) => { if (it.plus >= RU.MAX_PLUS) return `<div class="ae-card"><div class="bd">${name(it)} — maximum atteint</div></div>`; const c = RU.upgradeCost(it), nx = RU.upgradedStats(it.stats), ok = RU.hasMats(m.mats, c.mats) && m.gold >= c.gold;
      return `<div class="ae-card"><div class="bd">${name(it)} → +${it.plus + 1} · réussite ${Math.round(RU.upgradeChance(it, false) * 100)} %<br>Aperçu : ${Object.entries(it.stats).map(([k, v]) => `${statN(k)} ${v} → <b>${nx[k]}</b>`).join(' · ')}<br>Coût : ${matList(c.mats, m.mats)} · ${c.gold} or</div><button class="ae-btn ${ok ? '' : 'alt'}" data-fop="up" data-slot="${sl}">Améliorer</button></div>`; }).join('');
  if (forgeTab === 'craft') { const next = ST.pickaxes[m.tools.pioche || 1];
    h += (next ? `<div class="ae-card"><div class="ic">⛏️</div><div class="bd"><b>${esc(next.name)}</b> — puissance ${next.power}, mine les minerais de rang ${next.tier}<br>${matList(next.mats, m.mats)} · ${next.gold} or</div><button class="ae-btn" data-fop="craft" data-id="pick:${next.tier}">Forger</button></div>` : '<p class="ae-desc">Pioche maximale.</p>')
      + `<div class="ae-cols">${ST.recipes.filter(rc => rc.slot !== 'bouclier' || ST.classes[m.cls].shield).map(rc => `<div class="ae-card"><div class="ic">${IT_ICON[rc.slot]}</div><div class="bd"><b style="color:${RC(rc.rarity)}">${esc(ST.setNames[rc.set])} — ${ST.slots[rc.slot]}</b><br>Niveau ${rc.lv} · ${matList(rc.mats, m.mats)} · ${rc.gold} or<br><button class="ae-btn ${m.lvl >= rc.lv ? '' : 'alt'}" data-fop="craft" data-id="${rc.id}">Fabriquer</button></div></div>`).join('')}</div>`; }
  if (forgeTab === 'ench') h += `<p class="ae-desc">Arme : un élément et +10 % de dégâts de cet élément. Armure : bonus de vitalité. Demande du minerai magique.</p>Élément : <select data-fel>${ST.elements.filter(e => e !== 'physique').map(e => `<option>${e}</option>`).join('')}</select>`
    + eq.map(([sl, it]) => { const c = RU.enchantCost(it); return `<div class="ae-card"><div class="bd">${name(it)}${it.ench ? ` · enchanté (${it.ench})` : ''}<br>${matList(c.mats, m.mats)} · ${c.gold} or</div><button class="ae-btn alt" data-fop="ench" data-slot="${sl}">Enchanter</button></div>`; }).join('');
  if (forgeTab === 'repair') { const worn = eq.filter(([, it]) => (it.dur ?? 100) < 100), tot = worn.reduce((a, [, it]) => a + RU.repairCost(it).gold, 0);
    h += worn.map(([sl, it]) => `<div class="ae-card"><div class="bd">${name(it)} · durabilité ${it.dur} %<br>${RU.repairCost(it).gold} or ${matList(RU.repairCost(it).mats, m.mats)}</div><button class="ae-btn alt" data-fop="repair" data-slot="${sl}">Réparer</button></div>`).join('') || '<p class="ae-desc">Tout votre équipement est en bon état. (Chaque mort retire 10 % de durabilité.)</p>';
    if (worn.length > 1) h += `<button class="ae-btn" data-fop="repair" data-all="1">Tout réparer (${tot} or)</button>`; }
  if (forgeTab === 'recycle') h += `<p class="ae-desc">Détruit l’objet et rend des matériaux selon sa rareté.</p>` + (m.inv.map(it => `<div class="ae-card"><div class="bd">${name(it)} · niv. ${it.lv}<br>Rend : ${matList(RU.recycleYield(it, Math.max(0, ST.rarities.findIndex(r => r.id === it.rarity))))}</div><button class="ae-btn alt" data-fop="recycle" data-uid="${it.uid}">Recycler</button></div>`).join('') || '<p class="ae-desc">Sac vide.</p>');
  return h;
}
function objText(q, n) { const o = q.obj, N = o.n || 1, mob = o.mob && ST.mobs[o.mob]?.name; return { kill: `Vaincre ${mob} (${n}/${N})`, collect: `${o.item} (${n}/${N}) sur : ${mob}`, talk: `Parler à ${ST.npcs[o.npc]?.name}`, explore: `Explorer : ${W.PLACES.find(p => p.id === o.place)?.name}`, boss: `Vaincre ${mob}`, dungeon: `Terminer le donjon ${W.DUNGEONS[o.dungeon]?.name}` }[o.type] + (n >= N ? ' — <b style="color:#86efac">terminé, retournez voir ' + ST.npcs[q.giver].name + '</b>' : ''); }

// ------------------------------------------------------------ carte
function drawMap(c, px, big) {
  const g = c.getContext('2d'), k = px / W.SIZE, me = pred || S.me; g.clearRect(0, 0, px, px);
  if (big || W.inDungeon(me.x)) { if (W.inDungeon(me.x)) { g.fillStyle = '#111'; g.fillRect(0, 0, px, px); const Dg = W.dungeonAt(me.x, me.z); if (Dg) { const o = Dg.origin, sc = px / 380; g.fillStyle = '#57534e'; for (const r of Dg.rooms) g.fillRect((r.x - r.w / 2 - o[0] + 20) * sc, (r.z - r.d / 2 - o[1] + 150) * sc, r.w * sc, r.d * sc); g.strokeStyle = '#57534e'; g.lineWidth = 7 * sc; for (const h of Dg.halls) { g.beginPath(); g.moveTo((h.ax - o[0] + 20) * sc, (h.az - o[1] + 150) * sc); g.lineTo((h.bx - o[0] + 20) * sc, (h.bz - o[1] + 150) * sc); g.stroke(); } g.fillStyle = '#fde68a'; g.beginPath(); g.arc((me.x - o[0] + 20) * sc, (me.z - o[1] + 150) * sc, 4, 0, 6.3); g.fill(); } return; }
    g.drawImage(mapImg, 0, 0, px, px);
    g.font = `600 ${big ? 12 : 9}px system-ui`; g.textAlign = 'center';
    for (const p of W.PLACES) { const x = (p.x + W.HALF) * k, y = (p.z + W.HALF) * k; g.fillStyle = p.kind === 'donjon' ? '#c084fc' : '#fde68a'; g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 3; g.fillText(p.name, x, y - 6); g.shadowBlur = 0; }
    for (const r of W.REGIONS) { const x = (r.c[0] + W.HALF) * k, y = (r.c[1] + W.HALF) * k + 16; g.fillStyle = '#ffffffaa'; g.font = `italic 700 ${big ? 14 : 9}px Georgia`; g.fillText(r.name, x, y); }
    g.fillStyle = '#38bdf8'; g.beginPath(); g.arc((me.x + W.HALF) * k, (me.z + W.HALF) * k, 5, 0, 6.3); g.fill(); return;
  }
  // minimap : centrée sur le joueur, 300 m de large, tournée avec la caméra
  const span = 300, s = px / span; g.save(); g.beginPath(); g.arc(px / 2, px / 2, px / 2, 0, 6.3); g.clip(); g.translate(px / 2, px / 2); g.rotate(R3.yaw); g.translate(-px / 2, -px / 2);
  const mk = mapImg.width / W.SIZE; g.drawImage(mapImg, (me.x - span / 2 + W.HALF) * mk, (me.z - span / 2 + W.HALF) * mk, span * mk, span * mk, 0, 0, px, px);
  const P = (x, z) => [(x - me.x + span / 2) * s, (z - me.z + span / 2) * s];
  for (const m of S.mobs) { const [x, y] = P(m.x, m.z); const def = ST.mobs[m.t]; g.fillStyle = def.boss ? '#ef4444' : m.l > S.me.lvl + 3 ? '#f97316' : '#fca5a5'; g.beginPath(); g.arc(x, y, def.boss ? 4 : 2, 0, 6.3); g.fill(); }
  for (const p of S.players) { const [x, y] = P(p.x, p.z); g.fillStyle = '#60a5fa'; g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill(); }
  for (const [id, n] of Object.entries(ST.npcs)) { const [x, y] = P(n.x, n.z); if (x < 0 || y < 0 || x > px || y > px) continue; g.fillStyle = npcMark(id) ? '#fde047' : '#e5e7eb'; g.font = 'bold 12px system-ui'; g.fillText(npcMark(id) || '•', x, y + 4); }
  g.restore();
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(px / 2, px / 2 - 7); g.lineTo(px / 2 - 5, px / 2 + 5); g.lineTo(px / 2 + 5, px / 2 + 5); g.fill();
  g.fillStyle = '#fde68a'; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; const nx = px / 2 - Math.sin(R3.yaw) * (px / 2 - 9), ny = px / 2 - Math.cos(R3.yaw) * (px / 2 - 9); g.fillText('N', nx, ny + 4);
}
// « ! » quête disponible, « ? » quête à rendre
function npcMark(id) {
  const m = S.me; if (Object.entries(m.quests.active).some(([qid, n]) => { const q = ST.quests.find(x => x.id === qid); return q?.giver === id && n >= (q.obj.n || 1); })) return '?';
  if (ST.quests.some(q => q.giver === id && !m.quests.done.includes(q.id) && !(q.id in m.quests.active) && m.lvl >= q.lv - 3 && (!q.after || m.quests.done.includes(q.after)))) return '!';
  return '';
}

// ------------------------------------------------------------ boucle d'image
function frame(now) {
  raf = requestAnimationFrame(frame); if (!S || S.screen !== 'world' || !R3) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now; const time = now / 1000, m = S.me;
  // prédiction locale avec les mêmes règles que le serveur (marche, accélération de monture, vol, saut, dash).
  // On ne tire vers la position serveur que si l'écart dépasse le retard normal du réseau : plus d'à-coups en marchant.
  fps += (1 / Math.max(dt, 1e-3) - fps) * 0.05;
  pred ||= { x: m.x, z: m.z, f: 0, jy: 0, vy: 0, jumps: 0, alt: m.alt || 0, cur: 0 };
  const Mt = mountDef(), K = ST.classes[m.cls], [dx, dz] = m.dead ? [0, 0] : moveDir(), run = held.has('ShiftLeft'), block = held.has('KeyX'), moving = !!(dx || dz);
  const flying = !!m.fly, up = held.has('Space') ? 1 : held.has('KeyQ') ? -1 : 0, glide = held.has('Space') && pred.jy > 0.3 && !Mt;
  if (jumpAt && now - jumpAt > 720) releaseJump(); // charge maximale : on saute sans attendre le relâchement
  let sp = m.st.speed;
  if (pred.dash) { const D2 = pred.dash, k = Math.min(1, (now - D2.t0) / 1000 / D2.d); [pred.x, pred.z] = W.move(pred.x, pred.z, D2.x0 + D2.dx * k, D2.z0 + D2.dz * k, Mt ? 0.9 : 0.45); if (k >= 1) pred.dash = null; }
  else if (!m.dead && moving) {
    const sprint = run && !block && (Mt ? m.msta > 0 : m.sta > 0);
    if (Mt) { sp *= Mt.speed * (sprint ? 1.3 : 1); pred.cur = Math.max(sp * 0.35, Math.min(sp, (pred.cur || 0) + Mt.accel * dt)); sp = pred.cur; }
    else { if (sprint) sp *= 1.35; if (block) sp *= 0.45; }
    if (m.fx.some(f => f.k === 'slow')) sp *= 0.6;
    const tx = pred.x + dx * sp * dt, tz = pred.z + dz * sp * dt;
    [pred.x, pred.z] = flying ? W.moveAir(pred.x, pred.z, tx, tz, W.groundY(pred.x, pred.z) + pred.alt) : W.move(pred.x, pred.z, tx, tz, Mt ? 0.9 : 0.45); pred.f = Math.atan2(dx, dz);
  } else { pred.cur = 0; if (S.target) { const t = S.mobs.find(x => x.id === S.target.id); if (t) pred.f = Math.atan2(t.x - pred.x, t.z - pred.z); } }
  const err = Math.hypot(m.x - pred.x, m.z - pred.z);
  if (err > 8) { pred.x = m.x; pred.z = m.z; pred.dash = null; }
  else if (!pred.dash) { const k = !moving ? dt * 4 : err > 1.5 + sp * 0.35 ? dt * 3 : 0; pred.x += (m.x - pred.x) * Math.min(1, k); pred.z += (m.z - pred.z) * Math.min(1, k); }
  // vertical : saut et double saut prédits (le serveur reste maître : on se recale s'il diverge), altitude de vol lissée
  if (pred.jy > 0 || pred.vy) { pred.vy -= 22 * dt; if (glide && K.move?.glide && pred.vy < -2.5) pred.vy = -2.5; pred.jy += pred.vy * dt; if (pred.jy <= 0) { pred.jy = 0; pred.vy = 0; pred.jumps = 0; } }
  if (now - (pred.jumpT || 0) > 600 && Math.abs((m.air || 0) - pred.jy) > 2.5) { pred.jy = m.air || 0; pred.vy = m.vy || 0; }
  pred.alt += ((m.alt || 0) - pred.alt) * Math.min(1, dt * 6);
  // minage automatique tant qu'on reste près du gisement
  if (mining != null) { const n = RU.NODES[mining]; if (!n || moving || m.mount || Math.hypot(n.x - pred.x, n.z - pred.z) > 4.6 || (S.nodes || []).some(x => x[0] === mining && x[2])) mining = null;
    else if (now > mineAt) { mineAt = now + (ST.pickaxes[(m.tools.pioche || 1) - 1]?.cd || 0.8) * 1000 + 30; send({ type: 'mine', id: mining }); R3.anim('me', 'atk', 1); } }
  torchSound(!!m.torch);
  const key = `${dx.toFixed(2)},${dz.toFixed(2)},${run ? 1 : 0},${block ? 1 : 0},${flying ? up : 0},${glide ? 1 : 0}`;
  if (key !== sentIn || now - sentAt > 1000) { sentIn = key; sentAt = now; send({ type: 'in', x: +dx.toFixed(3), z: +dz.toFixed(3), run, block, y: flying ? up : 0, glide: glide ? 1 : 0, f: +pred.f.toFixed(2) }); }
  R3.myGear = Object.fromEntries(Object.entries(m.equip).filter(([, it]) => it && it.dur !== 0).map(([k, it]) => [k, { r: it.rarity, w: it.weapon, fx: it.fx }]));
  R3.frame(dt, time, S, { x: pred.x, z: pred.z, f: pred.f, run: run && moving, jy: pred.jy, alt: pred.alt }, ST.npcs);
  hud(time);
}
function hud(time) {
  const m = S.me, u = ui.u; if (!u) return; const K = ST.classes[m.cls];
  const set = (sel, w, txt) => { const b = u.querySelector(sel); b.querySelector('i').style.width = clamp(w, 0, 1) * 100 + '%'; b.querySelector('b').textContent = txt; };
  u.querySelector('[data-rank]').textContent = m.rank; u.querySelector('[data-name]').textContent = m.name; u.querySelector('[data-lv]').textContent = `niv. ${m.lvl}`;
  set('.ae-hp', m.hp / m.maxHp, `${m.hp} / ${m.maxHp}`); const rb = u.querySelector('[data-res]'); rb.className = 'ae-bar ae-' + K.res; set('[data-res]', m.res / m.maxRes, `${RES_N[K.res]} ${m.res} / ${m.maxRes}`);
  { const Mt = mountDef(); set('[data-sta]', Mt ? m.msta / Math.max(1, m.mstaMax) : m.sta / 100, Mt ? `Endurance de ${Mt.name} ${m.msta}` : `Endurance ${m.sta}`); }
  u.querySelector('[data-fx]').innerHTML = m.fx.map(f => `<span>${esc(f.n || f.k)} ${f.r}s</span>`).join('') + (m.mount ? `<span>${m.fly ? '🪽 Vol ' + Math.round(m.alt) + ' m' : '🐎 Monture'}</span>` : '') + (m.block ? '<span>🛡️ Parade</span>' : '') + (m.torch ? '<span>🔥 Torche</span>' : '') + (m.combo ? `<span>👊 Enchaînement ${m.combo}</span>` : '') + (mining != null ? '<span>⛏️ Minage</span>' : '') + (m.test ? '<span style="background:#7c2d12">🧪 Monde de test</span>' : '');
  u.querySelector('.ae-xp i').style.width = (m.need ? m.xp / m.need * 100 : 100) + '%';
  // cible et boss
  const T = S.target, tp = u.querySelector('.ae-target'), bp = u.querySelector('.ae-boss'), def = T && ST.mobs[T.t];
  tp.style.display = T && !def.boss ? '' : 'none'; bp.style.display = T && def.boss ? '' : 'none';
  if (T) { if (def.boss) { u.querySelector('[data-bn]').textContent = `${def.name} · niv. ${T.l}`; set('.ae-boss .ae-bar', T.hp / T.max, `${T.hp} / ${T.max}`); } else { u.querySelector('[data-tn]').textContent = def.name + (def.elite ? ' (élite)' : ''); u.querySelector('[data-tl]').textContent = 'niv. ' + T.l; u.querySelector('[data-tl]').style.color = T.l > m.lvl + 3 ? '#f87171' : T.l < m.lvl - 5 ? '#9ca3af' : '#fde68a'; set('.ae-target .ae-bar', T.hp / T.max, `${T.hp} / ${T.max}`); u.querySelector('[data-te]').textContent = `Élément : ${def.el}${T.fx.length ? ' · ' + T.fx.join(', ') : ''}`; } }
  // barre d'action
  if (ui.act._k !== JSON.stringify([m.bar, m.lvl, m.known, m.mount])) renderBar();
  ui.act.querySelectorAll('[data-i]').forEach(b => { const I = tokInfo(m.bar[+b.dataset.i]), cd = I.cd ? Math.max(m.cds[I.cd] || 0, I.cd.includes(':') || I.cd === 'dash' || I.cd === 'dodge' ? 0 : m.gcd) : 0, el = b.querySelector('.cd');
    el.style.display = cd > 0 ? '' : 'none'; el.textContent = cd >= 1 ? Math.ceil(cd) : ''; b.classList.toggle('nores', !!I.cost && m.res < I.cost); const em = b.querySelector('em'); if (em && I.n != null) em.textContent = I.n; });
  ui.u.querySelectorAll('[data-mab]').forEach(b => { const ab = mountDef()?.abilities?.[+b.dataset.mab], cd = ab ? m.cds['mab:' + ab.id] || 0 : 0, el = b.querySelector('.cd'); el.style.display = cd > 0 ? '' : 'none'; el.textContent = cd >= 1 ? Math.ceil(cd) : ''; });
  // mini-carte, région, heure
  if ((R3.frameId || 0) % 3 === 0) drawMap(ui.mini, 176, false);
  const rg = W.inDungeon(pred.x) ? W.dungeonAt(pred.x, pred.z) : W.regionAt(pred.x, pred.z), h = Math.floor(S.tod * 24), mn = Math.floor((S.tod * 24 - h) * 60);
  u.querySelector('.ae-mini .rg').textContent = rg?.name || ''; u.querySelector('.ae-mini .sub').textContent = `${String(h).padStart(2, '0')}:${String(mn).padStart(2, '0')} · ${Math.round(pred.x)}, ${Math.round(pred.z)}`;
  // suivi des quêtes
  if ((R3.frameId || 0) % 20 === 0) { const act = Object.entries(m.quests.active); ui.track.style.display = act.length ? '' : 'none'; ui.track.innerHTML = act.slice(0, 5).map(([id, n]) => { const q = ST.quests.find(x => x.id === id); return `<b>${q.name}</b><span>${objText(q, n)}</span>`; }).join('');
    const ph = A.placeholders.size; ui.ph.style.display = ph ? '' : 'none'; ui.ph.textContent = `🧩 Modèles 3D provisoires : ${ph}`; ui.ph.title = 'Ces modèles sont des provisoires procéduraux, pas les modèles définitifs (voir public/assets/PRODUCTION.md) :\n' + [...A.placeholders].sort().join('\n'); }
  ui.dead.style.display = m.dead ? '' : 'none'; if (m.dead) ui.dead.textContent = `Vous êtes tombé… retour dans ${m.dead} s`;
  plates(time);
  if (win && win !== 'carte' && (R3.frameId || 0) % 15 === 0 && (S._dirty || win === 'pets' || win === 'butin')) { S._dirty = false; renderWin(); }
}
// noms et barres de vie au-dessus des têtes, et nombres flottants
const floats = [];
function plates(time) {
  const seen = new Set(), put = (key, x, y, z, html, cls = '') => { const p = R3.project(x, y, z); if (!p.vis) return; seen.add(key); let el = ui.plateEls.get(key); if (!el) { el = document.createElement('div'); el.className = 'ae-plate ' + cls; ui.plates.append(el); ui.plateEls.set(key, el); } if (el._h !== html) { el.innerHTML = html; el._h = html; } el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; };
  for (const mb of S.mobs) { const e = R3.entPos('m' + mb.id); if (!e || Math.hypot(e.x - pred.x, e.z - pred.z) > 45) continue; const def = ST.mobs[mb.t]; const col = mb.l > S.me.lvl + 3 ? '#f87171' : mb.l < S.me.lvl - 5 ? '#9ca3af' : '#fde68a';
    put('m' + mb.id, e.x, e.y + e.h + 0.3, e.z, `<span style="color:${col}">${S.target?.id === mb.id ? '▼ ' : ''}${esc(def.name)} <small>${mb.l}</small></span><div class="hb"><i style="width:${mb.hp}%"></i></div>`, def.boss ? 'boss' : ''); }
  for (const p of S.players) { const e = R3.entPos('p' + p.id); if (!e) continue; put('p' + p.id, e.x, e.y + 2.3, e.z, `<span style="color:#93c5fd">${esc(p.n)} <small>${p.l}</small></span><div class="hb"><i style="width:${p.hp}%;background:#22c55e"></i></div>`); }
  if (!W.inDungeon(pred.x)) for (const [id, n] of Object.entries(ST.npcs)) { if (Math.hypot(n.x - pred.x, n.z - pred.z) > 40) continue; const e = R3.entPos('n' + id); if (!e) continue; const mk = npcMark(id); put('n' + id, e.x, e.y + 2.3, e.z, `${mk ? `<span class="q">${mk}</span>` : ''}<span style="color:#86efac">${esc(n.name)}</span><br><small style="color:#d1d5db">&lt;${esc(n.title)}&gt;</small>`); }
  for (const pl of W.PLACES) if (pl.kind === 'donjon' && Math.hypot(pl.x - pred.x, pl.z - pred.z) < 16) put('d' + pl.id, pl.x, W.groundY(pl.x, pl.z) + 4, pl.z, `<span style="color:#d8b4fe">${esc(pl.name)}</span><br><small>${KB.kn('KeyE')} : entrer</small>`);
  const Dg = W.dungeonAt(pred.x, pred.z); if (Dg && Math.hypot(pred.x - Dg.exit.x, pred.z - Dg.exit.z) < 10) put('exit', Dg.exit.x, 5, Dg.exit.z, `<span style="color:#93c5fd">Sortie</span><br><small>${KB.kn('KeyE')} : quitter</small>`);
  for (const n of RU.NODES) { if (Math.abs(n.x - pred.x) > 12 || Math.abs(n.z - pred.z) > 12) continue; const e = R3.entPos('o' + n.id); if (!e) continue; const O = ST.ores[n.ore], hp = e.e.hp ?? 100, d = Math.hypot(n.x - pred.x, n.z - pred.z);
    put('o' + n.id, n.x, e.y + 1.6 * (n.s || 1), n.z, `<span style="color:${O.color}">${esc(O.name)}</span>${hp < 100 ? `<div class="hb"><i style="width:${hp}%;background:#facc15"></i></div>` : ''}${d < 4.3 && mining !== n.id ? `<br><small>${KB.kn('KeyE')} : miner</small>` : ''}`); }
  for (const b of S.bags || []) { const e = R3.entPos('b' + b.id); if (!e || Math.hypot(b.x - pred.x, b.z - pred.z) > 25) continue; put('b' + b.id, b.x, e.y + 1.1, b.z, `<span style="color:#fde68a">💰 Butin</span>${Math.hypot(b.x - pred.x, b.z - pred.z) < 5 ? `<br><small>${KB.kn('KeyE')} : ramasser</small>` : ''}`); }
  for (const q of S.pets || []) { const e = R3.entPos('q' + q.id); if (!e) continue; put('q' + q.id, e.x, e.y + e.h + 0.2, e.z, `<span style="color:${q.o === S.pid ? '#c4b5fd' : '#94a3b8'}">${esc(ST.pets[q.k]?.name || '')}</span><div class="hb"><i style="width:${q.hp}%;background:#a78bfa"></i></div>`); }
  const nn = dialogNearest(); if (nn && !win) put('talk', ST.npcs[nn].x, W.groundY(ST.npcs[nn].x, ST.npcs[nn].z) + 0.4, ST.npcs[nn].z, `<small style="background:#000a;padding:2px 6px;border-radius:6px">${KB.kn('KeyE')} : parler</small>`);
  for (const [k, el] of ui.plateEls) if (!seen.has(k)) { el.remove(); ui.plateEls.delete(k); }
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i], k = (time - f.t0) / 1.1; if (k >= 1) { f.el.remove(); floats.splice(i, 1); continue; } const p = R3.project(f.x, f.y + k * 1.6, f.z); f.el.style.display = p.vis ? '' : 'none'; f.el.style.left = p.x + f.dx + 'px'; f.el.style.top = p.y + 'px'; f.el.style.opacity = 1 - k * k; f.el.style.transform = `translate(-50%,-50%) scale(${f.big ? 1.25 - k * 0.3 : 1})`; }
}
function floater(x, z, txt, color, big, yOff = 2) { if (!ui.plates || floats.length > 60) return; const el = document.createElement('div'); el.className = 'ae-float'; el.style.color = color; el.style.fontSize = (big ? 22 : 15) + 'px'; el.textContent = txt; ui.plates.append(el); floats.push({ el, x, z, y: (W.inDungeon(x) ? 0 : W.groundY(x, z)) + yOff, t0: performance.now() / 1000, dx: (Math.random() - 0.5) * 30, big }); }
function banner(t, sub) { if (!ui.u) return; ui.u.querySelectorAll('.ae-banner').forEach(e => e.remove()); const el = document.createElement('div'); el.className = 'ae-banner'; el.innerHTML = `<h2>${esc(t)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}`; ui.u.append(el); setTimeout(() => el.remove(), 3300); }
function chat(html, cls = '') { log.push({ html, cls }); if (log.length > 120) log.shift(); if (!ui.log) return; ui.log.style.display = ''; ui.log.innerHTML = log.slice(-60).map(l => `<div class="${l.cls}">${l.html}</div>`).join(''); ui.log.scrollTop = 1e6; }
const keyOf = id => id === S.pid ? 'me' : 'p' + id;
const posOf = id => id === S.pid ? pred : S.players.find(p => p.id === id);

// crépitement de torche : bruit filtré, petites salves aléatoires (très bas volume)
function torchSound(on) {
  if (!on) { if (crackle) { crackle.g.gain.value = 0; } return; }
  try {
    if (!crackle) { const ac = new (window.AudioContext || window.webkitAudioContext)(), buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.02 ? 1 : 0.15);
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.7; const g = ac.createGain(); g.gain.value = 0; src.connect(f).connect(g).connect(ac.destination); src.start(); crackle = { ac, g }; }
    crackle.g.gain.value = 0.025 + Math.random() * 0.03;
  } catch { crackle = null; }
}
// ------------------------------------------------------------ module
export default {
  async mount(r, a) {
    api = a; ST = a.static; S = null; log = []; held.clear(); cs = {}; win = null; quality = (() => { try { return localStorage.getItem('ae-q'); } catch { return null; } })() || (matchMedia('(pointer:coarse)').matches ? 'basse' : 'moyenne');
    sh = shell(r, api, { title: 'Aethoria', icon: '🏰' }); root = document.createElement('div'); root.className = 'ae'; sh.main.append(root);
    this._k = onKey; this._ku = onKeyUp; this._b = onBlur; addEventListener('keydown', this._k); addEventListener('keyup', this._ku); addEventListener('blur', this._b);
    A.init(); window.__aeSend = send; window.__aeS = () => ({ S, pred }); // accès pour les tests automatisés
  },
  update(s) {
    const sig = me => JSON.stringify([me.inv.length, me.gold, me.quests, me.equip, me.pots, me.mounts, me.mats, me.tools, me.sr, me.bar, me.active, me.mountLook, me.dashV, me.dashes, me.opt, me.lvl]), was = S?.screen, prevInv = S?.me && sig(S.me); S = s;
    if (s.screen === 'chars') { sh.bar.textContent = 'Personnages'; if (was !== 'chars' || JSON.stringify(s.chars) !== cs._last) { cs._last = JSON.stringify(s.chars); if (cs.sel >= s.chars.length) cs.sel = s.chars.length - 1; charScreen(); } return; }
    sh.bar.textContent = `${s.me.name} · ${s.me.rank} · niveau ${s.me.lvl}`;
    if (was !== 'world' && !loading && !R3) startWorld();
    if (prevInv && prevInv !== sig(s.me)) S._dirty = true;
  },
  event(e) {
    if (!S || S.screen !== 'world' || !R3) { if (e.type === 'nope') alert(e.text); return; }
    const m = S.me;
    switch (e.type) {
      case 'dmg': { if (typeof e.n === 'string') { floater(e.x, e.z, e.n, '#e5e7eb'); break; } const mine = e.by === S.pid || e.to === 'p' && e.id === S.pid || e.heal;
        if (!mine && e.to === 'm' && Math.hypot(e.x - pred.x, e.z - pred.z) > 40) break;
        floater(e.x, e.z, (e.heal ? '+' : '') + e.n + (e.crit ? ' !' : ''), e.heal ? '#4ade80' : e.to === 'p' ? '#f87171' : e.crit ? '#fde047' : '#fff', e.crit, e.to === 'm' ? 2.4 : 2);
        if (e.to === 'm') { R3.anim('m' + e.id, 'hit', 1); R3.burst(e.x, e.z, e.el, e.crit ? 10 : 5, 1.2, 0.5); if (e.crit) sfx.play('hit', 0.35); }
        if (e.to === 'p' && e.id === S.pid) { R3.anim('me', 'hit', 1); sfx.play(e.b ? 'bump' : 'hurt', 0.4); } // pas de secousse sur un coup reçu
        break; }
      case 'cast': { const k = keyOf(e.id), en = R3.anim(k, ['heal', 'shield', 'buff'].includes(e.kind) || ['proj', 'point', 'zone', 'wall', 'cone', 'prison', 'curse', 'summon', 'line'].includes(e.kind) && !ST.classes[e.cls]?.phys ? 'cast' : 'atk', 1);
        sfx.play(e.kind === 'heal' ? 'magic' : e.el === 'physique' ? 'swing' : 'laser', e.id === S.pid ? 0.5 : 0.2);
        if (e.kind === 'aoe') { R3.ring(e.x, e.z, e.rad, e.el, 0.7); R3.burst(e.x, e.z, e.el, 30, 0.6, 1.4); }
        if (e.kind === 'point') { if (e.el === 'feu' || e.el === 'lumiere') R3.meteor(e.tx, e.tz, e.el); else { R3.ring(e.tx, e.tz, e.rad, e.el, 0.9); R3.burst(e.tx, e.tz, e.el, 26, 3, 1.2); } }
        if (e.kind === 'heal') R3.pillar(e.tx ?? e.x, e.tz ?? e.z, 'nature', 1, 1.2); if (e.kind === 'shield') R3.ring(e.x, e.z, 2.5, e.el === 'physique' ? 'lumiere' : e.el, 1); if (e.kind === 'buff') R3.pillar(e.x, e.z, 'feu', 0.8, 1);
        if (e.kind === 'dmg' && en) { R3.slash(en, e.el); if (e.el !== 'physique') R3.burst(e.tx, e.tz, e.el, 16, 1.2, 1); }
        if (e.kind === 'dash' && en) R3.dodgeTrail(en);
        if (e.kind === 'cone') for (let k = 1; k <= 4; k++) R3.burst(e.x + (e.tx - e.x) * k / 4, e.z + (e.tz - e.z) * k / 4, e.el, 8, 1.3, 0.5 + k * 0.25);
        if (['wall', 'zone', 'prison', 'curse', 'fear'].includes(e.kind)) R3.ring(e.tx, e.tz, e.rad || 3, e.el, 0.9);
        if (e.kind === 'line') R3.arc(e.x, e.z, e.tx, e.tz, e.el); if (e.kind === 'curse') R3.pillar(e.tx, e.tz, 'ombre', 0.8, 1);
        if (['bless', 'aura'].includes(e.kind)) { R3.ring(e.x, e.z, e.rad || 10, 'lumiere', 1); R3.pillar(e.x, e.z, 'lumiere', 0.8, 1.2); }
        if (e.kind === 'stealth') R3.burst(e.x, e.z, 'ombre', 24, 1, 0.6); if (e.kind === 'transform') R3.pillar(e.x, e.z, 'nature', 1, 1.6);
        if (['behind', 'leap'].includes(e.kind) && en) R3.dodgeTrail(en);
        break; }
      case 'proj': R3.projectile(e.x, e.z, e.tx, e.tz, e.el, e.d, e.big); if (e.auto) R3.anim(keyOf(e.id), 'atk', 1); break;
      case 'mproj': R3.anim('m' + e.id, 'atk', 1); R3.projectile(e.x, e.z, e.tx, e.tz, e.el, e.d, false); break;
      case 'arc': R3.arc(e.x, e.z, e.tx, e.tz, e.el); break;
      case 'swing': { const en = R3.anim(keyOf(e.id), 'atk', 1); if (en && e.id === S.pid) { R3.slash(en, m.equip.arme?.el || 'physique'); sfx.play('swing', 0.25); } break; }
      case 'matk': R3.anim('m' + e.id, 'atk', 1); break;
      case 'dodge': { const en = R3.anim(keyOf(e.id), 'dodge', 1); if (en) R3.dodgeTrail(en); if (e.id === S.pid) sfx.play('boost', 0.4); break; }
      case 'jump': if (e.id === S.pid && e.fly) sfx.play('boost', 0.4); break;
      case 'land': if (e.id === S.pid) sfx.play('bump', 0.3); break;
      case 'mount': if (e.id === S.pid) { pred.cur = 0; sfx.play(e.m ? 'go' : 'click', 0.35); } break;
      case 'dash': { const en = R3.ents.get(keyOf(e.id)); if (en) R3.dodgeTrail(en); if (e.id === S.pid) { const V = ST.dashes[e.v] || ST.dashes.pas; pred.dash = { t0: performance.now(), d: 0.22, x0: pred.x, z0: pred.z, dx: e.x * V.d, dz: e.z * V.d }; sfx.play('boost', 0.4); } break; }
      case 'mab': { const en = R3.ents.get(keyOf(e.id)), ab = ST.mounts.flatMap(x => x.abilities).find(x => x.id === e.ab);
        if (e.k === 'cone') { for (let k = 1; k <= 5; k++) R3.burst(e.x + Math.sin(e.a) * e.r * k / 5, e.z + Math.cos(e.a) * e.r * k / 5, e.el, 8, 1.6, 0.6 + k * 0.2); sfx.play('flame', 0.5); }
        if (e.k === 'roar') { R3.ring(e.x, e.z, e.r, 'physique', 0.8); sfx.play('boom', 0.5); } if (e.k === 'boost') R3.pillar(e.x, e.z, e.el, 0.7, 1.2);
        if ((e.k === 'charge' || e.k === 'leap') && en) R3.dodgeTrail(en);
        if (e.id === S.pid && ab && (e.k === 'charge' || e.k === 'leap')) { const L = e.k === 'charge' ? ab.d : ab.fwd; pred.dash = { t0: performance.now(), d: e.k === 'charge' ? 0.5 : 0.7, x0: pred.x, z0: pred.z, dx: Math.sin(e.a) * L, dz: Math.cos(e.a) * L }; if (e.k === 'leap') { pred.vy = ab.vy; pred.jy = 0.01; pred.jumpT = performance.now(); } sfx.play('jump', 0.4); }
        break; }
      case 'torch': if (e.id === S.pid) sfx.play(e.on ? 'flame' : 'click', 0.3); break;
      case 'node': if (e.back) break; if (e.dead) { R3.nodeBreak(e.id); sfx.play('break', 0.5); if (e.by === S.pid) { mining = null; floater(pred.x, pred.z, `+${e.n} ${matName(e.ore)}`, ST.ores[e.ore]?.color || '#fff', true, 2.6); chat(`Minage : ${e.n} × ${esc(matName(e.ore))}`, 'loot'); } } else { R3.nodeHit(e.id); if (e.by === S.pid) sfx.play('hit', 0.3); } break;
      case 'pimpact': R3.burst(e.x, e.z, e.el, 12, 1.2, 0.7); if (e.wall) R3.ring(e.x, e.z, 1.5, e.el, 0.4); break;
      case 'summon': R3.pillar(e.x, e.z, 'ombre', 1, 1.3); R3.ring(e.x, e.z, 3, 'ombre', 0.8); if (e.id === S.pid) sfx.play('magic', 0.5); break;
      case 'unsummon': R3.burst(e.x, e.z, 'ombre', 14, 0.8, 0.7); break;
      case 'pproj': R3.anim('q' + e.id, 'atk', 1); R3.projectile(e.x, e.z, e.tx, e.tz, e.el, e.d, false); break;
      case 'patk': R3.anim('q' + e.id, 'atk', 1); break;
      case 'looted': if (e.items.length) chat('Ramassé : ' + e.items.map(i => `<span style="color:${RC(i.r)}">[${esc(i.n)}]</span>`).join(', '), 'loot'); sfx.play('pickup', 0.5); if (!(S.bags || []).some(b => b.id === curBag && b.items.length > e.items.length)) closeWin(); break;
      case 'forge': chat(esc(e.text || ''), e.ok ? 'loot' : 'boss'); sfx.play('hit', 0.4); setTimeout(() => sfx.play(e.ok ? 'good' : 'bad', 0.5), 250); R3.burst(pred.x, pred.z, e.ok ? 'feu' : 'ombre', 18, 1.2, 0.6); if (e.ok && e.op === 'up') banner('Amélioration réussie', e.text); S._dirty = true; break;
      case 'buy': chat(`Achat : ${esc(e.name)}${e.q > 1 ? ' ×' + e.q : ''} (reste ${e.gold} or)`, 'loot'); sfx.play('buy', 0.5); if (dialog) send({ type: 'talk', npc: dialog.npc }); break;
      case 'devinfo': devInfo = e; if (win === 'dev') renderWin(); break;
      case 'emote': { const en = R3.ents.get(keyOf(e.id)); if (e.id === S.pid) R3.emote = { e: e.e, until: R3.time + 2.5 }; else if (en) en.emote = { e: e.e, until: R3.time + 2.5 }; break; }
      case 'boom': R3.burst(e.x, e.z, e.el, 40, 0.3, 2); R3.ring(e.x, e.z, e.r, e.el, 0.6); if (Math.hypot(e.x - pred.x, e.z - pred.z) < 40) { R3.shake = 0.8; sfx.play('boom', 0.5); } break;
      case 'kill': R3.burst(e.x, e.z, 'ombre', e.boss ? 80 : 18, 1, e.boss ? 3 : 1); if (e.boss) { R3.shake = 1.2; R3.pillar(e.x, e.z, 'lumiere', 2, 4); } break;
      case 'xp': floater(pred.x, pred.z, `+${e.n} XP`, '#c4b5fd', false, 2.6); break;
      case 'loot': { const t = [e.gold ? `${e.gold} or` : '', e.mats && Object.keys(e.mats).length ? matList(e.mats) : '', e.bag ? `💰 sac au sol (${KB.kn('KeyE')})` : '', ...e.items.map(i => `<span style="color:${RC(i.r)}">[${esc(i.n)}]</span>`)].filter(Boolean); if (t.length) chat('Butin : ' + t.join(', '), 'loot'); if (e.items.length) sfx.play('coin', 0.5); e.items.forEach((i, k) => setTimeout(() => floater(e.x, e.z, i.n, RC(i.r), ['legendaire', 'mythique', 'epique'].includes(i.r), 2.8), k * 250)); if (e.items.some(i => ['legendaire', 'mythique'].includes(i.r))) banner('Objet ' + RN(e.items.find(i => ['legendaire', 'mythique'].includes(i.r)).r) + ' !', e.items.find(i => ['legendaire', 'mythique'].includes(i.r)).n); if (e.full) chat('Votre sac est plein !', 'boss'); break; }
      case 'level': R3.levelUp(e.x, e.z); if (e.id === S.pid) { banner(`Niveau ${e.lvl}`, [e.rank ? `Nouveau rang : ${e.rank}` : '', e.skills.length ? `Nouvelle compétence : ${e.skills.join(', ')}` : ''].filter(Boolean).join(' · ') || 'Vous devenez plus fort'); sfx.play('level'); } break;
      case 'died': if (e.id === S.pid) { sfx.play('die'); chat(`Vous avez été vaincu par ${esc(e.by || '?')}.`, 'boss'); } break;
      case 'zone': banner(e.name, e.safe ? 'Zone sûre' : `Niveaux ${e.lv[0]} à ${e.lv[1]}`); break;
      case 'banner': banner(e.text, e.sub); sfx.play('win'); break;
      case 'dialog': { const same = dialog && win === 'npc' && dialog.npc === e.npc; dialog = e; win = 'npc'; renderWin(); if (!same) sfx.play('click'); break; }
      case 'quest': chat(`Nouvelle quête : <b>${esc(e.name)}</b>`, 'sys'); sfx.play('good', 0.4); break;
      case 'qprog': chat(`${esc(e.name)} : ${e.item ? esc(e.item) + ' ' : ''}${e.n}/${e.of}`, 'sys'); if (e.n >= e.of) { banner('Objectif accompli', e.name); sfx.play('good'); } break;
      case 'questDone': banner('Quête terminée', e.name); sfx.play('win'); chat(`Quête terminée : ${esc(e.name)} (+${e.xp} XP, +${e.gold} or${e.item ? `, <span style="color:${RC(e.item.r)}">[${esc(e.item.n)}]</span>` : ''})`, 'sys'); break;
      case 'info': chat(esc(e.text), 'sys'); break;
      case 'say': chat(`<b>${esc(e.name)}</b> crie : ${esc(e.text)}`, 'boss'); break;
      case 'chat': chat(`<b style="color:${ST.classes[e.cls]?.color === '#f8fafc' ? '#e5e7eb' : ST.classes[e.cls]?.color || '#fff'}">${esc(e.from)}</b> : ${esc(e.text)}`); break;
      case 'nope': { const t = performance.now(); if (t - (this._nopeAt || 0) > 600 || this._nope !== e.text) { this._nopeAt = t; this._nope = e.text; floater(pred.x, pred.z, e.text, '#fca5a5', false, 2.8); } break; }
    }
  },
  unmount() { try { crackle?.ac.close(); } catch { } crackle = null; cancelAnimationFrame(raf); preview?.stop(); R3?.dispose(); R3 = null; hideTip(); removeEventListener('keydown', this._k); removeEventListener('keyup', this._ku); removeEventListener('blur', this._b); S = null; ui = {}; },
};
