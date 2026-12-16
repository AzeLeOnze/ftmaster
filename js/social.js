/* FTMaster — profil public, amis et classement.
 * Deux façons de partager les profils, avec les mêmes données :
 *   - Firebase (site GitHub, FTMaster.exe) : Firestore + compte Google ou e-mail. Sans compte, on voit le classement
 *     mais on n'écrit rien dans Firebase (ni profil, ni compte anonyme).
 *     La configuration est dans js/firebase-config.js.
 *   - le stockage de l'artifact claude.ai (capacité « db ») quand le jeu tourne dans claude.ai.
 *   players/<id>  le profil public de chaque joueur (écrit par lui seul) : pseudo, avatar, vitrine, statistiques, amis
 *   photos/<id>   sa photo de profil (petite image JPEG), lue seulement quand on l'affiche
 * Une demande d'ami = je mets ton id dans ma liste ; l'amitié = chacun a l'autre dans sa liste.
 * Sans l'un ni l'autre (aperçu local sans configuration), tout cela reste éteint. */
(function (FT) {
  'use strict';
  const G = FT.G, esc = FT.esc;
  const So = FT.Social = { state: 'off', kind: '', me: null, players: {}, photos: {}, listsMe: {}, boards: {}, canWrite: true, account: null };
  let B = null;   // le « backend » choisi : claude ou firebase

  /* ---------- avatars ---------- */
  FT.AV_ICONS = ['compass', 'wave', 'mountain', 'tower', 'crown', 'palm', 'star', 'heart', 'bike', 'flag', 'city', 'sparkle', 'rise', 'people', 'wand', 'trophy'];
  FT.AV_COLORS = ['#5b8cff', '#b77dff', '#ff4f86', '#ff7a59', '#ffc845', '#3ee39a', '#2fc6d6', '#7c8cff', '#e0607e', '#58e0b0'];
  // p = { av, col, photo (data URL, pour soi) ou hasPhoto + id (pour les autres) }
  FT.avatarHTML = function (p, size, cls) {
    size = size || 44;
    const st = 'width:' + size + 'px;height:' + size + 'px';
    let photo = p && p.photo;
    if (p && p.id && p.id === So.me) photo = G.profile().photo;   // soi-même : la photo locale, toujours à jour
    else if (!photo && p && p.hasPhoto && p.id) photo = So.photos[p.id] || '';
    if (photo && photo.indexOf('data:image/') === 0) return '<span class="avatar ' + (cls || '') + '" style="' + st + '"><img src="' + photo + '" alt=""></span>';
    const icon = FT.AV_ICONS.indexOf(p && p.av) >= 0 ? p.av : 'compass';
    const col = FT.AV_COLORS[(p && p.col) | 0] || FT.AV_COLORS[0];
    return '<span class="avatar ' + (cls || '') + '" style="' + st + ';--ac:' + col + '"' + (p && p.hasPhoto && p.id ? ' data-photo="' + esc(p.id) + '"' : '') + '>' + FT.icon(icon) + '</span>';
  };
  // photo choisie par le joueur : recadrée en carré 160 px, JPEG léger
  So.makePhoto = function (file) {
    return new Promise(function (ok, ko) {
      if (!file || !/^image\//.test(file.type)) { ko(new Error('type')); return; }
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        const S = 160, c = document.createElement('canvas'); c.width = c.height = S;
        const k = Math.min(img.naturalWidth, img.naturalHeight), sx = (img.naturalWidth - k) / 2, sy = (img.naturalHeight - k) / 2;
        const x = c.getContext('2d'); x.fillStyle = '#141846'; x.fillRect(0, 0, S, S);
        x.drawImage(img, sx, sy, k, k, 0, 0, S, S);
        URL.revokeObjectURL(url);
        let q = 0.85, d = c.toDataURL('image/jpeg', q);
        while (d.length > 30000 && q > 0.4) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
        ok(d);
      };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('read')); };
      img.src = url;
    });
  };

  /* ---------- catégories du classement ---------- */
  FT.RANKS = [
    { id: 'score', name: 'Prestige', icon: 'crown', desc: 'Collection pondérée par la rareté', val: function (p) { return p.s.score; }, fmt: function (v) { return FT.fmt(v) + ' pts'; } },
    { id: 'cards', name: 'Communes', icon: 'cards', desc: 'Communes différentes', val: function (p) { return p.s.cards; }, fmt: function (v) { return FT.fmt(v); } },
    { id: 'lv', name: 'Niveau', icon: 'rise', desc: 'Expérience totale', val: function (p) { return p.xp; }, fmt: function (v, p) { return 'Niv. ' + p.lv; } },
    { id: 'tour', name: 'Grand Tour', icon: 'bike', desc: 'Étape la plus loin', val: function (p) { return p.s.tour * 10000 + p.s.tourW; }, fmt: function (v, p) { return p.s.tour + ' / 21'; } },
    { id: 'duels', name: 'Duels', icon: 'duel', desc: 'Duels gagnés', val: function (p) { return p.s.duels; }, fmt: function (v) { return FT.fmt(v); } },
    { id: 'deps', name: 'Départements', icon: 'flag', desc: 'Départements complets', val: function (p) { return p.s.deps; }, fmt: function (v) { return FT.fmt(v); } },
    { id: 'pm', name: 'Plus ou Moins', icon: 'updown', desc: 'Meilleure série', val: function (p) { return p.s.pm; }, fmt: function (v) { return FT.fmt(v); } },
    { id: 'quiz', name: 'Quiz', icon: 'quiz', desc: 'Quiz réussis à 10/10', val: function (p) { return p.s.quiz * 100 + p.s.quizBest; }, fmt: function (v, p) { return p.s.quiz + ' × 10/10'; } },
    { id: 'guess', name: 'GuessR', icon: 'pin', desc: 'Meilleur défi du jour', val: function (p) { return p.s.guess || 0; }, fmt: function (v) { return FT.fmt(v) + ' pts'; } }
  ];
  const rankOf = function (cat) { return FT.RANKS.filter(function (r) { return r.id === cat; })[0] || FT.RANKS[0]; };

  /* ---------- profil public (calculé depuis la partie) ---------- */
  So.publicDoc = function () {
    const pr = G.profile(), xi = G.xpInfo(), st = G.stats();
    let tourW = 0; for (let n = 1; n <= 21; n++) tourW += G.tourWins(n) || 0;
    const d = {
      v: 3, name: G.name(), nameLc: FT.norm(G.name()), av: pr.av, col: pr.col | 0, hasPhoto: !!pr.photo,
      show: pr.show.map(function (id) { return { id: id, lv: G.lv(id), fin: G.bestFin(id) }; }),
      lv: xi.level, xp: G.raw().xp, title: G.title(),
      s: { score: G.prestige(), cards: G.distinct(), tour: G.tourBest(), tourW: tourW, duels: st.duelsW, deps: G.setsDone('dep'), pm: st.bestStreak, quiz: st.quizPerfect, quizBest: st.bestQuiz, guess: G.guessInfo().best, wish: G.wishHidden() ? [] : G.wishes(), ach: FT.ACH.filter(function (a) { return G.achDone(a.id); }).length },
      friends: G.social().friends.slice(), declined: G.social().declined.slice()
    };
    d.rk = {};   // valeurs de tri du classement (un champ par catégorie, pour les requêtes Firestore)
    FT.RANKS.forEach(function (R) { d.rk[R.id] = R.val(d); });
    return d;
  };
  function cleanPlayer(id, d) {
    if (!d || typeof d !== 'object') return null;
    const n = function (x) { x = +x; return isFinite(x) && x >= 0 ? Math.floor(x) : 0; };
    const s = d.s || {};
    const show = (Array.isArray(d.show) ? d.show : []).slice(0, 3).map(function (x) {
      return Array.isArray(x) ? { id: String(x[0]), lv: x[1], fin: x[2] } : x && typeof x === 'object' ? { id: String(x.id), lv: x.lv, fin: x.fin } : null;   // ancien format : [id, niveau, finition]
    }).filter(function (x) { return x && FT.exists(x.id); }).map(function (x) { return [x.id, FT.clamp(n(x.lv) || 1, 1, 5), FT.clamp(n(x.fin), 0, 3)]; });
    return {
      id: id, name: String(d.name || 'Voyageur').slice(0, 24), av: String(d.av || ''), col: n(d.col) % FT.AV_COLORS.length, hasPhoto: !!d.hasPhoto,
      show: show, lv: FT.clamp(n(d.lv) || 1, 1, 100), xp: n(d.xp), title: String(d.title || '').slice(0, 40),
      s: { score: n(s.score), cards: Math.min(n(s.cards), FT.N), tour: Math.min(n(s.tour), 21), tourW: n(s.tourW), duels: n(s.duels), deps: Math.min(n(s.deps), 106), pm: n(s.pm), quiz: n(s.quiz), quizBest: Math.min(n(s.quizBest), 10), guess: Math.min(n(s.guess), 5000), ach: n(s.ach), wish: (Array.isArray(s.wish) ? s.wish : []).filter(function (x) { return typeof x === 'string' && FT.exists(x); }).slice(0, 3) },
      v: n(d.v),
      friends: (Array.isArray(d.friends) ? d.friends : []).filter(function (x) { return typeof x === 'string'; }),
      declined: (Array.isArray(d.declined) ? d.declined : []).filter(function (x) { return typeof x === 'string'; }),
      t: n(d.t)
    };
  }
  function keep(id, data) { const p = cleanPlayer(id, data); if (p) So.players[id] = p; return p; }

  /* ---------- amis ---------- */
  // relation avec un autre joueur : friend, sent (demande envoyée), incoming (demande reçue), none
  So.relation = function (id) {
    const mine = G.social();
    const iList = mine.friends.indexOf(id) >= 0, heList = !!So.listsMe[id];
    if (iList && heList) return 'friend';
    if (iList) return 'sent';
    if (heList && mine.declined.indexOf(id) < 0) return 'incoming';
    return 'none';
  };
  So.incoming = function () { return Object.keys(So.listsMe).filter(function (id) { return id !== So.me && So.relation(id) === 'incoming'; }); };
  So.friends = function () { return Object.keys(So.listsMe).filter(function (id) { return id !== So.me && So.relation(id) === 'friend'; }); };
  So.sent = function () { const out = G.social().friends.filter(function (id) { return So.relation(id) === 'sent'; }); fetchPlayers(out); return out; };
  So.canAct = function () { return So.canWrite && !!So.me; };
  So.request = function (id) { G.setFriend(id, true); push(true); FT.emit('social'); };
  So.accept = So.request;
  So.decline = function (id) { G.setFriend(id, false); push(true); FT.emit('social'); };   // refuser, annuler ou retirer

  // profils à connaître (demandes envoyées, joueur ouvert) : lus une fois
  const fetching = {};
  function fetchPlayers(ids) {
    if (!B || !B.getPlayer) return;
    ids.forEach(function (id) {
      if (So.players[id] || fetching[id]) return;
      fetching[id] = true;
      B.getPlayer(id).then(function (d) { if (d && keep(id, d)) FT.emit('social'); }, function () { fetching[id] = false; });
    });
  }
  So.fetchPlayers = fetchPlayers;

  /* ---------- classement ---------- */
  So.ranking = function (cat, friendsOnly) {
    const R = rankOf(cat);
    let list;
    if (friendsOnly) list = [So.me].concat(So.friends()).map(function (id) { return So.players[id]; }).filter(Boolean);
    else {
      const b = So.boards[R.id];
      if (!b || Date.now() - b.at > 60000) loadBoard(R.id);
      list = b ? b.ids.map(function (id) { return So.players[id]; }).filter(Boolean) : [];
      if (So.players[So.me] && list.indexOf(So.players[So.me]) < 0) list.push(So.players[So.me]);
    }
    list.sort(function (a, b) { return R.val(b) - R.val(a) || a.name.localeCompare(b.name); });
    return { R: R, list: list, loading: !friendsOnly && !So.boards[R.id] };
  };
  const boardBusy = {};
  function loadBoard(cat) {
    if (!B || boardBusy[cat]) return;
    boardBusy[cat] = true;
    B.board(cat).then(function (rows) {
      boardBusy[cat] = false;
      // les anciennes entrées (v < 3) viennent de profils anonymes : on ne les montre pas
      So.boards[cat] = { at: Date.now(), ids: rows.map(function (r) { const p = keep(r.id, r.data); return p && (So.kind !== 'firebase' || p.v >= 3) ? r.id : null; }).filter(Boolean) };
      FT.emit('social');
    }, function () { boardBusy[cat] = false; So.boards[cat] = { at: Date.now() - 50000, ids: [] }; FT.emit('social'); });   // nouvel essai dans 10 s
  }
  // recherche d'un voyageur par le début de son nom
  So.search = function (q) {
    q = FT.norm(q);
    if (!B || !q) return Promise.resolve([]);
    return B.search(q).then(function (rows) {
      return rows.map(function (r) { return keep(r.id, r.data); }).filter(function (p) { return p && p.id !== So.me && (So.kind !== 'firebase' || p.v >= 3); });
    });
  };

  /* ---------- photos des autres (lues à la demande, gardées en mémoire) ---------- */
  const asked = {};
  So.loadPhotos = function (ids) {
    if (!B) return;
    ids.forEach(function (id) {
      if (asked[id] || id === So.me) return;
      const p = So.players[id]; if (!p || !p.hasPhoto) return;
      asked[id] = true;
      B.getPhoto(id).then(function (data) {
        if (typeof data === 'string' && data.indexOf('data:image/jpeg;base64,') === 0 && data.length < 60000) {
          So.photos[id] = data;
          FT.$$('[data-photo="' + id + '"]').forEach(function (el) { const img = document.createElement('img'); img.src = data; img.alt = ''; el.textContent = ''; el.appendChild(img); el.removeAttribute('data-photo'); });
        }
      }, function () { asked[id] = false; });
    });
  };

  /* ---------- envoi de mon profil (seulement quand il change) ---------- */
  let lastPushed = '', pushTimer = 0, busy = false, again = false, lastPhoto = null;
  function push(now) {
    if (So.state !== 'on' || !So.canWrite || !So.me) return;
    if (So.kind === 'firebase' && !So.synced) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(doPush, now ? 50 : 5000);
  }
  function doPush() {
    if (busy) { again = true; return; }
    const d = So.publicDoc(), key = JSON.stringify(d);
    const photo = G.profile().photo;
    // le profil en ligne a plus d'expérience que cette partie (autre appareil, partie recommencée) : on ne l'écrase pas sans accord
    const remote = So.players[So.me];
    if (So.kind !== 'firebase' && remote && remote.xp > d.xp && !So.force) { if (!So.behind) { So.behind = true; FT.emit('social'); } return; }
    So.behind = false;
    const tasks = [];
    if (key !== lastPushed) { d.t = Date.now(); tasks.push(function () { return B.savePlayer(d).then(function () { lastPushed = key; keep(So.me, d); }); }); }
    if (photo !== lastPhoto) tasks.push(function () { return B.savePhoto(photo || null).then(function () { lastPhoto = photo; }); });
    if (!tasks.length) return;
    busy = true;
    tasks.reduce(function (p, t) { return p.then(t); }, Promise.resolve()).then(function () {
      busy = false; if (again) { again = false; doPush(); }
    }, function (e) {
      busy = false;
      const code = e && e.code || '';
      if (code === 'invalid_argument' || code === 'not_granted' || code === 'revoked' || code === 'permission-denied') { So.canWrite = false; FT.emit('social'); }
      else if (code === 'quota_exceeded' || code === 'resource-exhausted') FT.emit('toast', { text: 'Le classement est plein pour aujourd’hui : ton profil sera envoyé plus tard.', icon: 'info', color: '#ff4f6d' });
    });
  }
  So.push = push;
  So.forcePush = function () { So.force = true; So.behind = false; push(true); };
  function resetPushed() { lastPushed = ''; lastPhoto = null; }

  /* ---------- sauvegarde de la partie dans le compte (Firebase) ----------
   * saves/<id> : { data: la partie (JSON), t: date d'envoi, sum: résumé (pseudo, niveau, communes) }, lisible par son seul propriétaire.
   * À la connexion et à chaque retour dans le jeu : si le compte a une partie plus récente et que cet appareil n'a rien fait
   * d'important depuis, on la reprend ; si les deux ont avancé, le joueur choisit ; sinon on envoie celle d'ici. */
  let syncBusy = null, upTimer = 0;
  So.synced = false; So.conflict = null;
  function upload(uid) {
    const data = G.cloudPayload();
    if (data.length > 950000) { FT.emit('toast', { text: 'Ta partie est trop grosse pour être enregistrée dans ton compte.', icon: 'info', color: '#ff4f6d' }); return Promise.resolve(); }
    const t = Date.now();
    return B.putSave(uid, { data: data, t: t, sum: G.summary() }).then(function () { if (So.me === uid) G.markSynced(uid, t); });
  }
  So.syncSave = function () {
    if (!B || !B.getSave || !So.me || So.conflict) return Promise.resolve();
    if (syncBusy) return syncBusy;
    const uid = So.me;
    syncBusy = B.getSave(uid).then(function (c) {
      if (So.me !== uid) return;
      const L = G.cloudInfo();
      if (!c || typeof c.data !== 'string') return upload(uid).then(function () { So.synced = true; });
      if (L.uid === uid && c.t === L.at) { So.synced = true; return L.changed ? upload(uid) : null; }
      if ((L.uid === uid && !L.changed) || L.isNew) {
        G.adoptCloud(c.data, uid, c.t);
        So.synced = true;
        FT.emit('toast', { text: 'Partie de ton compte reprise : ' + (c.sum && c.sum.name || 'ton profil') + ', niveau ' + (c.sum && c.sum.lv || '?'), icon: 'check', color: '#3ee39a' });
        return;
      }
      // les deux parties ont avancé chacune de leur côté : le joueur choisit
      So.conflict = {
        cloud: c.sum || {}, cloudAt: c.t, local: G.summary(),
        useCloud: function () { So.conflict = null; G.adoptCloud(c.data, uid, c.t); So.synced = true; So.forcePush(); },
        useLocal: function () { So.conflict = null; So.synced = true; upload(uid).then(function () { So.forcePush(); }); }
      };
      FT.emit('saveconflict', So.conflict);
    }).catch(function () { /* hors ligne : on réessaiera au prochain retour dans le jeu */ }).then(function () { syncBusy = null; });
    return syncBusy;
  };
  // envoi automatique (quelques secondes après un changement important, et en quittant le jeu)
  function autoUpload(now) {
    if (So.kind !== 'firebase' || !So.me || !So.synced || So.conflict || !G.cloudInfo().changed) return;
    clearTimeout(upTimer);
    const uid = So.me;
    upTimer = setTimeout(function () { if (So.me === uid && So.synced && !So.conflict && G.cloudInfo().changed) upload(uid).catch(function () {}); }, now ? 0 : 8000);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) autoUpload(true);
    else if (So.kind === 'firebase' && So.me && So.synced) So.syncSave();   // retour dans le jeu : une partie plus récente ailleurs ?
  });

  /* ---------- backend : stockage de l'artifact claude.ai ---------- */
  async function claudeBackend() {
    let db = null, user = null;
    try { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) { db = null; }
    const id = user ? await user.id() : null;
    if (!db || !id) return null;
    try { const w = await user.can('data.write'); if (w === false) So.canWrite = false; } catch (e) { /* l'écriture décidera */ }
    So.me = id;
    // ici tout le monde est lu d'un coup : le classement et les demandes se calculent sur place
    const all = function () { return Object.keys(So.players).map(function (k) { return So.players[k]; }); };
    const timer = setTimeout(function () { if (!So.loaded) { So.slow = true; FT.emit('social'); } }, 10000);
    db.collection('players').limit(1000).onSnapshot(function (snap) {
      const P = {}, L = {};
      snap.docs.forEach(function (doc) { const p = cleanPlayer(doc.id, doc.data()); if (p) { P[doc.id] = p; if (p.friends.indexOf(So.me) >= 0) L[doc.id] = true; } });
      So.players = P; So.listsMe = L;
      FT.RANKS.forEach(function (R) { So.boards[R.id] = { at: Date.now() + 1e12, ids: Object.keys(P) }; });
      if (!snap.metadata.fromCache) { So.loaded = true; So.slow = false; clearTimeout(timer); }
      FT.emit('socialdata');
    }, function () { So.state = 'off'; clearTimeout(timer); FT.emit('social'); });
    return {
      savePlayer: function (d) { return db.doc('players/' + So.me).set(d); },
      savePhoto: function (data) { const ref = db.doc('photos/' + So.me); return data ? ref.set({ data: data }) : ref.delete(); },
      getPhoto: function (pid) { return db.doc('photos/' + pid).get().then(function (s) { const d = s.exists ? s.data() : null; return d && d.data; }); },
      getPlayer: null,
      board: function () { return Promise.resolve(all().map(function (p) { return { id: p.id, data: p }; })); },
      search: function (q) { return Promise.resolve(all().filter(function (p) { return FT.norm(p.name).indexOf(q) >= 0; }).slice(0, 20).map(function (p) { return { id: p.id, data: p }; })); }
    };
  }

  /* ---------- backend : Firebase (Firestore + connexion) ---------- */
  const FB_V = '13.3.0';
  async function firebaseBackend(cfg) {
    const base = 'https://www.gstatic.com/firebasejs/' + FB_V + '/';
    const [A, Au, F] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
    const app = A.initializeApp(cfg);
    const auth = Au.getAuth(app);
    const db = F.getFirestore(app);
    const players = F.collection(db, 'players');
    So.fb = { auth: auth, Au: Au };
    let unsub = null, pollTimer = 0;
    // ancien profil anonyme (versions 0.2.2 et 0.2.3) : on efface son entrée et le compte anonyme lui-même
    function purgeAnonymous(u) {
      const del = function (ref) { return F.deleteDoc(ref).catch(function () {}); };
      return del(F.doc(db, 'players', u.uid)).then(function () { return del(F.doc(db, 'photos', u.uid)); })
        .then(function () { return u.delete(); })
        .catch(function () { return Au.signOut(auth); });
    }
    const user = await new Promise(function (ok) {
      let first = true;
      Au.onAuthStateChanged(auth, function (u) {
        if (u && u.isAnonymous) { G.setSocialLists([], []); purgeAnonymous(u); return; }   // la suite arrive avec u = null
        So.account = u ? { anonymous: false, email: u.email || '' } : null;
        if (first) { first = false; ok(u); return; }
        if (!u) stop();
        else if (u.uid !== So.me) start(u);   // connexion à un (autre) compte : on repart de ce profil
        else FT.emit('social');
      });
    });
    function stop() {
      if (unsub) { unsub(); unsub = null; }
      clearInterval(pollTimer);
      So.me = null; So.account = null; So.players = {}; So.listsMe = {}; So.boards = {}; So.loaded = true; So.behind = false;
      resetPushed();
      FT.emit('social');
    }
    function applyListsMe(snap) {
      const L = {};
      snap.docs.forEach(function (doc) { if (keep(doc.id, doc.data())) L[doc.id] = true; });
      So.listsMe = L;
    }
    // les joueurs qui m'ont mis dans leur liste : mes amis et les demandes reçues
    function listsMeQuery(uid) { return F.query(players, F.where('friends', 'array-contains', uid), F.limit(500)); }
    function listen(uid) {
      if (So.me !== uid) return;
      if (unsub) { unsub(); unsub = null; }
      clearInterval(pollTimer);
      let got = false;
      unsub = F.onSnapshot(listsMeQuery(uid), function (snap) {
        applyListsMe(snap);
        if (!snap.metadata.fromCache) { got = true; clearInterval(pollTimer); So.loaded = true; So.slow = false; }
        FT.emit('socialdata');
      }, function () { got = true; clearInterval(pollTimer); So.loaded = true; FT.emit('social'); });
      // juste après un changement de compte, Firestore peut laisser l'écoute en attente :
      // on lit alors la liste directement, puis toutes les minutes, jusqu'à ce que l'écoute réponde
      const poll = function () {
        if (got || So.me !== uid) { clearInterval(pollTimer); return; }
        Promise.race([F.getDocs(listsMeQuery(uid)), new Promise(function (ok, ko) { setTimeout(ko, 10000); })]).then(function (snap) {
          if (got || So.me !== uid) return;
          applyListsMe(snap); So.loaded = true; So.slow = false;
          FT.emit('socialdata');
        }, function () { /* réessai à la prochaine minute */ });
      };
      setTimeout(function () { if (!got && So.me === uid) { poll(); pollTimer = setInterval(poll, 60000); } }, 5000);
    }
    function start(u) {
      if (!u) { stop(); return; }
      So.me = u.uid; So.players = {}; So.listsMe = {}; So.boards = {}; So.loaded = false; So.canWrite = true; So.behind = false; So.force = false;
      resetPushed();
      if (unsub) { unsub(); unsub = null; }
      // à l'instant d'un changement de compte, Firestore bascule ses connexions : une écoute créée tout de suite peut
      // rester sans réponse. On attend un peu, et une veille relance l'écoute si rien n'arrive.
      const uid = u.uid;
      setTimeout(function () { listen(uid); }, 400);
      setTimeout(function () { if (!So.loaded && So.me === uid) { So.slow = true; FT.emit('social'); } }, 15000);
      So.synced = false;
      F.getDoc(F.doc(db, 'players', uid)).then(function (s) { return s.exists() ? keep(uid, s.data()) : null; }, function () { return null; }).then(function (p) {
        return So.syncSave('start').then(function () {
          if (So.me !== uid) return;
          G.setSocialLists(p ? p.friends : [], p ? p.declined : []);   // les amis viennent du profil en ligne
          FT.emit('social');
          push(true);
        });
      });
      FT.emit('social');
    }
    const rows = function (snap) { return snap.docs.map(function (d) { return { id: d.id, data: d.data() }; }); };
    const timed = function (p, ms) { return Promise.race([p, new Promise(function (ok, ko) { setTimeout(function () { ko({ code: 'timeout' }); }, ms || 10000); })]); };
    return {
      savePlayer: function (d) { return F.setDoc(F.doc(db, 'players', So.me), d); },
      savePhoto: function (data) { const ref = F.doc(db, 'photos', So.me); return data ? F.setDoc(ref, { data: data }) : F.deleteDoc(ref); },
      getPhoto: function (pid) { return F.getDoc(F.doc(db, 'photos', pid)).then(function (s) { return s.exists() ? s.data().data : null; }); },
      begin: function () { start(user); },   // après l'installation du backend (la synchronisation en a besoin)
      getSave: function (uid) { return F.getDoc(F.doc(db, 'saves', uid)).then(function (s) { return s.exists() ? s.data() : null; }); },
      putSave: function (uid, d) { return F.setDoc(F.doc(db, 'saves', uid), d); },
      getPlayer: function (pid) { return F.getDoc(F.doc(db, 'players', pid)).then(function (s) { return s.exists() ? s.data() : null; }); },
      board: function (cat) { return timed(F.getDocs(F.query(players, F.orderBy('rk.' + cat, 'desc'), F.limit(100)))).then(rows); },
      search: function (q) { return timed(F.getDocs(F.query(players, F.where('nameLc', '>=', q), F.where('nameLc', '<=', q + ''), F.limit(20)))).then(rows); },
      // compte : garder ce profil sur un autre appareil (e-mail + mot de passe)
      link: function (email, pw) {
        if (!auth.currentUser) return Au.createUserWithEmailAndPassword(auth, email, pw);
        return Au.linkWithCredential(auth.currentUser, Au.EmailAuthProvider.credential(email, pw)).then(function (r) { So.account = { anonymous: false, email: r.user.email }; FT.emit('social'); }); },
      // compte Google (fenêtre de Google : sur le site seulement, pas dans l'exe)
      google: function () {
        const prov = new Au.GoogleAuthProvider(), u = auth.currentUser;
        const done = function (r) { So.account = { anonymous: false, email: r.user.email || '' }; FT.emit('social'); return r; };
        if (inExe()) {
          // dans FTMaster.exe : la connexion se fait dans le navigateur habituel, l'exe renvoie les jetons de Google
          return exeGoogleTokens().then(function (t) {
            const cred = Au.GoogleAuthProvider.credential(t.id, t.access || null);
            if (u && u.isAnonymous) {
              return Au.linkWithCredential(u, cred).then(done, function (e) {
                if (e && e.code === 'auth/credential-already-in-use') return Au.signInWithCredential(auth, Au.GoogleAuthProvider.credentialFromError(e) || cred);
                throw e;
              });
            }
            return Au.signInWithCredential(auth, cred).then(done);
          });
        }
        if (u && u.isAnonymous) {
          return Au.linkWithPopup(u, prov).then(done, function (e) {
            // ce compte Google a déjà un profil FTMaster : on s'y connecte
            const cred = e && e.code === 'auth/credential-already-in-use' ? Au.GoogleAuthProvider.credentialFromError(e) : null;
            if (cred) return Au.signInWithCredential(auth, cred);
            throw e;
          });
        }
        return Au.signInWithPopup(auth, prov).then(done);
      },
      signIn: function (email, pw) { return Au.signInWithEmailAndPassword(auth, email, pw); },
      reset: function (email) { return Au.sendPasswordResetEmail(auth, email); },
      signOut: function () { return Au.signOut(auth); },
      // supprimer le compte : sauvegarde, profil public, photo, puis le compte lui-même (la partie de l'appareil reste)
      deleteAccount: function () {
        const u = auth.currentUser;
        if (!u) return Promise.reject({ code: 'none' });
        // Firebase refuse de supprimer un compte connecté depuis plus de 5 minutes : on vérifie avant d'effacer quoi que ce soit
        const last = Date.parse(u.metadata && u.metadata.lastSignInTime);
        if (!last || Date.now() - last > 4.5 * 60000) return Promise.reject({ code: 'auth/requires-recent-login' });
        const uid = u.uid;
        So.synced = false; So.conflict = null;   // plus aucun envoi pendant l'effacement
        const del = function (ref) { return F.deleteDoc(ref).catch(function () {}); };
        return Promise.all([del(F.doc(db, 'saves', uid)), del(F.doc(db, 'players', uid)), del(F.doc(db, 'photos', uid))]).then(function () { return u.delete(); });
      }
    };
  }
  So.link = function (e, p) { return B && B.link ? B.link(e, p) : Promise.reject(new Error('off')); };
  So.signIn = function (e, p) { return B && B.signIn ? B.signIn(e, p) : Promise.reject(new Error('off')); };
  function inExe() { return location.hostname === 'jeu.ftmaster' && !!(window.chrome && window.chrome.webview); }
  So.googleAvailable = function () { return !inExe() || !!(window.FT_EXE && window.FT_EXE.google); };
  function exeGoogleTokens() {
    return new Promise(function (ok, ko) {
      const wv = window.chrome.webview;
      const h = function (e) {
        const m = typeof e.data === 'string' ? e.data : '';
        if (m.indexOf('google\u001f') === 0) { wv.removeEventListener('message', h); const p = m.split('\u001f'); ok({ id: p[1], access: p[2] }); }
        else if (m.indexOf('google-err\u001f') === 0) { wv.removeEventListener('message', h); const why = m.split('\u001f')[1] || ''; ko({ code: why === 'annulé' ? 'auth/popup-closed-by-user' : 'exe/google', message: why }); }
      };
      wv.addEventListener('message', h);
      wv.postMessage('google-login');
    });
  }
  So.deleteAccount = function () { return B && B.deleteAccount ? B.deleteAccount() : Promise.reject({ code: 'off' }); };
  So.signOut = function () { return B && B.signOut ? B.signOut() : Promise.reject(new Error('off')); };
  So.google = function () { return B && B.google ? B.google() : Promise.reject(new Error('off')); };
  So.resetPassword = function (e) { return B && B.reset ? B.reset(e) : Promise.reject(new Error('off')); };

  So.init = async function () {
    const inClaude = !!(window.claude && typeof window.claude.use === 'function');
    const cfg = window.FT_FIREBASE;
    if (!inClaude && !(cfg && cfg.apiKey && cfg.projectId)) return;
    So.state = 'loading'; FT.emit('social');
    let seenIncoming = null;
    FT.on('socialdata', function () {
      // nouvelles demandes d'amis : une notification
      const inc = So.incoming();
      if (seenIncoming) inc.forEach(function (x) { if (seenIncoming.indexOf(x) < 0 && So.players[x]) FT.emit('friendreq', So.players[x]); });
      if (So.loaded) seenIncoming = inc;
      FT.emit('social');
    });
    try {
      if (inClaude) { So.kind = 'claude'; B = await claudeBackend(); }
      else { So.kind = 'firebase'; B = await firebaseBackend(cfg); }
    } catch (e) { B = null; }
    if (!B) { So.state = 'off'; So.kind = ''; FT.emit('social'); return; }
    So.state = 'on';
    if (B.begin) B.begin();
    FT.on('change', function () { push(false); autoUpload(false); });
    push(true);
    FT.emit('social');
  };
})(window.FT);
