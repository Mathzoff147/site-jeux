// =====================================================================
//  Pages du site : Accueil, Jeux, Nouveautés, Classement, Tournois,
//  Boutique, Amis (messages, clans), Profil, Actualités, Aide.
// =====================================================================
import { adminPage } from './admin-page.js';
import { gameArt } from './art.js';
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ART = gameArt;
const NEW = [
  ['tcg', '2026-12-01', 'Nouveau ! Jeu de cartes à collectionner : 66 cartes, 4 factions, boosters, artisanat, decks et duels. Collection sauvegardée.'],
  ['mine', '2026-12-01', 'Nouveau ! Jeu idle : puits, ascenseur, entrepôt, managers, 5 mines et prestige. Vos gains continuent hors ligne.'],
  ['bastion', '2026-12-01', 'Nouveau ! Bâtissez votre village, formez votre armée et pillez les autres joueurs. Campagne de 20 repaires.'],
  ['loupgarou', '2026-11-30', 'Nouveau ! Le village s’endort… 9 rôles, narrateur vocal, chats de la meute et des morts, bots.'],
  ['quest', '2026-11-30', 'Héros sauvegardé dans votre compte, butin à raretés, talents, Donjon des Ombres, invasions, cheval et téléporteurs.'],
  ['zombie', '2026-11-30', '5 classes de survivant, labo permanent, objectifs, coffres, voitures, mode Horde.'],
  ['arena', '2026-11-30', '6 modes (équipes, drapeau, colline, course aux armes, instagib), grenades, double saut, séries d’éliminations.'],
  ['towers', '2026-11-30', 'Un héros à diriger, 7 cartes, 11 tours et 4 boss.'],
  ['chess', '2026-11-30', 'IA 4 niveaux, 5 variantes, 40 puzzles et relecture des parties.'],
  ['royale', '2026-11-30', 'Carte géante, véhicules d’armes et objets en plus.'],
  ['blackjack', '2026-11-26', 'Le casino s’invite : jusqu’à 7 joueurs contre le croupier.'],
  ['tactical', '2026-11-25', 'FPS 3D en équipes avec agents et capacités.'],
  ['fallrace', '2026-11-25', 'Course d’obstacles éliminatoire au-dessus du vide.'],
];
const CAT_ICON = { Action: '💥', Cartes: '🃏', Plateau: '🎲', Fête: '🎉', Réflexion: '🧠', Course: '🏁', Aventure: '🗺️', Stratégie: '🏰', Casino: '🎰' };

// ---------------- Avatars ----------------
export function avatarHTML(u, size = 40) {
  const av = u?.avatar || {}, emoji = av.emoji, bg = av.bg || (u?.color) || '#6366f1', frame = u?.frame || av.frame;
  const inner = emoji ? `<span style="font-size:${size * 0.56}px;line-height:1">${emoji}</span>` : `<b style="font-size:${size * 0.42}px">${esc([...(u?.name || '?')][0])}</b>`;
  return `<span class="uav" style="width:${size}px;height:${size}px;${frame && frame !== 'none' ? `background:${frame};padding:${Math.max(2, size / 14)}px` : ''}"><span style="background:${bg}">${inner}</span></span>`;
}
const ROLE_BADGE = { admin: '<span class="rbadge admin" title="Administrateur">🛡️ Admin</span>', mod: '<span class="rbadge mod" title="Modérateur">🔨 Modo</span>' };
export function nameHTML(u) { return (ROLE_BADGE[u.role] || '') + `${u.clanTag || u.clan?.tag ? `<span class="ctag">[${esc(u.clanTag || u.clan.tag)}]</span> ` : ''}<b style="${u.nameColor ? `color:${u.nameColor}` : ''}">${esc(u.name)}</b>`; }
const ago = t => { const s = (Date.now() - t) / 1000; if (s < 60) return 'à l’instant'; if (s < 3600) return `il y a ${Math.floor(s / 60)} min`; if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`; return `il y a ${Math.floor(s / 86400)} j`; };
const dateFr = d => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const left = ms => { const s = Math.max(0, ms / 1000); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} j ${h} h` : h ? `${h} h ${m} min` : `${m} min`; };
const loadingHTML = '<div class="loading"><i></i> Chargement…</div>';
const needLogin = (hub, what) => `<div class="empty-rooms"><b>Connectez-vous pour ${what}</b>Créez un compte gratuit en 10 secondes.<div style="margin-top:12px;display:flex;gap:8px;justify-content:center"><button class="btn primary" data-auth="register">Créer un compte</button><button class="btn ghost" data-auth="login">Se connecter</button></div></div>`;

let renderId = 0, H, heroTimer = null;
export function renderPage(page, param, el, hub) {
  H = hub; const id = ++renderId;
  clearInterval(heroTimer);
  const P = PAGES[page] || PAGES.accueil;
  el.innerHTML = loadingHTML;
  Promise.resolve(P(el, param, hub, () => id === renderId)).catch(e => { if (id === renderId) el.innerHTML = `<div class="empty-rooms"><b>Oups…</b>${esc(e.message)}</div>`; }).finally(() => { wire(el, hub); tilt(el); });
}
// liens génériques présents dans les pages
function wire(el, hub) {
  el.querySelectorAll('[data-auth]').forEach(b => { b.onclick = () => hub.openAuth(b.dataset.auth); });
  el.querySelectorAll('[data-create]').forEach(b => { b.onclick = e => { e.stopPropagation(); hub.create(b.dataset.create); }; });
  el.querySelectorAll('[data-quick]').forEach(b => { b.onclick = e => { e.stopPropagation(); hub.quick(b.dataset.quick); }; });
  el.querySelectorAll('[data-joincode]').forEach(b => { b.onclick = () => hub.join(b.dataset.joincode); });
  el.querySelectorAll('[data-playnow]').forEach(b => { b.onclick = () => hub.playNow(); });
  el.querySelectorAll('[data-install]').forEach(b => { b.onclick = () => hub.install(); });
  el.querySelectorAll('[data-fav]').forEach(b => { b.onclick = async e => { e.stopPropagation(); if (!hub.me) return hub.openAuth('register'); hub.me.favorites = await hub.api('favorite', { game: b.dataset.fav }); b.classList.toggle('on', hub.me.favorites.includes(b.dataset.fav)); b.textContent = hub.me.favorites.includes(b.dataset.fav) ? '★' : '☆'; }; });
}
// effet 3D au survol des cartes
function tilt(el) {
  if (matchMedia('(hover: none)').matches) return;
  el.querySelectorAll('.game-card').forEach(c => {
    if (c._tilt) return; c._tilt = 1;
    c.addEventListener('mousemove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; c.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-6px)`; c.style.setProperty('--mx', `${(x + 0.5) * 100}%`); c.style.setProperty('--my', `${(y + 0.5) * 100}%`); });
    c.addEventListener('mouseleave', () => { c.style.transform = ''; });
  });
}

// ---------------- Cartes de jeux ----------------
const visibleGames = hub => hub.games.filter(g => !g.disabled || ['admin'].includes(hub.me?.role));
const liveCount = (hub, id) => hub.rooms.filter(r => r.game === id).reduce((n, r) => n + r.players.length, 0);
function gameCard(g, hub, extra = '') {
  if (g.disabled) extra += '<span class="newb" style="background:#475569">DÉSACTIVÉ</span>';
  const fav = hub.me?.favorites?.includes(g.id), live = liveCount(hub, g.id);
  return `<article class="game-card" style="--c:${g.color}">
    <div class="game-art">${gameArt(g.id, g.color)}<span class="art-shine"></span>
      <span class="badge">${CAT_ICON[g.category] || '🎮'} ${esc(g.category)}</span><button class="fav ${fav ? 'on' : ''}" data-fav="${g.id}" title="Favori">${fav ? '★' : '☆'}</button>${extra}
      <span class="art-icon">${g.icon}</span></div>
    <div class="game-body"><h3>${esc(g.name)}</h3><p>${esc(g.desc || '')}</p>
      <div class="tags"><span class="tag">👥 ${g.min === g.max ? g.min : `${g.min}–${g.max}`}</span>${g.tags.slice(0, 2).map(t => `<span class="tag">${esc(t)}</span>`).join('')}${live ? `<span class="tag live-tag">● ${live} en jeu</span>` : ''}</div>
      <div class="game-actions"><button class="btn primary" data-create="${g.id}">▶ Jouer</button><button class="btn ghost" data-quick="${g.id}" title="Rejoint un salon ouvert, ou en crée un">⚡ Rapide</button></div></div></article>`;
}
function roomsHTML(hub) {
  if (!hub.rooms.length) return `<div class="empty-rooms"><b>Aucun salon ouvert pour l'instant</b>Créez-en un et invitez vos amis !</div>`;
  return hub.rooms.map(r => { const g = hub.games.find(x => x.id === r.game) || {}; const full = r.players.length >= r.max;
    return `<button class="room" ${full ? 'disabled' : ''} data-joincode="${r.code}"><span class="ico" style="--c:${g.color}">${g.icon}</span><span class="info"><b>${esc(r.gameName)}</b>
      <small>Salon ${r.code} · ${r.players.length}/${r.max}${r.started ? ' · en cours' : ' · en attente'}${r.ranked ? ' · ⚔️ classée' : ''}</small><span class="stack">${r.players.slice(0, 6).map(p => avatarHTML(p, 22)).join('')}</span></span>
      <span class="go">${full ? 'Complet' : 'Rejoindre →'}</span></button>`; }).join('');
}
function liveRooms(el, hub, alive) {
  const box = el.querySelector('#roomList'); if (!box) return;
  const draw = () => { if (!alive() || !document.body.contains(box)) return false; box.innerHTML = roomsHTML(hub); el.querySelector('#roomCount') && (el.querySelector('#roomCount').textContent = hub.rooms.length); box.querySelectorAll('[data-joincode]').forEach(b => { b.onclick = () => hub.join(b.dataset.joincode); }); return true; };
  draw(); const t = setInterval(() => { if (!draw()) clearInterval(t); }, 3000);
}
const shelf = (title, games, hub, more = '', extra = () => '') => games.length ? `<section class="section"><div class="section-head"><h2>${title}</h2>${more}</div>
  <div class="shelf">${games.map(g => gameCard(g, hub, extra(g))).join('')}</div></section>` : '';

// ---------------- Bloc « joueur connecté » (accueil) ----------------
async function playerPanel(hub) {
  if (!hub.me) return `<section class="panel welcome glow"><h3>🎁 Créez votre compte</h3><p class="muted">Sauvegardez vos records, gagnez de l’XP et des pièces, débloquez des succès, ajoutez des amis et grimpez dans les classements.</p>
    <div class="row"><button class="btn primary" data-auth="register">Créer un compte</button><button class="btn ghost" data-auth="login">Se connecter</button></div></section>`;
  const u = hub.me, ch = await hub.api('challenges').catch(() => []);
  return `<section class="panel welcome">
    <div class="pp-head">${avatarHTML(u, 56)}<div><div class="pp-name">${nameHTML(u)}</div><div class="muted">Niveau ${u.level} · ${u.rank.icon} ${u.rank.name} · 🪙 ${u.coins}</div>
      <div class="xpbar"><b style="width:${u.xpCur / u.xpNext * 100}%"></b></div><small class="muted">${u.xpCur} / ${u.xpNext} XP</small></div></div>
    ${u.dailyReady ? `<button class="btn gold" data-daily>🎁 Récompense du jour (série : ${u.streak})</button>` : `<p class="muted" style="margin:8px 0">✔ Récompense du jour récupérée · série de ${u.streak} jour(s)</p>`}
    <h4>🎯 Défis du jour</h4>${challengesHTML(ch)}</section>`;
}
function challengesHTML(ch) {
  return `<div class="challs">${ch.map(c => `<div class="chall ${c.claimed ? 'done' : ''}"><div><b>${esc(c.name)}</b><small>🪙 ${c.coins} · ⭐ ${c.xp} XP</small><div class="xpbar sm"><b style="width:${c.progress / c.goal * 100}%"></b></div></div>
    ${c.claimed ? '<span class="muted">✔</span>' : c.progress >= c.goal ? `<button class="btn gold small" data-claim="${c.id}">Récupérer</button>` : `<span class="muted">${c.progress}/${c.goal}</span>`}</div>`).join('')}</div>`;
}
function wireDaily(el, hub) {
  el.querySelector('[data-daily]')?.addEventListener('click', async () => { try { const r = await hub.api('daily'); hub.toast(`🎁 +${r.coins} 🪙 · +${r.xp} XP (série de ${r.streak} jour(s))`, 'gold'); hub.refresh(); } catch (e) { hub.toast(e.message, 'err'); } });
  el.querySelectorAll('[data-claim]').forEach(b => { b.onclick = async () => { try { await hub.api('claimChallenge', { id: b.dataset.claim }); hub.toast('✅ Récompense récupérée !', 'gold'); hub.refresh(); } catch (e) { hub.toast(e.message, 'err'); } }; });
}

// ---------------- Vitrine animée (accueil) ----------------
function showcase(games) {
  return `<div class="showcase" id="showcase">${games.map((g, i) => `<div class="slide ${i ? '' : 'on'}" style="--c:${g.color}">${gameArt(g.id, g.color)}<div class="slide-fade"></div>
    <div class="slide-txt"><span class="kicker">${CAT_ICON[g.category] || '🎮'} ${esc(g.category)} · ${g.min === g.max ? g.min : `${g.min}–${g.max}`} joueurs</span><h2>${g.icon} ${esc(g.name)}</h2><p>${esc(g.desc || '')}</p>
    <div class="row"><button class="btn primary big" data-create="${g.id}">▶ Jouer maintenant</button><button class="btn glass" data-quick="${g.id}">⚡ Partie rapide</button></div></div></div>`).join('')}
    <div class="dots">${games.map((_, i) => `<button class="${i ? '' : 'on'}" data-slide="${i}" aria-label="Jeu ${i + 1}"></button>`).join('')}</div></div>`;
}
function wireShowcase(el) {
  const box = el.querySelector('#showcase'); if (!box) return;
  const slides = [...box.querySelectorAll('.slide')], dots = [...box.querySelectorAll('[data-slide]')]; let cur = 0;
  const go = i => { cur = (i + slides.length) % slides.length; slides.forEach((s, k) => s.classList.toggle('on', k === cur)); dots.forEach((d, k) => d.classList.toggle('on', k === cur)); };
  dots.forEach(d => { d.onclick = () => { go(+d.dataset.slide); clearInterval(heroTimer); heroTimer = setInterval(() => go(cur + 1), 6000); }; });
  heroTimer = setInterval(() => { if (!document.body.contains(box)) return clearInterval(heroTimer); go(cur + 1); }, 6000);
}

// =====================================================================
const PAGES = {
  // -------------------- ACCUEIL --------------------
  async accueil(el, _, hub, alive) {
    const home = await hub.api('home').catch(() => ({ stats: {}, popularity: {}, news: [], tournaments: [], top: [] }));
    if (!alive()) return;
    const all = visibleGames(hub);
    const pop = all.slice().sort((a, b) => (home.popularity[b.id] || 0) - (home.popularity[a.id] || 0));
    const fresh = NEW.slice(0, 5).map(([id]) => all.find(g => g.id === id)).filter(Boolean);
    const favs = (hub.me?.favorites || []).map(id => hub.games.find(g => g.id === id)).filter(Boolean);
    const cats = [...new Set(all.map(g => g.category))];
    el.innerHTML = `
      <section class="hero2">
        ${showcase(pop.slice(0, 6))}
        <div class="hero-side">
          <button class="btn primary big playnow" data-playnow>🎲 Jouer maintenant<small>Rejoint une partie ouverte ou en lance une</small></button>
          <button class="btn ghost small" data-install ${hub.canInstall || /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? '' : 'style="display:none"'}>📲 Installer l’application</button>
          <form class="panel join-card" id="joinForm" autocomplete="off"><label for="code">🔑 Rejoindre un ami</label>
            <div class="code-input"><input id="code" maxlength="4" placeholder="ABCD" spellcheck="false"><button class="btn primary">Go</button></div>
            <small>Le code à 4 lettres de son salon.</small></form>
          <div class="panel stats-card"><div><b>${home.online || 0}</b><span>en ligne</span></div><div><b>${home.stats.users || 0}</b><span>joueurs</span></div><div><b>${home.stats.games || 0}</b><span>parties</span></div><div><b>${hub.games.length}</b><span>jeux</span></div></div>
          ${home.tournaments.slice(0, 1).map(t => `<a class="panel tcard" href="#/tournois"><span class="kicker">${t.kind === 'week' ? '🏆 Tournoi de la semaine' : '⚡ Tournoi éclair'}</span><b>${esc(hub.games.find(g => g.id === t.game)?.name || '')}</b><span class="muted">${esc(t.label)} · fin dans ${left(t.end - Date.now())}</span>
            <span>${t.rows[0] ? `🥇 ${esc(t.rows[0].name)} — ${esc(t.rows[0].shown)}` : 'Aucun participant : à vous de jouer !'}</span></a>`).join('')}
        </div>
      </section>
      <nav class="catbar">${cats.map(c => `<a href="#/jeux/${encodeURIComponent(c)}" class="cat"><span>${CAT_ICON[c] || '🎮'}</span>${esc(c)}<small>${all.filter(g => g.category === c).length}</small></a>`).join('')}</nav>
      <div class="home-grid">
        <div class="home-main">
          ${shelf('⭐ Vos favoris', favs, hub)}
          ${shelf('🔥 Les plus joués', pop.slice(0, 8), hub, '<a href="#/jeux" class="more">Tous les jeux →</a>')}
          ${shelf('✨ Mis à jour récemment', fresh, hub, '<a href="#/nouveautes" class="more">Nouveautés →</a>', () => '<span class="newb">MAJ</span>')}
          <section class="section"><div class="section-head"><h2>🟢 Salons ouverts <span class="count" id="roomCount">0</span></h2><span class="muted live"><i></i> en direct</span></div><div id="roomList" class="rooms"></div></section>
        </div>
        <aside class="home-side">
          ${await playerPanel(hub)}
          ${home.tournaments.slice(1).map(t => `<a class="panel tcard" href="#/tournois"><span class="kicker">${t.kind === 'week' ? '🏆 Tournoi de la semaine' : '⚡ Tournoi éclair'}</span><b>${esc(hub.games.find(g => g.id === t.game)?.name || '')}</b><span class="muted">${esc(t.label)} · fin dans ${left(t.end - Date.now())}</span>
            <span>${t.rows[0] ? `🥇 ${esc(t.rows[0].name)} — ${esc(t.rows[0].shown)}` : 'Aucun participant : à vous de jouer !'}</span><span class="muted">Prix : ${t.prizes.join(' / ')} 🪙</span></a>`).join('')}
          <section class="panel"><h3>🏅 Meilleurs joueurs</h3>${home.top.map((u, i) => `<a class="mini-row" href="#/profil/${encodeURIComponent(u.name)}"><b>${i + 1}</b>${avatarHTML(u, 28)}<span>${nameHTML(u)}</span><small class="muted">Nv ${u.level}</small></a>`).join('') || '<p class="muted">Soyez le premier !</p>'}</section>
          <section class="panel"><h3>📰 Actualités</h3>${home.news.map(n => `<a class="news-mini" href="#/actus"><span class="tag">${esc(n.tag)}</span><b>${esc(n.title)}</b><small class="muted">${dateFr(n.date)}</small></a>`).join('')}</section>
        </aside>
      </div>
      <section class="steps">
        <div class="step"><b>1</b><div><h3>Choisissez un jeu</h3><p>${hub.games.length} jeux multijoueur, sans rien installer.</p></div></div>
        <div class="step"><b>2</b><div><h3>Invitez vos amis</h3><p>Envoyez le lien ou le code à 4 lettres.</p></div></div>
        <div class="step"><b>3</b><div><h3>Progressez</h3><p>XP, succès, rangs, tournois et boutique.</p></div></div>
      </section>`;
    const ci = el.querySelector('#code');
    ci.oninput = () => { ci.value = ci.value.toUpperCase().replace(/[^A-Z]/g, ''); };
    el.querySelector('#joinForm').onsubmit = e => { e.preventDefault(); if (ci.value.length !== 4) return hub.toast('Le code fait 4 lettres', 'err'); hub.join(ci.value); };
    wireDaily(el, hub); liveRooms(el, hub, alive); wireShowcase(el);
  },

  // -------------------- TOUS LES JEUX --------------------
  async jeux(el, param, hub, alive) {
    let cat = param ? decodeURIComponent(param) : 'Tous', search = '';
    el.innerHTML = `<section class="page-hero"><div><span class="kicker">Catalogue</span><h1 class="ptitle">🎮 Tous les jeux <span class="count">${hub.games.length}</span></h1><p class="muted">Créez un salon privé ou rejoignez une partie rapide. L’hôte règle la partie avant de la lancer. <a href="#/editeur">🛠️ Éditeur de cartes de l’Arène</a></p></div>
      <div class="search"><span>🔎</span><input id="search" placeholder="Rechercher un jeu…" autocomplete="off"></div></section>
      <div class="chips" id="cats"></div><div id="gameList" class="games"></div>
      <section class="section" style="margin-top:44px"><div class="section-head"><h2>🟢 Salons ouverts <span class="count" id="roomCount">0</span></h2><span class="muted live"><i></i> en direct</span></div><div id="roomList" class="rooms"></div></section>`;
    const draw = () => {
      const cats = ['Tous', ...(hub.me?.favorites?.length ? ['⭐ Favoris'] : []), ...new Set(hub.games.map(g => g.category))];
      el.querySelector('#cats').innerHTML = cats.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${esc(c)}">${CAT_ICON[c] ? CAT_ICON[c] + ' ' : ''}${esc(c)}</button>`).join('');
      el.querySelectorAll('[data-cat]').forEach(b => { b.onclick = () => { cat = b.dataset.cat; draw(); }; });
      const n = s => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
      const list = visibleGames(hub).filter(g => (cat === 'Tous' || g.category === cat || (cat === '⭐ Favoris' && hub.me?.favorites?.includes(g.id))) && (!search || n(`${g.name} ${g.desc} ${g.category}`).includes(n(search))));
      el.querySelector('#gameList').innerHTML = list.map(g => gameCard(g, hub)).join('') || '<div class="empty-rooms"><b>Aucun jeu trouvé</b>Essayez un autre mot.</div>';
      wire(el.querySelector('#gameList'), hub); tilt(el);
    };
    el.querySelector('#search').oninput = e => { search = e.target.value; draw(); };
    draw(); liveRooms(el, hub, alive);
  },

  // -------------------- NOUVEAUTÉS --------------------
  async nouveautes(el, _, hub) {
    el.innerHTML = `<section class="page-hero"><div><span class="kicker">Journal des mises à jour</span><h1 class="ptitle">✨ Nouveautés</h1><p class="muted">Les derniers jeux ajoutés et les grosses mises à jour.</p></div></section>
      <div class="timeline">${NEW.map(([id, d, txt]) => { const g = hub.games.find(x => x.id === id); if (!g) return ''; return `<div class="tl-item"><div class="tl-date">${dateFr(d)}</div>
        <div class="tl-card panel"><span class="tl-art">${gameArt(g.id, g.color)}</span><div><h3>${g.icon} ${esc(g.name)}</h3><p class="muted">${esc(txt)}</p><div class="row"><button class="btn primary small" data-create="${g.id}">▶ Jouer</button><button class="btn ghost small" data-quick="${g.id}">⚡ Partie rapide</button></div></div></div></div>`; }).join('')}</div>`;
  },

  // -------------------- CLASSEMENT --------------------
  async classement(el, param, hub, alive) {
    const L = await hub.api('leaderboards'); if (!alive()) return;
    let tab = param || 'niveau';
    const row = (u, i, val) => `<a class="lb-row ${hub.me?.id === u.id ? 'me' : ''}" href="#/profil/${encodeURIComponent(u.name)}"><b class="pos">${['🥇', '🥈', '🥉'][i] || i + 1}</b>${avatarHTML(u, 36)}<span class="nm">${nameHTML(u)}${u.title ? `<small>${esc(u.title)}</small>` : ''}</span><span class="val">${val}</span></a>`;
    const draw = () => {
      let body = '';
      if (tab === 'niveau') body = L.xp.map((u, i) => row(u, i, `Nv ${u.level} <small>${u.xp} XP</small>`)).join('');
      if (tab === 'classe') body = `<div class="ranks">${L.ranks.map(r => `<span style="border-color:${r.color}">${r.icon} ${r.name}<small>${r.min}+</small></span>`).join('')}</div><p class="muted">Saison ${L.season} · la cote évolue lors des parties classées. Récompense de fin de saison selon votre rang.</p>`
        + (L.ranked.map((u, i) => row(u, i, `<span style="color:${u.rank.color}">${u.rank.icon} ${u.rating}</span> <small>${u.rated} parties</small>`)).join('') || '<div class="empty-rooms"><b>Aucune partie classée cette saison</b>Cochez « Partie classée » dans un salon !</div>');
      if (tab === 'records') body = L.records.length ? `<div class="recgrid">${L.records.map(r => `<div class="panel"><h3>${esc(r.game)}</h3><p class="muted">${esc(r.label)}</p>${r.rows.map((x, i) => `<a class="mini-row" href="#/profil/${encodeURIComponent(x.name)}"><b>${['🥇', '🥈', '🥉'][i] || i + 1}</b>${avatarHTML(x, 24)}<span>${esc(x.name)}</span><b class="ml">${esc(x.shown)}</b></a>`).join('')}</div>`).join('')}</div>` : '<div class="empty-rooms"><b>Aucun record pour l’instant</b>Jouez connecté pour inscrire les vôtres.</div>';
      if (tab === 'clans') body = L.clans.map((c, i) => `<div class="lb-row"><b class="pos">${['🥇', '🥈', '🥉'][i] || i + 1}</b><span class="uav" style="width:36px;height:36px"><span style="background:#334155">${c.emblem || '🛡️'}</span></span><span class="nm"><b>[${esc(c.tag)}] ${esc(c.name)}</b><small>${c.members} membre(s)</small></span><span class="val">${c.xp} XP</span></div>`).join('') || '<div class="empty-rooms"><b>Aucun clan</b>Créez le premier dans la page Amis !</div>';
      if (tab === 'riches') body = L.coins.map((u, i) => row(u, i, `🪙 ${u.coins ?? ''}`)).join('');
      el.innerHTML = `<h1 class="ptitle">🏆 Classements</h1><div class="chips">${[['niveau', '⭐ Niveau'], ['classe', '⚔️ Classé'], ['records', '📈 Records'], ['clans', '🛡️ Clans']].map(([k, l]) => `<button class="chip ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div><div class="lb">${body}</div>`;
      el.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { tab = b.dataset.tab; history.replaceState(null, '', location.pathname + location.search + '#/classement/' + tab); draw(); }; });
    };
    draw();
  },

  // -------------------- TOURNOIS --------------------
  async tournois(el, _, hub, alive) {
    const T = await hub.api('tournaments'); if (!alive()) return;
    const card = t => { const g = hub.games.find(x => x.id === t.game) || {};
      return `<div class="panel tour ${t.past ? 'past' : ''}"><div class="tour-head"><span class="tl-ico" style="background:${g.color}">${g.icon}</span><div><span class="kicker">${t.past ? 'Terminé' : t.kind === 'week' ? 'Tournoi de la semaine' : 'Tournoi éclair (24 h)'}</span><h3>${esc(g.name)}</h3><p class="muted">${esc(t.label)} · ${t.dir === 'min' ? 'le plus petit gagne' : 'le plus grand gagne'}</p></div>
        <div class="tour-time">${t.past ? `Fini ${ago(t.end)}` : `⏱ ${left(t.end - Date.now())}`}<small>🥇 ${t.prizes[0]} · 🥈 ${t.prizes[1]} · 🥉 ${t.prizes[2]} 🪙</small></div></div>
        <div class="lb">${t.rows.map((r, i) => `<a class="lb-row ${hub.me?.id === r.id ? 'me' : ''}" href="#/profil/${encodeURIComponent(r.name)}"><b class="pos">${['🥇', '🥈', '🥉'][i] || i + 1}</b>${avatarHTML(r, 30)}<span class="nm"><b>${esc(r.name)}</b></span><span class="val">${esc(r.shown)}</span></a>`).join('') || '<p class="muted">Aucun participant pour le moment.</p>'}</div>
        ${t.past ? '' : `<div class="row"><button class="btn primary" data-create="${t.game}">Participer : créer un salon</button><button class="btn ghost" data-quick="${t.game}">⚡ Partie rapide</button></div>`}</div>`; };
    el.innerHTML = `<h1 class="ptitle">🏆 Tournois</h1><p class="muted">Chaque jour et chaque semaine, un nouveau défi ! Votre <b>meilleur résultat</b> pendant la période compte. Les 3 premiers remportent des pièces et un succès. ${hub.me ? '' : '<b>Connectez-vous pour participer.</b>'}</p>
      <h2>En cours</h2><div class="tours">${T.list.filter(t => !t.past).map(card).join('')}</div>
      <h2>Derniers résultats</h2><div class="tours">${T.list.filter(t => t.past && t.rows.length).map(card).join('') || '<p class="muted">Pas encore de résultats.</p>'}</div>`;
  },

  // -------------------- BOUTIQUE --------------------
  async boutique(el, param, hub, alive) {
    const S = await hub.api('shop'); if (!alive()) return;
    let slot = param || 'color';
    const SLOTS = [['color', '🎨 Couleurs en jeu'], ['frame', '🖼️ Cadres'], ['emoji', '😺 Avatars'], ['title', '🏷️ Titres'], ['namecolor', '✒️ Pseudo'], ['skin', '🔫 Skins d’armes']];
    const draw = () => {
      const me = hub.me, owned = new Set(me?.owned || []), eq = me?.equipped || {};
      const preview = it => it.slot === 'color' ? `<span class="swatch" style="background:${it.value || 'conic-gradient(#ef4444,#3b82f6,#22c55e,#eab308,#ef4444)'}"></span>`
        : it.slot === 'frame' ? avatarHTML({ ...me, avatar: me?.avatar || { emoji: '😎' }, frame: it.value }, 64)
        : it.slot === 'emoji' ? avatarHTML({ avatar: { emoji: it.value, bg: me?.avatar?.bg || '#6366f1' } }, 64)
        : it.slot === 'skin' ? `<span class="swatch" style="background:${it.value.startsWith('rainbow') ? 'conic-gradient(#ef4444,#f59e0b,#22c55e,#3b82f6,#a855f7,#ef4444)' : `linear-gradient(135deg,${it.value.split('|')[0]} 45%,${it.value.split('|')[1]} 55%)`}"></span>`
        : it.slot === 'namecolor' ? `<b style="color:${it.value};font-size:20px">${esc(me?.name || 'Pseudo')}</b>` : `<span class="titleprev">${esc(it.name)}</span>`;
      el.innerHTML = `<div class="shop-head"><h1 class="ptitle">🛍️ Boutique</h1>${me ? `<span class="coinbig">🪙 ${me.coins}</span>${me.dailyReady ? '<button class="btn gold" data-daily>🎁 Récompense du jour</button>' : ''}` : ''}</div>
        <p class="muted">Gagnez des pièces en jouant, avec les défis du jour, les succès et les tournois. Les couleurs s’appliquent à votre personnage dans tous les jeux !</p>
        ${me ? '' : needLogin(hub, 'acheter des objets')}
        <div class="chips">${SLOTS.map(([k, l]) => `<button class="chip ${slot === k ? 'on' : ''}" data-slot="${k}">${l}</button>`).join('')}</div>
        <div class="shopgrid">${S.items.filter(i => i.slot === slot).map(it => { const own = owned.has(it.id), on = eq[it.slot] === it.id, lock = it.level && (me?.level || 0) < it.level;
          return `<div class="item ${own ? 'own' : ''} ${on ? 'on' : ''}"><div class="prev">${preview(it)}</div><b>${esc(it.name)}</b>
            ${it.level ? `<small class="${lock ? 'lock' : 'muted'}">${lock ? '🔒' : '✔'} Niveau ${it.level}</small>` : '<small class="muted">&nbsp;</small>'}
            ${it.pass && !own ? `<a class="btn small" href="#/passe">🎟️ Passe de saison</a>` : !me ? `<span class="price">🪙 ${it.price}</span>` : own ? (on ? `<button class="btn small" data-unequip="${it.slot}">✔ Équipé</button>` : `<button class="btn primary small" data-equip="${it.id}">Équiper</button>`)
              : `<button class="btn gold small" data-buy="${it.id}" ${lock || me.coins < it.price ? 'disabled' : ''}>🪙 ${it.price}</button>`}</div>`; }).join('')}</div>`;
      el.querySelectorAll('[data-slot]').forEach(b => { b.onclick = () => { slot = b.dataset.slot; draw(); }; });
      el.querySelectorAll('[data-buy]').forEach(b => { b.onclick = async () => { try { hub.me = await hub.api('buy', { id: b.dataset.buy }); hub.toast('🛍️ Acheté !', 'gold'); draw(); } catch (e) { hub.toast(e.message, 'err'); } }; });
      el.querySelectorAll('[data-equip]').forEach(b => { b.onclick = async () => { try { hub.me = await hub.api('equip', { id: b.dataset.equip }); const it = S.items.find(i => i.id === b.dataset.equip); if (it.slot === 'emoji') { await hub.api('updateProfile', { avatar: { emoji: it.value } }); } hub.toast('✔ Équipé', 'ok'); draw(); } catch (e) { hub.toast(e.message, 'err'); } }; });
      el.querySelectorAll('[data-unequip]').forEach(b => { b.onclick = async () => { hub.me = await hub.api('equip', { slot: b.dataset.unequip }); draw(); }; });
      wireDaily(el, hub); wire(el, hub);
    };
    hub.on('me', () => { if (hub.page === 'boutique' && alive()) draw(); });
    draw();
  },

  // -------------------- AMIS / MESSAGES / CLANS --------------------
  async amis(el, param, hub, alive) {
    if (!hub.me) { el.innerHTML = `<h1 class="ptitle">👥 Amis</h1>${needLogin(hub, 'ajouter des amis, discuter en privé et rejoindre un clan')}`; return; }
    let F = await hub.api('friends'); if (!alive()) return;
    hub.friends = F;
    let tab = param === 'clan' ? 'clan' : 'amis';
    const draw = async () => {
      if (tab === 'clan') return drawClan();
      el.innerHTML = `<h1 class="ptitle">👥 Amis et social</h1><div class="chips"><button class="chip on">👥 Amis</button><button class="chip" data-tab="clan">🛡️ Clan</button>${'Notification' in window && Notification.permission !== 'granted' ? '<button class="chip" data-notifs>🔔 Activer les notifications</button>' : ''}</div>
        <div class="social">
          <div class="panel">
            <form class="row" id="addF"><input id="addName" placeholder="Pseudo d’un joueur…" maxlength="16" autocomplete="off"><button class="btn primary">Ajouter</button></form>
            <div id="sugg"></div>
            ${F.incoming.length ? `<h4>Demandes reçues</h4>${F.incoming.map(u => `<div class="mini-row">${avatarHTML(u, 30)}<span>${nameHTML(u)}</span><button class="btn ok small" data-acc="${u.id}">Accepter</button><button class="btn ghost small" data-ref="${u.id}">Refuser</button></div>`).join('')}` : ''}
            ${F.outgoing.length ? `<h4>Demandes envoyées</h4>${F.outgoing.map(u => `<div class="mini-row">${avatarHTML(u, 30)}<span>${esc(u.name)}</span><small class="muted">en attente…</small></div>`).join('')}` : ''}
            <h4>Mes amis (${F.friends.length})</h4>
            ${F.friends.map(u => `<div class="mini-row friend ${hub.openChat === u.id ? 'sel' : ''}" data-chat="${u.id}">${avatarHTML(u, 34)}<span><a href="#/profil/${encodeURIComponent(u.name)}">${nameHTML(u)}</a><small class="${u.online ? 'on' : 'muted'}">${u.online ? '● En ligne' : `Vu ${ago(u.lastSeen)}`}</small>${u.room ? `<small class="friend-room">${u.room.icon} ${esc(u.room.gameName)} ${u.room.started ? '· en partie' : '· au salon'}</small>` : ''}</span>
              ${u.unread ? `<b class="badge">${u.unread}</b>` : ''}${u.room && u.room.joinable && hub.room?.code !== u.room.code ? `<button class="btn gold small" data-joinf="${u.room.code}">${u.room.started ? '👁 Rejoindre' : 'Rejoindre'}</button>` : ''}${u.online && hub.room ? `<button class="btn primary small" data-inv="${u.id}">Inviter</button>` : ''}<button class="btn ghost small" data-chatbtn="${u.id}">💬</button></div>`).join('') || '<p class="muted">Ajoutez vos amis avec leur pseudo !</p>'}
          </div>
          <div class="panel dm" id="dm">${hub.openChat ? '' : '<div class="empty-rooms" style="border:0"><b>💬 Messages privés</b>Choisissez un ami pour discuter.</div>'}</div>
        </div>`;
      el.querySelector('[data-tab]').onclick = () => { tab = 'clan'; draw(); };
      const inp = el.querySelector('#addName');
      inp.oninput = async () => { const v = inp.value.trim(); const box = el.querySelector('#sugg'); if (v.length < 2) { box.innerHTML = ''; return; } const res = await hub.api('search', { q: v }); box.innerHTML = res.filter(u => u.id !== hub.me.id).slice(0, 5).map(u => `<div class="mini-row">${avatarHTML(u, 26)}<span>${nameHTML(u)} <small class="muted">Nv ${u.level}</small></span><button class="btn small" data-addn="${esc(u.name)}">+ Ajouter</button></div>`).join(''); box.querySelectorAll('[data-addn]').forEach(b => { b.onclick = () => add(b.dataset.addn); }); };
      const add = async name => { try { F = await hub.api('addFriend', { name }); hub.friends = F; hub.toast('Demande envoyée ✔', 'ok'); draw(); } catch (e) { hub.toast(e.message, 'err'); } };
      el.querySelector('#addF').onsubmit = e => { e.preventDefault(); if (inp.value.trim()) add(inp.value.trim()); };
      el.querySelectorAll('[data-acc]').forEach(b => { b.onclick = async () => { F = await hub.api('answerFriend', { id: +b.dataset.acc, accept: true }); hub.friends = F; draw(); }; });
      el.querySelectorAll('[data-ref]').forEach(b => { b.onclick = async () => { F = await hub.api('answerFriend', { id: +b.dataset.ref, accept: false }); hub.friends = F; draw(); }; });
      el.querySelectorAll('[data-joinf]').forEach(b => { b.onclick = e => { e.stopPropagation(); hub.join(b.dataset.joinf); }; });
      el.querySelectorAll('[data-notifs]').forEach(b => { b.onclick = () => hub.notifyAsk(); });
      el.querySelectorAll('[data-inv]').forEach(b => { b.onclick = async e => { e.stopPropagation(); try { await hub.api('invite', { to: +b.dataset.inv }); hub.toast('Invitation envoyée ✔', 'ok'); } catch (er) { hub.toast(er.message, 'err'); } }; });
      el.querySelectorAll('[data-chat], [data-chatbtn]').forEach(b => { b.onclick = e => { if (e.target.closest('a,[data-inv]')) return; openChat(+(b.dataset.chat || b.dataset.chatbtn)); }; });
      if (hub.openChat) openChat(hub.openChat);
      hub.unread = F.friends.reduce((a, f) => a + f.unread, 0) + F.incoming.length; hub.badge();
    };
    const openChat = async id => {
      hub.openChat = id; const f = F.friends.find(x => x.id === id); if (!f) return;
      el.querySelectorAll('.friend').forEach(r => r.classList.toggle('sel', +r.dataset.chat === id));
      const msgs = await hub.api('conversation', { with: id }); f.unread = 0;
      const box = el.querySelector('#dm'); if (!box) return;
      box.innerHTML = `<div class="dm-head">${avatarHTML(f, 36)}<div>${nameHTML(f)}<small class="${f.online ? 'on' : 'muted'}">${f.online ? '● En ligne' : 'Hors ligne'}</small></div>
        <button class="btn ghost small" data-rm="${id}" title="Retirer des amis">Retirer</button></div><div class="dm-log"></div>
        <form class="chat-form"><input maxlength="500" placeholder="Message à ${esc(f.name)}…" autocomplete="off"><button class="btn primary">➤</button></form>`;
      const log = box.querySelector('.dm-log');
      const addMsg = m => { log.insertAdjacentHTML('beforeend', `<div class="bubble ${m.from === hub.me.id ? 'mine' : ''}">${esc(m.text)}<small>${ago(m.at)}</small></div>`); log.scrollTop = 1e9; };
      msgs.forEach(addMsg);
      box.querySelector('form').onsubmit = async e => { e.preventDefault(); const i = box.querySelector('input'); if (!i.value.trim()) return; try { addMsg(await hub.api('dm', { to: id, text: i.value })); i.value = ''; } catch (er) { hub.toast(er.message, 'err'); } };
      box.querySelector('[data-rm]').onclick = async () => { if (!confirm(`Retirer ${f.name} de vos amis ?`)) return; F = await hub.api('removeFriend', { id }); hub.friends = F; hub.openChat = null; draw(); };
      hub._dmAdd = m => { if (m.msg.from === id && document.body.contains(log)) addMsg(m.msg); };
      box.querySelector('input').focus();
      hub.unread = F.friends.reduce((a, x) => a + x.unread, 0) + F.incoming.length; hub.badge();
    };
    const drawClan = async () => {
      const c = await hub.api('clan');
      if (!alive()) return;
      if (c) {
        el.innerHTML = `<h1 class="ptitle">🛡️ Mon clan</h1><div class="chips"><button class="chip" data-tab="amis">👥 Amis</button><button class="chip on">🛡️ Clan</button></div>
          <div class="social"><div class="panel"><div class="clan-head"><span class="clan-emb">${c.emblem}</span><div><h2>[${esc(c.tag)}] ${esc(c.name)}</h2><p class="muted">${esc(c.descr || '')}</p><small class="muted">${c.members.length} membre(s) · ${c.xp} XP au total</small></div></div>
            <h4>Membres</h4>${c.members.map(u => `<a class="mini-row" href="#/profil/${encodeURIComponent(u.name)}">${avatarHTML(u, 30)}<span>${nameHTML(u)}${u.id === c.owner ? ' 👑' : ''}</span><small class="muted">Nv ${u.level}</small></a>`).join('')}
            <button class="btn danger small" data-leave style="margin-top:12px">Quitter le clan</button></div>
          <div class="panel dm"><h3>💬 Discussion du clan</h3><div class="dm-log">${c.msgs.map(m => `<div class="bubble ${m.name === hub.me.name ? 'mine' : ''}"><b>${esc(m.name)}</b> ${esc(m.text)}<small>${ago(m.at)}</small></div>`).join('')}</div>
            <form class="chat-form"><input maxlength="300" placeholder="Message au clan…"><button class="btn primary">➤</button></form></div></div>`;
        const log = el.querySelector('.dm-log'); log.scrollTop = 1e9;
        el.querySelector('form').onsubmit = async e => { e.preventDefault(); const i = el.querySelector('form input'); if (!i.value.trim()) return; try { await hub.api('clanSay', { text: i.value }); i.value = ''; } catch (er) { hub.toast(er.message, 'err'); } };
        hub._clanAdd = m => { if (document.body.contains(log)) { log.insertAdjacentHTML('beforeend', `<div class="bubble ${m.name === hub.me.name ? 'mine' : ''}"><b>${esc(m.name)}</b> ${esc(m.text)}<small>${ago(m.at)}</small></div>`); log.scrollTop = 1e9; } };
        el.querySelector('[data-leave]').onclick = async () => { if (confirm('Quitter le clan ?')) { await hub.api('leaveClan'); drawClan(); } };
      } else {
        const list = await hub.api('clans', { search: '' });
        el.innerHTML = `<h1 class="ptitle">🛡️ Clans</h1><div class="chips"><button class="chip" data-tab="amis">👥 Amis</button><button class="chip on">🛡️ Clan</button></div>
          <div class="social"><div class="panel"><h3>Rejoindre un clan</h3>${list.map(c => `<div class="mini-row"><span class="uav" style="width:32px;height:32px"><span style="background:#334155">${c.emblem}</span></span><span><b>[${esc(c.tag)}] ${esc(c.name)}</b><small class="muted">${c.members}/30 · ${c.xp} XP</small></span><button class="btn primary small" data-join="${c.id}">Rejoindre</button></div>`).join('') || '<p class="muted">Aucun clan pour l’instant.</p>'}</div>
          <form class="panel" id="newClan"><h3>Créer un clan <small class="muted">(500 🪙)</small></h3>
            <label class="fld"><span>Nom</span><input name="name" maxlength="20" required></label><label class="fld"><span>Tag (2 à 4 caractères)</span><input name="tag" maxlength="4" required style="text-transform:uppercase"></label>
            <label class="fld"><span>Description</span><input name="descr" maxlength="200"></label>
            <div class="emopick">${['🛡️', '⚔️', '🐉', '👑', '🔥', '🦁', '🐺', '🦅', '💀', '⭐', '🌙', '⚡'].map((e, i) => `<label><input type="radio" name="emblem" value="${e}" ${i ? '' : 'checked'}><span>${e}</span></label>`).join('')}</div>
            <button class="btn primary">Créer le clan</button></form></div>`;
        el.querySelectorAll('[data-join]').forEach(b => { b.onclick = async () => { try { await hub.api('joinClan', { id: +b.dataset.join }); drawClan(); } catch (e) { hub.toast(e.message, 'err'); } }; });
        el.querySelector('#newClan').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); try { await hub.api('createClan', Object.fromEntries(f)); hub.toast('🛡️ Clan créé !', 'gold'); drawClan(); } catch (er) { hub.toast(er.message, 'err'); } };
      }
      el.querySelector('[data-tab]').onclick = () => { tab = 'amis'; draw(); };
    };
    if (!hub._socialWired) {
      hub._socialWired = true;
      hub.on('dm', m => { hub._dmAdd?.(m); });
      hub.on('clan', m => { hub._clanAdd?.(m); });
      hub.on('presence', () => { if (hub.page === 'amis' && tab === 'amis') hub.api('friends').then(f => { F = f; hub.friends = f; }); });
    }
    draw();
  },

  // -------------------- PROFIL --------------------
  async profil(el, name, hub, alive) {
    if (!name && !hub.me) { el.innerHTML = `<h1 class="ptitle">👤 Profil</h1>${needLogin(hub, 'avoir un profil, des statistiques et des succès')}`; return; }
    const P = await hub.api('profile', { name: name || hub.me.name }); if (!alive()) return;
    const u = P.user, mine = hub.me?.id === u.id, gname = id => P.games[id] || id;
    const unlocked = new Map(P.achievements.map(a => [a.ach, a.at]));
    const ch = mine ? await hub.api('challenges').catch(() => []) : [];
    let tab = 'stats', cmp = null, pick = new Set(u.avatar.showcase || []);
    const showcase = (u.avatar.showcase || []).map(id => P.allAch.find(a => a.id === id)).filter(Boolean);
    const winrate = u.games ? Math.round(u.wins / u.games * 100) : 0;
    const draw = () => {
      let body = '';
      if (tab === 'stats') body = `<div class="statgrid"><div class="stat"><b>${u.games}</b>parties</div><div class="stat"><b>${u.wins}</b>victoires</div><div class="stat"><b>${winrate} %</b>de victoires</div><div class="stat"><b>${Math.round(u.playtime / 3600 * 10) / 10} h</b>de jeu</div><div class="stat"><b>${unlocked.size}</b>succès</div><div class="stat"><b>${u.rank.icon} ${u.rating}</b>cote (max ${u.peak})</div></div>
        ${P.stats.length ? `<h3>📊 Répartition des parties</h3><div class="gchart">${P.stats.slice(0, 12).map(s => { const mx = P.stats[0].played; return `<div class="gc-row"><span>${esc(gname(s.game))}</span><div class="gc-bar"><i style="width:${s.played / mx * 100}%"></i><b style="width:${s.wins / mx * 100}%"></b></div><small>${s.played} · ${s.wins}🏆</small></div>`; }).join('')}</div><small class="muted">Barre claire : parties jouées · barre dorée : victoires</small>` : ''}
        <h3>Par jeu</h3><div class="lb">${P.stats.map(s => `<div class="lb-row"><span class="nm"><b>${esc(gname(s.game))}</b><small>${s.played} partie(s)</small></span><span class="val">${s.wins} victoire(s) · ${Math.round(s.wins / s.played * 100)} %</span></div>`).join('') || '<p class="muted">Aucune partie terminée.</p>'}</div>
        ${u.favorites.length ? `<h3>⭐ Jeux favoris</h3><div class="chips">${u.favorites.map(f => `<a class="chip" href="#/jeux">${esc(gname(f))}</a>`).join('')}</div>` : ''}`;
      if (tab === 'records') body = `<div class="lb">${P.records.map(r => `<div class="lb-row"><span class="nm"><b>${esc(r.game)}</b><small>${esc(r.label)}</small></span><span class="val">${esc(fmtRec(r))}</span><small class="muted">${ago(r.at)}</small></div>`).join('') || '<p class="muted">Aucun record enregistré. Jouez connecté pour en établir !</p>'}</div>`;
      if (tab === 'history') body = `<div class="lb">${P.history.map(h => `<div class="lb-row"><b class="pos">${h.win ? '🏆' : h.place === 1 ? '🥇' : '🎮'}</b><span class="nm"><b>${esc(gname(h.game))}</b><small>${ago(h.at)} · ${h.place}e / ${h.total}${h.ranked ? ` · ⚔️ classée ${h.delta >= 0 ? '+' : ''}${h.delta}` : ''}</small></span><span class="val">${esc(h.score)}<small>+${h.xp} XP · +${h.coins} 🪙</small></span></div>`).join('') || '<p class="muted">Aucune partie pour le moment.</p>'}</div>`;
      if (tab === 'ach') body = `<p class="muted">${unlocked.size} / ${P.allAch.length} succès débloqués${mine ? ' · cliquez sur jusqu’à 3 succès débloqués pour les exposer sur votre profil' : ''}</p>${mine ? `<button class="btn small gold" data-savesc>💾 Exposer la sélection (${pick.size}/3)</button>` : ''}<div class="achgrid">${P.allAch.map(a => `<div class="ach ${unlocked.has(a.id) ? 'got' : ''} ${pick.has(a.id) ? 'picked' : ''}" ${mine && unlocked.has(a.id) ? `data-pick="${a.id}"` : ''}><span>${a.icon}</span><b>${esc(a.name)}</b><small>${esc(a.desc)}</small>${unlocked.has(a.id) ? `<small class="on">✔ ${ago(unlocked.get(a.id))}</small>` : a.coins ? `<small class="muted">🪙 ${a.coins}</small>` : ''}</div>`).join('')}</div>`;
      if (tab === 'cmp' && cmp) {
        const me = cmp.user, row = (l, a, b, fmt = v => v) => `<div class="cmp-row"><b class="${a > b ? 'win' : ''}">${fmt(a)}</b><span>${l}</span><b class="${b > a ? 'win' : ''}">${fmt(b)}</b></div>`;
        const wr = x => x.games ? Math.round(x.wins / x.games * 100) : 0;
        const games = [...new Set([...P.stats.map(s => s.game), ...cmp.stats.map(s => s.game)])];
        body = `<div class="cmp-head"><div>${avatarHTML(u, 54)}${nameHTML(u)}</div><b>VS</b><div>${avatarHTML(me, 54)}${nameHTML(me)}</div></div>
          ${row('Niveau', u.level, me.level)}${row('Parties', u.games, me.games)}${row('Victoires', u.wins, me.wins)}${row('% victoires', wr(u), wr(me), v => v + ' %')}${row('Cote', u.rating, me.rating)}${row('Succès', unlocked.size, cmp.achievements.length)}${row('Heures de jeu', Math.round(u.playtime / 360) / 10, Math.round(me.playtime / 360) / 10)}
          <h3>Jeu par jeu (victoires)</h3>${games.map(g => row(esc(gname(g)), P.stats.find(s => s.game === g)?.wins || 0, cmp.stats.find(s => s.game === g)?.wins || 0)).join('')}`;
      }
      if (tab === 'defis') body = `${hub.me.dailyReady ? `<button class="btn gold" data-daily>🎁 Récompense du jour (série : ${hub.me.streak})</button>` : `<p class="muted">✔ Récompense du jour récupérée · série de ${hub.me.streak} jour(s)</p>`}${challengesHTML(ch)}<p class="muted">Nouveaux défis chaque jour à minuit (heure UTC).</p>`;
      el.innerHTML = `<div class="prof-head panel">${avatarHTML(u, 110)}
        <div class="prof-main"><h1>${nameHTML(u)} ${P.online ? '<span class="onl">● en ligne</span>' : ''}</h1>${u.title ? `<span class="titleprev">${esc(u.title)}</span>` : ''}
          <p class="muted">${u.clan ? `🛡️ <b>[${esc(u.clan.tag)}] ${esc(u.clan.name)}</b> · ` : ''}Inscrit le ${dateFr(u.created)}</p><p class="bio">${esc(u.bio || (mine ? 'Ajoutez une description…' : ''))}</p>
          ${showcase.length ? `<div class="showcase">${showcase.map(a => `<span class="sc-ach" title="${esc(a.desc)}">${a.icon}<b>${esc(a.name)}</b></span>`).join('')}</div>` : mine && unlocked.size ? '<p class="muted"><small>Astuce : choisissez 3 succès à exposer dans l’onglet 🏆 Succès.</small></p>' : ''}
          <div class="lvl"><span class="lvlb">${u.level}</span><div style="flex:1"><div class="xpbar"><b style="width:${u.xpCur / u.xpNext * 100}%"></b></div><small class="muted">Niveau ${u.level} · ${u.xpCur} / ${u.xpNext} XP</small></div><span class="rankb" style="border-color:${u.rank.color}">${u.rank.icon} ${u.rank.name}</span></div>
          <div class="row">${mine ? '<button class="btn ghost small" data-edit>✏️ Modifier le profil</button><button class="btn ghost small" data-logout>Se déconnecter</button>' : hub.me ? `<button class="btn primary small" data-addf="${esc(u.name)}">+ Ajouter en ami</button>` : ''}</div></div></div>
        <div class="chips">${[['stats', '📊 Statistiques'], ['records', '📈 Records'], ['history', '🕘 Historique'], ['ach', '🏆 Succès'], ...(mine ? [['defis', '🎯 Défis du jour']] : hub.me ? [['cmp', '⚖️ Me comparer']] : [])].map(([k, l]) => `<button class="chip ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
        <div class="panel">${body}</div>`;
      el.querySelectorAll('[data-tab]').forEach(b => { b.onclick = async () => { tab = b.dataset.tab; if (tab === 'cmp' && !cmp) cmp = await hub.api('profile', { name: hub.me.name }); draw(); }; });
      el.querySelectorAll('[data-pick]').forEach(b => { b.onclick = () => { const id = b.dataset.pick; pick.has(id) ? pick.delete(id) : pick.size < 3 ? pick.add(id) : hub.toast('3 succès maximum', 'err'); draw(); }; });
      el.querySelector('[data-savesc]')?.addEventListener('click', async () => { try { await hub.api('updateProfile', { showcase: [...pick] }); hub.toast('Vitrine mise à jour ✔', 'ok'); hub.refresh(); } catch (er) { hub.toast(er.message, 'err'); } });
      el.querySelector('[data-logout]')?.addEventListener('click', () => hub.logout());
      el.querySelector('[data-addf]')?.addEventListener('click', async e => { try { await hub.api('addFriend', { name: e.target.dataset.addf }); hub.toast('Demande d’ami envoyée ✔', 'ok'); } catch (er) { hub.toast(er.message, 'err'); } });
      el.querySelector('[data-edit]')?.addEventListener('click', () => editProfile(el, u, hub));
      wireDaily(el, hub);
    };
    draw();
  },

  // -------------------- ÉDITEUR DE CARTES (Arène Néon) --------------------
  async editeur(el, param, hub, alive) {
    const TOOLS = [['mur', '🧱', 'Mur', { h: 4 }], ['caisse', '📦', 'Caisse', { h: 2 }], ['bloc', '🟪', 'Plateforme', { h: 3 }], ['colonne', '🏛️', 'Colonne', { h: 8 }],
      ['spawn', '🧍', 'Apparition'], ['health', '💚', 'Soin'], ['armor', '💙', 'Armure'], ['quad', '💥', 'Dégâts ×3'], ['mega', '💗', 'Méga-vie'], ['pad', '🦘', 'Tremplin'], ['gomme', '🧽', 'Gomme']];
    const COL = { cyan: '#22d3ee', magenta: '#e879f9', yellow: '#facc15', lime: '#a3e635' };
    let M = { size: 80, boxes: [], spawns: [], pads: [], pickups: [] }, name = 'Ma carte', code = '', tool = 'mur', color = 'cyan', H = 4, Y = 0, hist = [], drag = null, hover = null;
    const load = async c => { try { const r = await hub.api('mapGet', { code: c }); M = r.map; name = r.name; code = r.mine ? c.toUpperCase() : ''; hist = []; draw(); hub.toast(`Carte « ${r.name} » chargée`, 'ok'); } catch (e) { hub.toast(e.message, 'err'); } };
    el.innerHTML = `<section class="page-hero"><div><span class="kicker">Arène Néon</span><h1 class="ptitle">🛠️ Éditeur de cartes</h1><p class="muted">Dessinez votre arène vue du dessus : cliquez-glissez pour poser murs et plateformes, cliquez pour placer apparitions, bonus et tremplins. Enregistrez pour obtenir un <b>code</b>, puis jouez-la avec vos amis (Arène → Carte perso).</p></div></section>
      <div class="editor">
        <div class="panel ed-tools">
          <div class="ed-grid">${TOOLS.map(([k, ic, l]) => `<button class="ed-tool" data-tool="${k}" title="${l}"><span>${ic}</span>${l}</button>`).join('')}</div>
          <label>Couleur</label><div class="ed-cols">${Object.entries(COL).map(([k, c]) => `<button data-col="${k}" style="background:${c}"></button>`).join('')}</div>
          <label>Hauteur : <b id="edH"></b> m</label><input type="range" id="edHr" min="0.5" max="12" step="0.5">
          <label>Altitude (pont, étage) : <b id="edY"></b> m</label><input type="range" id="edYr" min="0" max="10" step="0.5" value="0">
          <label>Taille de l’arène</label><div class="seg" id="edSize">${[60, 80, 100].map(n => `<button type="button" data-size="${n}">${n} m</button>`).join('')}</div>
          <p class="muted" style="font-size:12px">Clic droit : effacer · Ctrl+Z : annuler · ${'<span id="edCount"></span>'}</p>
          <button class="btn ghost small" data-clear>🗑️ Tout effacer</button>
        </div>
        <div class="panel ed-canvas"><canvas id="edCv" width="720" height="720"></canvas></div>
        <div class="panel ed-side">
          <label>Nom de la carte</label><input id="edName" maxlength="40">
          <div class="row"><button class="btn primary" data-save>💾 Enregistrer</button><button class="btn gold" data-play>▶ Jouer</button></div>
          <div id="edCode" class="ed-code"></div>
          <label>Charger par code</label><form class="row" id="edLoad"><input id="edLc" maxlength="6" placeholder="ABCDE" style="text-transform:uppercase"><button class="btn small">Charger</button></form>
          <h4>📁 Mes cartes</h4><div id="edMine" class="ed-list"></div>
          <h4>🌍 Cartes de la communauté</h4><div id="edRecent" class="ed-list"></div>
        </div>
      </div>`;
    const cv = el.querySelector('#edCv'), g = cv.getContext('2d');
    const k = () => cv.width / M.size, toW = (px, py) => { const r = cv.getBoundingClientRect(); return { x: Math.round(((px - r.left) / r.width * cv.width / k() - M.size / 2) * 2) / 2, z: Math.round(((py - r.top) / r.height * cv.height / k() - M.size / 2) * 2) / 2 }; };
    const toC = (x, z) => [(x + M.size / 2) * k(), (z + M.size / 2) * k()];
    function draw() {
      if (!alive()) return;
      g.fillStyle = '#0b0a24'; g.fillRect(0, 0, cv.width, cv.height);
      g.strokeStyle = 'rgba(99,102,241,.18)'; g.lineWidth = 1; for (let i = 0; i <= M.size; i += 2) { const p = i * k(); g.beginPath(); g.moveTo(p, 0); g.lineTo(p, cv.height); g.moveTo(0, p); g.lineTo(cv.width, p); g.stroke(); }
      g.strokeStyle = 'rgba(232,121,249,.8)'; g.lineWidth = 4; g.strokeRect(2, 2, cv.width - 4, cv.height - 4);
      for (const b of M.boxes.slice().sort((a, c) => (a.y + a.h) - (c.y + c.h))) { const [x, y] = toC(b.x - b.w / 2, b.z - b.d / 2), c = COL[b.c] || COL.cyan; g.fillStyle = c + Math.round(40 + Math.min(1, (b.y + b.h) / 12) * 150).toString(16).padStart(2, '0'); g.fillRect(x, y, b.w * k(), b.d * k()); g.strokeStyle = c; g.lineWidth = 2; g.strokeRect(x, y, b.w * k(), b.d * k()); if (b.w * k() > 26 && b.d * k() > 16) { g.fillStyle = '#fff'; g.font = '600 11px Inter'; g.textAlign = 'center'; g.fillText(b.y ? `${b.y}→${b.y + b.h} m` : `${b.h} m`, x + b.w * k() / 2, y + b.d * k() / 2 + 4); } }
      const icon = (x, z, t) => { const [cx, cy] = toC(x, z); g.font = '20px serif'; g.textAlign = 'center'; g.fillText(t, cx, cy + 7); };
      for (const p of M.spawns) icon(p.x, p.z, '🧍'); for (const p of M.pads) icon(p.x, p.z, '🦘');
      for (const p of M.pickups) icon(p.x, p.z, { health: '💚', armor: '💙', quad: '💥', mega: '💗' }[p.type]);
      if (drag) { const a = drag.a, b = drag.b, [x, y] = toC(Math.min(a.x, b.x), Math.min(a.z, b.z)); g.strokeStyle = '#fff'; g.setLineDash([6, 4]); g.strokeRect(x, y, Math.max(0.5, Math.abs(b.x - a.x)) * k(), Math.max(0.5, Math.abs(b.z - a.z)) * k()); g.setLineDash([]); }
      if (hover) { const [x, y] = toC(hover.x, hover.z); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
      el.querySelector('#edH').textContent = H; el.querySelector('#edY').textContent = Y; el.querySelector('#edHr').value = H;
      el.querySelector('#edCount').textContent = `${M.boxes.length} blocs · ${M.spawns.length} apparitions`;
      el.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === tool));
      el.querySelectorAll('[data-col]').forEach(b => b.classList.toggle('on', b.dataset.col === color));
      el.querySelectorAll('[data-size]').forEach(b => b.classList.toggle('on', +b.dataset.size === M.size));
      el.querySelector('#edName').value = name;
      el.querySelector('#edCode').innerHTML = code ? `Code : <b>${code}</b> <button class="btn ghost small" data-copy>Copier</button>` : '<span class="muted">Pas encore enregistrée</span>';
      el.querySelector('[data-copy]')?.addEventListener('click', () => { navigator.clipboard?.writeText(code); hub.toast('Code copié ✔', 'ok'); });
    }
    const snap = () => { hist.push(JSON.stringify(M)); if (hist.length > 60) hist.shift(); };
    const erase = p => { snap(); const d = (a) => Math.hypot(a.x - p.x, a.z - p.z) < 1.5; const n0 = M.spawns.length + M.pads.length + M.pickups.length; M.spawns = M.spawns.filter(q => !d(q)); M.pads = M.pads.filter(q => !d(q)); M.pickups = M.pickups.filter(q => !d(q)); if (n0 === M.spawns.length + M.pads.length + M.pickups.length) { const i = M.boxes.map((b, i) => [b, i]).filter(([b]) => Math.abs(p.x - b.x) <= b.w / 2 && Math.abs(p.z - b.z) <= b.d / 2).sort((a, c) => (c[0].y + c[0].h) - (a[0].y + a[0].h))[0]?.[1]; if (i != null) M.boxes.splice(i, 1); } };
    const isBox = t => ['mur', 'caisse', 'bloc', 'colonne'].includes(t);
    cv.oncontextmenu = e => { e.preventDefault(); erase(toW(e.clientX, e.clientY)); draw(); };
    cv.onpointerdown = e => { if (e.button === 2) return; const p = toW(e.clientX, e.clientY); cv.setPointerCapture(e.pointerId);
      if (tool === 'gomme') { erase(p); draw(); return; }
      if (isBox(tool)) { drag = { a: p, b: p }; draw(); return; }
      snap();
      if (tool === 'spawn') { if (M.spawns.length >= 24) return hub.toast('24 apparitions maximum', 'err'); M.spawns.push(p); }
      else if (tool === 'pad') { if (M.pads.length >= 12) return hub.toast('12 tremplins maximum', 'err'); M.pads.push(p); }
      else { if (M.pickups.length >= 20) return hub.toast('20 bonus maximum', 'err'); M.pickups.push({ type: tool, ...p }); }
      draw(); };
    cv.onpointermove = e => { hover = toW(e.clientX, e.clientY); if (drag) drag.b = hover; draw(); };
    cv.onpointerup = () => { if (!drag) return; const a = drag.a, b = drag.b; drag = null;
      let w = Math.abs(b.x - a.x), d = Math.abs(b.z - a.z);
      if (tool === 'colonne') { w = d = Math.max(1.5, Math.min(w, d) || 1.5); }
      else if (tool === 'mur') { if (w < d) w = Math.max(w, 1); else d = Math.max(d, 1); }
      else { w = Math.max(w, 1.5); d = Math.max(d, 1.5); }
      if (M.boxes.length >= 300) { hub.toast('300 blocs maximum', 'err'); draw(); return; }
      snap(); M.boxes.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, w, d, h: H, y: Y, c: color }); draw(); };
    el.querySelectorAll('[data-tool]').forEach(b => { b.onclick = () => { tool = b.dataset.tool; const T = TOOLS.find(t => t[0] === tool); if (T[3]) H = T[3].h; draw(); }; });
    el.querySelectorAll('[data-col]').forEach(b => { b.onclick = () => { color = b.dataset.col; draw(); }; });
    el.querySelectorAll('[data-size]').forEach(b => { b.onclick = () => { M.size = +b.dataset.size; draw(); }; });
    el.querySelector('#edHr').oninput = e => { H = +e.target.value; draw(); };
    el.querySelector('#edYr').oninput = e => { Y = +e.target.value; draw(); };
    el.querySelector('#edName').oninput = e => { name = e.target.value; };
    el.querySelector('[data-clear]').onclick = () => { if (confirm('Effacer toute la carte ?')) { snap(); M = { size: M.size, boxes: [], spawns: [], pads: [], pickups: [] }; draw(); } };
    const keyU = e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && hist.length && document.activeElement?.tagName !== 'INPUT') { M = JSON.parse(hist.pop()); draw(); } };
    addEventListener('keydown', keyU); const t0 = setInterval(() => { if (!alive()) { removeEventListener('keydown', keyU); clearInterval(t0); } }, 1000);
    const save = async () => { if (!hub.me) { hub.openAuth('register'); return null; } try { const r = await hub.api('mapSave', { map: M, name, code }); code = r.code; draw(); hub.toast(`💾 Carte enregistrée : code ${code}`, 'ok'); list(); return code; } catch (e) { hub.toast(e.message, 'err'); return null; } };
    el.querySelector('[data-save]').onclick = save;
    el.querySelector('[data-play]').onclick = async () => { if (M.spawns.length < 2) return hub.toast('Placez au moins 2 points d’apparition 🧍', 'err'); const c = await save(); if (c) hub.create('arena', { map: 'custom', customMap: c, bots: 3 }); };
    el.querySelector('#edLoad').onsubmit = e => { e.preventDefault(); const c = el.querySelector('#edLc').value.trim(); if (c) load(c); };
    async function list() {
      const L = await hub.api('mapList').catch(() => ({ mine: [], recent: [] })); if (!alive()) return;
      const row = m => `<div class="mini-row"><span><b>${esc(m.name)}</b><small class="muted"> ${m.code} · ${esc(m.author)} · ${m.boxes} blocs</small></span><button class="btn small" data-ld="${m.code}">Ouvrir</button>${m.mine ? `<button class="btn ghost small" data-del="${m.code}">✕</button>` : ''}</div>`;
      el.querySelector('#edMine').innerHTML = hub.me ? (L.mine.map(row).join('') || '<p class="muted">Aucune carte enregistrée.</p>') : '<p class="muted">Connectez-vous pour enregistrer vos cartes.</p>';
      el.querySelector('#edRecent').innerHTML = L.recent.map(row).join('') || '<p class="muted">Soyez le premier à publier une carte !</p>';
      el.querySelectorAll('[data-ld]').forEach(b => { b.onclick = () => load(b.dataset.ld); });
      el.querySelectorAll('[data-del]').forEach(b => { b.onclick = async () => { if (!confirm('Supprimer cette carte ?')) return; await hub.api('mapDelete', { code: b.dataset.del }); if (code === b.dataset.del) code = ''; list(); draw(); }; });
    }
    if (param) await load(param);
    draw(); list();
  },

  // -------------------- PASSE DE SAISON --------------------
  async passe(el, _, hub, alive) {
    if (!hub.me) { el.innerHTML = `<section class="page-hero"><div><span class="kicker">Saison</span><h1 class="ptitle">🎟️ Passe de saison</h1></div></section>${needLogin(hub, 'progresser dans le passe de saison')}`; return; }
    const draw = P => {
      const pct = Math.min(1, (P.pxp % P.per) / P.per) * 100;
      el.innerHTML = `<section class="page-hero"><div><span class="kicker">Saison ${esc(P.season)} · se termine dans ${left(P.ends - Date.now())}</span><h1 class="ptitle">🎟️ Passe de saison</h1>
        <p class="muted">Chaque partie terminée fait avancer le passe (+30, +30 en cas de victoire, +15 en classé). 30 paliers : pièces et objets exclusifs aux paliers 5, 10, 15, 20, 25 et 30.</p></div>
        <div class="panel" style="min-width:260px"><b style="font-size:28px;font-family:var(--font-title)">Palier ${P.tier} / 30</b><div class="xpbar" style="height:12px"><b style="width:${P.tier >= 30 ? 100 : pct}%"></b></div><small class="muted">${P.tier >= 30 ? 'Passe terminé, bravo !' : `${P.pxp % P.per} / ${P.per} XP vers le palier ${P.tier + 1}`}</small></div></section>
        <div class="pass-track">${P.tiers.map(t => `<div class="pass-t ${t.unlocked ? 'on' : ''} ${t.item ? 'big' : ''} ${t.claimed ? 'done' : ''}"><span class="n">${t.n}</span><span class="ic">${t.item ? t.itemIcon : '🪙'}</span><b>${t.item ? esc(t.itemName) : `${t.coins} pièces`}</b>${t.item ? `<small>+ ${t.coins} 🪙</small>` : ''}
          ${t.claimed ? '<span class="muted">✔ Récupéré</span>' : t.unlocked ? `<button class="btn gold small" data-claim-tier="${t.n}">Récupérer</button>` : '<span class="muted">🔒</span>'}</div>`).join('')}</div>`;
      el.querySelectorAll('[data-claim-tier]').forEach(b => { b.onclick = async () => { try { const r = await hub.api('passClaim', { n: +b.dataset.claimTier }); hub.toast('🎁 Récompense récupérée !', 'gold'); hub.refreshMe?.(); draw(r); } catch (e) { hub.toast(e.message, 'err'); } }; });
      el.querySelector('.pass-t.on:not(.done)')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    };
    const P = await hub.api('pass'); if (!alive()) return; draw(P);
  },

  // -------------------- ACTUALITÉS --------------------
  async actus(el, _, hub) {
    const N = await hub.api('news');
    el.innerHTML = `<h1 class="ptitle">📰 Actualités</h1><div class="news">${N.news.map(n => `<article class="panel"><span class="tag">${esc(n.tag)}</span> <small class="muted">${dateFr(n.date)}</small><h2>${esc(n.title)}</h2><p>${esc(n.text)}</p></article>`).join('')}</div>`;
  },

  // -------------------- AIDE --------------------
  async support(el, _, hub) {
    const N = await hub.api('news');
    el.innerHTML = `<h1 class="ptitle">🛟 Aide et contact</h1><div class="support"><div><h2>Questions fréquentes</h2>${N.faq.map(([q, a]) => `<details class="panel faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
      <form class="panel" id="ticket"><h2>Nous contacter</h2><p class="muted">Un bug, une idée de jeu, un problème de compte ? Écrivez-nous.</p>
        <label class="fld"><span>Votre nom</span><input name="name" maxlength="40" value="${esc(hub.me?.name || '')}"></label>
        <label class="fld"><span>E-mail ou Discord (pour vous répondre)</span><input name="contact" maxlength="80"></label>
        <label class="fld"><span>Sujet</span><select name="subject"><option>Bug</option><option>Idée / suggestion</option><option>Problème de compte</option><option>Signaler un joueur</option><option>Autre</option></select></label>
        <label class="fld"><span>Message</span><textarea name="text" rows="6" maxlength="2000" required></textarea></label>
        <button class="btn primary">Envoyer</button></form></div>`;
    el.querySelector('#ticket').onsubmit = async e => { e.preventDefault(); try { await hub.api('ticket', Object.fromEntries(new FormData(e.target))); e.target.reset(); hub.toast('Merci ! Message envoyé ✔', 'ok'); } catch (er) { hub.toast(er.message, 'err'); } };
  },
};
PAGES.profile = PAGES.profil;
PAGES.admin = (el, param, hub, alive) => adminPage(el, param, hub, alive);

function fmtRec(r) {
    const f = { 'zombie:wave': v => `Vague ${v}`, 'towers:wave': v => `Vague ${v}`, 'quest:level': v => `Niveau ${v}`, 'blackjack:chips': v => `🪙 ${v}`, 'poker:chips': v => `🪙 ${v}`, 'empire:worth': v => `${v} €` }[r.key];
  return f ? f(r.value) : String(r.value);
}

// Éditeur d'avatar et de description
const FREE = ['😎', '🦊', '🐼', '🐸', '🦁', '🐙', '🤖', '👾', '🐱', '🐶', '🐵', '🦄', '🐲', '👻', '🎃', '🧙', '🥷', '🧛', '🧜', '🦖', '🐧', '🦉', '🐯', '🐨', '🍕', '⚽', '🎮', '🚀', '🌈', '🔥', '⭐', '💀', '🛡️', '⚔️', '🏰', '🐉', '👑'];
const PREMIUM = { emoji_dragon: '🐲', emoji_unicorn: '🦄', emoji_ninja: '🥷', emoji_crown: '👑', emoji_alien: '👽', emoji_wizard: '🧙‍♂️', emoji_vampire: '🧛', emoji_robot: '🦾', emoji_ghost: '👻', emoji_phoenix: '🐦‍🔥' };
const BGS = ['#6366f1', '#ec4899', '#14b8a6', '#f59e0b', '#ef4444', '#22c55e', '#0ea5e9', '#a855f7', '#64748b', '#111827', '#f97316', '#84cc16'];
function editProfile(el, u, hub) {
  const premium = ['🐲', '🦄', '🥷', '👑', '👽', '🧙‍♂️', '🧛', '🦾', '👻', '🐦‍🔥'];
  const ownedEm = (hub.me.owned || []).filter(i => i.startsWith('emoji_'));
  let av = { ...u.avatar };
  const d = document.createElement('div'); d.className = 'modal';
  const draw = () => {
    d.innerHTML = `<div class="panel modal-box"><h2>✏️ Modifier mon profil</h2><div class="row" style="align-items:center">${avatarHTML({ ...u, avatar: av }, 90)}<div class="muted">Choisissez un personnage et une couleur de fond. Plus d’avatars et de cadres dans la <a href="#/boutique/emoji">boutique</a> !</div></div>
      <h4>Personnage</h4><div class="emogrid">${[...new Set([...FREE.filter(e => !premium.includes(e)), ...ownedEm.map(i => PREMIUM[i]).filter(Boolean)])].map(e => `<button class="${av.emoji === e ? 'on' : ''}" data-e="${e}">${e}</button>`).join('')}</div>
      <h4>Fond</h4><div class="emogrid">${BGS.map(c => `<button class="${av.bg === c ? 'on' : ''}" data-bg="${c}" style="background:${c}"></button>`).join('')}</div>
      <h4>Description</h4><textarea id="bio" maxlength="200" rows="3">${esc(u.bio || '')}</textarea>
      <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn ghost" data-x>Annuler</button><button class="btn primary" data-save>Enregistrer</button></div></div>`;
    d.querySelectorAll('[data-e]').forEach(b => { b.onclick = () => { av.emoji = b.dataset.e; draw(); }; });
    d.querySelectorAll('[data-bg]').forEach(b => { b.onclick = () => { av.bg = b.dataset.bg; draw(); }; });
    d.querySelector('[data-x]').onclick = () => d.remove();
    d.querySelector('[data-save]').onclick = async () => { try { await hub.api('updateProfile', { avatar: av, bio: d.querySelector('#bio').value }); d.remove(); hub.toast('Profil enregistré ✔', 'ok'); hub.refresh(); } catch (e) { hub.toast(e.message, 'err'); } };
  };
  draw(); document.body.appendChild(d);
}
