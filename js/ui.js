/* FTMaster — l'interface : navigation, vues, fiches, fenêtres, notifications. */
(function (FT) {
  'use strict';
  const $ = FT.$, $$ = FT.$$, G = FT.G, A = FT.Art, S = FT.Snd;
  const UI = FT.UI = {};
  let cur = { v: 'home', p: {} };
  const NAV = [['home', 'Pochettes', 'pack'], ['col', 'Collection', 'cards'], ['play', 'Jouer', 'play'], ['market', 'Marché', 'shop'], ['profile', 'Profil', 'user']];
  const NAV_OF = { home: 'home', col: 'col', alb: 'col', set: 'col', play: 'play', tour: 'play', deck: 'play', exp: 'play', market: 'market', profile: 'profile' };
  const esc = FT.esc, fmt = FT.fmt;

  /* ---------- notifications ---------- */
  UI.toast = function (text, icon, color, onClick) {
    const t = document.createElement(onClick ? 'button' : 'div');
    t.className = 'toast' + (onClick ? ' act' : '');
    t.style.setProperty('--tc', color || '#7c8cff');
    t.innerHTML = FT.icon(icon || 'sparkle') + '<span>' + esc(text) + '</span>' + (onClick ? FT.icon('next') : '');
    if (onClick) t.onclick = function () { t.remove(); onClick(); };
    $('#toasts').appendChild(t);
    const life = onClick ? 7000 : 2800;
    setTimeout(function () { t.classList.add('out'); }, life);
    setTimeout(function () { t.remove(); }, life + 500);
  };
  // notification du système (si le joueur l'a activée et que la page est en arrière-plan)
  UI.wishToast = function (id) {
    const c = FT.card(id);
    UI.toast('Souhait exaucé : ' + c.name + ' rejoint ta collection !', 'sparkle', '#ffd36b', function () { UI.cardDetail(id); });
    UI.sysNotify('Souhait exaucé !', c.name + ' rejoint ta collection.');
  };
  FT.on('wish', function (d) { UI.wishToast(d.id); });
  UI.sysNotify = function (title, body) {
    try {
      if (!G.settings().notif || !('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
      const n = new Notification(title, { body: body, tag: 'ftmaster-' + title });
      n.onclick = function () { try { window.focus(); } catch (e) {} n.close(); };
    } catch (e) { /* notifications indisponibles ici */ }
  };
  FT.on('toast', function (d) { UI.toast(d.text, d.icon, d.color); });

  /* ---------- fenêtres ---------- */
  const queue = [];
  UI.modal = function (html, opt) {
    opt = opt || {};
    const m = $('#modal');
    m.hidden = false;
    m.innerHTML = '<div class="mBack" data-close></div><div class="mBox ' + (opt.cls || '') + '" role="dialog" aria-modal="true"><button class="iconbtn mX" data-close aria-label="Fermer">' + FT.icon('close') + '</button>' + html + '</div>';
    $$('[data-close]', m).forEach(function (b) { b.addEventListener('click', UI.closeModal); });
    m.querySelector('.mBox').animate([{ transform: 'translateY(18px) scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
    UI._onClose = opt.onClose || null;
    return m.querySelector('.mBox');
  };
  UI.closeModal = function () {
    const m = $('#modal');
    if (m.hidden) return;
    m.hidden = true; m.innerHTML = '';
    const f = UI._onClose; UI._onClose = null;
    if (f) f();
    setTimeout(nextQueued, 120);
  };
  UI.isModal = function () { return !$('#modal').hidden; };
  function nextQueued() {
    // rien par-dessus une ouverture, un duel ou un quiz en cours : on attend le récapitulatif ou la fermeture
    const ov = $('#ov');
    if (UI.isModal() || !ov.hidden && !ov.querySelector('.opSum')) return;
    const f = queue.shift();
    if (f) f();
  }
  UI.later = function (fn) { queue.push(fn); if (!UI.isModal()) setTimeout(nextQueued, 60); };
  UI.flush = function (ms) { if (queue.length) setTimeout(nextQueued, ms || 60); };
  UI.confirm = function (title, text, ok, fn) {
    UI.modal('<h2>' + esc(title) + '</h2><p class="muted">' + esc(text) + '</p><div class="mBtns"><button class="btn" data-close>Annuler</button><button class="btn danger" id="cfOk">' + esc(ok) + '</button></div>', { cls: 'small' });
    $('#cfOk').onclick = function () { UI.closeModal(); fn(); };
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && UI.isModal()) UI.closeModal(); });

  /* ---------- en-tête et navigation ---------- */
  function navHTML() {
    return NAV.map(function (n) {
      const er = n[0] === 'play' ? G.expReady() : 0, fr = n[0] === 'profile' && FT.Social.state === 'on' ? FT.Social.incoming().length : 0;
      const badge = n[0] === 'home' && G.totalPacks() ? '<span class="nb">' + G.totalPacks() + '</span>' : n[0] === 'col' && G.freshCount() ? '<span class="nb dot"></span>' : er ? '<span class="nb" title="Escapade terminée">' + er + '</span>' : fr ? '<span class="nb" title="Demande d’ami">' + fr + '</span>' : '';
      return '<button class="nv' + (NAV_OF[cur.v] === n[0] ? ' on' : '') + '" data-v="' + n[0] + '">' + FT.icon(n[2]) + '<span>' + n[1] + '</span>' + badge + '</button>';
    }).join('');
  }
  function header() {
    const xi = G.xpInfo();
    $('#chipLv').innerHTML = '<span class="ring" style="--p:' + (xi.into / xi.need).toFixed(3) + '"><b>' + xi.level + '</b></span><span class="lvT">' + esc(G.title()) + '</span>';
    $('#chipEcu').innerHTML = FT.icon('coin') + '<b>' + fmt(G.ecus()) + '</b>';
    const n = G.inv('decouverte'), ms = G.msToNext();
    $('#chipPk').innerHTML = FT.icon('pack') + '<b>' + n + '</b><small id="pkTimer">' + (ms ? FT.dur(ms) : 'plein') + '</small>';
    $('#navTop').innerHTML = navHTML();
    $('#nav').innerHTML = navHTML();
    $$('.nv').forEach(function (b) { b.onclick = function () { S.tab(); UI.go(b.dataset.v); }; });
    const er = G.expReady(), fr = FT.Social.state === 'on' ? FT.Social.incoming().length : 0;
    document.title = (er + fr ? '(' + (er + fr) + ') ' : '') + 'FTMaster';
  }
  UI.header = header;
  FT.on('change', function () { header(); });

  UI.go = function (v, p) {
    if (v === 'market' && !G.unlocked('market')) { lockedToast('market'); return; }
    cur = { v: v, p: p || {} };
    if (FT.MapView) FT.MapView.unmount();
    render();
    window.scrollTo(0, 0);
    try { history.replaceState(null, '', '#' + v); } catch (e) {}
  };
  UI.refresh = function () { const y = window.scrollY; render(); window.scrollTo(0, y); UI.flush(); };
  function render() {
    header();
    if ($('#ov').hidden) viewPresence();
    const el = $('#view');
    const f = VIEWS[cur.v] || VIEWS.home;
    el.className = 'view v-' + cur.v;
    el.innerHTML = f(cur.p);
    if (AFTER[cur.v]) AFTER[cur.v](cur.p, el);
    $$('[data-go]', el).forEach(function (b) { b.addEventListener('click', function () { S.click(); UI.go(b.dataset.go, b.dataset.p ? JSON.parse(b.dataset.p) : {}); }); });
    $$('[data-card]', el).forEach(function (b) { b.addEventListener('click', function () { UI.cardDetail(b.dataset.card); }); });
  }
  function lockedToast(k) { UI.toast(FT.UNLOCK_NAMES[k] + ' : se débloque au niveau ' + FT.UNLOCK[k], 'lock', '#8784b4'); }
  UI.lockedToast = lockedToast;
  function goP(v, p) { return ' data-go="' + v + '" data-p=\'' + JSON.stringify(p).replace(/'/g, '&#39;') + '\''; }
  function bar(n, t, color) { const p = t ? n / t : 0; return '<div class="bar" style="--bc:' + (color || 'var(--blue)') + '"><i style="width:' + (p * 100).toFixed(2) + '%"></i></div>'; }
  function pct(n, t) { const p = t ? n / t * 100 : 0; return p > 0 && p < 0.1 ? '< 0,1 %' : FT.fmt1(p, 1) + ' %'; }

  const VIEWS = {}, AFTER = {};

  /* ---------- accueil : les pochettes ---------- */
  VIEWS.home = function () {
    const n = G.inv('decouverte'), max = G.maxFree(), ms = G.msToNext(), pity = G.pity();
    const others = G.invList().filter(function (t) { return t !== 'decouverte'; });
    const ds = G.dailyState();
    const qs = G.quests();
    const owned = G.distinct();
    const er = G.expReady();
    let h = er ? '<button class="backBanner"' + goP('exp', {}) + '>' + FT.icon('compass') + '<span><b>' + (er > 1 ? er + ' voyageurs sont de retour' : 'Ton voyageur est de retour') + '</b> d’escapade avec des communes à récupérer.</span>' + FT.icon('next') + '</button>' : '';
    h += '<section class="hero">'
      + '<div class="heroPack">' + FT.FX.packArt('decouverte', 'hero' + (n ? ' ready' : '')) + '<span class="heroCnt">' + n + '<small>/' + max + '</small></span></div>'
      + '<div class="heroInfo"><div class="kicker">' + FT.icon('sparkle') + ' Chaque commune de France est une carte</div>'
      + '<h1>Pochettes Découverte</h1>'
      + '<p class="muted">Une pochette de 5 cartes arrive gratuitement toutes les 10 minutes, jusqu’à ' + max + ' en réserve. Plus une commune est peuplée, plus sa carte est rare.</p>'
      + '<div class="timer"><span class="tring" id="hRing" style="--p:' + G.cycle().toFixed(3) + '"></span><span id="hTimer">' + (ms ? 'Prochaine pochette dans <b>' + FT.dur(ms) + '</b>' : '<b>Réserve pleine</b> : ouvre-les vite !') + '</span></div>'
      + '<div class="heroBtns"><button class="btn primary big" id="hOpen"' + (n ? '' : ' disabled') + '>' + FT.icon('pack') + ' Ouvrir une pochette</button>'
      + (n >= 2 ? '<button class="btn big" data-many="decouverte" data-n="' + Math.min(n, 5) + '">×' + Math.min(n, 5) + '</button>' : '')
      + (n > 5 ? '<button class="btn big" data-many="decouverte" data-n="' + Math.min(n, 10) + '">×' + Math.min(n, 10) + '</button>' : '') + '</div>'
      + '<div class="pity">' + FT.icon('star') + ' Garanties : Épique d’ici <b>' + pity.e + '</b> pochettes · Légendaire <b>' + pity.l + '</b> · Mythique <b>' + pity.m + '</b></div>'
      + '</div></section>';
    if (others.length) {
      h += '<section><h2 class="sec">Tes autres pochettes</h2><div class="packRow">' + others.map(function (t) {
        const k = G.inv(t);
        return '<div class="packCol"><button class="packItem" data-open="' + t + '">' + FT.FX.packArt(t, 'small') + '<span class="pkCnt">×' + k + '</span><span class="pkOpen">Ouvrir</span></button>'
          + (k >= 2 ? '<button class="btn sm manyB" data-many="' + t + '" data-n="' + Math.min(k, 10) + '">Ouvrir ×' + Math.min(k, 10) + '</button>' : '') + '</div>';
      }).join('') + '</div></section>';
    }
    h += '<section class="grid2">';
    h += '<div class="panel daily"><h2 class="sec">' + FT.icon('gift') + ' Récompense du jour</h2><div class="days">' + FT.DAILY.map(function (d, k) {
      const done = k < ds.idx || (!ds.can && k === ds.idx - 1) , now = ds.can && k === ds.idx;
      return '<div class="day' + (k < (ds.can ? ds.idx : ds.idx) ? ' done' : '') + (now ? ' now' : '') + '"><small>J' + (k + 1) + '</small>' + (d.ecus ? FT.icon('coin') + '<b>' + fmt(d.ecus) + '</b>' : FT.icon('pack') + '<b>' + (d.n > 1 ? d.n + '× ' : '') + FT.PACKS[d.pack].short + '</b>') + '</div>';
    }).join('') + '</div>'
      + (ds.can ? '<button class="btn gold" id="hDaily">' + FT.icon('gift') + ' Récupérer le jour ' + (ds.idx + 1) + '</button>' : '<p class="muted sm">Reviens demain pour le jour ' + (ds.idx % 7 + 1) + '. Série : ' + ds.streak + ' jour' + (ds.streak > 1 ? 's' : '') + '.</p>') + '</div>';
    h += '<div class="panel quests"><h2 class="sec">' + FT.icon('check') + ' Quêtes du jour</h2>' + qs.map(function (q) {
      return '<div class="quest' + (q.done ? ' done' : '') + '"><div class="qt">' + esc(q.q.text) + '</div>' + bar(q.prog, q.q.goal, q.done ? 'var(--mint)' : 'var(--blue)') + '<div class="qp">' + q.prog + '/' + q.q.goal + '</div></div>';
    }).join('') + '<p class="muted sm">Chaque quête : +' + FT.QUEST_ECUS + ' écus et +' + FT.QUEST_XP + ' XP. Les trois : une Pochette Grandes Villes' + (G.questBonus() ? ' (obtenue !)' : '') + '.</p></div>';
    h += '</section>';
    // l'échelle des raretés
    h += '<section class="panel ladder"><div class="ladHead"><h2 class="sec">' + FT.icon('people') + ' L’échelle des raretés</h2><div class="muted sm">' + fmt(owned) + ' / ' + fmt(FT.RANKED_N) + ' communes · ' + pct(owned, FT.RANKED_N) + '</div></div>'
      + bar(owned, FT.RANKED_N, 'linear-gradient(90deg,var(--blue),var(--violet),var(--red))')
      + '<div class="lad">' + [6, 5, 4, 3, 2, 1, 0].map(function (r) {
        const R = FT.rar(r), tot = FT.pool('all')[r].ids.length, own = G.ownedOfRarity(r);
        return '<div class="lr" style="--rc:' + R.color + '">' + A.gem(R.color) + '<b class="ln">' + R.name + '</b><span class="lrng">' + FT.Quiz.rangeTxt(r) + '</span><span class="lch">' + (R.chance >= 0.1 ? FT.fmt1(R.chance, 1) : FT.fmt1(R.chance, 4)) + ' %</span><span class="lown">' + fmt(own) + ' / ' + fmt(tot) + '</span></div>';
      }).join('') + '</div>'
      + '<p class="muted sm">La plus commune : <a href="#" data-card="26274">Rochefourchat</a> (Drôme, ' + fmt(FT.card('26274').pop) + ' habitants). La plus rare : <a href="#" data-card="75056">Paris</a> (' + fmt(FT.card('75056').pop) + ' habitants), une chance sur un million… ou au bout du Grand Tour.</p></section>';
    h += winBox();
    return h;
  };
  // FTMaster pour Windows : le fichier de la dernière version publiée sur GitHub (pas affiché dans l'exe lui-même)
  UI.WIN_URL = 'https://github.com/AzeLeOnze/ftmaster/releases/latest/download/FTMaster.exe';
  UI.inExe = function () { return location.hostname === 'jeu.ftmaster'; };
  UI.LINUX_URL = 'https://github.com/AzeLeOnze/ftmaster/releases/latest/download/FTMaster-linux.run';
  UI.ZIP_URL = 'https://github.com/AzeLeOnze/ftmaster/releases/latest/download/FTMaster-windows.zip';   // même exe dans un zip : moins souvent bloqué par les navigateurs
  UI.RELEASE_URL = 'https://github.com/AzeLeOnze/ftmaster/releases/latest';
  UI.inApp = function () { return UI.inExe() || !!window.FT_APP; };   // l'exe Windows ou l'application Linux
  const HELP_WIN = 'Le fichier n’est pas signé : si ton navigateur t’avertit, choisis « Conserver » ; au lancement, Windows peut afficher « Windows a protégé votre ordinateur » : clique sur « Informations complémentaires » puis « Exécuter quand même ».';
  // dans l'exe ou l'application Linux : rien à télécharger… sauf si une version plus récente est sortie
  function winBox(settings) {
    if (UI.inApp()) {
      const linux = !!window.FT_APP && !UI.inExe(), url = linux ? UI.LINUX_URL : UI.WIN_URL;
      if (UI.update) return '<section class="panel winDl upd"><span class="winIc">' + FT.logo(46) + '</span><div><b>Nouvelle version : FTMaster ' + esc(UI.update) + '</b><small>Tu joues à la version ' + FT.VERSION + '. Télécharge la nouvelle, ferme celle-ci et lance le nouveau fichier : ta partie et ton compte sont gardés.</small>'
        + (linux ? '' : '<small class="dlHelp">' + HELP_WIN + '</small>') + '</div>'
        + '<span class="dlBtns"><a class="btn primary" href="' + url + '" target="_blank" rel="noopener">' + FT.icon('download') + ' Télécharger ' + esc(UI.update) + '</a></span></section>';
      if (!settings) return '';
      return '<section class="panel winDl"><span class="winIc">' + FT.logo(46) + '</span><div><b>FTMaster ' + FT.VERSION + (UI.updChecked ? ' · à jour' : '') + '</b><small>' + (UI.updChecked ? 'Tu as la dernière version.' : 'Le jeu vérifie au démarrage si une nouvelle version est sortie.') + ' Tu peux aussi la télécharger à nouveau.</small></div>'
        + '<span class="dlBtns"><a class="btn" href="' + url + '" target="_blank" rel="noopener">' + FT.icon('download') + ' ' + (linux ? 'Linux' : 'Windows') + '</a></span></section>';
    }
    // sur le site : téléchargement dans le même onglet (un nouvel onglet fait échouer le téléchargement dans certains navigateurs)
    return '<section class="panel winDl"><span class="winIc">' + FT.logo(46) + '</span><div><b>FTMaster sur ton ordinateur</b><small>Le jeu dans sa propre fenêtre, avec ton statut Discord. Un seul fichier, sans installation.</small><small class="dlHelp">' + HELP_WIN
      + ' Si le .exe est bloqué, prends le <b>.zip</b> (clic droit › Extraire tout, puis lance FTMaster.exe), ou passe par la <a href="' + UI.RELEASE_URL + '" target="_blank" rel="noopener">page de téléchargement GitHub</a>.</small></div>'
      + '<span class="dlBtns"><a class="btn primary" href="' + UI.WIN_URL + '" download="FTMaster.exe">' + FT.icon('download') + ' Windows</a>'
      + '<a class="btn" href="' + UI.ZIP_URL + '" download="FTMaster-windows.zip">' + FT.icon('download') + ' Windows (.zip)</a>'
      + '<a class="btn" href="' + UI.LINUX_URL + '" download="FTMaster-linux.run">' + FT.icon('download') + ' Linux</a></span></section>';
  }
  // l'exe et l'application Linux ne se mettent pas à jour tout seuls : on demande à GitHub la dernière version publiée
  const vnum = function (v) { return String(v || '').replace(/^v/, '').split('.').map(function (x) { return +x || 0; }); };
  UI.newer = function (a, b) { const x = vnum(a), y = vnum(b); for (let k = 0; k < 3; k++) { if ((x[k] || 0) !== (y[k] || 0)) return (x[k] || 0) > (y[k] || 0); } return false; };
  UI.checkUpdate = function () {
    if (!UI.inApp() || !window.fetch || UI.updAsked) return;
    UI.updAsked = true;
    fetch('https://api.github.com/repos/AzeLeOnze/ftmaster/releases/latest', { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !j.tag_name) return;
        UI.updChecked = true;
        const v = String(j.tag_name).replace(/^v/, '');
        if (!UI.newer(v, FT.VERSION)) return;
        UI.update = v;
        UI.toast('FTMaster ' + v + ' est sorti : télécharge la nouvelle version', 'download', '#5b8cff', function () { UI.go('home'); setTimeout(function () { const b = $('.winDl.upd'); if (b) b.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 300); });
        if ($('#ov').hidden && !UI.isModal()) UI.refresh();
      }).catch(function () {});
  };
  UI.winBox = winBox;

  /* ---------- statut Discord (Rich Presence), seulement dans FTMaster.exe ---------- */
  let lastPresence = '';
  UI.presence = function (details, state) {
    const linux = !!(window.FT_APP && window.FT_APP.rpc), exe = UI.inExe() && !!(window.chrome && window.chrome.webview);
    if (!linux && !exe) return;
    const clean = function (t) { return String(t || '').replace(/[\u0000-\u001f]/g, ' ').trim(); };
    const msg = G.settings().discord === false ? 'rpc-off' : 'rpc\u001f' + clean(details) + '\u001f' + clean(state);
    if (msg === lastPresence) return;
    lastPresence = msg;
    try {
      if (exe) window.chrome.webview.postMessage(msg);
      else fetch('/rpc', { method: 'POST', body: msg }).catch(function () {});   // application Linux : le serveur local relaie
    } catch (e) { /* ni exe ni application */ }
  };
  // ce que fait le joueur selon l'écran ouvert
  function viewPresence() {
    const v = cur.v, p = cur.p || {}, base = fmt(G.distinct()) + ' communes · niveau ' + G.level();
    if (v === 'home') return UI.presence('Ouvre des pochettes', base);
    if (v === 'col') return UI.presence(p.t === 'map' ? 'Regarde sa carte de France' : 'Parcourt sa collection', base);
    if (v === 'alb') { const a = FT.album(p.id); return UI.presence('Collection : ' + (a ? a.name : 'une région'), base); }
    if (v === 'set') { const st = FT.SETS[p.id]; return UI.presence('Collection : ' + (st ? (st.code ? st.code + ' ' : '') + st.name : 'une série'), st ? G.setProgress(p.id)[0] + ' / ' + st.cards.length + ' communes' : base); }
    if (v === 'play') return UI.presence('Choisit un mode de jeu', base);
    if (v === 'tour') return UI.presence(G.tourBest() >= 21 ? 'Grand Tour terminé' : 'Prépare le Grand Tour', G.tourBest() >= 21 ? 'Maillot jaune' : 'Étape ' + (G.tourBest() + 1) + ' sur 21');
    if (v === 'deck') return UI.presence('Compose sa délégation', base);
    if (v === 'exp') return UI.presence('Organise des escapades', base);
    if (v === 'market') return UI.presence('Flâne au Marché', fmt(G.ecus()) + ' écus');
    if (v === 'profile') return UI.presence(p.t === 'rank' ? 'Regarde le classement' : p.t === 'friends' ? 'Retrouve ses amis' : 'Regarde son profil', base);
    return UI.presence('Joue à FTMaster', base);
  }
  UI.viewPresence = viewPresence;
  AFTER.home = function (p, el) {
    const o = $('#hOpen');
    if (o) o.onclick = function () { FT.FX.openPack('decouverte'); };
    const hp = $('.heroPack .pack', el);
    if (hp) hp.onclick = function () { if (G.inv('decouverte')) FT.FX.openPack('decouverte'); };
    $$('[data-open]', el).forEach(function (b) { b.onclick = function () { FT.FX.openPack(b.dataset.open); }; });
    $$('[data-many]', el).forEach(function (b) { b.onclick = function () { FT.FX.openMany(b.dataset.many, +b.dataset.n); }; });
    const d = $('#hDaily');
    if (d) d.onclick = function () {
      const r = G.claimDaily();
      if (!r) return;
      S.coin();
      UI.toast(r.ecus ? '+' + fmt(r.ecus) + ' écus' : '+' + r.n + ' ' + FT.PACKS[r.pack].name, 'gift', '#ffc845');
      UI.refresh();
    };
    $$('a[data-card]', el).forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); }); });
  };

  /* ---------- collection ---------- */
  const COL_TABS = [['reg', 'Régions', 'map'], ['spec', 'Collections spéciales', 'star'], ['map', 'Ma carte', 'pin'], ['search', 'Rechercher', 'search'], ['mine', 'Mes cartes', 'cards']];
  // « Mes cartes » : les cartes possédées, triées et filtrées
  const MINE_SORTS = [['rar', 'Rareté'], ['pop', 'Habitants'], ['name', 'Nom'], ['lv', 'Niveau'], ['dup', 'Exemplaires'], ['dep', 'Département'], ['alt', 'Altitude'], ['surf', 'Superficie']];
  function mineList(p) {
    const sort = p.s || 'rar', r = p.r == null || p.r === '' ? 'all' : String(p.r), x = p.x || '', q = FT.norm(p.q || '');
    let ids = G.ownedIds().map(function (id) { return FT.idx(id); });
    if (r !== 'all') ids = ids.filter(function (i) { return String(FT.RAR[i]) === r; });
    if (x === 'dup') ids = ids.filter(function (i) { return G.count(FT.codeOf(i)) > 1; });
    if (x === 'fin') ids = ids.filter(function (i) { return G.bestFin(FT.codeOf(i)) > 0; });
    if (x === 'new') ids = ids.filter(function (i) { return G.isFresh(FT.codeOf(i)); });
    if (q) ids = ids.filter(function (i) { return FT.normName(i).indexOf(q) >= 0; });
    const by = {
      rar: function (a, b) { return (FT.RAR[b] === 7 ? -1 : FT.RAR[b]) - (FT.RAR[a] === 7 ? -1 : FT.RAR[a]) || a - b; },
      pop: function (a, b) { return FT.POP[b] - FT.POP[a]; },
      name: function (a, b) { return FT.nameOf(a).localeCompare(FT.nameOf(b), 'fr'); },
      lv: function (a, b) { return G.lv(FT.codeOf(b)) - G.lv(FT.codeOf(a)) || a - b; },
      dup: function (a, b) { return G.count(FT.codeOf(b)) - G.count(FT.codeOf(a)) || a - b; },
      dep: function (a, b) { return FT.card(a).depCode.localeCompare(FT.card(b).depCode) || a - b; },
      alt: function (a, b) { return FT.CRIT[3].val(b) - FT.CRIT[3].val(a); },
      surf: function (a, b) { return FT.SURF[b] - FT.SURF[a]; }
    };
    return ids.sort(by[sort] || by.rar);
  }
  function mineHTML(p) {
    const sort = p.s || 'rar', r = p.r == null || p.r === '' ? 'all' : String(p.r), x = p.x || '';
    const opt = function (k, v) { return Object.assign({ tab: 'mine' }, p, { [k]: v }); };
    const list = mineList(p);
    let h = '<div class="mineBar"><div class="search">' + FT.icon('search') + '<input id="mq" type="search" placeholder="Chercher dans mes cartes" autocomplete="off" value="' + esc(p.q || '') + '"></div>'
      + '<label class="selL">Trier par <select id="msort">' + MINE_SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === sort ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label></div>';
    h += '<div class="filters"><div class="seg wrap"><button class="' + (r === 'all' ? 'on' : '') + '"' + goP('col', opt('r', '')) + '>Toutes</button>' + [6, 5, 4, 3, 2, 1, 0, 7].map(function (k) {
      const R = FT.rar(k), n = G.ownedOfRarity ? G.ownedOfRarity(k) : 0;
      return n ? '<button class="' + (r === String(k) ? 'on' : '') + '" style="--rc:' + R.color + '"' + goP('col', opt('r', String(k))) + '><i class="rDot"></i>' + R.name + ' <small>' + fmt(n) + '</small></button>' : '';
    }).join('') + '</div>'
      + '<div class="seg">' + [['', 'Toutes'], ['dup', 'Doublons'], ['fin', 'Finitions'], ['new', 'Nouvelles']].map(function (f) { return '<button class="' + (x === f[0] ? 'on' : '') + '"' + goP('col', opt('x', f[0])) + '>' + f[1] + '</button>'; }).join('') + '</div></div>';
    h += '<p class="muted sm" id="mcount">' + fmt(list.length) + ' carte' + (list.length > 1 ? 's' : '') + '</p><div class="cardGrid" id="mgrid">' + list.slice(0, PAGE).map(gridItem).join('') + '</div>'
      + '<div class="more"' + (list.length > PAGE ? '' : ' hidden') + '><button class="btn" id="mmore">Afficher plus</button></div>'
      + (G.distinct() ? '' : '<p class="muted">Tu n’as pas encore de cartes : ouvre une pochette !</p>');
    return h;
  }
  VIEWS.col = function (p) {
    const tab = p.tab || 'reg';
    let h = '<div class="pageHead"><h1>Ma collection</h1><p class="muted">' + fmt(G.distinct()) + ' communes sur ' + fmt(FT.RANKED_N) + ' · ' + fmt(FT.ALBUMS.length) + ' régions · ' + FT.SPECIALS.length + ' collections spéciales'
      + (G.freshCount() ? ' · <button class="link" id="seenAll">' + G.freshCount() + ' nouvelle' + (G.freshCount() > 1 ? 's' : '') + ' : tout marquer comme vu</button>' : '') + '</p></div>';
    h += '<div class="tabs">' + COL_TABS.map(function (t) { return '<button class="tab' + (t[0] === tab ? ' on' : '') + '"' + goP('col', { tab: t[0] }) + '>' + FT.icon(t[2]) + '<span>' + t[1] + '</span></button>'; }).join('') + '</div>';
    if (tab === 'reg') {
      h += '<div class="albGrid">' + FT.ALBUMS.map(function (a) {
        const pr = G.albumProgress(a.id);
        return '<button class="albTile" style="--ac:' + a.color + '"' + goP('alb', { id: a.id }) + '><span class="aIc">' + FT.icon(a.icon) + '</span><b>' + esc(a.name) + '</b><small>' + a.sets.length + ' ' + (a.id === 'om' ? 'territoires' : 'départements') + ' · ' + fmt(pr[1]) + ' communes</small>' + bar(pr[0], pr[1], a.color) + '<span class="aPr">' + fmt(pr[0]) + ' · ' + pct(pr[0], pr[1]) + '</span></button>';
      }).join('') + '</div>';
    } else if (tab === 'spec') {
      h += '<div class="specGrid">' + FT.SPECIALS.map(function (s) {
        const pr = G.setProgress(s.id), done = G.isSetDone(s.id);
        return '<button class="specTile' + (done ? ' done' : '') + (s.souvenir ? ' sou' : '') + '"' + goP('set', { id: s.id }) + '><span class="aIc">' + FT.icon(s.icon) + '</span><div><b>' + esc(s.name) + '</b><small>' + esc(s.desc) + '</small>' + bar(pr[0], pr[1], done ? 'var(--gold)' : 'var(--violet)') + '</div><span class="aPr">' + pr[0] + '/' + pr[1] + '</span></button>';
      }).join('') + '</div>';
    } else if (tab === 'map') {
      h += '<div class="panel mapPanel"><div class="mapBar"><label class="tgl"><input type="checkbox" id="mapOnly"> Seulement mes communes</label><div class="mapLeg">' + [0, 1, 2, 3, 4, 5, 6].map(function (r) { return '<span style="--rc:' + FT.rar(r).color + '"><i></i>' + FT.rar(r).name + '</span>'; }).join('') + '</div></div>'
        + '<div class="mapBox" id="mapBox"></div><p class="muted sm">Glisse pour te déplacer, molette ou pincement pour zoomer, touche un point pour voir la commune. L’outre-mer est dans les encarts.</p></div>';
    } else if (tab === 'mine') {
      h += mineHTML(p);
    } else {
      h += '<div class="panel"><div class="search"><span>' + FT.icon('search') + '</span><input id="sq" type="search" placeholder="Nom d’une commune (ex. : Rochefourchat, Y, Saint-Tropez…)" autocomplete="off" value="' + esc(p.q || '') + '"></div><div id="sres" class="sres"></div></div>';
    }
    return h;
  };
  AFTER.col = function (p, el) {
    const sa = $('#seenAll');
    if (sa) sa.onclick = function () { G.markAllSeen(); UI.refresh(); };
    if ((p.tab || 'reg') === 'map') {
      FT.MapView.mount($('#mapBox'), { highlight: p.focus != null ? FT.idx(p.focus) : null });
      if (p.focus) FT.MapView.focus(p.focus);
      $('#mapOnly').onchange = function () { FT.MapView.setOnly(this.checked); };
    }
    if (p.tab === 'mine') {
      let shown = PAGE, list = mineList(p), timer = 0;
      const grid = $('#mgrid'), more = $('#mmore');
      const paint = function () {
        grid.innerHTML = list.slice(0, shown).map(gridItem).join('');
        bindCards(grid);
        $('#mcount').textContent = fmt(list.length) + ' carte' + (list.length > 1 ? 's' : '');
        more.parentNode.hidden = list.length <= shown;
      };
      more.onclick = function () { shown += PAGE; paint(); };
      $('#msort').onchange = function () { UI.go('col', Object.assign({}, p, { tab: 'mine', s: this.value })); };
      const mq = $('#mq');
      mq.oninput = function () {
        clearTimeout(timer);
        timer = setTimeout(function () { p.q = mq.value; cur.p.q = mq.value; list = mineList(p); shown = PAGE; paint(); }, 200);
      };
    }
    if (p.tab === 'search') {
      const inp = $('#sq');
      const run = function () { $('#sres').innerHTML = searchHTML(inp.value); bindCards($('#sres')); };
      inp.oninput = run; run(); inp.focus();
    }
  };
  function searchHTML(q) {
    q = FT.norm(q);
    if (q.length < 1) return '<p class="muted sm">Tape au moins une lettre. Toutes les communes de France sont là, même celles que tu n’as pas encore.</p>';
    const res = [];
    for (let i = 0; i < FT.N && res.length < 400; i++) { const nn = FT.normName(i); if (nn.indexOf(q) >= 0) res.push([i, nn === q ? 0 : nn.indexOf(q) === 0 ? 1 : 2]); }
    res.sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
    if (!res.length) return '<p class="muted">Aucune commune ne contient « ' + esc(q) + ' ».</p>';
    return '<div class="muted sm">' + (res.length >= 400 ? 'Plus de 400' : res.length) + ' résultat' + (res.length > 1 ? 's' : '') + '</div><div class="rows">' + res.slice(0, 80).map(function (x) { return rowHTML(x[0]); }).join('') + '</div>';
  }
  function rowHTML(i) {
    const c = FT.card(i), R = FT.rar(c.r), own = G.own(c.id);
    return '<button class="row" data-card="' + c.id + '">' + A.thumb(c.i) + '<span class="rwN"><b>' + esc(c.name) + '</b><small>' + esc(c.depName) + ' (' + c.depCode + ') · ' + fmt(c.pop) + ' hab.</small></span><span class="rpill" style="--rc:' + R.color + '">' + R.name + '</span>' + (own ? '<span class="own">' + FT.icon('check') + (own[0] > 1 ? '×' + own[0] : '') + '</span>' : '<span class="own no">' + FT.icon('lock') + '</span>') + '</button>';
  }
  function bindCards(root) { $$('[data-card]', root).forEach(function (b) { b.onclick = function () { UI.cardDetail(b.dataset.card); }; }); }

  VIEWS.alb = function (p) {
    const a = FT.album(p.id), pr = G.albumProgress(a.id);
    let h = '<div class="pageHead" style="--ac:' + a.color + '"><button class="back"' + goP('col', { tab: 'reg' }) + '>' + FT.icon('back') + ' Régions</button><h1><span class="aIc">' + FT.icon(a.icon) + '</span>' + esc(a.name) + '</h1><p class="muted">' + fmt(pr[0]) + ' / ' + fmt(pr[1]) + ' communes · ' + pct(pr[0], pr[1]) + '</p>' + bar(pr[0], pr[1], a.color) + '</div>';
    h += '<div class="depGrid">' + a.sets.map(function (sid) {
      const s = FT.set(sid), sp = G.setProgress(sid), ms = G.milestones(sid), md = G.mileDone(sid);
      return '<button class="depTile' + (G.isSetDone(sid) ? ' done' : '') + '" style="--ac:' + a.color + '"' + goP('set', { id: sid }) + '><span class="dCode">' + s.code + '</span><b>' + esc(s.name) + '</b><small>' + fmt(sp[0]) + ' / ' + fmt(sp[1]) + '</small>' + bar(sp[0], sp[1], a.color)
        + '<span class="miles">' + ms.map(function (m) { return '<i class="' + (md >= m ? 'on' : '') + '"></i>'; }).join('') + '</span></button>';
    }).join('') + '</div>';
    return h;
  };

  const PAGE = 48;
  VIEWS.set = function (p) {
    const s = FT.set(p.id), pr = G.setProgress(p.id);
    const isDep = s.kind === 'dep', a = isDep ? FT.album(s.album) : null;
    const color = a ? a.color : s.souvenir ? '#d8c3a0' : '#b77dff';
    const filt = p.f || 'all', sort = p.s || 'rar';
    let h = '<div class="pageHead" style="--ac:' + color + '"><button class="back"' + (isDep ? goP('alb', { id: a.id }) : goP('col', { tab: 'spec' })) + '>' + FT.icon('back') + ' ' + esc(isDep ? a.name : 'Collections spéciales') + '</button>'
      + '<h1>' + (isDep ? '<span class="dCode big">' + s.code + '</span>' : '<span class="aIc">' + FT.icon(s.icon) + '</span>') + esc(s.name) + '</h1>'
      + '<p class="muted">' + (s.desc ? esc(s.desc) + ' · ' : '') + fmt(pr[0]) + ' / ' + fmt(pr[1]) + ' communes · ' + pct(pr[0], pr[1]) + (G.isSetDone(p.id) ? ' · <b class="gold">Complète !</b>' : '') + '</p>' + bar(pr[0], pr[1], color) + '</div>';
    if (isDep) {
      const md = G.mileDone(p.id);
      h += '<div class="mileRow">' + G.milestones(p.id).map(function (m) {
        const rw = G.mileReward(p.id, m), done = md >= m;
        return '<div class="mile' + (done ? ' done' : '') + '"><b>' + (m >= pr[1] ? 'Complet' : rw.label) + '</b><small>' + fmt(m) + ' carte' + (m > 1 ? 's' : '') + '</small><span>' + FT.icon('coin') + fmt(rw.ecus) + (rw.pack ? ' · ' + FT.PACKS[rw.pack].short : '') + '</span>' + (done ? FT.icon('check', 'ok') : '') + '</div>';
      }).join('') + '</div>';
    } else if (!G.isSetDone(p.id)) {
      const rw = G.specialReward(pr[1]);
      h += '<p class="muted sm">Récompense : ' + fmt(rw.ecus) + ' écus, ' + fmt(rw.xp) + ' XP et une ' + FT.PACKS[rw.pack].name + '.' + (s.souvenir ? ' Ces cartes ne se trouvent pas dans les pochettes : tu en reçois une aux niveaux 5, 10, 15, 20, 25 et 30.' : '') + '</p>';
    }
    h += '<div class="filters"><div class="seg">' + [['all', 'Toutes'], ['own', 'Possédées'], ['miss', 'Manquantes']].map(function (f) { return '<button class="' + (filt === f[0] ? 'on' : '') + '"' + goP('set', Object.assign({}, p, { f: f[0], n: 0 })) + '>' + f[1] + '</button>'; }).join('') + '</div>'
      + '<div class="seg">' + [['rar', 'Rareté'], ['name', 'Nom'], ['pop', 'Habitants'], ['alt', 'Altitude']].map(function (f) { return '<button class="' + (sort === f[0] ? 'on' : '') + '"' + goP('set', Object.assign({}, p, { s: f[0], n: 0 })) + '>' + f[1] + '</button>'; }).join('') + '</div></div>';
    const list = setList(p);
    h += '<div class="cardGrid" id="cgrid">' + list.slice(0, PAGE).map(gridItem).join('') + '</div>';
    if (list.length > PAGE) h += '<div class="more"><button class="btn" id="more">Afficher plus <span class="muted">(' + fmt(list.length - PAGE) + ' de plus)</span></button></div>';
    if (!list.length) h += '<p class="muted">Rien à afficher ici.</p>';
    return h;
  };
  function setList(p) {
    const s = FT.set(p.id), filt = p.f || 'all', sort = p.s || 'rar';
    let ids = s.cards.slice();
    if (filt === 'own') ids = ids.filter(function (i) { return G.own(FT.codeOf(i)); });
    if (filt === 'miss') ids = ids.filter(function (i) { return !G.own(FT.codeOf(i)); });
    if (sort === 'name') ids.sort(function (a, b) { return FT.nameOf(a).localeCompare(FT.nameOf(b), 'fr'); });
    else if (sort === 'pop') ids.sort(function (a, b) { return FT.POP[b] - FT.POP[a]; });
    else if (sort === 'alt') ids.sort(function (a, b) { return FT.AMAX[b] - FT.AMAX[a]; });
    else ids.sort(function (a, b) { const oa = G.own(FT.codeOf(a)) ? 0 : 1, ob = G.own(FT.codeOf(b)) ? 0 : 1; return oa - ob || a - b; });
    return ids;
  }
  function gridItem(i) {
    const id = FT.codeOf(i), own = G.own(id);
    if (!own) return '<button class="gItem miss" data-card="' + id + '">' + A.ghost(i) + '</button>';
    return '<button class="gItem" data-card="' + id + '">' + A.card(i, { lv: own[2], fin: G.bestFin(id) }) + (G.isFresh(id) ? '<span class="newb">Nouvelle</span>' : '') + (own[0] > 1 ? '<span class="cntb">×' + own[0] + '</span>' : '') + '</button>';
  }
  AFTER.set = function (p, el) {
    const m = $('#more');
    if (!m) return;
    let shown = PAGE;
    const list = setList(p);
    m.onclick = function () {
      const g = $('#cgrid'), chunk = list.slice(shown, shown + PAGE);
      const tmp = document.createElement('div');
      tmp.innerHTML = chunk.map(gridItem).join('');
      bindCards(tmp);
      while (tmp.firstChild) g.appendChild(tmp.firstChild);
      shown += PAGE;
      if (shown >= list.length) m.parentNode.remove();
      else m.querySelector('.muted').textContent = '(' + fmt(list.length - shown) + ' de plus)';
    };
  };

  /* ---------- fiche d'une commune ---------- */
  UI.cardDetail = function (id) {
    const c = FT.card(id);
    if (!c) return;
    const own = G.own(c.id), R = FT.rar(c.r);
    G.markSeen(c.id);
    const odds = FT.oddsOf(c.i);
    const fact = function (ic, k, v) { return '<div class="fact">' + FT.icon(ic) + '<span>' + k + '</span><b>' + v + '</b></div>'; };
    const sets = [c.set].concat(FT.specialsOf(c.i));
    let h = '<div class="cd" style="--rc:' + R.color + '"><div class="cdCard' + (own ? '' : ' locked') + '">' + A.card(c.i, { lv: own ? own[2] : 1, fin: own ? G.bestFin(c.id) : 0 }) + (own ? '' : '<div class="lockMsg">' + FT.icon('lock') + ' Pas encore dans ta collection</div>') + '</div>'
      + '<div class="cdInfo"><div class="cdHead"><span class="rpill" style="--rc:' + R.color + '">' + A.gem(R.color) + R.name + '</span><h2>' + esc(c.name) + '</h2><div class="muted">' + esc(c.depName) + ' (' + c.depCode + ') · ' + esc(c.regName) + '</div></div>'
      + '<div class="facts">'
      + fact('people', 'Habitants', fmt(c.pop))
      + (c.gent ? fact('user', 'Gentilé', esc(c.gent)) : '')
      + fact('area', 'Superficie', c.km2 == null ? '—' : FT.fmt1(c.km2, 2) + ' km²')
      + fact('density', 'Densité', c.km2 ? FT.fmt1(c.dens, 1) + ' hab./km²' : '—')
      + fact('mountain', 'Altitude', c.amax != null ? (c.amin != null ? fmt(c.amin) + ' à ' : '') + fmt(c.amax) + ' m' : c.amoy != null ? '≈ ' + fmt(c.amoy) + ' m (moyenne)' : '—')
      + fact('compass', 'Position', FT.fmt1(Math.abs(c.lat), 3) + '° ' + (c.lat >= 0 ? 'N' : 'S') + ', ' + FT.fmt1(Math.abs(c.lon), 3) + '° ' + (c.lon >= 0 ? 'E' : 'O'))
      + fact('home', 'Paysage', FT.LANDSCAPE[c.grille] || '—')
      + (c.r === 7 ? fact('flag', 'Statut', 'Village mort pour la France') : fact('star', 'Rang de rareté', 'N° ' + fmt(c.n) + ' / ' + fmt(FT.RANKED_N)))
      + (c.r === 7 ? '' : fact('sparkle', 'Chance de tirage', '1 sur ' + fmt(1 / odds) + ' cartes'))
      + '</div>'
      + '<div class="cdSets">' + sets.map(function (sid) { const s = FT.set(sid), pr = G.setProgress(sid); return '<button class="chipS" data-goset="' + sid + '">' + FT.icon(s.kind === 'dep' ? 'map' : s.icon) + esc(s.kind === 'dep' ? s.code + ' · ' + s.name : s.name) + ' <small>' + pr[0] + '/' + pr[1] + '</small></button>'; }).join('') + '</div>'
      + '<div class="cdPow"><div class="muted sm">Puissance en duel' + (own ? ' (niveau ' + own[2] + (G.bestFin(c.id) ? ', ' + FT.FINS[G.bestFin(c.id)].name.toLowerCase() : '') + ')' : '') + '</div>' + FT.CRIT.map(function (C) {
        const pw = FT.power(C.id, c.i, own ? own[2] : 1, own ? G.bestFin(c.id) : 0);
        return '<div class="pw">' + FT.icon(C.icon) + '<span>' + C.name + '</span>' + bar(Math.min(pw, 130), 130, R.color) + '<b>' + Math.round(pw) + '</b></div>';
      }).join('') + '</div>';
    if (own) {
      const k = G.fuseCost(c.id);
      h += '<div class="cdOwn"><div class="ownRow"><span>Exemplaires : <b>' + own[0] + '</b></span><span class="fins">' + [1, 2, 3].map(function (f) { return '<i class="f' + f + (G.hasFin(c.id, f) ? ' on' : '') + '" title="' + FT.FINS[f].name + '"></i>'; }).join('') + '</span><span>Niveau <b>' + own[2] + '</b>/5</span></div>'
        + (k ? '<button class="btn' + (G.canFuse(c.id) ? ' primary' : '') + '" id="cdFuse"' + (G.canFuse(c.id) ? '' : ' disabled') + '>' + FT.icon('fuse') + ' Faire rayonner (niveau ' + (own[2] + 1) + ') : ' + (k.copies ? '1 doublon + ' : '') + fmt(k.ecus) + ' écus</button>' + (k.copies ? '' : '<div class="muted sm">Avec un doublon de cette commune, le rayonnement coûte quatre fois moins cher (' + fmt(Math.round(k.full / 4)) + ' écus).</div>') : '<div class="muted sm">Niveau maximum atteint : cette commune rayonne de mille feux.</div>')
        + (own[0] > 1 && R.sell ? '<button class="btn ghost" id="cdSell">' + FT.icon('sell') + ' Vendre 1 doublon (+' + R.sell + ' écus)</button>' : '') + '</div>';
    }
    h += '<div class="cdLinks"><button class="btn ghost sm" id="cdMap">' + FT.icon('pin') + ' Voir sur ma carte</button><a class="btn ghost sm" href="' + c.wiki + '" target="_blank" rel="noopener">' + FT.icon('link') + ' Wikipédia</a></div>';
    const cr = A.imageCredit(c.i);
    if (cr) h += '<p class="credit muted sm">Photo : <a href="' + esc(cr.page) + '" target="_blank" rel="noopener">' + esc(cr.file) + '</a> (' + cr.site + ', auteur et licence sur sa page).</p>';
    if (c.r === 7) h += '<p class="memo">' + FT.icon('flag') + ' ' + esc(c.name) + ' a été détruit pendant la bataille de Verdun, en 1916, et n’a jamais été reconstruit. La commune existe toujours, avec un conseil municipal nommé, mais n’a plus aucun habitant.</p>';
    h += '</div></div>';
    UI.modal(h, { cls: 'wide cdBox', onClose: function () { header(); } });
    $$('[data-goset]').forEach(function (b) { b.onclick = function () { UI.closeModal(); UI.go('set', { id: b.dataset.goset }); }; });
    $('#cdMap').onclick = function () { UI.closeModal(); UI.go('col', { tab: 'map', focus: c.id }); };
    const fu = $('#cdFuse');
    if (fu) fu.onclick = function () {
      if (G.fuse(c.id)) {
        S.level(); UI.toast(c.name + ' rayonne : niveau ' + G.lv(c.id), 'fuse', R.color);
        const pt = FT.FX.center($('.cdCard .card'));
        FT.FX.stars(pt[0], pt[1], [R.color, '#ffffff'], 24, 300);
        UI.cardDetail(c.id); UI.refreshSoft();
      }
    };
    const se = $('#cdSell');
    if (se) se.onclick = function () { const v = G.sell(c.id, 1); if (v) { S.coin(); UI.cardDetail(c.id); UI.refreshSoft(); } };
  };
  // rafraîchit la vue derrière une fenêtre sans la fermer
  UI.refreshSoft = function () { const y = window.scrollY; const el = $('#view'); el.innerHTML = (VIEWS[cur.v] || VIEWS.home)(cur.p); if (AFTER[cur.v] && cur.v !== 'col') AFTER[cur.v](cur.p, el); $$('[data-go]', el).forEach(function (b) { b.addEventListener('click', function () { UI.go(b.dataset.go, b.dataset.p ? JSON.parse(b.dataset.p) : {}); }); }); bindCards(el); header(); window.scrollTo(0, y); };

  /* ---------- jouer ---------- */
  // GuessR : se débloque avec 200 communes dans la collection (pas avec le niveau)
  function guessTile() {
    const ok = FT.Guess.unlocked(), n = G.distinct(), inf = G.guessInfo();
    return '<button class="mode' + (ok ? '' : ' locked') + '" data-mode="guess" style="--mc:#ff8a3d"><span class="mIc">' + FT.icon(ok ? 'pin' : 'lock') + '</span><div><b>GuessR</b><small>'
      + (ok ? 'Le nom et la photo d’une de tes communes : place l’épingle sur la carte de France, au kilomètre près.' : 'Se débloque avec ' + FT.Guess.NEED + ' communes dans ta collection')
      + '</small><span class="mEx">' + (ok ? (inf.lastDay === FT.dayKey() ? 'Défi du jour fait · ' + fmt(inf.lastScore) + ' pts' : 'Défi du jour disponible') : fmt(n) + ' / ' + FT.Guess.NEED + ' communes') + '</span></div></button>';
  }
  VIEWS.play = function () {
    const lv = G.level(), deck = G.deck();
    const mode = function (id, ic, title, desc, lock, extra, color) {
      const locked = lock && lv < FT.UNLOCK[lock];
      return '<button class="mode' + (locked ? ' locked' : '') + '" data-mode="' + id + '" style="--mc:' + color + '"><span class="mIc">' + FT.icon(locked ? 'lock' : ic) + '</span><div><b>' + title + '</b><small>' + (locked ? 'Se débloque au niveau ' + FT.UNLOCK[lock] : desc) + '</small>' + (extra && !locked ? '<span class="mEx">' + extra + '</span>' : '') + '</div></button>';
    };
    let h = '<div class="pageHead"><h1>Jouer</h1><p class="muted">Tes communes s’affrontent sur leurs vraies données : habitants, altitude, superficie, densité, position… Un village perché peut battre une métropole !</p></div>';
    h += '<div class="modes">'
      + mode('tour', 'bike', 'Le Grand Tour', '21 étapes autour de la France, arrivée sur les Champs-Élysées. La Gardienne de la Capitale y garde la carte Paris.', 'tour', G.tourBest() >= 21 ? 'Terminé · maillot jaune' : 'Étape ' + (G.tourBest() + 1) + ' / 21', '#ffc845')
      + mode('duel', 'duel', 'Duel libre', 'Cinq manches contre un voyageur de ton niveau. Première victoire du jour : une Pochette Découverte.', null, fmt(G.stats().duelsW) + ' victoires', '#ff4f86')
      + mode('quiz', 'quiz', 'Le Quiz des Communes', '10 questions : départements, gentilés, carte, préfectures, altitudes… Sans-faute : une pochette.', 'quiz', 'Meilleur score : ' + G.stats().bestQuiz + '/10', '#4fb0ff')
      + guessTile()
      + mode('pm', 'updown', 'Plus ou Moins', 'Plus ou moins d’habitants ? Enchaîne les bonnes réponses le plus longtemps possible.', 'quiz', 'Record : ' + G.bestStreak(), '#3ee39a')
      + mode('exp', 'compass', 'Escapades', 'Envoie un voyageur dans une région : il revient avec des cartes de là-bas.', 'exp', G.exps().length + ' en cours', '#b77dff')
      + '</div>';
    h += '<section class="panel deckSum"><div class="ladHead"><h2 class="sec">' + FT.icon('deck') + ' Ma délégation</h2><button class="btn sm"' + goP('deck', {}) + '>Modifier</button></div>'
      + (deck.length ? '<div class="miniDeck">' + deck.map(function (id) { return '<button class="gItem" data-card="' + id + '">' + A.card(id, { lv: G.lv(id), fin: G.bestFin(id), nofx: true }) + '</button>'; }).join('') + '</div>'
        : '<p class="muted">' + (G.duelIds().length >= 5 ? 'Pas encore choisie : tes 5 communes les plus complémentaires seront envoyées automatiquement.' : 'Il te faut au moins 5 communes : ouvre des pochettes !') + '</p>') + '</section>';
    return h;
  };
  AFTER.play = function (p, el) {
    $$('[data-mode]', el).forEach(function (b) {
      b.onclick = function () {
        const m = b.dataset.mode;
        const need = { tour: 'tour', quiz: 'quiz', pm: 'quiz', exp: 'exp' }[m];
        if (need && !G.unlocked(need)) { lockedToast(need); return; }
        S.click();
        if (m === 'tour') UI.go('tour');
        else if (m === 'duel') FT.Duel.startFree();
        else if (m === 'quiz') FT.Quiz.start();
        else if (m === 'pm') FT.Quiz.startPM();
        else if (m === 'guess') FT.Guess.open();
        else if (m === 'exp') UI.go('exp');
      };
    });
  };

  /* ---------- le Grand Tour ---------- */
  const STAGE_CODE = ['29019', '44109', '76254', '62041', '51230', '68066', '39300', '74056', '69123', '06088', '2A004', '31042', '64122', '97411', '31555', '33394', '41034', '63113', '78646', '93066', '75056'];
  VIEWS.tour = function () {
    const best = G.tourBest();
    let svg = '<svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none">', pts = [];
    STAGE_CODE.forEach(function (code, k) {
      const i = FT.idx(code);
      if (i == null) return;
      const p = FT.isOM(i) ? [0.12, 0.9] : FT.projI(i);
      pts.push([p[0] * 100, p[1] * 100, k + 1]);
    });
    svg += '<polyline points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="rgba(255,255,255,.25)" stroke-width=".5" stroke-dasharray="1.2 1"/>';
    const done = pts.filter(function (p) { return p[2] <= best + 1; });
    svg += '<polyline points="' + done.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="#ffc845" stroke-width=".7"/></svg>';
    let nodes = '';
    pts.forEach(function (p) {
      const n = p[2], st = n <= best ? 'done' : n === best + 1 ? 'next' : 'lock';
      nodes += '<button class="tNode ' + st + (FT.TOUR[n - 1].boss ? ' boss' : '') + '" style="left:' + p[0] + '%;top:' + p[1] + '%" data-stage="' + n + '">' + n + '</button>';
    });
    let h = '<div class="pageHead"><button class="back"' + goP('play', {}) + '>' + FT.icon('back') + ' Jouer</button><h1>' + FT.icon('bike') + ' Le Grand Tour</h1><p class="muted">21 étapes, 21 rivaux. Chaque étape impose ses 5 épreuves, connues à l’avance : compose ta délégation en conséquence. Étapes de gala tous les 7 jours, arrivée à Paris.</p>'
      + bar(best, 21, '#ffc845') + '</div>';
    h += '<div class="tourWrap"><div class="tourMap panel"><div class="tmIn"><img src="' + A.miniMapURL() + '" alt="">' + svg + nodes + '<span class="omLbl">Outre-mer</span></div></div><div class="tourList">' + FT.TOUR.map(function (s) {
      const st = s.n <= best ? 'done' : s.n === best + 1 ? 'next' : 'lock', alb = FT.album(s.alb);
      return '<button class="tRow ' + st + (s.boss ? ' boss' : '') + '" data-stage="' + s.n + '" style="--ac:' + (s.n === 21 ? '#ffd36b' : alb.color) + '"><span class="tN">' + s.n + '</span><div><b>' + esc(s.name) + '</b><small>' + esc(s.place) + ' · ' + esc(s.rival) + '</small></div><span class="tCr">' + s.crits.map(function (c) { return FT.icon(FT.crit(c).icon); }).join('') + '</span><span class="tSt">' + (st === 'done' ? FT.icon('check') : st === 'lock' ? FT.icon('lock') : FT.icon('play')) + '</span></button>';
    }).join('') + '</div></div>';
    return h;
  };
  AFTER.tour = function (p, el) {
    $$('[data-stage]', el).forEach(function (b) {
      b.onclick = function () {
        const n = +b.dataset.stage;
        if (G.tourBest() >= 21) { UI.toast('Grand Tour terminé : maillot jaune !', 'crown', '#ffc845'); return; }
        if (n <= G.tourBest()) { UI.toast('Étape ' + n + ' déjà gagnée : en route pour l’étape ' + (G.tourBest() + 1), 'check', '#8784b4'); return; }
        if (n > G.tourBest() + 1) { UI.toast('Termine d’abord l’étape ' + (G.tourBest() + 1), 'lock', '#8784b4'); return; }
        FT.Duel.preview(n);
      };
    });
  };

  /* ---------- la délégation ---------- */
  VIEWS.deck = function (p) {
    const deck = G.deck(), sort = p.s || 'str';
    let h = '<div class="pageHead"><button class="back"' + goP('play', {}) + '>' + FT.icon('back') + ' Jouer</button><h1>' + FT.icon('deck') + ' Ma délégation</h1><p class="muted">5 communes envoyées en duel. Fais-les rayonner sous chaque carte pour gagner +3 de puissance par niveau. À chaque manche, une épreuve compare leurs vraies données, notées de 0 à 100 selon leur rang parmi toutes les communes de France, plus un bonus de rareté (+0 à +12), de niveau (+3 par niveau) et de finition (+2 à +7).</p></div>';
    h += '<div class="deckSlots">' + [0, 1, 2, 3, 4].map(function (k) {
      const id = deck[k];
      if (!id) return '<div class="slotCol"><div class="slot empty"><span>' + (k + 1) + '</span></div></div>';
      // la carte (ouvre sa fiche), le bouton pour la retirer et, dessous, le rayonnement
      const fc = G.fuseCost(id), can = G.canFuse(id);
      const fuse = fc ? '<button class="btn sm fuseB' + (can ? ' primary' : '') + '" data-fuse="' + id + '"' + (can ? '' : ' disabled') + ' title="' + (fc.copies ? '1 doublon + ' : '') + fmt(fc.ecus) + ' écus">' + FT.icon('fuse') + ' Niv. ' + (G.lv(id) + 1) + ' · ' + fmt(fc.ecus) + '</button>' : '<span class="fuseMax">Niveau max</span>';
      return '<div class="slotCol"><div class="slot"><button class="slotCard" data-card="' + id + '">' + A.card(id, { lv: G.lv(id), fin: G.bestFin(id), nofx: true }) + '</button><button class="rm" data-rm="' + id + '" aria-label="Retirer de la délégation">' + FT.icon('close') + '</button></div>' + fuse + '</div>';
    }).join('') + '</div>';
    const use = deck.length ? deck : [];
    h += '<div class="panel cover"><div class="ladHead"><h2 class="sec">Couverture des épreuves</h2><div><button class="btn sm" id="dkAuto">' + FT.icon('wand') + ' Choisir pour moi</button> <button class="btn sm ghost" id="dkClear">Vider</button></div></div>'
      + FT.CRIT.map(function (C) {
        let b = 0, who = '';
        use.forEach(function (id) { const v = G.cardPower(id, C.id); if (v > b) { b = v; who = FT.card(id).name; } });
        return '<div class="pw">' + FT.icon(C.icon) + '<span>' + C.name + '</span>' + bar(Math.min(b, 130), 130, b >= 90 ? 'var(--mint)' : b >= 60 ? 'var(--gold)' : 'var(--red)') + '<b>' + Math.round(b) + '</b><small>' + esc(who) + '</small></div>';
      }).join('') + '</div>';
    h += '<div class="filters"><div class="seg wrap">' + [['str', 'Force']].concat(FT.CRIT.map(function (c) { return [c.id, c.name]; })).map(function (f) { return '<button class="' + (sort === f[0] ? 'on' : '') + '"' + goP('deck', { s: f[0] }) + '>' + f[1] + '</button>'; }).join('') + '</div></div>';
    const ids = G.duelIds();
    const val = sort === 'str' ? function (id) { return G.cardStrength(id); } : function (id) { return G.cardPower(id, sort); };
    const list = ids.map(function (id) { return [id, val(id)]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 60);
    h += list.length ? '<div class="cardGrid">' + list.map(function (x) {
      const id = x[0], inD = deck.indexOf(id) >= 0;
      return '<button class="gItem' + (inD ? ' inDeck' : '') + '" data-pick="' + id + '">' + A.card(id, { lv: G.lv(id), fin: G.bestFin(id), nofx: true }) + '<span class="powb">' + Math.round(x[1]) + '</span>' + (inD ? '<span class="inb">' + FT.icon('check') + '</span>' : '') + '</button>';
    }).join('') + '</div>' + (ids.length > 60 ? '<p class="muted sm">Les 60 meilleures pour ce critère sont affichées.</p>' : '') : '<p class="muted">Aucune commune pour l’instant.</p>';
    return h;
  };
  AFTER.deck = function (p, el) {
    $$('[data-pick]', el).forEach(function (b) {
      b.onclick = function () {
        const id = b.dataset.pick, d = G.deck();
        const k = d.indexOf(id);
        if (k >= 0) d.splice(k, 1);
        else if (d.length < 5) d.push(id);
        else { UI.toast('Ta délégation est complète : retire d’abord une commune', 'info'); return; }
        S.click(); G.setDeck(d); UI.refresh();
      };
    });
    $$('[data-rm]', el).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); const d = G.deck().filter(function (x) { return x !== b.dataset.rm; }); G.setDeck(d); UI.refresh(); }; });
    $$('[data-fuse]', el).forEach(function (b) {
      b.onclick = function () {
        const id = b.dataset.fuse, c = FT.card(id);
        if (G.fuse(id)) { S.level(); UI.toast(c.name + ' rayonne : niveau ' + G.lv(id), 'fuse', FT.rar(c.r).color); UI.refresh(); }
      };
    });
    $('#dkAuto').onclick = function () { G.autoDeck(); S.magic(); UI.refresh(); };
    $('#dkClear').onclick = function () { G.setDeck([]); UI.refresh(); };
  };

  /* ---------- escapades ---------- */
  VIEWS.exp = function (p) {
    const slots = G.expSlots(), ex = G.exps(), dest = p.d || 'bre', dur = p.t || 'q';
    let h = '<div class="pageHead"><button class="back"' + goP('play', {}) + '>' + FT.icon('back') + ' Jouer</button><h1>' + FT.icon('compass') + ' Escapades</h1><p class="muted">Un voyageur part explorer une région et revient avec des communes de là-bas : parfait pour compléter un département. ' + slots + ' voyageur' + (slots > 1 ? 's' : '') + ' (un de plus aux niveaux 15 et 35).</p></div>';
    h += '<div class="expSlots">';
    for (let k = 0; k < Math.max(slots, 1); k++) {
      const e = ex[k];
      if (e) {
        const D = FT.EXP_DUR[e.dur], a = FT.album(e.dest), left = e.end - Date.now();
        h += '<div class="expSlot" style="--ac:' + a.color + '"><span class="aIc">' + FT.icon(a.icon) + '</span><div><b>' + D.name + ' · ' + esc(a.name) + '</b><small data-exp="' + k + '">' + (left > 0 ? 'Retour dans ' + FT.dur(left) : 'De retour !') + '</small>' + bar(Date.now() - e.start, e.end - e.start, a.color) + '</div>'
          + (left > 0 ? '' : '<button class="btn primary sm" data-claim="' + k + '">Ouvrir le sac</button>') + '</div>';
      } else h += '<div class="expSlot free"><span class="aIc">' + FT.icon('compass') + '</span><div><b>Voyageur disponible</b><small>Choisis une destination ci-dessous</small></div></div>';
    }
    h += '</div>';
    if (ex.length < slots) {
      h += '<section class="panel"><h2 class="sec">Destination</h2><div class="destGrid">' + FT.ALBUMS.map(function (a) { return '<button class="dest' + (a.id === dest ? ' on' : '') + '" style="--ac:' + a.color + '"' + goP('exp', { d: a.id, t: dur }) + '>' + FT.icon(a.icon) + '<span>' + esc(a.name) + '</span></button>'; }).join('') + '</div>'
        + '<h2 class="sec">Durée</h2><div class="durGrid">' + Object.keys(FT.EXP_DUR).map(function (k) {
          const D = FT.EXP_DUR[k];
          return '<button class="dur' + (k === dur ? ' on' : '') + '"' + goP('exp', { d: dest, t: k }) + '><b>' + D.name + '</b><span>' + FT.durLong(D.ms) + '</span><small>' + D.cards + ' carte' + (D.cards > 1 ? 's' : '') + (D.min ? ' dont 1 ' + FT.rar(D.min).name + ' ou mieux' : '') + ' · ' + fmt(D.ecus) + ' écus</small></button>';
        }).join('') + '</div><div class="mBtns"><button class="btn primary" id="expGo">' + FT.icon('compass') + ' Partir en ' + FT.EXP_DUR[dur].name.toLowerCase() + ' : ' + esc(FT.album(dest).name) + '</button></div></section>';
    }
    return h;
  };
  AFTER.exp = function (p, el) {
    const go = $('#expGo');
    if (go) go.onclick = function () { if (G.startExp(p.d || 'bre', p.t || 'q')) { S.whoosh(); UI.toast('Bon voyage !', 'compass', '#b77dff'); UI.refresh(); } };
    $$('[data-claim]', el).forEach(function (b) {
      b.onclick = function () {
        const r = G.claimExp(+b.dataset.claim);
        if (!r) return;
        S.reveal(2);
        UI.modal('<h2>' + FT.icon('compass') + ' Retour ' + esc(FT.de(FT.album(r.dest).name)) + '</h2><p class="muted">Ton voyageur rapporte ' + r.pulls.length + ' carte' + (r.pulls.length > 1 ? 's' : '') + ', ' + fmt(r.ecus) + ' écus et ' + r.xp + ' XP.</p><div class="cardGrid sm">'
          + r.pulls.map(function (x) { return '<button class="gItem" data-card="' + x.id + '">' + A.card(x.id, { lv: G.lv(x.id), nofx: true }) + (x.isNew ? '<span class="newb">Nouvelle</span>' : '') + '</button>'; }).join('') + '</div><div class="mBtns"><button class="btn primary" data-close>Super !</button></div>', { cls: 'wide' });
        bindCards($('#modal'));
        UI.refreshSoft();
      };
    });
  };

  /* ---------- le marché ---------- */
  VIEWS.market = function (p) {
    const offers = G.market();
    let h = '<div class="pageHead"><h1>' + FT.icon('shop') + ' Le Marché</h1><p class="muted">Dépense tes écus : cartes de l’Étal, pochettes à thème, et revends tes doublons.</p></div>';
    h += '<section class="panel"><div class="ladHead"><h2 class="sec">L’Étal du jour</h2><div class="muted sm">Nouvel étal dans <b id="mkT">' + FT.dur(G.msToMarket()) + '</b> · <button class="link" id="mkRef">Renouveler (150 écus)</button></div></div><div class="cardGrid offers">'
      + offers.map(function (o, k) {
        const own = G.own(o.id);
        return '<div class="offer' + (o.sold ? ' sold' : '') + '"><button class="gItem" data-card="' + o.id + '">' + A.card(o.id, { lv: own ? own[2] : 1, nofx: true }) + (o.deal ? '<span class="deal">Coup de cœur −40 %</span>' : '') + (own ? '<span class="cntb">×' + own[0] + '</span>' : '<span class="newb">Nouvelle</span>') + '</button>'
          + '<button class="btn ' + (o.sold ? '' : 'gold') + ' sm" data-buy="' + k + '"' + (o.sold || G.ecus() < o.price ? ' disabled' : '') + '>' + (o.sold ? 'Achetée' : FT.icon('coin') + fmt(o.price)) + '</button></div>';
      }).join('') + '</div></section>';
    const packs = ['decouverte', 'montagne', 'littoral', 'outremer', 'villes'];
    h += '<section class="panel"><h2 class="sec">Pochettes</h2><div class="shopPacks">' + packs.map(function (t) {
      const P = FT.PACKS[t];
      return '<div class="shopPack">' + FT.FX.packArt(t, 'small') + '<div><b>' + P.name + '</b><small>' + esc(P.desc) + '</small><div class="buyRow">' + [1, 5, 10].map(function (q) {
        return '<button class="btn ' + (q === 1 ? 'gold' : '') + ' sm" data-bp="' + t + '" data-q="' + q + '"' + (G.ecus() < P.price * q ? ' disabled' : '') + '>' + (q > 1 ? '<span class="bq">×' + q + '</span>' : '') + FT.icon('coin') + fmt(P.price * q) + '</button>';
      }).join('') + '</div></div></div>';
    }).join('') + '</div><h2 class="sec">Pochettes régionales <small class="regPrices">' + [1, 5, 10].map(function (q) { return '<span>×' + q + ' <b>' + fmt(450 * q) + ' écus</b>' + FT.icon('coin') + '</span>'; }).join('') + '</small></h2><div class="destGrid">' + FT.ALBUMS.map(function (a) {
      const t = 'a:' + a.id, price = FT.PACKS[t].price;
      return '<div class="destCell"><button class="dest" style="--ac:' + a.color + '" data-bp="' + t + '"' + (G.ecus() < price ? ' disabled' : '') + '>' + FT.icon(a.icon) + '<span>' + esc(a.name) + '</span></button>'
        + '<div class="destQ">' + [5, 10].map(function (q) { return '<button class="btn sm" data-bp="' + t + '" data-q="' + q + '"' + (G.ecus() < price * q ? ' disabled' : '') + ' title="' + fmt(price * q) + ' écus">×' + q + '</button>'; }).join('') + '</div></div>';
    }).join('') + '</div></section>';
    const s1 = G.sellPlan('surplus'), s2 = G.sellPlan('all');
    h += '<section class="panel"><h2 class="sec">' + FT.icon('sell') + ' Vendre les doublons</h2><div class="sellRow"><div><b>Garder de quoi faire rayonner</b><small>Garde assez d’exemplaires pour monter chaque carte au niveau 5 et vend le reste : ' + s1.copies + ' exemplaire' + (s1.copies > 1 ? 's' : '') + '.</small></div><button class="btn sm" data-sell="surplus"' + (s1.copies ? '' : ' disabled') + '>+' + fmt(s1.ecus) + ' écus</button></div>'
      + '<div class="sellRow"><div><b>Ne garder qu’un exemplaire</b><small>Vend tous les doublons : ' + s2.copies + ' exemplaire' + (s2.copies > 1 ? 's' : '') + '.</small></div><button class="btn sm ghost" data-sell="all"' + (s2.copies ? '' : ' disabled') + '>+' + fmt(s2.ecus) + ' écus</button></div>'
      + '<p class="muted sm">Prix de vente : ' + [0, 1, 2, 3, 4, 5].map(function (r) { return FT.rar(r).name + ' ' + FT.rar(r).sell; }).join(' · ') + ' écus. Paris et les villages de Mémoire ne se vendent pas.</p></section>';
    return h;
  };
  AFTER.market = function (p, el) {
    $$('[data-buy]', el).forEach(function (b) { b.onclick = function () { if (G.buyOffer(+b.dataset.buy)) { S.coin(); UI.toast('Carte achetée !', 'shop', '#ffc845'); UI.refresh(); } }; });
    $$('[data-bp]', el).forEach(function (b) {
      b.onclick = function () {
        const t = b.dataset.bp, q = +(b.dataset.q || 1);
        if (q > 1) {
          const got = G.buyPacks(t, q);
          if (!got) { UI.toast('Pas assez d’écus', 'coin', '#ff4f6d'); return; }
          S.coin();
          UI.modal('<h2>' + got + ' × ' + esc(FT.PACKS[t].name) + '</h2><div class="manyPk">' + FT.FX.packArt(t, 'small') + '</div><p class="muted center">Achetées ! Ouvre-les maintenant, l’une après l’autre, ou plus tard depuis l’accueil.</p><div class="mBtns"><button class="btn" data-close>Plus tard</button><button class="btn primary" id="bpOpenN">' + FT.icon('pack') + ' Les ouvrir</button></div>', { cls: 'small' });
          $('#bpOpenN').onclick = function () { UI.closeModal(); FT.FX.openMany(t, got); };
          UI.refreshSoft();
          return;
        }
        if (!G.buyPack(t)) { UI.toast('Pas assez d’écus', 'coin', '#ff4f6d'); return; }
        S.coin();
        UI.modal('<h2>' + esc(FT.PACKS[t].name) + '</h2><div class="center">' + FT.FX.packArt(t, 'small') + '</div><p class="muted center">Achetée ! Tu peux l’ouvrir maintenant ou plus tard depuis l’accueil.</p><div class="mBtns"><button class="btn" data-close>Plus tard</button><button class="btn primary" id="bpOpen">' + FT.icon('pack') + ' Ouvrir</button></div>', { cls: 'small' });
        $('#bpOpen').onclick = function () { UI.closeModal(); FT.FX.openPack(t); };
        UI.refreshSoft();
      };
    });
    $$('[data-sell]', el).forEach(function (b) {
      b.onclick = function () {
        const mode = b.dataset.sell, pl = G.sellPlan(mode);
        UI.confirm('Vendre ' + pl.copies + ' doublon' + (pl.copies > 1 ? 's' : '') + ' ?', 'Tu recevras ' + fmt(pl.ecus) + ' écus.', 'Vendre', function () { G.sellAll(mode); S.coin(); UI.refresh(); });
      };
    });
    const rf = $('#mkRef');
    if (rf) rf.onclick = function () { if (G.refreshMarket()) { S.magic(); UI.refresh(); } else UI.toast('Pas assez d’écus', 'coin', '#ff4f6d'); };
  };

  /* ---------- profil ---------- */
  /* ---------- profil : onglets ---------- */
  const So = FT.Social;
  function profTabs(t) {
    const inc = So.state === 'on' ? So.incoming().length : 0;
    return '<div class="tabs">' + [['me', 'Mon profil', 'user'], ['friends', 'Amis', 'people'], ['rank', 'Classement', 'trophy']].map(function (x) {
      return '<button class="tab' + (t === x[0] ? ' on' : '') + '"' + goP('profile', { t: x[0] }) + '>' + FT.icon(x[2]) + ' ' + x[1] + (x[0] === 'friends' && inc ? ' <span class="cnt">' + inc + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function socialNote() {
    if (So.state === 'loading' || (So.state === 'on' && !So.loaded && !So.slow)) return '<div class="panel socNote">' + FT.icon('clock') + '<p>Connexion au classement…</p></div>';
    if (So.state !== 'on') return '<div class="panel socNote">' + FT.icon('info') + '<div><b>Les amis et le classement ne répondent pas.</b><p class="muted sm">Il faut une connexion à Internet. Ta photo et ta vitrine sont déjà prêtes : elles apparaîtront dès que le jeu sera connecté.</p></div></div>';
    let h = '';
    if (So.behind) h += '<div class="panel socNote">' + FT.icon('info') + '<div><b>Ton profil en ligne est plus avancé que cette partie.</b><p class="muted sm">Il a été enregistré depuis un autre appareil ou avant que tu recommences. Pour retrouver ta collection, colle ton code de sauvegarde (Profil › Sauvegarde). Sinon, tu peux remplacer le profil en ligne par cette partie.</p><button class="btn sm danger" id="socForce">Remplacer mon profil en ligne</button></div></div>';
    if (So.slow && !So.loaded) h += '<div class="panel socNote">' + FT.icon('clock') + '<p class="muted sm">Le classement ne répond pas encore : les données affichées peuvent être en retard.</p></div>';
    if (!So.canWrite) h += '<div class="panel socNote">' + FT.icon('lock') + '<div><b>Tu peux regarder, pas encore participer.</b><p class="muted sm">' + (So.kind === 'claude' ? 'Pour apparaître au classement et ajouter des amis, il faut que le propriétaire de FTMaster te donne l’accès « Contributeur » ou « Éditeur » dans le menu Partager.' : 'Ton profil n’a pas pu être enregistré en ligne. Réessaie plus tard.') + '</p></div></div>';
    return h;
  }
  function playerRow(pl, right, extra) {
    const me = pl.id === So.me;
    return '<div class="prow' + (me ? ' me' : '') + '">' + (extra || '') + '<button class="prowMain" data-player="' + esc(pl.id) + '">' + FT.avatarHTML(pl, 42) + '<span class="rwN"><b>' + esc(pl.name) + (me ? ' <span class="muted meTag">(toi)</span>' : '') + '</b><small>Niv. ' + pl.lv + ' · ' + esc(pl.title) + '</small></span></button>' + (right || '') + '</div>';
  }
  function signedOut() { return So.kind === 'firebase' && So.state === 'on' && !So.account; }
  So.loginNeeded = signedOut;
  function accountHTML() {
    if (So.kind !== 'firebase') return '';
    if (!So.account) return '<section class="panel acct">' + FT.icon('user') + '<div><b>Tu n’as pas de compte connecté</b><small>Avec un compte, tu apparais au classement, tu ajoutes des amis et tu retrouves ton profil sur tous tes appareils. Sans compte, rien de toi n’est enregistré en ligne.</small></div><span class="pActs">'
      + (So.googleAvailable() ? '<button class="btn sm" id="acGoogle">' + googleMark() + ' Avec Google</button>' : '')
      + '<button class="btn sm primary" id="acLink">Créer un compte</button><button class="btn sm" id="acIn">J’ai déjà un compte</button></span></section>';
    if (!So.account.anonymous) return '<section class="panel acct">' + FT.icon('lock') + '<div><b>Connecté</b><small>Avec ' + esc(So.account.email) + '. Sur un autre appareil (site, FTMaster.exe, autre PC), connecte-toi avec le même compte pour retrouver tes amis et ton classement.</small></div><span class="pActs"><button class="btn sm ghost" id="acOut">Se déconnecter</button><button class="btn sm danger" id="acDel">Supprimer mon compte</button></span></section>';
    return '<section class="panel acct">' + FT.icon('user') + '<div><b>Ton profil est lié à cet appareil</b><small>Ajoute un e-mail et un mot de passe pour le garder si tu changes de navigateur ou joues aussi sur le site et FTMaster.exe.</small></div><span class="pActs">' + (!So.googleAvailable() ? '' : '<button class="btn sm" id="acGoogle">' + googleMark() + ' Avec Google</button>') + '<button class="btn sm primary" id="acLink">Avec un e-mail</button><button class="btn sm ghost" id="acIn">J’ai déjà un compte</button></span></section>';
  }
  function friendsHTML() {
    let h = socialNote();
    if (So.state !== 'on') return h;
    h += accountHTML();
    if (signedOut()) return h;
    const inc = So.incoming().map(function (id) { return So.players[id]; }).filter(Boolean);
    const fr = So.friends().map(function (id) { return So.players[id]; }).filter(Boolean).sort(function (a, b) { return b.s.score - a.s.score; });
    const sent = So.sent().map(function (id) { return So.players[id]; }).filter(Boolean);
    const can = So.canAct();
    if (inc.length) h += '<section class="panel"><h2 class="sec">' + FT.icon('heart') + ' Demandes reçues <small class="muted">' + inc.length + '</small></h2><div class="rows">' + inc.map(function (pl) {
      return playerRow(pl, can ? '<span class="pActs"><button class="btn sm primary" data-acc="' + esc(pl.id) + '">Accepter</button><button class="btn sm ghost" data-dec="' + esc(pl.id) + '">Refuser</button></span>' : '');
    }).join('') + '</div></section>';
    h += '<section class="panel"><h2 class="sec">' + FT.icon('people') + ' Mes amis <small class="muted">' + fr.length + '</small></h2>'
      + (fr.length ? '<div class="rows">' + fr.map(function (pl) { return playerRow(pl, '<span class="pVal">' + fmt(pl.s.score) + ' pts</span>'); }).join('') + '</div>' : '<p class="muted">Pas encore d’amis. Cherche des joueurs ci-dessous ou depuis le classement.</p>') + '</section>';
    if (sent.length) h += '<section class="panel"><h2 class="sec">' + FT.icon('clock') + ' Demandes envoyées</h2><div class="rows">' + sent.map(function (pl) {
      return playerRow(pl, can ? '<button class="btn sm ghost" data-dec="' + esc(pl.id) + '">Annuler</button>' : '');
    }).join('') + '</div></section>';
    h += '<section class="panel"><h2 class="sec">' + FT.icon('search') + ' Trouver des joueurs</h2><div class="search">' + FT.icon('search') + '<input id="plSearch" type="search" placeholder="Nom d’un voyageur" autocomplete="off"></div><div class="rows" id="plRes"></div></section>';
    return h;
  }
  function rankHTML(p) {
    let h = socialNote();
    if (So.state !== 'on') return h;
    if (signedOut()) { h += accountHTML(); if (p.f) p = { t: 'rank', c: p.c }; }
    const cat = p.c || 'score', fo = !!p.f;
    const r = So.ranking(cat, fo), R = r.R;
    h += '<div class="filters"><div class="seg wrap">' + FT.RANKS.map(function (x) { return '<button class="' + (x.id === cat ? 'on' : '') + '"' + goP('profile', { t: 'rank', c: x.id, f: fo ? 1 : 0 }) + '>' + FT.icon(x.icon) + ' ' + x.name + '</button>'; }).join('') + '</div>'
      + '<div class="seg"><button class="' + (fo ? '' : 'on') + '"' + goP('profile', { t: 'rank', c: cat, f: 0 }) + '>Tout le monde</button><button class="' + (fo ? 'on' : '') + '"' + goP('profile', { t: 'rank', c: cat, f: 1 }) + '>Mes amis</button></div></div>';
    const top = r.list.slice(0, 100), myK = So.me ? r.list.findIndex(function (x) { return x.id === So.me; }) : -1;
    const row = function (pl, k) {
      const medal = k < 3 ? ' m' + (k + 1) : '';
      return playerRow(pl, '<span class="pVal">' + esc(R.fmt(R.val(pl), pl)) + '</span>', '<span class="rkN' + medal + '">' + (k + 1) + '</span>');
    };
    h += '<section class="panel"><h2 class="sec">' + FT.icon(R.icon) + ' ' + R.name + ' <small class="muted">' + esc(R.desc) + ' · ' + r.list.length + ' joueur' + (r.list.length > 1 ? 's' : '') + '</small></h2>'
      + (r.loading ? '<p class="muted">Chargement du classement…</p>' : r.list.length ? '<div class="rows rank">' + top.map(row).join('') + (myK >= 100 ? '<div class="rkGap">…</div>' + row(r.list[myK], myK) : '') + '</div>' : '<p class="muted">Personne pour l’instant' + (fo ? ' parmi tes amis' : '') + '.</p>')
      + (myK < 0 && So.canAct() ? '<p class="muted sm">Ton profil arrive dans quelques secondes.</p>' : '') + '</section>';
    return h;
  }
  // fiche d'un autre joueur
  UI.showPlayer = function (id) {
    const pl = So.players[id];
    if (!pl) return;
    const rel = id === So.me ? 'me' : So.relation(id);
    const btn = !So.canAct() || rel === 'me' ? '' : rel === 'friend' ? '<button class="btn ghost" data-dec="' + esc(id) + '">Retirer de mes amis</button>' : rel === 'sent' ? '<button class="btn ghost" data-dec="' + esc(id) + '">Annuler la demande</button>' : rel === 'incoming' ? '<button class="btn primary" data-acc="' + esc(id) + '">Accepter son invitation</button>' : '<button class="btn primary" data-acc="' + esc(id) + '">' + FT.icon('people') + ' Demander en ami</button>';
    const ST = [['Prestige', fmt(pl.s.score) + ' pts'], ['Communes', fmt(pl.s.cards)], ['Grand Tour', pl.s.tour + ' / 21'], ['Duels gagnés', fmt(pl.s.duels)], ['Départements complets', fmt(pl.s.deps)], ['Plus ou Moins', fmt(pl.s.pm)], ['Quiz à 10/10', fmt(pl.s.quiz)], ['Succès', pl.s.ach + ' / ' + FT.ACH.length]];
    UI.modal('<div class="plHead">' + FT.avatarHTML(pl, 84) + '<div><div class="kicker">Niv. ' + pl.lv + ' · ' + esc(pl.title) + '</div><h2>' + esc(pl.name) + '</h2>' + (rel === 'friend' ? '<span class="chipS">' + FT.icon('heart') + ' Ami</span>' : '') + '</div></div>'
      + '<h3>Sa vitrine</h3>' + (pl.show.length ? '<div class="showcase">' + pl.show.map(function (x) { return '<button class="gItem" data-card="' + x[0] + '">' + A.card(x[0], { lv: x[1], fin: x[2] }) + '</button>'; }).join('') + '</div>' : '<p class="muted sm">Pas encore de communes en vitrine.</p>')
      + ((rel === 'friend' || rel === 'me') && pl.s.wish.length ? '<h3>Ses cartes souhait</h3><div class="showcase">' + pl.s.wish.map(function (id) { return '<button class="gItem" data-card="' + id + '">' + A.card(id, { nofx: true }) + (G.own(id) ? '<span class="owned">' + FT.icon('check') + ' Tu l’as</span>' : '') + '</button>'; }).join('') + '</div>' : '')
      + '<div class="statGrid sm">' + ST.map(function (x) { return '<div class="stat"><small>' + x[0] + '</small><b>' + x[1] + '</b></div>'; }).join('') + '</div>'
      + '<div class="mBtns">' + btn + '<button class="btn" data-close>Fermer</button></div>', { cls: 'wide' });
    const m = $('#modal');
    bindCards(m); bindFriendBtns(m, true);
    So.loadPhotos([id]);
  };
  function bindFriendBtns(root, inModal) {
    $$('[data-acc]', root).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); So.accept(b.dataset.acc); S.good(); UI.toast(So.relation(b.dataset.acc) === 'friend' ? 'Vous êtes maintenant amis !' : 'Demande envoyée', 'people', '#3ee39a'); if (inModal) UI.closeModal(); UI.refresh(); }; });
    $$('[data-dec]', root).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); So.decline(b.dataset.dec); S.click(); if (inModal) UI.closeModal(); UI.refresh(); }; });
  }
  function afterSocial(p, el) {
    bindFriendBtns(el, false);
    const fo = $('#socForce', el); if (fo) fo.onclick = function () { UI.confirm('Remplacer ton profil en ligne ?', 'Ton classement et ta vitrine en ligne prendront les valeurs de cette partie.', 'Remplacer', function () { So.forcePush(); }); };
    const al = $('#acLink', el); if (al) al.onclick = function () { accountModal('link'); };
    const ai = $('#acIn', el); if (ai) ai.onclick = function () { accountModal('in'); };
    const ag = $('#acGoogle', el); if (ag) ag.onclick = function () { googleSignIn(ag, function () { UI.refresh(); }); };
    const adl = $('#acDel', el); if (adl) adl.onclick = function () {
      UI.confirm('Supprimer ton compte ?', 'Ton compte, ton profil public, ta photo et ta sauvegarde en ligne seront effacés pour de bon. La partie de cet appareil reste.', 'Supprimer', function () {
        So.deleteAccount().then(function () { UI.toast('Compte supprimé', 'check', '#8784b4'); UI.refresh(); }, function (e) {
          UI.toast(e && e.code === 'auth/requires-recent-login' ? 'Par sécurité, déconnecte-toi, reconnecte-toi, puis recommence' : 'La suppression n’a pas marché', 'close', '#ff4f6d');
          UI.refresh();
        });
      });
    };
    const ao = $('#acOut', el); if (ao) ao.onclick = function () {
      UI.confirm('Se déconnecter ?', 'Ta partie reste sur cet appareil. Ton profil, tes amis et ton classement reviendront quand tu te reconnecteras.', 'Se déconnecter', function () {
        So.signOut().then(function () { UI.toast('Déconnecté', 'check', '#8784b4'); UI.refresh(); }, function () { UI.toast('La déconnexion n’a pas marché', 'close', '#ff4f6d'); });
      });
    };

    $$('[data-player]', el).forEach(function (b) { b.onclick = function () { UI.showPlayer(b.dataset.player); }; });
    const inp = $('#plSearch', el);
    if (inp) {
      const res = $('#plRes', el);
      let timer = 0, ask = 0;
      const draw = function (hits) {
        res.innerHTML = hits.length ? hits.map(function (pl) {
          const rel = So.relation(pl.id);
          const b = !So.canAct() ? '' : rel === 'friend' ? '<span class="chipS">Ami</span>' : rel === 'sent' ? '<span class="chipS">Demande envoyée</span>' : rel === 'incoming' ? '<button class="btn sm primary" data-acc="' + esc(pl.id) + '">Accepter</button>' : '<button class="btn sm primary" data-acc="' + esc(pl.id) + '">Ajouter</button>';
          return playerRow(pl, b);
        }).join('') : '<p class="muted sm">Aucun voyageur à ce nom.</p>';
        bindFriendBtns(res, false);
        $$('[data-player]', res).forEach(function (b) { b.onclick = function () { UI.showPlayer(b.dataset.player); }; });
        So.loadPhotos(hits.map(function (x) { return x.id; }));
      };
      inp.oninput = function () {
        clearTimeout(timer);
        const q = inp.value.trim(), n = ++ask;
        if (!q) { res.innerHTML = ''; return; }
        res.innerHTML = '<p class="muted sm">Recherche…</p>';
        timer = setTimeout(function () { So.search(q).then(function (hits) { if (n === ask) draw(hits); }, function () { if (n === ask) res.innerHTML = '<p class="muted sm">La recherche ne répond pas.</p>'; }); }, 300);
      };
    }
    So.loadPhotos($$('[data-photo]', el).map(function (x) { return x.dataset.photo; }));
  }
  FT.on('social', function () {
    header();
    if (cur.v === 'profile' && (cur.p.t === 'friends' || cur.p.t === 'rank') && !UI.isModal()) {
      const a = document.activeElement;
      if (a && a.id === 'plSearch' && a.value) return;   // ne pas effacer une recherche en cours
      UI.refresh();
    }
  });
  const AUTH_ERR = {
    'auth/email-already-in-use': 'Cette adresse a déjà un compte FTMaster : choisis « J’ai déjà un compte ».',
    'auth/credential-already-in-use': 'Cette adresse a déjà un compte FTMaster : choisis « J’ai déjà un compte ».',
    'auth/invalid-email': 'Cette adresse e-mail n’est pas valide.',
    'auth/weak-password': 'Mot de passe trop court : 6 caractères au moins.',
    'auth/missing-password': 'Il manque le mot de passe.',
    'auth/invalid-credential': 'E-mail ou mot de passe incorrect.',
    'auth/wrong-password': 'E-mail ou mot de passe incorrect.',
    'auth/user-not-found': 'Aucun compte avec cette adresse.',
    'auth/too-many-requests': 'Trop d’essais : réessaie dans quelques minutes.',
    'auth/network-request-failed': 'Pas de connexion à Internet.',
    'auth/operation-not-allowed': 'Cette méthode de connexion n’est pas activée pour FTMaster.'
  };
  function googleSignIn(btn, then) {
    btn.disabled = true;
    if (UI.inExe()) UI.toast('Termine la connexion dans ton navigateur, puis reviens ici', 'user', '#5b8cff');
    So.google().then(function () { S.good(); UI.toast('Connecté avec Google', 'check', '#3ee39a'); if (then) then(); }, function (e) {
      btn.disabled = false;
      if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return;
      UI.toast(e && e.code === 'auth/popup-blocked' ? 'La fenêtre de Google a été bloquée par le navigateur' : e && e.code === 'auth/unauthorized-domain' ? 'Ce site n’est pas autorisé dans Firebase (Domaines autorisés)' : 'La connexion Google n’a pas marché', 'close', '#ff4f6d');
    });
  }
  function accountModal(mode, after) {
    const link = mode === 'link';
    UI.modal('<h2>' + (link ? 'Créer un compte' : 'J’ai déjà un compte') + '</h2>'
      + '<p class="muted sm">' + (link ? 'Ton profil, tes amis et ton classement seront rattachés à cette adresse. Tu pourras les retrouver sur tous tes appareils.' : 'Tu retrouves ton profil en ligne, tes amis et ton classement. Ta collection, elle, reste celle de cet appareil : pour la reprendre aussi, colle ton code de sauvegarde (Profil › Sauvegarde).') + '</p>'
      + '<form id="acForm"><label class="lbl" for="acMail">E-mail</label><input class="inp" id="acMail" type="email" autocomplete="email" required>'
      + '<label class="lbl" for="acPw">Mot de passe' + (link ? ' (6 caractères au moins)' : '') + '</label><input class="inp" id="acPw" type="password" autocomplete="' + (link ? 'new-password' : 'current-password') + '" minlength="6" required>'
      + '<p class="formErr" id="acErr" role="alert"></p>'
      + '<div class="mBtns">' + (link ? '' : '<button type="button" class="btn ghost sm" id="acReset">Mot de passe oublié</button>') + '<button type="button" class="btn" data-close>Annuler</button><button class="btn primary" id="acOk">' + (link ? 'Créer le compte' : 'Se connecter') + '</button></div></form>', { cls: 'small', onClose: after || null });
    const err = $('#acErr'), ok = $('#acOk');
    const fail = function (e) { ok.disabled = false; err.textContent = AUTH_ERR[e && e.code] || 'Ça n’a pas marché. Réessaie.'; };
    $('#acForm').onsubmit = function (ev) {
      ev.preventDefault();
      const mail = $('#acMail').value.trim(), pw = $('#acPw').value;
      ok.disabled = true; err.textContent = '';
      (link ? So.link(mail, pw) : So.signIn(mail, pw)).then(function () {
        UI.closeModal(); S.good();
        UI.toast(link ? 'Compte créé' : 'Connecté à ton profil', 'check', '#3ee39a');
        UI.refresh();
      }, fail);
    };
    const rs = $('#acReset');
    if (rs) rs.onclick = function () {
      const mail = $('#acMail').value.trim();
      if (!mail) { err.textContent = 'Écris d’abord ton adresse e-mail.'; return; }
      So.resetPassword(mail).then(function () { err.textContent = ''; UI.toast('E-mail envoyé pour choisir un nouveau mot de passe', 'check', '#3ee39a'); }, fail);
    };
  }
  // la partie du compte vient d'être reprise : tout l'affichage suit
  FT.on('saveloaded', function () {
    document.body.classList.toggle('calm', !!G.settings().calm);
    if ($('#ov').hidden) UI.refresh(); else header();
  });
  // deux parties différentes (compte / cet appareil) : le joueur choisit
  FT.on('saveconflict', function (c) { UI.later(function () { showConflict(c); }); });
  function showConflict(c) {
    {
      const card = function (title, icon, s, when) {
        return '<div class="svCard">' + FT.icon(icon) + '<b>' + title + '</b><span class="svName">' + esc(s.name || '?') + '</span><small>Niveau ' + (s.lv || 1) + ' · ' + fmt(s.cards || 0) + ' communes · ' + fmt(s.packs || 0) + ' pochettes</small>' + (when ? '<small class="muted">' + when + '</small>' : '') + '</div>';
      };
      const when = c.cloudAt ? 'Enregistrée le ' + new Date(c.cloudAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '';
      UI.modal('<h2>Deux parties différentes</h2><p class="muted">Ton compte a déjà une partie, et celle de cet appareil a avancé de son côté. Laquelle veux-tu garder ? L’autre sera remplacée.</p>'
        + '<div class="svPick">' + card('Partie de ton compte', 'lock', c.cloud, when) + card('Partie de cet appareil', 'user', c.local, '') + '</div>'
        + '<div class="mBtns"><button class="btn" id="svLocal">Garder celle de cet appareil</button><button class="btn primary" id="svCloud">Reprendre celle du compte</button></div>', { cls: 'small', onClose: function () {
          if (So.conflict === c) setTimeout(function () { showConflict(c); }, 250);   // il faut choisir : la fenêtre revient
        } });
      $('#svCloud').onclick = function () { c.useCloud(); UI.closeModal(); UI.toast('Partie du compte reprise', 'check', '#3ee39a'); UI.refresh(); };
      $('#svLocal').onclick = function () { c.useLocal(); UI.closeModal(); UI.toast('Ton compte garde maintenant la partie de cet appareil', 'check', '#3ee39a'); UI.refresh(); };
    }
  }
  FT.on('friendreq', function (pl) {
    UI.toast(pl.name + ' veut devenir ton ami', 'people', '#3ee39a', function () { UI.go('profile', { t: 'friends' }); });
    S.good();
    UI.sysNotify('FTMaster : demande d’ami', pl.name + ' veut devenir ton ami');
  });
  // photo de profil ou emblème
  function avatarModal() {
    const pr = G.profile();
    UI.modal('<h2>Ta photo de profil</h2><div class="avPrev">' + FT.avatarHTML(pr, 96) + '<div class="avSide"><div class="avBtns"><label class="btn primary sm">' + FT.icon('user') + ' Choisir une photo<input type="file" accept="image/*" id="phIn" hidden></label>'
      + (pr.photo ? '<button class="btn sm" id="phCrop">' + FT.icon('search') + ' Recadrer</button><button class="btn sm ghost" id="phDel">' + FT.icon('close') + ' Retirer</button>' : '') + '</div><p class="muted sm">Tu choisis la partie visible (glisser, zoom) avec un aperçu ; les autres joueurs la voient sur ton profil.</p></div></div>'
      + '<h3>Ou un emblème</h3><div class="avIcons">' + FT.AV_ICONS.map(function (k) { return '<button class="avOpt' + (!pr.photo && pr.av === k ? ' on' : '') + '" data-av="' + k + '" aria-label="' + k + '">' + FT.avatarHTML({ av: k, col: pr.col }, 48) + '</button>'; }).join('') + '</div>'
      + '<h3>Couleur</h3><div class="avCols">' + FT.AV_COLORS.map(function (c, k) { return '<button class="swatch' + (pr.col === k ? ' on' : '') + '" data-col="' + k + '" style="--ac:' + c + '" aria-label="Couleur ' + (k + 1) + '"></button>'; }).join('') + '</div>'
      + '<div class="mBtns"><button class="btn primary" data-close>Terminé</button></div>', { cls: 'small', onClose: function () { UI.refresh(); } });
    const m = $('#modal');
    $$('[data-av]', m).forEach(function (b) { b.onclick = function () { G.setAvatar(b.dataset.av, G.profile().col); S.click(); avatarModal(); }; });
    $$('[data-col]', m).forEach(function (b) { b.onclick = function () { G.setAvatar(G.profile().av, +b.dataset.col); S.click(); avatarModal(); }; });
    const del = $('#phDel'); if (del) del.onclick = function () { G.setPhoto(''); avatarModal(); };
    const rc = $('#phCrop'); if (rc) rc.onclick = function () { cropModal(null, pr.photoSrc || pr.photo); };
    $('#phIn').onchange = function () {
      const f = this.files && this.files[0];
      if (!f || !/^image\//.test(f.type)) { UI.toast('Choisis une image', 'close', '#ff4f6d'); return; }
      cropModal(f);
    };
  }
  // recadrage : on fait glisser l'image et on zoome ; l'aperçu montre l'avatar tel qu'il sera
  function cropModal(file, srcURL) {
    const own = !srcURL, url = srcURL || URL.createObjectURL(file), img = new Image();
    const free = function () { if (own) URL.revokeObjectURL(url); };
    img.onerror = function () { free(); UI.toast('Cette image ne peut pas être lue', 'close', '#ff4f6d'); };
    img.onload = function () {
      const W0 = img.naturalWidth, H0 = img.naturalHeight;
      UI.modal('<h2>Recadrer ta photo</h2><p class="muted sm">Fais glisser l’image et zoome pour choisir ce qui apparaît dans ton avatar.</p>'
        + '<div class="crop"><div class="cropBox" id="cropBox"><img id="cropImg" alt="" draggable="false"><span class="cropMask"></span></div>'
        + '<div class="cropSide"><b class="sm">Aperçu</b><div class="cropPrev"><canvas id="cpBig" width="168" height="168"></canvas><canvas id="cpSmall" width="84" height="84"></canvas></div></div></div>'
        + '<label class="rng">Zoom <input type="range" id="cropZoom" min="1" max="4" step="0.01" value="1"></label>'
        + '<div class="mBtns"><button class="btn" id="cropBack">Retour</button><button class="btn primary" id="cropOk">Utiliser cette photo</button></div>', { cls: 'small cropM', onClose: free });
      const box = $('#cropBox'), im = $('#cropImg'), zoom = $('#cropZoom');
      im.src = url;
      const V = box.clientWidth || 280, base = Math.max(V / W0, V / H0);
      let z = 1, x = (V - W0 * base) / 2, y = (V - H0 * base) / 2;
      const sc = function () { return base * z; };
      const clamp = function () { const s = sc(); x = Math.min(0, Math.max(V - W0 * s, x)); y = Math.min(0, Math.max(V - H0 * s, y)); };
      const prev = function (cv) { const c = cv.getContext('2d'), s = sc(); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(img, -x / s, -y / s, V / s, V / s, 0, 0, cv.width, cv.height); };
      const draw = function () { clamp(); const s = sc(); im.style.width = (W0 * s) + 'px'; im.style.height = (H0 * s) + 'px'; im.style.transform = 'translate(' + x + 'px,' + y + 'px)'; prev($('#cpBig')); prev($('#cpSmall')); };
      // zoom autour d'un point du cadre (mx, my)
      const zoomTo = function (nz, mx, my) { const s = sc(); nz = FT.clamp(nz, 1, 4); const px = (mx - x) / s, py = (my - y) / s; z = nz; x = mx - px * sc(); y = my - py * sc(); zoom.value = z; draw(); };
      let drag = null;
      box.onpointerdown = function (e) { drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: x, y: y }; box.setPointerCapture(e.pointerId); box.classList.add('grab'); };
      box.onpointermove = function (e) { if (!drag || e.pointerId !== drag.id) return; x = drag.x + e.clientX - drag.sx; y = drag.y + e.clientY - drag.sy; draw(); };
      box.onpointerup = box.onpointercancel = function () { drag = null; box.classList.remove('grab'); };
      box.onwheel = function (e) { e.preventDefault(); const r = box.getBoundingClientRect(); zoomTo(z * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX - r.left, e.clientY - r.top); };
      zoom.oninput = function () { zoomTo(+zoom.value, V / 2, V / 2); };
      draw();
      $('#cropBack').onclick = function () { avatarModal(); };
      $('#cropOk').onclick = function () {
        const S0 = 160, c = document.createElement('canvas'); c.width = c.height = S0;
        const ctx = c.getContext('2d'), s = sc();
        ctx.fillStyle = '#141846'; ctx.fillRect(0, 0, S0, S0);
        ctx.drawImage(img, -x / s, -y / s, V / s, V / s, 0, 0, S0, S0);
        let q = 0.85, d = c.toDataURL('image/jpeg', q);
        while (d.length > 30000 && q > 0.4) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
        // l'image d'origine, réduite à 720 px au plus, pour pouvoir recadrer plus tard sans perte
        let src = srcURL || '';
        if (own) {
          const k = Math.min(1, 720 / Math.max(W0, H0)), o = document.createElement('canvas');
          o.width = Math.max(1, Math.round(W0 * k)); o.height = Math.max(1, Math.round(H0 * k));
          const oc = o.getContext('2d'); oc.fillStyle = '#141846'; oc.fillRect(0, 0, o.width, o.height); oc.drawImage(img, 0, 0, o.width, o.height);
          src = o.toDataURL('image/jpeg', 0.82);
        }
        G.setPhoto(d, src); S.magic(); avatarModal();
      };
    };
    img.src = url;
  }
  // vitrine : 3 communes au choix parmi la collection
  // cartes souhait : 3 communes de toute la France, cherchées par leur nom
  function wishModal() {
    const sel = G.wishes();
    UI.modal('<h2>' + FT.icon('sparkle') + ' Mes cartes souhait</h2><p class="muted sm">Choisis jusqu’à 3 communes que tu rêves d’avoir. Chacune a 0,03 % de chance en plus d’apparaître à chaque carte d’une pochette qui peut la contenir.</p>'
      + '<div class="wishSel" id="wSel"></div><div class="search">' + FT.icon('search') + '<input id="wQ" type="search" placeholder="Chercher une commune" autocomplete="off"></div><div class="cardGrid sm shPick" id="wList"></div>'
      + '<div class="mBtns"><button class="btn" data-close>Annuler</button><button class="btn primary" id="wOk">Valider</button></div>', { cls: 'wide' });
    const list = $('#wList'), q = $('#wQ'), selEl = $('#wSel');
    const drawSel = function () {
      selEl.innerHTML = sel.length ? sel.map(function (id, k) { return '<button class="chipS" data-wrm="' + k + '">' + FT.icon('sparkle') + ' ' + esc(FT.card(id).name) + ' ' + FT.icon('close') + '</button>'; }).join('') : '<span class="muted sm">Aucune carte souhait pour l’instant.</span>';
      $$('[data-wrm]', selEl).forEach(function (b) { b.onclick = function () { sel.splice(+b.dataset.wrm, 1); drawSel(); drawList(); }; });
    };
    const drawList = function () {
      const t = FT.norm(q.value);
      if (t.length < 2) { list.innerHTML = '<p class="muted">Tape au moins 2 lettres du nom d’une commune.</p>'; return; }
      const ids = [];
      for (let i = 0; i < FT.N && ids.length < 36; i++) if (FT.normName(i).indexOf(t) === 0 && G.canWish(FT.codeOf(i))) ids.push(FT.codeOf(i));
      for (let i = 0; i < FT.N && ids.length < 36; i++) if (FT.normName(i).indexOf(t) > 0 && G.canWish(FT.codeOf(i))) ids.push(FT.codeOf(i));
      list.innerHTML = ids.map(function (id) { const on = sel.indexOf(id) >= 0; return '<button class="gItem' + (on ? ' inDeck' : '') + '" data-w="' + id + '">' + A.card(id, { lv: G.lv(id), fin: G.bestFin(id), nofx: true }) + (on ? '<span class="powb">' + FT.icon('sparkle') + '</span>' : '') + '</button>'; }).join('') || '<p class="muted">Aucune commune trouvée.</p>';
      $$('[data-w]', list).forEach(function (b) {
        b.onclick = function () {
          const id = b.dataset.w, k = sel.indexOf(id);
          if (k >= 0) sel.splice(k, 1);
          else if (sel.length >= 3) { UI.toast('3 cartes souhait au maximum : retires-en une d’abord', 'sparkle', '#8784b4'); return; }
          else sel.push(id);
          S.click(); drawSel(); drawList();
        };
      });
    };
    q.oninput = drawList; drawSel(); drawList(); q.focus();
    $('#wOk').onclick = function () { G.setWishes(sel); UI.closeModal(); S.magic(); UI.refresh(); };
  }
  // vitrine : 3 cases en haut ; on touche une case pour la remplacer, une croix pour la vider
  function showcaseModal(startSlot) {
    let sel = G.profile().show.slice(), active = startSlot != null ? startSlot : Math.min(sel.length, 2);
    const all = G.ownedIds().slice().sort(function (a, b) { const A1 = FT.card(a), B1 = FT.card(b); return (B1.r === 7 ? -1 : B1.r) - (A1.r === 7 ? -1 : A1.r) || A1.i - B1.i; });
    UI.modal('<h2>Ta vitrine</h2><p class="muted sm">Touche une case, puis une commune de ta collection pour l’y mettre. La croix vide la case.</p>'
      + '<div class="shSlots" id="shSlots"></div>'
      + '<div class="search">' + FT.icon('search') + '<input id="shQ" type="search" placeholder="Chercher dans ta collection" autocomplete="off"></div><div class="cardGrid sm shPick" id="shList"></div>'
      + '<div class="mBtns"><button class="btn" data-close>Annuler</button><button class="btn primary" id="shOk">Valider</button></div>', { cls: 'wide' });
    const list = $('#shList'), q = $('#shQ'), slots = $('#shSlots');
    const drawSlots = function () {
      slots.innerHTML = [0, 1, 2].map(function (k) {
        const id = sel[k];
        return '<div class="shSlot' + (k === active ? ' on' : '') + '" data-slot="' + k + '"><span class="shNo">' + (k + 1) + '</span>'
          + (id ? A.card(id, { lv: G.lv(id), fin: G.bestFin(id), nofx: true }) + '<button class="rm" data-unset="' + k + '" aria-label="Vider la case">' + FT.icon('close') + '</button>' : '<span class="shEmpty">' + FT.icon('cards') + '<small>Vide</small></span>') + '</div>';
      }).join('');
      $$('[data-slot]', slots).forEach(function (b) { b.onclick = function () { active = +b.dataset.slot; S.click(); drawSlots(); }; });
      $$('[data-unset]', slots).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); const k = +b.dataset.unset; sel.splice(k, 1); active = Math.min(sel.length, 2); S.click(); drawSlots(); drawList(); }; });
    };
    const drawList = function () {
      const t = FT.norm(q.value);
      const ids = (t ? all.filter(function (id) { return FT.normName(FT.card(id).i).indexOf(t) >= 0; }) : all).slice(0, 48);
      list.innerHTML = ids.map(function (id) { const k = sel.indexOf(id); return '<button class="gItem' + (k >= 0 ? ' inDeck' : '') + '" data-sh="' + id + '">' + A.card(id, { lv: G.lv(id), fin: G.bestFin(id), nofx: true }) + (k >= 0 ? '<span class="powb">' + (k + 1) + '</span>' : '') + '</button>'; }).join('') || '<p class="muted">Aucune commune trouvée.</p>';
      $$('[data-sh]', list).forEach(function (b) {
        b.onclick = function () {
          const id = b.dataset.sh, k = sel.indexOf(id);
          if (k >= 0) { sel.splice(k, 1); active = Math.min(sel.length, 2); }            // déjà en vitrine : on la retire
          else if (active < sel.length) sel[active] = id;                                  // la case choisie est remplacée
          else { sel.push(id); active = Math.min(sel.length, 2); }                          // case vide : on la remplit
          S.click(); drawSlots(); drawList();
        };
      });
    };
    q.oninput = drawList; drawSlots(); drawList();
    $('#shOk').onclick = function () { G.setShowcase(sel); UI.closeModal(); S.magic(); UI.refresh(); };
  }

  VIEWS.profile = function (p) {
    const tab = p.t || 'me';
    if (tab === 'friends') return profTabs(tab) + friendsHTML();
    if (tab === 'rank') return profTabs(tab) + rankHTML(p);
    const xi = G.xpInfo(), st = G.stats(), set = G.settings();
    const achDone = FT.ACH.filter(function (a) { return G.achDone(a.id); }).length;
    const pr = G.profile();
    let h = profTabs(tab) + '<div class="profHead panel"><button class="avEdit" id="pAv" aria-label="Changer de photo de profil">' + FT.avatarHTML(pr, 92) + '<span class="avLv">' + xi.level + '</span><span class="avPen">' + FT.icon('user') + '</span></button><div><div class="kicker">' + esc(G.title()) + '</div><h1><span id="pName">' + esc(G.name()) + '</span> <button class="iconbtn sm" id="pEdit" aria-label="Changer de nom">' + FT.icon('text') + '</button></h1>'
      + (xi.max ? '<p class="muted">Niveau maximum : tu es FTMaster !</p>' : '<p class="muted">' + fmt(xi.into) + ' / ' + fmt(xi.need) + ' XP vers le niveau ' + (xi.level + 1) + '</p>' + bar(xi.into, xi.need, 'linear-gradient(90deg,var(--blue),var(--violet))')) + '</div></div>';
    h += '<section class="panel"><div class="ladHead"><h2 class="sec">' + FT.icon('star') + ' Ma vitrine <small class="muted">3 communes montrées aux autres joueurs</small></h2><button class="btn sm" id="pShow">' + FT.icon('cards') + ' Choisir</button></div><div class="showcase">' + [0, 1, 2].map(function (k) {
      const id = pr.show[k];
      return id ? '<div class="showCell"><button class="gItem" data-pickshow="' + k + '" title="Remplacer">' + A.card(id, { lv: G.lv(id), fin: G.bestFin(id) }) + '</button><button class="rm" data-unshow="' + k + '" aria-label="Retirer de la vitrine">' + FT.icon('close') + '</button></div>' : '<button class="slot empty" data-pickshow="' + k + '">' + FT.icon('cards') + '</button>';
    }).join('') + '</div><p class="muted sm">Prestige : <b>' + fmt(G.prestige()) + ' points</b> (chaque commune compte selon sa rareté, de 1 point pour une Commune à 2 000 pour Paris).</p></section>';
    const wl = G.wishes();
    h += '<section class="panel"><div class="ladHead"><h2 class="sec">' + FT.icon('sparkle') + ' Mes cartes souhait <small class="muted">+0,03 % de chance de tomber dans une pochette</small></h2><button class="btn sm" id="pWish">' + FT.icon('search') + ' Choisir</button></div><div class="showcase">' + [0, 1, 2].map(function (k) {
      const id = wl[k];
      return id ? '<div class="showCell"><button class="gItem" data-card="' + id + '">' + A.card(id, { lv: G.lv(id), fin: G.bestFin(id), nofx: true }) + '</button><button class="rm" data-unwish="' + k + '" aria-label="Retirer ce souhait">' + FT.icon('close') + '</button></div>' : '<button class="slot empty" data-pickwish>' + FT.icon('sparkle') + '</button>';
    }).join('') + '</div><label class="tgl"><input type="checkbox" id="pWishShow"' + (G.wishHidden() ? '' : ' checked') + '> Visible par mes amis</label>'
      + '<p class="muted sm">Quand tu obtiens une carte souhait, elle a droit à une animation spéciale et quitte la liste. Paris et les cartes Souvenir ne se souhaitent pas.</p></section>';
    const S2 = [['Communes', fmt(G.distinct())], ['Pochettes ouvertes', fmt(st.packs)], ['Cartes tirées', fmt(st.cards)], ['Duels gagnés', fmt(st.duelsW) + ' / ' + fmt(st.duelsW + st.duelsL + st.duelsD)], ['Grand Tour', G.tourBest() + ' / 21'], ['Quiz (meilleur)', st.bestQuiz + '/10'], ['Plus ou Moins (record)', fmt(st.bestStreak)], ['Écus gagnés', fmt(st.ecusEarned)], ['Départements complets', fmt(G.setsDone('dep'))], ['Collections spéciales', G.setsDone('special') + ' / ' + FT.SPECIALS.length]];
    h += '<section class="statGrid">' + S2.map(function (x) { return '<div class="stat"><small>' + x[0] + '</small><b>' + x[1] + '</b></div>'; }).join('') + '</section>';
    h += '<section class="panel"><h2 class="sec">' + FT.icon('trophy') + ' Succès <small class="muted">' + achDone + ' / ' + FT.ACH.length + '</small></h2><div class="achGrid">' + FT.ACH.map(function (a) {
      const d = G.achDone(a.id), v = Math.min(a.goal, G.achValue(a));
      return '<div class="ach' + (d ? ' done' : '') + '"><span class="aIc">' + FT.icon(d ? 'trophy' : 'lock') + '</span><div><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small>' + (d ? '' : bar(v, a.goal, 'var(--violet)')) + '</div></div>';
    }).join('') + '</div></section>';
    h += '<section class="panel"><h2 class="sec">' + FT.icon('cards') + ' Dos de carte</h2><div class="backs">' + A.BACKS.map(function (b) {
      const un = G.level() >= b.lv;
      return '<button class="bk' + (G.back() === b.id ? ' on' : '') + (un ? '' : ' locked') + '" data-back="' + b.id + '"' + (un ? '' : ' disabled') + '>' + A.back(b.id) + '<small>' + (un ? esc(b.name) : 'Niveau ' + b.lv) + '</small></button>';
    }).join('') + '</div></section>';
    h += '<section class="panel"><h2 class="sec">' + FT.icon('sound') + ' Réglages</h2>'
      + '<label class="tgl"><input type="checkbox" data-set="sound"' + (set.sound ? ' checked' : '') + '> Sons</label>'
      + '<label class="rng">Volume <input type="range" min="0" max="1" step="0.05" value="' + set.vol + '" id="vol"></label>'
      + '<label class="tgl"><input type="checkbox" data-set="fast"' + (set.fast ? ' checked' : '') + '> Animations rapides</label>'
      + '<label class="tgl"><input type="checkbox" data-set="calm"' + (set.calm ? ' checked' : '') + '> Effets réduits (moins de particules et de mouvements)</label>'
      + (UI.inApp() ? '<label class="tgl"><input type="checkbox" data-set="discord"' + (set.discord !== false ? ' checked' : '') + '> Afficher ce que je fais dans mon statut Discord</label>' : '')
      + '<label class="tgl"><input type="checkbox" id="notifSet"' + (set.notif ? ' checked' : '') + '> Notifications du navigateur quand une escapade se termine (FTMaster ouvert dans un onglet)</label></section>';
    h += '<section class="panel"><h2 class="sec">' + FT.icon('copy') + ' Sauvegarde</h2><p class="muted sm">Ta partie est gardée dans ce navigateur. Pour la reprendre ailleurs, copie ton code de sauvegarde et colle-le sur l’autre appareil.</p>'
      + '<div class="mBtns left"><button class="btn sm" id="svExp">' + FT.icon('copy') + ' Copier mon code</button><button class="btn sm" id="svImp">Coller un code</button><button class="btn sm danger" id="svReset">Tout recommencer</button></div></section>';
    h += winBox(true);
    h += '<section class="panel about"><h2 class="sec">' + FT.icon('info') + ' À propos</h2><p>' + FT.logo(28) + ' <b>FTMaster</b> (FrenchTownMaster) · version ' + FT.VERSION + ' · <button class="link" id="pNotes">Notes de mise à jour</button></p>'
      + '<p class="muted sm">Toutes les communes de France, ' + fmt(FT.N) + ' cartes, avec leurs vraies données. Populations légales de l’INSEE (millésime 2026), altitudes, superficies, gentilés : fichier « Liste des communes de France » publié sur data.gouv.fr (licence ouverte) et geo.api.gouv.fr pour les collectivités d’outre-mer. Inspiré de WikiMasters et de CyngeneticMaster.</p></section>';
    return h;
  };
  AFTER.profile = function (p, el) {
    if ((p.t || 'me') !== 'me') { afterSocial(p, el); return; }
    $('#pAv').onclick = avatarModal;
    $('#pShow').onclick = function () { showcaseModal(null); };
    $('#pWish').onclick = wishModal;
    $$('[data-pickwish]', el).forEach(function (b) { b.onclick = wishModal; });
    $$('[data-unwish]', el).forEach(function (b) { b.onclick = function () { const w = G.wishes(); w.splice(+b.dataset.unwish, 1); G.setWishes(w); S.click(); UI.refresh(); }; });
    $('#pWishShow').onchange = function () { G.setWishHidden(!this.checked); UI.toast(this.checked ? 'Tes amis voient tes cartes souhait' : 'Cartes souhait cachées', 'sparkle', '#8784b4'); };
    $$('[data-pickshow]', el).forEach(function (b) { b.onclick = function () { showcaseModal(b.dataset.pickshow === '' ? null : +b.dataset.pickshow); }; });
    $$('[data-unshow]', el).forEach(function (b) { b.onclick = function () { const sh = G.profile().show.slice(); sh.splice(+b.dataset.unshow, 1); G.setShowcase(sh); S.click(); UI.refresh(); }; });
    $('#pEdit').onclick = function () {
      UI.modal('<h2>Ton nom de voyageur</h2><input class="inp" id="nmIn" maxlength="24" value="' + esc(G.name()) + '"><div class="mBtns"><button class="btn" data-close>Annuler</button><button class="btn primary" id="nmOk">Valider</button></div>', { cls: 'small' });
      const i = $('#nmIn'); i.focus(); i.select();
      $('#nmOk').onclick = function () { G.setName(i.value); UI.closeModal(); UI.refresh(); };
      i.onkeydown = function (e) { if (e.key === 'Enter') $('#nmOk').click(); };
    };
    $$('[data-back]', el).forEach(function (b) { b.onclick = function () { G.setBack(b.dataset.back); S.click(); UI.refresh(); }; });
    $$('[data-set]', el).forEach(function (c) { c.onchange = function () { G.setSetting(c.dataset.set, c.checked); document.body.classList.toggle('calm', !!G.settings().calm); if (c.dataset.set === 'discord') viewPresence(); }; });
    $('#vol').oninput = function () { G.setSetting('vol', +this.value); };
    $('#notifSet').onchange = function () {
      const box = this;
      if (!box.checked) { G.setSetting('notif', false); return; }
      if (!('Notification' in window)) { box.checked = false; UI.toast('Ce navigateur ne permet pas les notifications ici : les annonces restent dans le jeu', 'info', '#8784b4'); return; }
      try {
        Promise.resolve(Notification.requestPermission()).then(function (r) {
          if (r === 'granted') { G.setSetting('notif', true); UI.toast('Notifications activées', 'check', '#3ee39a'); }
          else { box.checked = false; G.setSetting('notif', false); UI.toast('Notifications refusées par le navigateur : les annonces restent dans le jeu', 'info', '#8784b4'); }
        }, function () { box.checked = false; });
      } catch (e) { box.checked = false; }
    };
    $('#vol').onchange = function () { S.click(); };
    $('#svExp').onclick = function () {
      const code = G.exportCode();
      const done = function () { UI.toast('Code copié !', 'copy', '#3ee39a'); };
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, function () { showCode(code); });
      else showCode(code);
    };
    function showCode(code) { UI.modal('<h2>Ton code de sauvegarde</h2><textarea class="inp code" readonly>' + esc(code) + '</textarea><div class="mBtns"><button class="btn primary" data-close>Fermer</button></div>'); const t = $('#modal textarea'); t.focus(); t.select(); }
    $('#svImp').onclick = function () {
      UI.modal('<h2>Coller un code</h2><p class="muted sm">Attention : la partie de ce navigateur sera remplacée.</p><textarea class="inp code" id="impIn" placeholder="FTM1:…"></textarea><div class="mBtns"><button class="btn" data-close>Annuler</button><button class="btn primary" id="impOk">Charger</button></div>');
      $('#impOk').onclick = function () { if (G.importCode($('#impIn').value)) { UI.closeModal(); UI.toast('Partie chargée !', 'check', '#3ee39a'); UI.go('home'); } else UI.toast('Ce code ne fonctionne pas', 'close', '#ff4f6d'); };
    };
    $('#svReset').onclick = function () { UI.confirm('Tout recommencer ?', 'Ta collection, tes écus et tes niveaux seront effacés. Pense à copier ton code avant.', 'Effacer', function () { G.reset(); UI.go('home'); UI.welcome(); }); };
    $('#pNotes').onclick = UI.notes;
  };

  /* ---------- évènements de progression ---------- */
  FT.on('levelup', function (d) {
    UI.later(function () {
      const r = d.rewards;
      let items = '<span>' + FT.ecu(r.ecus) + '</span>' + Object.keys(r.packs).map(function (t) { return '<span class="pk" style="--pc:' + FT.PACKS[t].color + '">' + FT.icon('pack') + ' ' + FT.PACKS[t].name + '</span>'; }).join('');
      if (r.slot) items += '<span class="pk" style="--pc:#6d8bff">' + FT.icon('pack') + ' +1 place de réserve</span>';
      if (r.back) items += '<span class="pk" style="--pc:#b77dff">' + FT.icon('cards') + ' Dos « ' + esc(r.back.name) + ' »</span>';
      r.unlock.forEach(function (k) { items += '<span class="pk" style="--pc:#3ee39a">' + FT.icon('sparkle') + ' ' + FT.UNLOCK_NAMES[k] + '</span>'; });
      const t = G.title(d.level), prev = G.title(d.level - 1);
      UI.modal('<div class="lvUp"><div class="kicker">Niveau supérieur</div><div class="lvBig">' + d.level + '</div>' + (t !== prev ? '<div class="newTitle">Nouveau titre : <b>' + esc(t) + '</b></div>' : '')
        + '<div class="rewards">' + items + '</div>'
        + (r.memo ? '<div class="memoGift"><p class="muted sm">Mémoire de Verdun : une carte Souvenir rejoint ta collection.</p><button class="gItem" data-card="' + r.memo + '">' + A.card(r.memo, {}) + '</button></div>' : '')
        + '<div class="mBtns"><button class="btn primary" data-close>Continuer</button></div></div>', { cls: 'small lvBox' });
      bindCards($('#modal'));
      const pt = [innerWidth / 2, innerHeight * 0.35];
      FT.FX.stars(pt[0], pt[1], ['#ffd36b', '#ffffff', '#9fe8ff'], 30, 360);
      FT.FX.ring(pt[0], pt[1], '#ffd36b', 20, 260, 0.9, 6, true);
    });
  });
  FT.on('milestone', function (d) {
    UI.toast('Palier ' + d.set.code + ' ' + d.set.name + ' : ' + (d.need >= d.set.cards.length ? 'complet !' : d.rewards.label) + ' (+' + fmt(d.rewards.ecus) + ' écus)', 'flag', '#ffc845');
    if (d.need >= d.set.cards.length) UI.later(function () { setDoneModal(d.set, d.rewards); });
  });
  FT.on('setdone', function (d) { UI.later(function () { setDoneModal(d.set, d.rewards); }); });
  function setDoneModal(s, rw) {
    UI.modal('<div class="lvUp"><div class="kicker">' + (s.kind === 'dep' ? 'Département complet' : 'Collection complète') + '</div><h2>' + esc(s.name) + '</h2><p class="muted">Les ' + s.cards.length + ' communes sont dans ta collection.</p><div class="rewards">' + FT.ecu(rw.ecus) + '<span class="xpv">+' + fmt(rw.xp) + ' XP</span>' + (rw.pack ? '<span class="pk" style="--pc:' + FT.PACKS[rw.pack].color + '">' + FT.icon('pack') + ' ' + FT.PACKS[rw.pack].name + '</span>' : '') + '</div><div class="mBtns"><button class="btn primary" data-close>Magnifique !</button></div></div>', { cls: 'small' });
    FT.FX.burstAt(innerWidth / 2, innerHeight * 0.3, 2);
    S.win();
  }
  FT.on('ach', function (a) { UI.toast('Succès : ' + a.name + ' (+' + FT.ACH_REWARD.ecus + ' écus)', 'trophy', '#ffc845'); });

  /* ---------- bienvenue et notes ---------- */
  // premier lancement : proposer un compte (facultatif), puis la bienvenue
  UI.firstRun = function () {
    const go = function () { UI.welcome(); };
    if (window.claude || !window.FT_FIREBASE || G.settings().loginAsked) { go(); return; }
    let tries = 0;
    (function wait() {
      if (So.state === 'on') {
        G.setSetting('loginAsked', true);
        if (!So.account) loginModal(go); else go();
      } else if (So.state === 'off' || ++tries > 25) go();   // pas de connexion : on n'attend pas
      else setTimeout(wait, 200);
    })();
  };
  function loginModal(then) {
    UI.modal('<div class="welcome loginW"><div class="wLogo">' + FT.logo(72) + '</div><h1>Ton profil de voyageur</h1>'
      + '<p class="muted">Avec un compte, tu apparais au classement, tu ajoutes des amis et tu retrouves ton profil sur tous tes appareils : le site, FTMaster.exe, un autre ordinateur…</p>'
      + '<div class="loginBtns">' + (!So.googleAvailable() ? '' : '<button class="btn big" id="lgGoogle">' + googleMark() + ' Continuer avec Google</button>')
      + '<button class="btn big primary" id="lgNew">' + FT.icon('user') + ' Créer un compte avec un e-mail</button>'
      + '<button class="btn" id="lgIn">J’ai déjà un compte</button></div>'
      + '<button class="link lgLater" data-close>Plus tard, jouer sans compte</button>'
      + '<p class="muted sm">Sans compte, tu joues normalement et tu peux regarder le classement, mais rien de toi n’est enregistré en ligne. Tu pourras te connecter quand tu veux dans Profil › Amis.</p></div>', { cls: 'small', onClose: then });
    const g = $('#lgGoogle'); if (g) g.onclick = function () { googleSignIn(g, function () { UI.closeModal(); }); };
    $('#lgNew').onclick = function () { accountModal('link', then); };
    $('#lgIn').onclick = function () { accountModal('in', then); };
  }
  function googleMark() {
    return '<svg class="gMark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
  }
  UI.welcome = function () {
    UI.modal('<div class="welcome"><div class="wLogo">' + FT.logo(84) + '</div><h1>Bienvenue dans <span class="wm">FT<b>Master</b></span></h1>'
      + '<p>Chacune des <b>' + fmt(FT.N) + '</b> communes de France est une carte à collectionner, avec ses vraies données : habitants, altitude, superficie, gentilé…</p>'
      + '<div class="wLad">' + [0, 1, 2, 3, 4, 5, 6].map(function (r) { return '<span style="--rc:' + FT.rar(r).color + '">' + A.gem(FT.rar(r).color) + FT.rar(r).name + '</span>'; }).join('<i>›</i>') + '</div>'
      + '<p class="muted">Plus une commune est peuplée, plus elle est rare. <b>Rochefourchat</b> (Drôme, ' + FT.card('26274').pop + ' habitants) est la plus commune ; <b>Paris</b> est unique en son genre.</p>'
      + '<p class="muted">Une pochette gratuite arrive toutes les 10 minutes. Complète tes départements, fais rayonner tes communes et emmène-les en duel jusqu’aux Champs-Élysées.</p>'
      + '<div class="mBtns"><button class="btn primary big" data-close>' + FT.icon('pack') + ' Ouvrir ma première pochette</button></div></div>', { cls: 'small', onClose: function () { if (G.inv('decouverte') && G.isNewPlayer()) setTimeout(function () { FT.FX.openPack('decouverte'); }, 200); } });
  };
  UI.notes = function () {
    UI.modal('<h2>Notes de mise à jour</h2>' + FT.PATCHNOTES.map(function (n) { return '<h3>' + n.v + ' <small class="muted">' + n.date + '</small></h3><ul>' + n.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>'; }).join(''), { cls: 'wide notes' });
  };

  /* ---------- l'horloge (chaque seconde) ---------- */
  UI.tick = function () {
    const n = G.tick();
    const back = G.expJustBack();
    if (back.length) {
      const names = back.map(function (e) { return FT.album(e.dest).name; });
      const txt = back.length > 1 ? back.length + ' escapades terminées : tes voyageurs sont de retour !' : 'Escapade terminée : ton voyageur revient ' + FT.de(names[0]) + ' !';
      UI.toast(txt, 'compass', FT.album(back[0].dest).color, function () { UI.go('exp'); });
      S.good();
      UI.sysNotify('FTMaster : escapade terminée', txt);
      header();
      if (cur.v === 'home' && $('#ov').hidden && !UI.isModal()) UI.refresh();
    }
    const ms = G.msToNext();
    const pt = $('#pkTimer'); if (pt) pt.textContent = ms ? FT.dur(ms) : 'plein';
    if (n > 0) { header(); if (cur.v === 'home' && $('#ov').hidden && !UI.isModal()) UI.refresh(); }
    if (cur.v === 'home') {
      const ht = $('#hTimer'); if (ht) ht.innerHTML = ms ? 'Prochaine pochette dans <b>' + FT.dur(ms) + '</b>' : '<b>Réserve pleine</b> : ouvre-les vite !';
      const hr = $('#hRing'); if (hr) hr.style.setProperty('--p', G.cycle().toFixed(3));
    }
    if (cur.v === 'exp') {
      let ready = false;
      $$('[data-exp]').forEach(function (s) { const e = G.exps()[+s.dataset.exp]; if (!e) return; const l = e.end - Date.now(); s.textContent = l > 0 ? 'Retour dans ' + FT.dur(l) : 'De retour !'; if (l <= 0 && !$('[data-claim="' + s.dataset.exp + '"]')) ready = true; });
      if (ready && !UI.isModal()) UI.refresh();
    }
    if (cur.v === 'market') { const t = $('#mkT'); if (t) { const l = G.msToMarket(); t.textContent = FT.dur(l); if (l < 1200 && !UI.isModal()) setTimeout(UI.refresh, 1500); } }
  };
})(window.FT);
