/* FTMaster — l'état du joueur : pochettes, collection, écus, XP et niveaux, paliers des départements,
 * collections spéciales, quêtes du jour, récompense quotidienne, succès, étal du marché, escapades, sauvegarde. */
(function (FT) {
  'use strict';
  const KEY = 'ftmaster.save.v1';
  const PERIOD = 10 * 60 * 1000;        // une Pochette Découverte gratuite toutes les 10 minutes
  const BASE_MAX = 10, HARD_MAX = 99;
  const HIDDEN_TRI = 0.004, HIDDEN_VILLES = 0.012;
  const G = FT.G = {};
  let st = null;

  /* ---------- pochettes ---------- */
  FT.PACKS = {
    decouverte: { name: 'Pochette Découverte', short: 'Découverte', size: 5, color: '#6d8bff', price: 300, theme: 'all', desc: 'Toute la France, de Rochefourchat à Paris. Une arrive gratuitement toutes les 10 minutes.' },
    montagne: { name: 'Pochette Montagne', short: 'Montagne', size: 5, color: '#7fd6ff', price: 500, theme: 'mont', desc: 'Uniquement des communes qui culminent à 1 200 m ou plus.' },
    littoral: { name: 'Pochette Littoral', short: 'Littoral', size: 5, color: '#2fe0c8', price: 500, theme: 'mer', desc: 'Des communes qui ont les pieds dans l’eau, au niveau de la mer.' },
    outremer: { name: 'Pochette Outre-mer', short: 'Outre-mer', size: 5, color: '#3ee39a', price: 600, theme: 'om', desc: 'Antilles, Guyane, Réunion, Mayotte, Polynésie, Nouvelle-Calédonie…' },
    villes: { name: 'Pochette Grandes Villes', short: 'Grandes Villes', size: 5, color: '#ffc845', price: 1800, theme: 'big', table: [0, 0, 86.6, 12.1, 1.25, 0.05, 0.0005], desc: 'Jamais de village : que des communes de 2 000 habitants ou plus, donc Rare et mieux.' },
    tricolore: { name: 'Coffret Tricolore', short: 'Tricolore', size: 5, color: '#ff4f86', price: 0, theme: 'big', table: [0, 0, 0, 80, 18, 2, 0.002], desc: 'Le plus précieux : épiques, légendaires et mythiques. Seulement en récompense.' }
  };
  FT.ALBUMS.forEach(function (a) {
    FT.PACKS['a:' + a.id] = { name: 'Pochette ' + a.name, short: a.name, size: 5, color: a.color, price: 450, theme: 'a:' + a.id, regional: true, desc: 'Uniquement des communes de la région ' + a.name + '.' };
  });
  FT.PACK_ORDER = ['decouverte', 'montagne', 'littoral', 'outremer', 'villes', 'tricolore'];
  FT.packTypes = function () { return FT.PACK_ORDER.concat(FT.ALBUMS.map(function (a) { return 'a:' + a.id; })); };
  FT.UNLOCK = { quiz: 2, tour: 3, market: 4, exp: 5 };
  FT.UNLOCK_NAMES = { quiz: 'Quiz & Plus ou Moins', tour: 'Le Grand Tour', market: 'Le Marché', exp: 'Les Escapades', expslot: 'Une escapade de plus' };

  // pseudo de départ : [Gentilé]00[5 chiffres], d'après le gentilé d'une commune tirée au hasard (ex. Rennais0061280)
  function gentSingular(g) {
    g = String(g || '').replace(/\([^)]*\)/g, '').trim();
    if (/(ais|ois|ez|aix)$/i.test(g)) return g;
    const R = [[/oises$/, 'ois'], [/aises$/, 'ais'], [/iennes$/, 'ien'], [/éennes$/, 'éen'], [/ennes$/, 'en'], [/ines$/, 'in'], [/eaux$/, 'eau'], [/aux$/, 'al'], [/s$/, ''], [/x$/, '']];
    for (let k = 0; k < R.length; k++) if (R[k][0].test(g)) return g.replace(R[k][0], R[k][1]);
    return g;
  }
  FT.randomPseudo = function () {
    const digits = String(Math.floor(Math.random() * 100000)).padStart(5, '0');
    for (let t = 0; t < 400; t++) {
      const c = FT.card(Math.floor(Math.random() * FT.N));
      const g = gentSingular(c && c.gent);
      if (/^[A-Za-zÀ-ÖØ-öø-ÿ]{4,17}$/.test(g)) return g.charAt(0).toUpperCase() + g.slice(1) + '00' + digits;
    }
    return 'Voyageur00' + digits;
  };
  const AV_DEFAULT = ['compass', 'wave', 'mountain', 'tower', 'crown', 'palm', 'star', 'heart', 'bike', 'flag', 'city', 'sparkle', 'rise', 'people', 'wand', 'trophy'];
  function fresh() {
    const icons = FT.AV_ICONS || AV_DEFAULT;
    return {
      v: 1, created: Date.now(), name: FT.randomPseudo(), xp: 0, lvClaimed: 1, ecus: 500,
      inv: { decouverte: 3, villes: 1 }, anchor: Date.now(), secret: [],
      pity: { e: 0, l: 0, m: 0 }, own: {}, fresh: {}, deck: [], setDone: {}, mile: {},
      tour: { best: 0, wins: {} },
      wish: { ids: [], hidden: false },
      guess: { best: 0, lastDay: '', lastScore: 0, streak: 0, games: 0, found: 0, share: '' },
      stats: { packs: 0, cards: 0, duelsW: 0, duelsL: 0, duelsD: 0, quiz: 0, quizPerfect: 0, bestStreak: 0, exp: 0, fuse: 0, sold: 0, bought: 0, ecusEarned: 0, firstWinDay: '', streakDay: '', bestQuiz: 0 },
      quests: { day: '', ids: [], prog: {}, done: {}, bonus: false, regs: [] },
      daily: { last: '', streak: 0, idx: 0 },
      ach: {}, market: { block: -1, offers: [] },
      exps: [], back: 'nuit',
      set: { sound: true, vol: 0.7, fast: false, calm: false, notif: false },
      profile: { av: icons[Math.floor(Math.random() * icons.length)], col: Math.floor(Math.random() * 10), photo: '', photoSrc: '', show: [] },
      social: { friends: [], declined: [] },
      seenVersion: '',
      cloud: { uid: '', at: 0, sig: '' }   // dernière synchronisation avec la sauvegarde du compte (propre à l'appareil)
    };
  }
  function clean(s) {
    if (!s || typeof s !== 'object' || s.v !== 1) return null;
    const o = fresh();
    Object.keys(o).forEach(function (k) {
      if (s[k] == null) return;
      if (typeof o[k] === 'object' && !Array.isArray(o[k]) && o[k] !== null) o[k] = Object.assign(o[k], s[k]);
      else o[k] = s[k];
    });
    if (s.inv) o.inv = Object.assign({}, s.inv);
    Object.keys(o.own).forEach(function (id) {
      const v = o.own[id];
      if (!FT.exists(id) || !Array.isArray(v)) { delete o.own[id]; return; }
      o.own[id] = [Math.max(1, v[0] | 0), (v[1] | 0) || 1, FT.clamp(v[2] | 0 || 1, 1, 5)];
    });
    Object.keys(o.fresh).forEach(function (id) { if (!o.own[id]) delete o.fresh[id]; });
    o.deck = (o.deck || []).filter(function (id) { return o.own[id]; }).slice(0, 5);
    Object.keys(o.inv).forEach(function (t) { if (!FT.PACKS[t]) delete o.inv[t]; else o.inv[t] = FT.clamp(Math.floor(o.inv[t] || 0), 0, HARD_MAX); });
    o.secret = (o.secret || []).filter(function (t) { return t === 'villes' || t === 'tricolore'; });
    o.exps = (o.exps || []).filter(function (e) { return e && FT.album(e.dest) && FT.EXP_DUR[e.dur]; });
    if (!o.name || o.name === 'Voyageur') o.name = FT.randomPseudo();   // ancien nom par défaut : un vrai pseudo
    o.profile.show = (o.profile.show || []).filter(function (id) { return o.own[id]; }).slice(0, 3);
    if (typeof o.profile.photo !== 'string' || o.profile.photo.indexOf('data:image/') !== 0) o.profile.photo = '';
    if (typeof o.profile.photoSrc !== 'string' || o.profile.photoSrc.indexOf('data:image/') !== 0 || !o.profile.photo) o.profile.photoSrc = '';
    o.social.friends = (o.social.friends || []).filter(function (x) { return typeof x === 'string'; }).slice(0, 200);
    o.social.declined = (o.social.declined || []).filter(function (x) { return typeof x === 'string'; }).slice(0, 400);
    return o;
  }
  G.load = function () {
    st = clean(FT.store.get(KEY, null)) || fresh();
    regen();
    G.save();
    FT.Snd.on = !!st.set.sound;
    FT.Snd.setVol(st.set.vol);
  };
  G.save = function () { FT.store.set(KEY, st); };

  /* ---------- sauvegarde dans le compte ---------- */
  // « signature » de la progression : si elle n'a pas bougé depuis la dernière synchronisation, rien d'important n'a changé ici
  function progressSig(s) {
    return [s.xp, s.stats.cards, s.stats.packs, s.stats.ecusEarned, Object.keys(s.own).length, s.name, (s.profile.photo || '').length, s.profile.av, s.profile.col, (s.profile.show || []).join(',')].join('|');
  }
  G.cloudInfo = function () { return { uid: st.cloud.uid, at: st.cloud.at, changed: progressSig(st) !== st.cloud.sig, isNew: st.stats.packs === 0 && st.xp < 100 }; };
  G.cloudPayload = function () { const o = Object.assign({}, st); delete o.cloud; return JSON.stringify(o); };
  G.summary = function () { return { name: st.name, lv: G.levelOf(st.xp).level, cards: Object.keys(st.own).length, packs: st.stats.packs }; };
  G.markSynced = function (uid, at) { st.cloud = { uid: uid, at: at, sig: progressSig(st) }; G.save(); };
  G.adoptCloud = function (json, uid, at) {
    let o = null;
    try { o = clean(JSON.parse(json)); } catch (e) { o = null; }
    if (!o) return false;
    st = o; regen();
    st.cloud = { uid: uid, at: at, sig: progressSig(st) };
    G.save();
    FT.Snd.on = !!st.set.sound; FT.Snd.setVol(st.set.vol);
    FT.emit('saveloaded');
    changed();
    return true;
  };
  G.raw = function () { return st; };
  G.isNewPlayer = function () { return st.stats.packs === 0; };
  G.name = function () { return st.name; };
  G.setName = function (n) { n = String(n || '').trim().slice(0, 24); if (n) { st.name = n; G.save(); changed(); } };
  G.settings = function () { return st.set; };
  /* ---------- profil public : photo, vitrine, amis ---------- */
  G.profile = function () { return st.profile; };
  G.setAvatar = function (av, col) { st.profile.av = av; st.profile.col = col; st.profile.photo = ''; st.profile.photoSrc = ''; G.save(); changed(); };
  // photo : l'avatar recadré (160 px, partagé) et l'image d'origine réduite (gardée pour recadrer à nouveau)
  G.setPhoto = function (data, src) { st.profile.photo = data || ''; st.profile.photoSrc = data ? (src || st.profile.photoSrc || '') : ''; G.save(); changed(); };
  G.setShowcase = function (ids) { st.profile.show = ids.filter(function (id) { return st.own[id]; }).slice(0, 3); G.save(); changed(); };
  G.social = function () { return st.social; };
  // listes d'amis du compte en ligne (le compte fait foi quand on s'y connecte)
  G.setSocialLists = function (friends, declined) {
    st.social.friends = (friends || []).filter(function (x) { return typeof x === 'string'; }).slice(0, 200);
    st.social.declined = (declined || []).filter(function (x) { return typeof x === 'string'; }).slice(0, 400);
    G.save();
  };
  G.setFriend = function (id, on) {
    const S = st.social;
    S.friends = S.friends.filter(function (x) { return x !== id; });
    S.declined = S.declined.filter(function (x) { return x !== id; });
    if (on) S.friends.push(id); else S.declined.push(id);
    G.save(); changed();
  };
  // points de prestige : la collection pondérée par la rareté
  FT.PRESTIGE = [1, 2, 5, 15, 60, 300, 2000, 30];
  G.prestige = function () { let n = 0; Object.keys(st.own).forEach(function (id) { n += FT.PRESTIGE[FT.card(id).r]; }); return n; };
  G.setSetting = function (k, v) {
    st.set[k] = v; G.save();
    if (k === 'sound') FT.Snd.on = !!v;
    if (k === 'vol') FT.Snd.setVol(v);
    changed();
  };
  G.seenVersion = function () { return st.seenVersion; };
  G.setSeenVersion = function (v) { st.seenVersion = v; G.save(); };

  /* ---------- sauvegarde à copier / coller ---------- */
  G.exportCode = function () { return 'FTM1:' + btoa(unescape(encodeURIComponent(JSON.stringify(st)))); };
  G.importCode = function (code) {
    try {
      code = String(code || '').trim();
      if (code.indexOf('FTM1:') !== 0) return false;
      const s = clean(JSON.parse(decodeURIComponent(escape(atob(code.slice(5))))));
      if (!s) return false;
      const c = st.cloud;
      st = s; st.cloud = { uid: c.uid, at: c.at, sig: 'import' }; G.save(); return true;
    } catch (e) { return false; }
  };
  G.reset = function () { const c = st && st.cloud; FT.store.del(KEY); st = fresh(); if (c) st.cloud = { uid: c.uid, at: c.at, sig: 'reset' }; G.save(); };

  /* ---------- notifications ---------- */
  function toast(text, icon, color) { FT.emit('toast', { text: text, icon: icon || 'sparkle', color: color }); }
  G.toast = toast;
  function changed() { FT.emit('change'); }

  /* ---------- écus ---------- */
  G.ecus = function () { return st.ecus; };
  G.addEcus = function (n, silent) {
    n = Math.round(n);
    if (!n) return;
    st.ecus = Math.max(0, st.ecus + n);
    if (n > 0) st.stats.ecusEarned += n;
    if (!silent && n > 0) toast('+' + FT.fmt(n) + ' écus', 'coin', '#ffc845');
    G.save(); changed();
  };
  G.spend = function (n) {
    if (st.ecus < n) return false;
    st.ecus -= n; G.save(); changed();
    return true;
  };

  /* ---------- niveaux (1 à 100) ---------- */
  const NEED = [0, 250];
  function growth(lv) { return lv <= 20 ? 1.11 : lv <= 40 ? 1.05 : lv <= 60 ? 1.03 : 1.02; }
  G.need = function (lv) {
    lv = Math.max(1, Math.floor(lv));
    while (NEED.length <= lv) { const k = NEED.length; NEED.push(NEED[k - 1] * growth(k - 1)); }
    // les premiers niveaux demandent plus d'XP (la suite de la courbe est inchangée), sans jamais baisser d'un niveau à l'autre
    let v = 0;
    for (let k = 1; k <= Math.min(lv, 13); k++) v = Math.max(v, NEED[k] * (1 + 1.6 * Math.max(0, 12 - k) / 11));
    return Math.round(Math.max(v, NEED[lv]));
  };
  G.levelOf = function (xp) {
    let lv = 1, rest = Math.max(0, xp || 0);
    while (rest >= G.need(lv) && lv < 100) { rest -= G.need(lv); lv++; }
    return { level: lv, into: lv >= 100 ? G.need(100) : rest, need: G.need(lv), max: lv >= 100 };
  };
  G.level = function () { return G.levelOf(st.xp).level; };
  G.xpInfo = function () { return G.levelOf(st.xp); };
  FT.TITLES = [[1, 'Touriste égaré'], [3, 'Flâneur de villages'], [5, 'Randonneur'], [8, 'Cartographe en herbe'], [11, 'Conseiller municipal'],
    [14, 'Adjoint au maire'], [17, 'Maire du village'], [20, 'Collectionneur de clochers'], [24, 'Conseiller départemental'], [28, 'Sous-préfet'],
    [32, 'Préfet'], [36, 'Géographe'], [40, 'Grand Voyageur'], [45, 'Président de région'], [50, 'Gardien des Terroirs'], [60, 'Archimage des Communes'],
    [70, 'Oracle de l’Hexagone'], [80, 'Légende de France'], [90, 'Grand Maître des Cartes'], [100, 'FTMaster']];
  G.title = function (lv) {
    lv = lv || G.level();
    let t = FT.TITLES[0][1];
    FT.TITLES.forEach(function (x) { if (lv >= x[0]) t = x[1]; });
    return t;
  };
  const MEMO_LV = [5, 10, 15, 20, 25, 30];
  G.rewardsFor = function (lv) {
    const r = { packs: { decouverte: 1 }, ecus: Math.min(1500, 60 * lv), slot: 0, back: null, unlock: [], memo: null };
    if (lv % 5 === 0) r.packs.villes = 1;
    if (lv % 25 === 0) r.packs.tricolore = 1;
    if (lv % 10 === 0) r.slot = 1;
    FT.Art.BACKS.forEach(function (b) { if (b.lv === lv && lv > 1) r.back = b; });
    Object.keys(FT.UNLOCK).forEach(function (k) { if (FT.UNLOCK[k] === lv) r.unlock.push(k); });
    if (lv === 15 || lv === 35) r.unlock.push('expslot');
    const mk = MEMO_LV.indexOf(lv);
    if (mk >= 0 && FT.MEMO[mk] != null) r.memo = FT.codeOf(FT.MEMO[mk]);
    return r;
  };
  G.addXP = function (n, why) {
    n = Math.round(n);
    if (!(n > 0)) return;
    st.xp += n;
    const lv = G.level();
    while (st.lvClaimed < lv) {
      st.lvClaimed++;
      const r = G.rewardsFor(st.lvClaimed);
      Object.keys(r.packs).forEach(function (t) { G.grant(t, r.packs[t], true); });
      st.ecus += r.ecus; st.stats.ecusEarned += r.ecus;
      if (r.memo) { addCard(r.memo, 0); checkSets([r.memo]); }
      FT.emit('levelup', { level: st.lvClaimed, rewards: r });
      FT.Snd.level();
    }
    G.save(); changed();
    FT.emit('xp', { amount: n, why: why || '' });
    checkAch();
  };
  G.unlocked = function (k) { return G.level() >= (FT.UNLOCK[k] || 1); };

  /* ---------- pochettes gratuites ---------- */
  function maxFree() { return BASE_MAX + Math.floor(Math.min(st.lvClaimed, 100) / 10); }
  G.maxFree = maxFree;
  function hide(n) {
    for (let i = 0; i < n; i++) {
      const x = Math.random();
      if (x < HIDDEN_TRI) st.secret.push('tricolore');
      else if (x < HIDDEN_TRI + HIDDEN_VILLES) st.secret.push('villes');
    }
  }
  function regen() {
    const now = Date.now(), MAX = maxFree();
    st.inv.decouverte = st.inv.decouverte || 0;
    if (st.anchor > now) st.anchor = now;
    if (st.inv.decouverte >= MAX) { st.anchor = now; return 0; }
    const n = Math.floor((now - st.anchor) / PERIOD);
    if (n <= 0) return 0;
    const before = st.inv.decouverte;
    st.inv.decouverte = Math.min(MAX, st.inv.decouverte + n);
    st.anchor = st.inv.decouverte >= MAX ? now : st.anchor + n * PERIOD;
    hide(st.inv.decouverte - before);
    G.save();
    return st.inv.decouverte - before;
  }
  G.tick = function () { const n = regen(); if (n > 0) changed(); return n; };
  G.inv = function (t) { regen(); return t ? st.inv[t] || 0 : st.inv; };
  G.invList = function () { regen(); return FT.packTypes().filter(function (t) { return (st.inv[t] || 0) > 0; }); };
  G.totalPacks = function () { regen(); return Object.keys(st.inv).reduce(function (s, t) { return s + (st.inv[t] || 0); }, 0); };
  G.msToNext = function () { regen(); return st.inv.decouverte >= maxFree() ? 0 : Math.max(0, st.anchor + PERIOD - Date.now()); };
  G.cycle = function () { regen(); return st.inv.decouverte >= maxFree() ? 1 : FT.clamp((Date.now() - st.anchor) / PERIOD, 0, 1); };
  G.grant = function (type, n, silent) {
    n = n || 1;
    if (!FT.PACKS[type]) return;
    if (type === 'decouverte') hide(n);
    st.inv[type] = Math.min(HARD_MAX, (st.inv[type] || 0) + n);
    G.save(); changed();
    if (!silent) toast('+' + n + ' ' + FT.PACKS[type].name, 'pack', FT.PACKS[type].color);
  };
  G.buyPack = function (type) {
    const P = FT.PACKS[type];
    if (!P || !P.price || !G.spend(P.price)) return false;
    st.inv[type] = Math.min(HARD_MAX, (st.inv[type] || 0) + 1);
    G.save(); changed();
    return true;
  };
  // acheter plusieurs pochettes d'un coup (s'arrête quand les écus manquent) ; renvoie le nombre acheté
  G.buyPacks = function (type, n) { let k = 0; while (k < n && G.buyPack(type)) k++; return k; };
  G.pity = function () { return { e: Math.max(0, 10 - st.pity.e), l: Math.max(0, 50 - st.pity.l), m: Math.max(0, 400 - st.pity.m) }; };

  function rollRarity(table) {
    let tot = 0;
    table.forEach(function (c) { tot += c; });
    let x = Math.random() * tot;
    for (let i = 0; i < table.length; i++) { if (x < table[i]) return i; x -= table[i]; }
    return 0;
  }
  function rollFin(type) {
    const k = type === 'villes' || type === 'tricolore' ? 2 : 1, x = Math.random();
    if (x < 0.0025 * k) return 3;
    if (x < 0.0175 * k) return 2;
    if (x < 0.0875 * k) return 1;
    return 0;
  }
  // une carte souhait obtenue quitte la liste ; hors pochette (l'animation s'en charge) on prévient tout de suite
  let packing = false;
  function addCard(id, fin) {
    const w = st.wish.ids.indexOf(id);
    if (w >= 0) st.wish.ids.splice(w, 1);
    const r = addCard0(id, fin);
    r.wish = w >= 0;
    if (r.wish && !packing) FT.emit('wish', { id: id });
    return r;
  }
  // ajoute un exemplaire à la collection ; renvoie { isNew, newFin }
  function addCard0(id, fin) {
    const o = st.own[id];
    const bit = 1 << (fin || 0);
    if (!o) { st.own[id] = [1, bit, 1]; st.fresh[id] = 1; return { isNew: true, newFin: fin > 0 }; }
    o[0] = Math.min(9999, o[0] + 1);
    const nf = !(o[1] & bit);
    o[1] |= bit;
    return { isNew: false, newFin: nf && fin > 0 };
  }
  G.addCard = function (id, fin, silent) {
    const r = addCard(id, fin || 0);
    if (r.isNew) G.addXP(FT.rar(FT.card(id).r).xp, 'Nouvelle carte');
    G.save(); checkSets([id]); changed();
    if (!silent) FT.emit('gotcard', { id: id, fin: fin || 0, isNew: r.isNew });
    return r;
  };

  // ouvre une pochette : renvoie { type, orig, secret, pulls:[{id, fin, isNew, newFin}], xp }
  G.open = function (type) {
    regen();
    if (!FT.PACKS[type] || (st.inv[type] || 0) <= 0) return null;
    const orig = type;
    let secret = false;
    if (type === 'decouverte' && st.secret.length && Math.random() < st.secret.length / st.inv.decouverte) { type = st.secret.pop(); secret = true; }
    const wasFull = orig === 'decouverte' && st.inv.decouverte >= maxFree();
    st.inv[orig]--;
    if (st.secret.length > (st.inv.decouverte || 0)) st.secret.length = st.inv.decouverte || 0;
    if (wasFull) st.anchor = Date.now();
    const P = FT.PACKS[type];
    const table = (P.table || FT.RARITIES.slice(0, 7).map(function (r) { return r.chance; })).slice();
    const rars = [];
    for (let i = 0; i < P.size; i++) { let r = rollRarity(table); if (i === P.size - 1 && r === 0) r = 1; rars.push(r); }
    st.pity.e++; st.pity.l++; st.pity.m++;
    const last = P.size - 1;
    const top = function () { return Math.max.apply(null, rars); };
    if (top() < 3 && st.pity.e >= 10) rars[last] = 3;
    if (top() < 4 && st.pity.l >= 50) rars[last] = 4;
    if (top() < 5 && st.pity.m >= 400) rars[last] = 5;
    // le thème n'a pas toujours toutes les raretés (pas de Mythique en montagne) : on prend ce qu'il a
    for (let i = 0; i < rars.length; i++) while (rars[i] > 0 && !FT.poolHas(P.theme, rars[i])) rars[i]--;
    if (top() >= 3) st.pity.e = 0;
    if (top() >= 4) st.pity.l = 0;
    if (top() >= 5) st.pity.m = 0;
    rars.sort(function (a, b) { return a - b; });
    // cartes souhait : +0,03 % par carte de la pochette, si la carte souhaitée fait partie de la pochette
    const th = FT.THEMES[P.theme] || FT.THEMES.all;
    let wishSlot = -1, wishI = -1;
    st.wish.ids.forEach(function (id) {
      const wi = FT.idx(id);
      if (wishSlot >= 0 || wi == null || (th.filter && !th.filter(wi))) return;
      for (let k = 0; k < rars.length && wishSlot < 0; k++) if (Math.random() < G.WISH_BONUS) { wishSlot = k; wishI = wi; }
    });
    let xp = type === 'tricolore' ? 120 : type === 'villes' ? 70 : 30;
    const regSeen = {}, used = {};
    packing = true;
    const pulls = rars.map(function (r, k) {
      let i = k === wishSlot ? wishI : FT.pickCard(P.theme, r), tries = 0;
      while (k !== wishSlot && (used[i] || i === wishI) && tries++ < 6) i = FT.pickCard(P.theme, r);   // pas deux fois la même carte dans une pochette
      used[i] = 1;
      const c = FT.card(i);
      const fin = rollFin(type);
      const res = addCard(c.id, fin);
      if (res.isNew) xp += FT.rar(c.r).xp;
      regSeen[c.album] = 1;
      return { id: c.id, fin: fin, isNew: res.isNew, newFin: res.newFin, wish: res.wish };
    });
    packing = false;
    st.stats.packs++; st.stats.cards += pulls.length;
    G.save();
    G.quest('open', 1);
    G.quest('new', pulls.filter(function (p) { return p.isNew; }).length);
    G.quest('rare', pulls.filter(function (p) { return FT.card(p.id).r >= 2; }).length);
    G.quest('pref', pulls.filter(function (p) { return FT.isPref(FT.card(p.id).i); }).length);
    G.quest('mont', pulls.filter(function (p) { const c = FT.card(p.id); return (c.amax != null ? c.amax : c.amoy || 0) >= 1000; }).length);
    Object.keys(regSeen).forEach(function (a) { G.quest('reg', 1, a); });
    checkSets(pulls.map(function (p) { return p.id; }));
    return { type: type, orig: orig, secret: secret, pulls: pulls, xp: xp };
  };
  // l'XP de l'ouverture n'est donnée qu'à la fin de l'animation (pour ne pas gâcher la surprise)
  G.finishOpen = function (res) { if (res && res.xp) G.addXP(res.xp, 'Pochette'); checkAch(); };

  /* ---------- collection ---------- */
  G.own = function (id) { return st.own[id] || null; };
  G.count = function (id) { return st.own[id] ? st.own[id][0] : 0; };
  G.lv = function (id) { return st.own[id] ? st.own[id][2] : 1; };
  G.bestFin = function (id) { const o = st.own[id]; if (!o) return 0; for (let f = 3; f > 0; f--) if (o[1] & (1 << f)) return f; return 0; };
  G.hasFin = function (id, f) { const o = st.own[id]; return !!(o && (o[1] & (1 << f))); };
  G.distinct = function () { return Object.keys(st.own).length; };
  G.ownedIds = function () { return Object.keys(st.own); };
  G.isFresh = function (id) { return !!st.fresh[id]; };
  G.freshCount = function () { return Object.keys(st.fresh).length; };
  G.markSeen = function (id) { if (st.fresh[id]) { delete st.fresh[id]; G.save(); } };
  G.markAllSeen = function (ids) { (ids || Object.keys(st.fresh)).forEach(function (id) { delete st.fresh[id]; }); G.save(); changed(); };
  G.setProgress = function (sid) {
    const s = FT.set(sid);
    let n = 0;
    s.cards.forEach(function (i) { if (st.own[FT.codeOf(i)]) n++; });
    return [n, s.cards.length];
  };
  G.albumProgress = function (aid) {
    let n = 0, t = 0;
    FT.album(aid).sets.forEach(function (sid) { const p = G.setProgress(sid); n += p[0]; t += p[1]; });
    return [n, t];
  };
  G.ownedOfRarity = function (r) { let n = 0; Object.keys(st.own).forEach(function (id) { if (FT.card(id).r === r) n++; }); return n; };
  G.setsDone = function (kind) { return Object.keys(st.setDone).filter(function (s) { return !kind || FT.set(s) && FT.set(s).kind === kind; }).length; };
  G.isSetDone = function (sid) { return !!st.setDone[sid]; };

  // paliers d'un département : 10 cartes, 10 %, 25 %, 50 %, 75 %, 100 %
  G.milestones = function (sid) {
    const n = FT.set(sid).cards.length;
    const out = [];
    [Math.min(10, n), Math.ceil(n * 0.1), Math.ceil(n * 0.25), Math.ceil(n * 0.5), Math.ceil(n * 0.75), n].forEach(function (x) { if (x > 0 && out.indexOf(x) < 0) out.push(x); });
    return out.sort(function (a, b) { return a - b; });
  };
  G.mileReward = function (sid, need) {
    const n = FT.set(sid).cards.length, pct = need / n;
    if (pct >= 1) return { ecus: Math.min(6000, 300 + 8 * n), xp: Math.min(3000, 150 + 3 * n), pack: n >= 60 ? 'tricolore' : n >= 15 ? 'villes' : 'decouverte', label: 'Département complet' };
    if (pct >= 0.75) return { ecus: Math.min(3000, 150 + 4 * n), xp: Math.min(1500, 80 + 2 * n), pack: 'villes', label: '75 %' };
    if (pct >= 0.5) return { ecus: Math.min(1500, 100 + 2 * n), xp: Math.min(900, 60 + n), pack: 'decouverte', label: '50 %' };
    if (pct >= 0.25) return { ecus: Math.min(800, 60 + n), xp: Math.min(500, 40 + n / 2), pack: null, label: '25 %' };
    if (need >= Math.ceil(n * 0.1) && need > 10) return { ecus: 120, xp: 60, pack: null, label: '10 %' };
    return { ecus: 80, xp: 40, pack: null, label: need + ' cartes' };
  };
  G.mileDone = function (sid) { return st.mile[sid] || 0; };
  function specialReward(n) { return { ecus: Math.min(5000, 200 + 40 * n), xp: Math.min(3000, 100 + 20 * n), pack: n >= 50 ? 'tricolore' : n >= 10 ? 'villes' : 'decouverte' }; }
  G.specialReward = specialReward;
  function giveReward(rw) {
    st.ecus += rw.ecus; st.stats.ecusEarned += rw.ecus;
    if (rw.pack) st.inv[rw.pack] = Math.min(HARD_MAX, (st.inv[rw.pack] || 0) + 1);
  }
  function checkSets(ids) {
    const seen = {};
    ids.forEach(function (id) {
      const c = FT.card(id);
      if (!c) return;
      const sets = [c.set].concat(FT.specialsOf(c.i));
      sets.forEach(function (sid) {
        if (seen[sid]) return;
        seen[sid] = 1;
        const s = FT.set(sid), p = G.setProgress(sid);
        if (s.kind === 'dep') {
          G.milestones(sid).forEach(function (need) {
            if (p[0] >= need && (st.mile[sid] || 0) < need) {
              st.mile[sid] = need;
              const rw = G.mileReward(sid, need);
              giveReward(rw);
              FT.emit('milestone', { set: s, need: need, rewards: rw });
              G.addXP(rw.xp, 'Palier ' + s.name);
            }
          });
        }
        if (p[0] >= p[1] && !st.setDone[sid]) {
          st.setDone[sid] = Date.now();
          if (s.kind === 'special') {
            const rw = specialReward(p[1]);
            giveReward(rw);
            FT.emit('setdone', { set: s, rewards: rw });
            G.addXP(rw.xp, 'Collection complète');
          }
        }
      });
    });
    G.save();
  }

  // rayonnement : des écus, et un doublon (s'il y en a un) divise le prix par quatre
  // (avec 35 000 communes, les doublons sont rares : ils ne doivent pas être obligatoires)
  G.fuseCost = function (id) {
    const lv = G.lv(id), c = FT.card(id);
    if (lv >= 5) return null;
    const base = FT.rar(c.r).fuse * lv * 2;
    return G.count(id) > 1 ? { copies: 1, ecus: Math.round(base / 4), full: base } : { copies: 0, ecus: base, full: base };
  };
  G.canFuse = function (id) { const k = G.fuseCost(id); return !!k && G.count(id) - 1 >= k.copies && st.ecus >= k.ecus; };
  G.fuse = function (id) {
    if (!G.canFuse(id)) return false;
    const k = G.fuseCost(id), o = st.own[id];
    o[0] -= k.copies; o[2]++;
    st.ecus -= k.ecus; st.stats.fuse++;
    G.save();
    G.quest('fuse', 1);
    G.addXP(15 * o[2], 'Rayonnement');
    return true;
  };
  G.keepFor = function (id) { return 1 + Math.max(0, 5 - G.lv(id)); };
  G.sellValue = function (id, n) { return FT.rar(FT.card(id).r).sell * n; };
  G.sell = function (id, n) {
    const o = st.own[id];
    if (!o || !FT.rar(FT.card(id).r).sell) return 0;
    n = Math.min(n, o[0] - 1);
    if (n <= 0) return 0;
    o[0] -= n;
    const v = G.sellValue(id, n);
    st.ecus += v; st.stats.ecusEarned += v; st.stats.sold += n;
    G.save(); changed();
    G.quest('sell', n);
    checkAch();
    return v;
  };
  // « surplus » : garde de quoi faire rayonner la carte jusqu'au niveau 5 ; « all » : garde un seul exemplaire
  G.sellPlan = function (mode) {
    const out = { cards: 0, copies: 0, ecus: 0, list: [] };
    Object.keys(st.own).forEach(function (id) {
      if (!FT.rar(FT.card(id).r).sell) return;
      const keep = mode === 'all' ? 1 : G.keepFor(id);
      const extra = st.own[id][0] - keep;
      if (extra > 0) { out.cards++; out.copies += extra; out.ecus += G.sellValue(id, extra); out.list.push([id, extra]); }
    });
    return out;
  };
  G.sellAll = function (mode) {
    const p = G.sellPlan(mode);
    p.list.forEach(function (x) { st.own[x[0]][0] -= x[1]; });
    st.ecus += p.ecus; st.stats.ecusEarned += p.ecus; st.stats.sold += p.copies;
    G.save(); changed();
    G.quest('sell', p.copies);
    checkAch();
    return p;
  };

  /* ---------- délégation (5 cartes pour les duels) ---------- */
  // les villages de la Mémoire ne partent pas en duel
  const duelOK = function (id) { return st.own[id] && FT.card(id).r !== 7; };
  G.duelIds = function () { return Object.keys(st.own).filter(duelOK); };
  G.deck = function () { return st.deck.filter(duelOK); };
  G.setDeck = function (ids) { st.deck = ids.filter(duelOK).slice(0, 5); G.save(); changed(); };
  G.cardPower = function (id, cid) { return FT.power(cid, FT.idx(id), G.lv(id), G.bestFin(id)); };
  G.cardStrength = function (id) { return FT.strength(FT.idx(id), G.lv(id), G.bestFin(id)); };
  // lignée automatique : couvrir le mieux possible les 8 épreuves
  G.bestDeck = function (n) {
    n = n || 5;
    const ids = G.duelIds();
    if (ids.length <= n) return ids;
    const cand = ids.map(function (id) { return { id: id, s: G.cardStrength(id) }; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 160).map(function (x) { return x.id; });
    const P = {};
    cand.forEach(function (id) { P[id] = FT.CRIT.map(function (c) { return G.cardPower(id, c.id); }); });
    const deck = [], best = FT.CRIT.map(function () { return 0; });
    while (deck.length < n) {
      let bi = null, bv = -1;
      cand.forEach(function (id) {
        if (deck.indexOf(id) >= 0) return;
        let v = 0;
        P[id].forEach(function (p, k) { v += Math.max(0, p - best[k]) + p * 0.05; });
        if (v > bv) { bv = v; bi = id; }
      });
      deck.push(bi);
      P[bi].forEach(function (p, k) { best[k] = Math.max(best[k], p); });
    }
    return deck;
  };
  G.autoDeck = function () { G.setDeck(G.bestDeck(5)); };
  G.deckReady = function () { return G.deck().length >= 5 || (G.duelIds().length >= 5 && G.deck().length === 0); };
  G.playDeck = function () { const d = G.deck(); return d.length >= 5 ? d : G.bestDeck(5); };

  /* ---------- duels et Grand Tour ---------- */
  G.duelResult = function (res) {
    // res : { win, draw, mode, stage, ecus, xp, firstClear }
    if (res.win) st.stats.duelsW++; else if (res.draw) st.stats.duelsD++; else st.stats.duelsL++;
    const today = FT.dayKey();
    let firstWin = false;
    if (res.win && res.mode === 'free' && st.stats.firstWinDay !== today) { st.stats.firstWinDay = today; firstWin = true; st.inv.decouverte = Math.min(HARD_MAX, (st.inv.decouverte || 0) + 1); }
    if (res.win && res.mode === 'tour') {
      st.tour.wins[res.stage] = (st.tour.wins[res.stage] || 0) + 1;
      if (res.stage > st.tour.best) st.tour.best = res.stage;
      G.quest('tour', 1);
    }
    if (res.win) G.quest('duelW', 1);
    st.ecus += res.ecus || 0; st.stats.ecusEarned += res.ecus || 0;
    if (res.pack) st.inv[res.pack] = Math.min(HARD_MAX, (st.inv[res.pack] || 0) + 1);
    G.save(); changed();
    if (res.xp) G.addXP(res.xp, res.mode === 'tour' ? 'Grand Tour' : 'Duel');
    checkAch();
    return { firstWin: firstWin };
  };
  G.tourBest = function () { return st.tour.best; };
  G.tourWins = function (k) { return st.tour.wins[k] || 0; };

  /* ---------- cartes souhait ---------- */
  G.WISH_BONUS = 0.0003;
  G.wishes = function () { return st.wish.ids.slice(); };
  G.wishHidden = function () { return !!st.wish.hidden; };
  G.canWish = function (id) { const c = FT.card(id); return !!c && c.r < 6; };   // ni Paris (Capitale) ni Souvenir : jamais en pochette
  G.setWishes = function (ids) { st.wish.ids = ids.filter(function (id, k) { return G.canWish(id) && ids.indexOf(id) === k; }).slice(0, 3); G.save(); changed(); };
  G.setWishHidden = function (v) { st.wish.hidden = !!v; G.save(); changed(); };

  /* ---------- GuessR ---------- */
  G.guessInfo = function () { return st.guess; };
  // début de partie : le défi du jour est compté dès qu'il commence (une seule tentative)
  G.guessStart = function (daily) {
    if (!daily) return true;
    const today = FT.dayKey(), yest = FT.dayKey(new Date(Date.now() - 864e5));
    if (st.guess.lastDay === today) return false;
    st.guess.streak = st.guess.lastDay === yest ? st.guess.streak + 1 : 1;
    st.guess.lastDay = today; st.guess.lastScore = 0; st.guess.share = '';
    G.save(); changed();
    return true;
  };
  G.guessResult = function (o) {
    const g = st.guess;
    g.games++; g.found += o.cards.length;
    st.ecus += o.ecus; st.stats.ecusEarned += o.ecus;
    let pack = null, best = false;
    if (o.daily) {
      g.lastScore = o.score; g.share = o.share || '';
      if (o.score > g.best) { g.best = o.score; best = true; }
      if (o.score >= 2500) { pack = 'decouverte'; st.inv.decouverte = Math.min(HARD_MAX, (st.inv.decouverte || 0) + 1); }
    }
    o.cards.forEach(function (id) { G.addCard(id, 0, true); });
    G.save(); changed();
    G.addXP(o.xp, 'GuessR');
    checkAch();
    return { pack: pack, best: best };
  };

  /* ---------- quiz ---------- */
  G.quizResult = function (score, total, ecus, xp) {
    st.stats.quiz++;
    if (score >= total) st.stats.quizPerfect++;
    if (score > st.stats.bestQuiz) st.stats.bestQuiz = score;
    st.ecus += ecus; st.stats.ecusEarned += ecus;
    let pack = null;
    if (score >= total) { pack = 'decouverte'; st.inv.decouverte = Math.min(HARD_MAX, (st.inv.decouverte || 0) + 1); }
    G.save(); changed();
    G.quest('quiz', 1);
    if (score >= 7) G.quest('quiz7', 1);
    G.addXP(xp, 'Quiz');
    checkAch();
    return { pack: pack };
  };
  G.streakResult = function (streak) {
    const prevBest = st.stats.bestStreak;
    if (streak > prevBest) st.stats.bestStreak = streak;
    const ecus = Math.round(streak * 12 + Math.max(0, streak - 5) * 10);
    st.ecus += ecus; st.stats.ecusEarned += ecus;
    let pack = null;
    const today = FT.dayKey();
    if (streak >= 10 && st.stats.streakDay !== today) { st.stats.streakDay = today; pack = 'decouverte'; st.inv.decouverte = Math.min(HARD_MAX, (st.inv.decouverte || 0) + 1); }
    G.save(); changed();
    if (streak >= 8) G.quest('streak8', 1);
    G.addXP(streak * 8, 'Plus ou Moins');
    checkAch();
    return { ecus: ecus, pack: pack, record: streak > prevBest };
  };
  G.bestStreak = function () { return st.stats.bestStreak; };

  /* ---------- quêtes du jour ---------- */
  FT.QUESTS = [
    { id: 'open3', text: 'Ouvrir 3 pochettes', goal: 3, ev: 'open' },
    { id: 'new10', text: 'Découvrir 10 nouvelles communes', goal: 10, ev: 'new' },
    { id: 'rare2', text: 'Tirer 2 cartes Rares ou mieux', goal: 2, ev: 'rare' },
    { id: 'pref1', text: 'Tirer une préfecture', goal: 1, ev: 'pref' },
    { id: 'reg4', text: 'Tirer des communes de 4 régions différentes', goal: 4, ev: 'reg' },
    { id: 'duel2', text: 'Gagner 2 duels', goal: 2, ev: 'duelW' },
    { id: 'tour1', text: 'Remporter une étape du Grand Tour', goal: 1, ev: 'tour', lv: 3 },
    { id: 'quiz7', text: 'Faire 7 sur 10 ou mieux au Quiz', goal: 1, ev: 'quiz7', lv: 2 },
    { id: 'quiz2', text: 'Jouer 2 parties de Quiz', goal: 2, ev: 'quiz', lv: 2 },
    { id: 'streak8', text: 'Enchaîner 8 bonnes réponses au Plus ou Moins', goal: 1, ev: 'streak8', lv: 2 },
    { id: 'exp2', text: 'Partir 2 fois en escapade', goal: 2, ev: 'exp', lv: 5 },
    { id: 'fuse1', text: 'Faire rayonner une carte', goal: 1, ev: 'fuse' },
    { id: 'mont2', text: 'Tirer 2 communes de montagne (sommet à 1 000 m ou plus)', goal: 2, ev: 'mont' },
    { id: 'buy1', text: 'Acheter une carte à l’Étal', goal: 1, ev: 'buy', lv: 4 }
  ];
  FT.QUEST_XP = 200; FT.QUEST_ECUS = 120;
  function questDef(id) { for (let i = 0; i < FT.QUESTS.length; i++) if (FT.QUESTS[i].id === id) return FT.QUESTS[i]; return null; }
  function ensureDay() {
    const today = FT.dayKey(), Q = st.quests;
    if (Q.day === today && Q.ids.length === 3) return;
    const lv = G.level();
    Q.day = today;
    Q.ids = FT.shuffle(FT.QUESTS.filter(function (q) { return !q.lv || lv >= q.lv; }).map(function (q) { return q.id; })).slice(0, 3);
    Q.prog = {}; Q.done = {}; Q.bonus = false; Q.regs = [];
    G.save();
  }
  G.quests = function () {
    ensureDay();
    return st.quests.ids.filter(questDef).map(function (id) { const q = questDef(id); return { q: q, prog: Math.min(q.goal, st.quests.prog[id] || 0), done: !!st.quests.done[id] }; });
  };
  G.questBonus = function () { ensureDay(); return st.quests.bonus; };
  G.quest = function (ev, n, extra) {
    ensureDay();
    const Q = st.quests;
    Q.ids.forEach(function (id) {
      const q = questDef(id);
      if (!q || q.ev !== ev || Q.done[id]) return;
      if (ev === 'reg') {
        if (Q.regs.indexOf(extra) >= 0) return;
        Q.regs.push(extra);
      }
      Q.prog[id] = (Q.prog[id] || 0) + n;
      if (Q.prog[id] >= q.goal) {
        Q.done[id] = 1;
        st.ecus += FT.QUEST_ECUS; st.stats.ecusEarned += FT.QUEST_ECUS;
        toast('Quête réussie : ' + q.text, 'check', '#3ee39a');
        setTimeout(function () { G.addXP(FT.QUEST_XP, 'Quête'); }, 50);
        if (!Q.bonus && Q.ids.every(function (k) { return Q.done[k]; })) {
          Q.bonus = true;
          st.inv.villes = Math.min(HARD_MAX, (st.inv.villes || 0) + 1);
          toast('Les trois quêtes du jour : +1 Pochette Grandes Villes', 'gift', '#ffc845');
        }
      }
    });
    G.save(); changed();
  };

  /* ---------- récompense quotidienne (7 jours) ---------- */
  FT.DAILY = [
    { ecus: 200 }, { pack: 'decouverte', n: 2 }, { ecus: 400 }, { pack: 'montagne', n: 1 },
    { pack: 'littoral', n: 1 }, { ecus: 800 }, { pack: 'villes', n: 1 }
  ];
  G.dailyState = function () {
    const today = FT.dayKey(), D = st.daily;
    const can = D.last !== today;
    let idx = D.idx;
    if (can && D.last && FT.dayDiff(D.last, today) > 1) idx = 0;
    return { can: can, idx: idx % 7, streak: D.streak };
  };
  G.claimDaily = function () {
    const s = G.dailyState();
    if (!s.can) return null;
    const today = FT.dayKey(), D = st.daily;
    const r = FT.DAILY[s.idx];
    D.streak = (D.last && FT.dayDiff(D.last, today) === 1) ? D.streak + 1 : 1;
    D.last = today; D.idx = s.idx + 1;
    if (r.ecus) { st.ecus += r.ecus; st.stats.ecusEarned += r.ecus; }
    if (r.pack) st.inv[r.pack] = Math.min(HARD_MAX, (st.inv[r.pack] || 0) + r.n);
    G.save(); changed();
    G.addXP(60 + 10 * s.idx, 'Récompense du jour');
    return r;
  };

  /* ---------- l'Étal (le marché) ---------- */
  const BLOCK = 4 * 3600 * 1000;
  function marketBlock() { return Math.floor(Date.now() / BLOCK); }
  G.msToMarket = function () { return BLOCK - (Date.now() % BLOCK); };
  function rollOffers(seed) {
    const R = FT.rng('etal:' + seed);
    const rs = [0, 1, 1, 2, 2, R() < 0.25 ? 4 : 3];
    const used = {};
    return rs.map(function (r, k) {
      let i = FT.pickCard('all', r, R), t = 0;
      while (used[i] && t++ < 8) i = FT.pickCard('all', r, R);
      used[i] = 1;
      const base = FT.rar(r).price * (0.85 + R() * 0.3);
      const deal = k === 5 ? false : R() < 0.18;
      return { id: FT.codeOf(i), price: Math.round(base * (deal ? 0.6 : 1) / 5) * 5, deal: deal, sold: false };
    });
  }
  G.market = function () {
    const b = marketBlock();
    if (st.market.block !== b) { st.market = { block: b, offers: rollOffers(b + ':' + st.created) }; G.save(); }
    return st.market.offers;
  };
  G.refreshMarket = function () {
    if (!G.spend(150)) return false;
    st.market = { block: marketBlock(), offers: rollOffers(Date.now() + ':' + Math.random()) };
    G.save(); changed();
    return true;
  };
  G.buyOffer = function (k) {
    const o = G.market()[k];
    if (!o || o.sold || !G.spend(o.price)) return false;
    o.sold = true; st.stats.bought++;
    G.addCard(o.id, 0, true);
    G.quest('buy', 1);
    G.save(); changed();
    return true;
  };

  /* ---------- escapades ---------- */
  FT.EXP_DUR = {
    q: { name: 'Balade', ms: 15 * 60 * 1000, cards: 1, ecus: 60, xp: 30, min: 0 },
    h: { name: 'Excursion', ms: 3600 * 1000, cards: 3, ecus: 200, xp: 90, min: 0 },
    d: { name: 'Week-end', ms: 4 * 3600 * 1000, cards: 6, ecus: 600, xp: 250, min: 2 },
    v: { name: 'Grandes vacances', ms: 8 * 3600 * 1000, cards: 10, ecus: 1200, xp: 500, min: 3 }
  };
  G.expSlots = function () { const lv = G.level(); return lv < FT.UNLOCK.exp ? 0 : lv >= 35 ? 3 : lv >= 15 ? 2 : 1; };
  G.exps = function () { return st.exps; };
  G.expReady = function () { const now = Date.now(); return st.exps.filter(function (e) { return e.end <= now; }).length; };
  // escapades revenues depuis le dernier passage (pour la notification, une seule fois chacune)
  G.expJustBack = function () {
    const now = Date.now(), out = [];
    st.exps.forEach(function (e) { if (e.end <= now && !e.told) { e.told = true; out.push(e); } });
    if (out.length) G.save();
    return out;
  };
  G.startExp = function (dest, dur) {
    if (st.exps.length >= G.expSlots() || !FT.EXP_DUR[dur] || !FT.album(dest)) return false;
    st.exps.push({ dest: dest, dur: dur, start: Date.now(), end: Date.now() + FT.EXP_DUR[dur].ms });
    st.stats.exp++;
    G.save(); changed();
    G.quest('exp', 1);
    return true;
  };
  G.claimExp = function (k) {
    const e = st.exps[k];
    if (!e || Date.now() < e.end) return null;
    const D = FT.EXP_DUR[e.dur], theme = 'a:' + e.dest;
    const ids = [];
    for (let n = 0; n < D.cards; n++) {
      let r = rollRarity(FT.RARITIES.slice(0, 7).map(function (x) { return x.chance; }));
      if (n === 0 && D.min && r < D.min) r = D.min;
      while (r > 0 && !FT.poolHas(theme, r)) r--;
      ids.push(FT.codeOf(FT.pickCard(theme, r)));
    }
    const pulls = ids.map(function (id) { const res = addCard(id, rollFin('decouverte')); return { id: id, isNew: res.isNew }; });
    st.exps.splice(k, 1);
    st.ecus += D.ecus; st.stats.ecusEarned += D.ecus;
    G.save();
    checkSets(ids);
    let xp = D.xp;
    pulls.forEach(function (p) { if (p.isNew) xp += FT.rar(FT.card(p.id).r).xp; });
    G.addXP(xp, 'Escapade');
    changed();
    return { pulls: pulls, ecus: D.ecus, xp: xp, dest: e.dest, dur: e.dur };
  };

  /* ---------- dos de carte ---------- */
  G.back = function () { return st.back; };
  G.setBack = function (b) { st.back = b; G.save(); changed(); };
  G.backUnlocked = function (b) { const d = FT.Art.BACKS.filter(function (x) { return x.id === b; })[0]; return !!d && G.level() >= d.lv; };

  /* ---------- succès ---------- */
  function cnt(r) { return function () { return G.ownedOfRarity(r) > 0 ? 1 : 0; }; }
  FT.ACH = [
    { id: 'p1', name: 'Premier pas', desc: 'Ouvrir ta première pochette', goal: 1, f: function () { return st.stats.packs; } },
    { id: 'p10', name: 'Sac à dos', desc: 'Ouvrir 10 pochettes', goal: 10, f: function () { return st.stats.packs; } },
    { id: 'p50', name: 'Tour de pochettes', desc: 'Ouvrir 50 pochettes', goal: 50, f: function () { return st.stats.packs; } },
    { id: 'p200', name: 'Facteur de la République', desc: 'Ouvrir 200 pochettes', goal: 200, f: function () { return st.stats.packs; } },
    { id: 'p1000', name: 'Inarrêtable', desc: 'Ouvrir 1 000 pochettes', goal: 1000, f: function () { return st.stats.packs; } },
    { id: 'c100', name: 'Cent clochers', desc: 'Posséder 100 communes différentes', goal: 100, f: G.distinct },
    { id: 'c500', name: 'Un canton entier', desc: 'Posséder 500 communes différentes', goal: 500, f: G.distinct },
    { id: 'c1000', name: 'Mille villages', desc: 'Posséder 1 000 communes différentes', goal: 1000, f: G.distinct },
    { id: 'c5000', name: 'Atlas vivant', desc: 'Posséder 5 000 communes différentes', goal: 5000, f: G.distinct },
    { id: 'c10000', name: 'Encyclopédie des communes', desc: 'Posséder 10 000 communes différentes', goal: 10000, f: G.distinct },
    { id: 'r2', name: 'Saphir', desc: 'Obtenir une carte Rare', goal: 1, f: cnt(2) },
    { id: 'r3', name: 'Améthyste', desc: 'Obtenir une carte Épique', goal: 1, f: cnt(3) },
    { id: 'r4', name: 'Topaze', desc: 'Obtenir une carte Légendaire', goal: 1, f: cnt(4) },
    { id: 'r5', name: 'Rubis', desc: 'Obtenir une carte Mythique', goal: 1, f: cnt(5) },
    { id: 'paris', name: 'La Ville Lumière', desc: 'Obtenir Paris, la carte la plus rare', goal: 1, f: function () { return st.own['75056'] ? 1 : 0; } },
    { id: 'roche', name: 'La plus commune de France', desc: 'Obtenir Rochefourchat, la carte la plus commune', goal: 1, f: function () { return st.own['26274'] ? 1 : 0; } },
    { id: 'f1', name: 'Ça brille !', desc: 'Obtenir une carte Brillante', goal: 1, f: function () { return finCount(1); } },
    { id: 'f2', name: 'Or fin', desc: 'Obtenir une carte Dorée', goal: 1, f: function () { return finCount(2); } },
    { id: 'f3', name: 'Bleu, blanc, rouge', desc: 'Obtenir une carte Tricolore', goal: 1, f: function () { return finCount(3); } },
    { id: 'd1', name: 'Première victoire', desc: 'Gagner un duel', goal: 1, f: function () { return st.stats.duelsW; } },
    { id: 'd25', name: 'Bretteur', desc: 'Gagner 25 duels', goal: 25, f: function () { return st.stats.duelsW; } },
    { id: 'd100', name: 'Champion des communes', desc: 'Gagner 100 duels', goal: 100, f: function () { return st.stats.duelsW; } },
    { id: 't7', name: 'Maillot à pois', desc: 'Franchir l’étape 7 du Grand Tour', goal: 7, f: function () { return st.tour.best; } },
    { id: 't14', name: 'Maillot vert', desc: 'Franchir l’étape 14 du Grand Tour', goal: 14, f: function () { return st.tour.best; } },
    { id: 't21', name: 'Maillot jaune', desc: 'Remporter le Grand Tour à Paris', goal: 21, f: function () { return st.tour.best; } },
    { id: 'q1', name: 'Tête bien faite', desc: 'Faire un sans-faute au Quiz', goal: 1, f: function () { return st.stats.quizPerfect; } },
    { id: 'q10', name: 'Professeur de géographie', desc: 'Faire 10 sans-fautes au Quiz', goal: 10, f: function () { return st.stats.quizPerfect; } },
    { id: 's10', name: 'Flair', desc: 'Enchaîner 10 bonnes réponses au Plus ou Moins', goal: 10, f: function () { return st.stats.bestStreak; } },
    { id: 's25', name: 'Boussole humaine', desc: 'Enchaîner 25 bonnes réponses au Plus ou Moins', goal: 25, f: function () { return st.stats.bestStreak; } },
    { id: 's50', name: 'Recenseur de l’INSEE', desc: 'Enchaîner 50 bonnes réponses au Plus ou Moins', goal: 50, f: function () { return st.stats.bestStreak; } },
    { id: 'u1', name: 'Ça rayonne', desc: 'Faire rayonner une carte', goal: 1, f: function () { return st.stats.fuse; } },
    { id: 'u25', name: 'Phare de la région', desc: 'Faire rayonner 25 fois', goal: 25, f: function () { return st.stats.fuse; } },
    { id: 'e5', name: 'Routard', desc: 'Partir 5 fois en escapade', goal: 5, f: function () { return st.stats.exp; } },
    { id: 'e30', name: 'Globe-trotteur', desc: 'Partir 30 fois en escapade', goal: 30, f: function () { return st.stats.exp; } },
    { id: 'm1', name: 'Premier palier', desc: 'Atteindre un palier dans un département', goal: 1, f: function () { return Object.keys(st.mile).length; } },
    { id: 'dc1', name: 'Département complet', desc: 'Compléter un département entier', goal: 1, f: function () { return G.setsDone('dep'); } },
    { id: 'dc5', name: 'Cinq départements', desc: 'Compléter 5 départements', goal: 5, f: function () { return G.setsDone('dep'); } },
    { id: 'sp1', name: 'Collectionneur', desc: 'Compléter une collection spéciale', goal: 1, f: function () { return G.setsDone('special'); } },
    { id: 'sp6', name: 'Grand collectionneur', desc: 'Compléter 6 collections spéciales', goal: 6, f: function () { return G.setsDone('special'); } },
    { id: 'all14', name: 'Tour d’horizon', desc: 'Avoir au moins une commune de chacune des 14 régions', goal: 14, f: function () { return FT.ALBUMS.filter(function (a) { return G.albumProgress(a.id)[0] > 0; }).length; } },
    { id: 'memo', name: 'Devoir de mémoire', desc: 'Réunir les six villages de Mémoire de Verdun', goal: 6, f: function () { return G.setProgress('s:memo')[0]; } },
    { id: 'lv10', name: 'Conseiller municipal', desc: 'Atteindre le niveau 10', goal: 10, f: G.level },
    { id: 'lv25', name: 'Élu de la nation', desc: 'Atteindre le niveau 25', goal: 25, f: G.level },
    { id: 'lv50', name: 'Gardien des Terroirs', desc: 'Atteindre le niveau 50', goal: 50, f: G.level },
    { id: 'lv100', name: 'FTMaster', desc: 'Atteindre le niveau 100', goal: 100, f: G.level },
    { id: 'rich', name: 'Trésorier', desc: 'Gagner 50 000 écus au total', goal: 50000, f: function () { return st.stats.ecusEarned; } }
  ];
  FT.ACH_REWARD = { ecus: 150, xp: 100 };
  function finCount(f) { let n = 0; Object.keys(st.own).forEach(function (id) { if (st.own[id][1] & (1 << f)) n++; }); return n; }
  function checkAch() {
    if (!st) return;
    FT.ACH.forEach(function (a) {
      if (st.ach[a.id]) return;
      let v = 0;
      try { v = a.f(); } catch (e) { v = 0; }
      if (v >= a.goal) {
        st.ach[a.id] = Date.now();
        st.ecus += FT.ACH_REWARD.ecus; st.stats.ecusEarned += FT.ACH_REWARD.ecus;
        FT.emit('ach', a);
        setTimeout(function () { G.addXP(FT.ACH_REWARD.xp, 'Succès'); }, 60);
      }
    });
    G.save();
  }
  G.checkAch = checkAch;
  G.achDone = function (id) { return !!st.ach[id]; };
  G.achValue = function (a) { try { return a.f(); } catch (e) { return 0; } };
  G.stats = function () { return st.stats; };
})(window.FT);
