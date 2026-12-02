/* FTMaster — profil public, amis et classement.
 * Les données partagées passent par le stockage de l'artifact claude.ai (capacité « db ») :
 *   players/<id>  le profil public de chaque joueur (écrit par lui seul) : pseudo, avatar, vitrine, statistiques, amis
 *   photos/<id>   sa photo de profil (petite image JPEG), lue seulement quand on l'affiche
 * Une demande d'ami = je mets ton id dans ma liste ; l'amitié = chacun a l'autre dans sa liste.
 * Hors de claude.ai (aperçu local, site statique), tout cela reste simplement éteint. */
(function (FT) {
  'use strict';
  const G = FT.G, esc = FT.esc;
  const So = FT.Social = { state: 'off', me: null, players: {}, photos: {}, canWrite: true };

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

  /* ---------- profil public (calculé depuis la partie) ---------- */
  FT.RANKS = [
    { id: 'score', name: 'Prestige', icon: 'crown', desc: 'Collection pondérée par la rareté', val: function (p) { return p.s.score; }, fmt: function (v) { return FT.fmt(v) + ' pts'; } },
    { id: 'cards', name: 'Communes', icon: 'cards', desc: 'Communes différentes', val: function (p) { return p.s.cards; }, fmt: function (v) { return FT.fmt(v); } },
    { id: 'lv', name: 'Niveau', icon: 'rise', desc: 'Expérience totale', val: function (p) { return p.xp; }, fmt: function (v, p) { return 'Niv. ' + p.lv; } },
    { id: 'tour', name: 'Grand Tour', icon: 'bike', desc: 'Étape la plus loin', val: function (p) { return p.s.tour * 10000 + p.s.tourW; }, fmt: function (v, p) { return p.s.tour + ' / 21'; } },
    { id: 'duels', name: 'Duels', icon: 'duel', desc: 'Duels gagnés', val: function (p) { return p.s.duels; }, fmt: function (v) { return FT.fmt(v); } },
    { id: 'deps', name: 'Départements', icon: 'flag', desc: 'Départements complets', val: function (p) { return p.s.deps; }, fmt: function (v) { return FT.fmt(v); } },
    { id: 'pm', name: 'Plus ou Moins', icon: 'updown', desc: 'Meilleure série', val: function (p) { return p.s.pm; }, fmt: function (v) { return FT.fmt(v); } },
    { id: 'quiz', name: 'Quiz', icon: 'quiz', desc: 'Quiz réussis à 10/10', val: function (p) { return p.s.quiz * 100 + p.s.quizBest; }, fmt: function (v, p) { return p.s.quiz + ' × 10/10'; } }
  ];
  So.publicDoc = function () {
    const pr = G.profile(), xi = G.xpInfo(), st = G.stats();
    let tourW = 0; for (let n = 1; n <= 21; n++) tourW += G.tourWins(n) || 0;
    return {
      v: 1, name: G.name(), av: pr.av, col: pr.col | 0, hasPhoto: !!pr.photo,
      show: pr.show.map(function (id) { return [id, G.lv(id), G.bestFin(id)]; }),
      lv: xi.level, xp: G.raw().xp, title: G.title(),
      s: { score: G.prestige(), cards: G.distinct(), tour: G.tourBest(), tourW: tourW, duels: st.duelsW, deps: G.setsDone('dep'), pm: st.bestStreak, quiz: st.quizPerfect, quizBest: st.bestQuiz, ach: FT.ACH.filter(function (a) { return G.achDone(a.id); }).length },
      friends: G.social().friends.slice(), declined: G.social().declined.slice()
    };
  };
  function cleanPlayer(id, d) {
    if (!d || typeof d !== 'object') return null;
    const n = function (x) { x = +x; return isFinite(x) && x >= 0 ? Math.floor(x) : 0; };
    const s = d.s || {};
    return {
      id: id, name: String(d.name || 'Voyageur').slice(0, 24), av: String(d.av || ''), col: n(d.col) % FT.AV_COLORS.length, hasPhoto: !!d.hasPhoto,
      show: (Array.isArray(d.show) ? d.show : []).slice(0, 3).filter(function (x) { return Array.isArray(x) && FT.exists(String(x[0])); }).map(function (x) { return [String(x[0]), FT.clamp(n(x[1]) || 1, 1, 5), FT.clamp(n(x[2]), 0, 3)]; }),
      lv: FT.clamp(n(d.lv) || 1, 1, 100), xp: n(d.xp), title: String(d.title || '').slice(0, 40),
      s: { score: n(s.score), cards: Math.min(n(s.cards), FT.N), tour: Math.min(n(s.tour), 21), tourW: n(s.tourW), duels: n(s.duels), deps: Math.min(n(s.deps), 106), pm: n(s.pm), quiz: n(s.quiz), quizBest: Math.min(n(s.quizBest), 10), ach: n(s.ach) },
      friends: (Array.isArray(d.friends) ? d.friends : []).filter(function (x) { return typeof x === 'string'; }),
      declined: (Array.isArray(d.declined) ? d.declined : []).filter(function (x) { return typeof x === 'string'; }),
      t: n(d.t)
    };
  }

  /* ---------- amis ---------- */
  // relation avec un autre joueur : friend, sent (demande envoyée), incoming (demande reçue), none
  So.relation = function (id) {
    const mine = G.social(), other = So.players[id];
    const iList = mine.friends.indexOf(id) >= 0, heList = !!other && other.friends.indexOf(So.me) >= 0;
    if (iList && heList) return 'friend';
    if (iList) return 'sent';
    if (heList && mine.declined.indexOf(id) < 0) return 'incoming';
    return 'none';
  };
  So.incoming = function () { return Object.keys(So.players).filter(function (id) { return id !== So.me && So.relation(id) === 'incoming'; }); };
  So.friends = function () { return Object.keys(So.players).filter(function (id) { return id !== So.me && So.relation(id) === 'friend'; }); };
  So.sent = function () { return G.social().friends.filter(function (id) { return So.relation(id) === 'sent'; }); };
  So.request = function (id) { G.setFriend(id, true); push(true); };
  So.accept = So.request;
  So.decline = function (id) { G.setFriend(id, false); push(true); };   // refuser, annuler ou retirer : on n'est plus dans la liste

  /* ---------- classement ---------- */
  So.ranking = function (cat, friendsOnly) {
    const R = FT.RANKS.filter(function (r) { return r.id === cat; })[0] || FT.RANKS[0];
    let list = Object.keys(So.players).map(function (id) { return So.players[id]; });
    if (friendsOnly) { const f = So.friends(); list = list.filter(function (p) { return p.id === So.me || f.indexOf(p.id) >= 0; }); }
    list.sort(function (a, b) { return R.val(b) - R.val(a) || a.name.localeCompare(b.name); });
    return { R: R, list: list };
  };

  /* ---------- photos des autres (lues à la demande, gardées en mémoire) ---------- */
  const asked = {};
  So.loadPhotos = function (ids) {
    if (!So.db) return;
    ids.forEach(function (id) {
      if (asked[id] || id === So.me) return;
      const p = So.players[id]; if (!p || !p.hasPhoto) return;
      asked[id] = true;
      So.db.doc('photos/' + id).get().then(function (snap) {
        const d = snap.exists ? snap.data() : null;
        if (d && typeof d.data === 'string' && d.data.indexOf('data:image/jpeg;base64,') === 0 && d.data.length < 60000) {
          So.photos[id] = d.data;
          FT.$$('[data-photo="' + id + '"]').forEach(function (el) { const img = document.createElement('img'); img.src = d.data; img.alt = ''; el.textContent = ''; el.appendChild(img); el.removeAttribute('data-photo'); });
        }
      }, function () { asked[id] = false; });
    });
  };

  /* ---------- synchronisation ---------- */
  let lastPushed = '', pushTimer = 0, busy = false, again = false, lastPhoto = null;
  function push(now) {
    if (So.state !== 'on' || !So.canWrite) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(doPush, now ? 50 : 5000);
  }
  function doPush() {
    if (busy) { again = true; return; }
    const d = So.publicDoc(), key = JSON.stringify(d);
    const photo = G.profile().photo;
    const tasks = [];
    if (key !== lastPushed) { d.t = Date.now(); tasks.push(function () { return So.db.doc('players/' + So.me).set(d).then(function () { lastPushed = key; }); }); }
    if (photo !== lastPhoto) tasks.push(function () { const ref = So.db.doc('photos/' + So.me); return (photo ? ref.set({ data: photo }) : ref.delete()).then(function () { lastPhoto = photo; }); });
    if (!tasks.length) return;
    busy = true;
    tasks.reduce(function (p, t) { return p.then(t); }, Promise.resolve()).then(function () {
      busy = false; if (again) { again = false; doPush(); }
    }, function (e) {
      busy = false;
      if (e && (e.code === 'invalid_argument' || e.code === 'not_granted' || e.code === 'revoked')) { So.canWrite = false; FT.emit('social'); }
      else if (e && e.code === 'quota_exceeded') FT.emit('toast', { text: 'Le classement est plein : ton profil n’a pas pu être enregistré.', icon: 'info', color: '#ff4f6d' });
    });
  }
  So.push = push;

  So.init = async function () {
    if (!window.claude || typeof window.claude.use !== 'function') return;
    So.state = 'loading'; FT.emit('social');
    let db = null, user = null;
    try { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) { db = null; }
    const id = user ? await user.id() : null;
    if (!db || !id) { So.state = 'off'; FT.emit('social'); return; }
    So.db = db; So.me = id;
    try { const w = await user.can('data.write'); if (w === false) So.canWrite = false; } catch (e) { /* on laisse l'écriture décider */ }
    So.state = 'on';
    let seenIncoming = null;
    const timer = setTimeout(function () { if (!So.loaded) { So.slow = true; FT.emit('social'); } }, 10000);
    db.collection('players').limit(1000).onSnapshot(function (snap) {
      const P = {};
      snap.docs.forEach(function (doc) { const p = cleanPlayer(doc.id, doc.data()); if (p) P[doc.id] = p; });
      So.players = P;
      if (!snap.metadata.fromCache) { So.loaded = true; So.slow = false; clearTimeout(timer); }
      // nouvelles demandes d'amis : une notification
      const inc = So.incoming();
      if (seenIncoming) inc.forEach(function (x) { if (seenIncoming.indexOf(x) < 0) FT.emit('friendreq', P[x]); });
      if (So.loaded || seenIncoming) seenIncoming = inc;
      FT.emit('social');
    }, function () { So.state = 'off'; clearTimeout(timer); FT.emit('social'); });
    FT.on('change', function () { push(false); });
    push(true);
  };
})(window.FT);
