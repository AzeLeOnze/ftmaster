/* FTMaster — le catalogue : une carte par commune de France.
 * La rareté vient du nombre d'habitants (Paris = la plus rare, Rochefourchat = la plus commune).
 * Les données sont gardées dans des tableaux typés ; les objets « carte » sont fabriqués à la demande. */
(function (FT) {
  'use strict';
  const D = FT.D;

  /* ---------- raretés ---------- */
  FT.RARITIES = [
    { id: 0, key: 'com', name: 'Commune', min: 1, color: '#a9bbd6', gem: 'Pierre de lune', chance: 60.0959, xp: 2, sell: 4, fuse: 10, duel: 0, price: 40 },
    { id: 1, key: 'pc', name: 'Peu commune', min: 500, color: '#3ee39a', gem: 'Émeraude', chance: 30, xp: 4, sell: 8, fuse: 20, duel: 1, price: 90 },
    { id: 2, key: 'rare', name: 'Rare', min: 2000, color: '#4fb0ff', gem: 'Saphir', chance: 8.6, xp: 10, sell: 25, fuse: 60, duel: 2, price: 260 },
    { id: 3, key: 'epi', name: 'Épique', min: 10000, color: '#b77dff', gem: 'Améthyste', chance: 1.2, xp: 30, sell: 100, fuse: 200, duel: 4, price: 1100 },
    { id: 4, key: 'leg', name: 'Légendaire', min: 50000, color: '#ffc845', gem: 'Topaze', chance: 0.1, xp: 120, sell: 500, fuse: 800, duel: 6, price: 6000 },
    { id: 5, key: 'myth', name: 'Mythique', min: 200000, color: '#ff4f86', gem: 'Rubis', chance: 0.004, xp: 600, sell: 2500, fuse: 3000, duel: 9, price: 40000 },
    { id: 6, key: 'cap', name: 'Capitale', min: 1000000, color: '#fff4c2', gem: 'Diamant tricolore', chance: 0.0001, xp: 2500, sell: 10000, fuse: 10000, duel: 12, price: 0 },
    { id: 7, key: 'sou', name: 'Souvenir', min: 0, color: '#d8c3a0', gem: 'Bleuet', chance: 0, xp: 300, sell: 0, fuse: 500, duel: 3, price: 0 }
  ];
  FT.RANKED = [0, 1, 2, 3, 4, 5, 6];
  FT.rar = function (r) { return FT.RARITIES[r] || FT.RARITIES[0]; };
  function rarityOf(pop) {
    if (pop <= 0) return 7;
    for (let r = 6; r > 0; r--) if (pop >= FT.RARITIES[r].min) return r;
    return 0;
  }
  FT.rarityOf = rarityOf;

  // finitions : brillante, dorée, tricolore
  FT.FINS = [
    { id: 0, name: 'Normale', short: '', bonus: 0 },
    { id: 1, name: 'Brillante', short: 'Brillante', bonus: 2, color: '#9fe8ff' },
    { id: 2, name: 'Dorée', short: 'Dorée', bonus: 4, color: '#ffd36b' },
    { id: 3, name: 'Tricolore', short: 'Tricolore', bonus: 7, color: '#ff6b8b' }
  ];

  /* ---------- départements et régions ---------- */
  FT.REGS = D.regs.slice();
  FT.DEPS = D.deps.map(function (d, i) { return { i: i, code: d[0], name: d[1], reg: d[2], om: d[0].length === 3 }; });
  const depIx = {};
  FT.DEPS.forEach(function (d) { depIx[d.code] = d.i; });
  FT.dep = function (code) { return FT.DEPS[depIx[code]]; };
  function depOfCode(insee) {
    const p3 = insee.slice(0, 3);
    if (depIx[p3] != null && (p3[0] === '9' && (p3[1] === '7' || p3[1] === '8'))) return depIx[p3];
    return depIx[insee.slice(0, 2)];
  }

  /* ---------- les communes ---------- */
  const lines = D.communes.split('\n');
  const N = FT.N = lines.length;
  const CODE = new Array(N), NAME = new Array(N), GENT = new Array(N), WIKI = new Array(N), NORM = new Array(N);
  const POP = FT.POP = new Int32Array(N), SURF = FT.SURF = new Int32Array(N), AMIN = FT.AMIN = new Int16Array(N), AMAX = FT.AMAX = new Int16Array(N), AMOY = FT.AMOY = new Int16Array(N);
  const LAT = FT.LAT = new Int32Array(N), LON = FT.LON = new Int32Array(N), GRI = FT.GRI = new Uint8Array(N), DEP = FT.DEPI = new Uint8Array(N), RAR = FT.RAR = new Uint8Array(N);
  const NOALT = -32768;
  const ix = {};
  for (let i = 0; i < N; i++) {
    const f = lines[i].split('|');
    CODE[i] = f[0]; NAME[i] = f[1]; POP[i] = +f[2] || 0;
    SURF[i] = f[3] === '' ? -1 : +f[3];
    AMIN[i] = f[4] === '' ? NOALT : +f[4];
    AMAX[i] = f[5] === '' ? NOALT : +f[5];
    AMOY[i] = !f[11] ? NOALT : +f[11];   // altitude moyenne quand la source n'a pas de min/max
    LAT[i] = +f[6] || 0; LON[i] = +f[7] || 0;
    DEP[i] = depOfCode(f[0]);
    RAR[i] = rarityOf(POP[i]);
    GENT[i] = f[9] || ''; WIKI[i] = f[10] || '';
    let g = f[8] === '' ? 0 : +f[8];
    if (!g) {   // collectivités d'outre-mer : on devine le type d'habitat avec la densité
      const dens = SURF[i] > 0 ? POP[i] / (SURF[i] / 100) : 0;
      g = dens > 1500 ? 1 : dens > 600 ? 2 : dens > 250 ? 4 : dens > 60 ? 5 : dens > 15 ? 6 : 7;
    }
    GRI[i] = g;
    ix[CODE[i]] = i;
  }
  FT.idx = function (id) { return typeof id === 'number' ? id : ix[id]; };
  FT.exists = function (id) { return ix[id] != null; };
  FT.nameOf = function (i) { return NAME[i]; };
  FT.codeOf = function (i) { return CODE[i]; };
  FT.normName = function (i) { if (NORM[i] == null) NORM[i] = FT.norm(NAME[i]); return NORM[i]; };
  FT.isOM = function (i) { return FT.DEPS[DEP[i]].om; };
  // nombre de cartes « classées » (hors Souvenir) : le numéro de rareté va de 1 (Paris) à RANKED_N (Rochefourchat)
  let rankedN = 0;
  for (let i = 0; i < N; i++) if (RAR[i] !== 7) rankedN++;
  FT.RANKED_N = rankedN;
  FT.COLLECT_N = N;

  const LANDSCAPE = ['', 'Grand centre urbain', 'Centre urbain', 'Ceinture urbaine', 'Petite ville', 'Bourg rural', 'Campagne', 'Rural isolé'];
  FT.LANDSCAPE = LANDSCAPE;

  const cache = new Map();
  FT.card = function (id) {
    const i = typeof id === 'number' ? id : ix[id];
    if (i == null || i < 0 || i >= N) return null;
    let c = cache.get(i);
    if (c) return c;
    const d = FT.DEPS[DEP[i]];
    const km2 = SURF[i] >= 0 ? SURF[i] / 100 : null;
    c = {
      i: i, id: CODE[i], name: NAME[i], pop: POP[i], r: RAR[i], n: i + 1,
      km2: km2, dens: km2 ? POP[i] / km2 : 0,
      amin: AMIN[i] === NOALT ? null : AMIN[i], amax: AMAX[i] === NOALT ? null : AMAX[i], amoy: AMOY[i] === NOALT ? null : AMOY[i],
      lat: LAT[i] / 1000, lon: LON[i] / 1000, grille: GRI[i], gent: GENT[i],
      dep: d, depCode: d.code, depName: d.name, reg: d.reg, regName: FT.REGS[d.reg], om: d.om,
      album: FT.albumOfReg(d.reg), set: 'd:' + d.code
    };
    const w = WIKI[i];
    c.wiki = w === '?' ? 'https://fr.wikipedia.org/w/index.php?search=' + encodeURIComponent(NAME[i] + ' ' + d.name)
      : 'https://fr.wikipedia.org/wiki/' + encodeURIComponent((w === '' ? NAME[i] : w === '~' ? NAME[i] + ' (' + d.name + ')' : w).replace(/ /g, '_'));
    cache.set(i, c);
    return c;
  };

  /* ---------- albums (régions) et séries (départements) ---------- */
  const ALB = [
    ['Île-de-France', 'idf', '#7c8cff', 'tower'],
    ['Hauts-de-France', 'hdf', '#f2a33a', 'flag'],
    ['Normandie', 'nor', '#36c7a0', 'wave'],
    ['Bretagne', 'bre', '#4a8dff', 'wave'],
    ['Pays de la Loire', 'pdl', '#2ec2d6', 'compass'],
    ['Centre-Val de Loire', 'cvl', '#7fd35a', 'crown'],
    ['Grand Est', 'ge', '#e0607e', 'city'],
    ['Bourgogne-Franche-Comté', 'bfc', '#c46bff', 'heart'],
    ['Auvergne-Rhône-Alpes', 'ara', '#5fd0ff', 'mountain'],
    ["Provence-Alpes-Côte d'Azur", 'paca', '#ffb547', 'sparkle'],
    ['Corse', 'cor', '#ff7a59', 'mountain'],
    ['Occitanie', 'occ', '#ff5a6a', 'star'],
    ['Nouvelle-Aquitaine', 'na', '#58e0b0', 'wave'],
    ['Outre-mer', 'om', '#2fe0c8', 'palm']
  ];
  FT.ALBUMS = ALB.map(function (a, k) { return { k: k, name: a[0], id: a[1], color: a[2], icon: a[3], regs: [], sets: [] }; });
  const albByReg = {};
  FT.REGS.forEach(function (name, ri) {
    let a = FT.ALBUMS.filter(function (x) { return x.name === name; })[0];
    if (!a) a = FT.ALBUMS[FT.ALBUMS.length - 1];   // DROM + collectivités d'outre-mer
    a.regs.push(ri); albByReg[ri] = a.id;
  });
  FT.albumOfReg = function (ri) { return albByReg[ri]; };
  FT.album = function (id) { return FT.ALBUMS.filter(function (a) { return a.id === id; })[0]; };

  // une série par département (ou territoire d'outre-mer)
  FT.SETS = {};
  const depCards = FT.DEPS.map(function () { return []; });
  for (let i = 0; i < N; i++) if (RAR[i] !== 7) depCards[DEP[i]].push(i);
  FT.DEPS.forEach(function (d) {
    const s = { id: 'd:' + d.code, kind: 'dep', name: d.name, code: d.code, dep: d, cards: depCards[d.i], album: albByReg[d.reg] };
    FT.SETS[s.id] = s;
    FT.album(s.album).sets.push(s.id);
  });
  FT.ALBUMS.forEach(function (a) {
    a.sets.sort(function (x, y) { return FT.SETS[x].code < FT.SETS[y].code ? -1 : 1; });
    a.count = a.sets.reduce(function (t, s) { return t + FT.SETS[s].cards.length; }, 0);
  });
  FT.set = function (id) { return FT.SETS[id]; };

  /* ---------- collections spéciales ---------- */
  const PREFS = { '01': 'Bourg-en-Bresse', '02': 'Laon', '03': 'Moulins', '04': 'Digne-les-Bains', '05': 'Gap', '06': 'Nice', '07': 'Privas', '08': 'Charleville-Mézières', '09': 'Foix', '10': 'Troyes', '11': 'Carcassonne', '12': 'Rodez', '13': 'Marseille', '14': 'Caen', '15': 'Aurillac', '16': 'Angoulême', '17': 'La Rochelle', '18': 'Bourges', '19': 'Tulle', '21': 'Dijon', '22': 'Saint-Brieuc', '23': 'Guéret', '24': 'Périgueux', '25': 'Besançon', '26': 'Valence', '27': 'Évreux', '28': 'Chartres', '29': 'Quimper', '2A': 'Ajaccio', '2B': 'Bastia', '30': 'Nîmes', '31': 'Toulouse', '32': 'Auch', '33': 'Bordeaux', '34': 'Montpellier', '35': 'Rennes', '36': 'Châteauroux', '37': 'Tours', '38': 'Grenoble', '39': 'Lons-le-Saunier', '40': 'Mont-de-Marsan', '41': 'Blois', '42': 'Saint-Étienne', '43': 'Le Puy-en-Velay', '44': 'Nantes', '45': 'Orléans', '46': 'Cahors', '47': 'Agen', '48': 'Mende', '49': 'Angers', '50': 'Saint-Lô', '51': 'Châlons-en-Champagne', '52': 'Chaumont', '53': 'Laval', '54': 'Nancy', '55': 'Bar-le-Duc', '56': 'Vannes', '57': 'Metz', '58': 'Nevers', '59': 'Lille', '60': 'Beauvais', '61': 'Alençon', '62': 'Arras', '63': 'Clermont-Ferrand', '64': 'Pau', '65': 'Tarbes', '66': 'Perpignan', '67': 'Strasbourg', '68': 'Colmar', '69': 'Lyon', '70': 'Vesoul', '71': 'Mâcon', '72': 'Le Mans', '73': 'Chambéry', '74': 'Annecy', '75': 'Paris', '76': 'Rouen', '77': 'Melun', '78': 'Versailles', '79': 'Niort', '80': 'Amiens', '81': 'Albi', '82': 'Montauban', '83': 'Toulon', '84': 'Avignon', '85': 'La Roche-sur-Yon', '86': 'Poitiers', '87': 'Limoges', '88': 'Épinal', '89': 'Auxerre', '90': 'Belfort', '91': 'Évry-Courcouronnes', '92': 'Nanterre', '93': 'Bobigny', '94': 'Créteil', '95': 'Cergy', '971': 'Basse-Terre', '972': 'Fort-de-France', '973': 'Cayenne', '974': 'Saint-Denis', '976': 'Mamoudzou' };
  const CAPREG = ['Paris', 'Lille', 'Rouen', 'Rennes', 'Nantes', 'Orléans', 'Strasbourg', 'Dijon', 'Lyon', 'Marseille', 'Ajaccio', 'Toulouse', 'Bordeaux', 'Basse-Terre', 'Fort-de-France', 'Cayenne', 'Saint-Denis', 'Mamoudzou'];
  function findIn(depCode, name) {
    const d = depIx[depCode];
    for (let i = 0; i < N; i++) if (DEP[i] === d && NAME[i] === name) return i;
    return null;
  }
  const prefIx = {};
  Object.keys(PREFS).forEach(function (dc) { const i = findIn(dc, PREFS[dc]); if (i != null) prefIx[dc] = i; });
  FT.isPref = function (i) { return prefIx[FT.DEPS[DEP[i]].code] === i; };
  const capregIx = CAPREG.map(function (n) {
    for (const dc in PREFS) if (PREFS[dc] === n && prefIx[dc] != null) return prefIx[dc];
    return null;
  }).filter(function (x) { return x != null; });
  FT.isCapReg = function (i) { return capregIx.indexOf(i) >= 0; };

  const ranked = [];
  for (let i = 0; i < N; i++) if (RAR[i] !== 7) ranked.push(i);
  function topBy(fn, n, filter) {
    return ranked.filter(function (i) { return (!filter || filter(i)) && fn(i) != null; })
      .sort(function (a, b) { return fn(b) - fn(a); }).slice(0, n);
  }
  const metro = function (i) { return !FT.DEPS[DEP[i]].om; };
  const letters = function (i) { return NAME[i].replace(/[^A-Za-zÀ-ÿœŒæÆ]/g, '').length; };
  FT.letters = letters;
  const ext = [];
  function pushU(a, v) { if (v != null && a.indexOf(v) < 0) a.push(v); }
  pushU(ext, topBy(function (i) { return LAT[i]; }, 1, metro)[0]);
  pushU(ext, topBy(function (i) { return -LAT[i]; }, 1, metro)[0]);
  pushU(ext, topBy(function (i) { return LON[i]; }, 1, metro)[0]);
  pushU(ext, topBy(function (i) { return -LON[i]; }, 1, metro)[0]);
  pushU(ext, topBy(function (i) { return LAT[i]; }, 1)[0]);
  pushU(ext, topBy(function (i) { return -LAT[i]; }, 1)[0]);
  pushU(ext, topBy(function (i) { return LON[i]; }, 1)[0]);
  pushU(ext, topBy(function (i) { return -LON[i]; }, 1)[0]);
  const memo = [];
  for (let i = 0; i < N; i++) if (RAR[i] === 7) memo.push(i);
  const colombe = ranked.filter(function (i) { return NAME[i] === 'Sainte-Colombe'; });
  const shortN = ranked.filter(function (i) { return NAME[i].length <= 2; }).sort(function (a, b) { return NAME[a] < NAME[b] ? -1 : 1; });

  FT.SPECIALS = [
    { id: 's:metro', name: 'Les Grandes Métropoles', icon: 'crown', desc: 'Les onze communes de plus de 200 000 habitants, Paris en tête.', cards: ranked.slice(0, 11) },
    { id: 's:capreg', name: 'Capitales régionales', icon: 'flag', desc: 'Les chefs-lieux des 18 régions françaises.', cards: capregIx },
    { id: 's:pref', name: 'Les Préfectures', icon: 'star', desc: 'Les 101 chefs-lieux de département, de Bourg-en-Bresse à Mamoudzou.', cards: Object.keys(prefIx).map(function (k) { return prefIx[k]; }) },
    { id: 's:som', name: 'Les Sommets', icon: 'mountain', desc: 'Les 12 communes au point culminant le plus haut.', cards: topBy(function (i) { return AMAX[i] === NOALT ? null : AMAX[i]; }, 12) },
    { id: 's:toits', name: 'Les Toits de France', icon: 'rise', desc: 'Les 12 communes perchées : même leur point le plus bas est très haut.', cards: topBy(function (i) { return AMIN[i] === NOALT ? null : AMIN[i]; }, 12) },
    { id: 's:geant', name: 'Les Géantes', icon: 'area', desc: 'Les 12 communes les plus vastes de France.', cards: topBy(function (i) { return SURF[i] < 0 ? null : SURF[i]; }, 12) },
    { id: 's:mouch', name: 'Mouchoirs de poche', icon: 'area', desc: 'Les 12 communes les plus petites par la superficie.', cards: topBy(function (i) { return SURF[i] <= 0 ? null : -SURF[i]; }, 12) },
    { id: 's:fourmi', name: 'Les Fourmilières', icon: 'density', desc: 'Les 12 communes les plus densément peuplées.', cards: topBy(function (i) { return SURF[i] <= 0 ? null : POP[i] / SURF[i]; }, 12) },
    { id: 's:desert', name: 'Les Grands Espaces', icon: 'calm', desc: 'Les 12 communes habitées les moins denses.', cards: topBy(function (i) { return SURF[i] <= 0 ? null : -POP[i] / SURF[i]; }, 12) },
    { id: 's:long', name: 'Noms à rallonge', icon: 'text', desc: 'Les 12 noms de commune les plus longs.', cards: topBy(letters, 12) },
    { id: 's:court', name: 'Noms éclair', icon: 'bolt', desc: 'Les communes au nom d’une ou deux lettres.', cards: shortN },
    { id: 's:card', name: 'Les Bouts de France', icon: 'compass', desc: 'Les communes les plus au nord, au sud, à l’est et à l’ouest, en métropole et outre-mer.', cards: ext },
    { id: 's:colombe', name: 'Les Sainte-Colombe', icon: 'heart', desc: 'Toutes les communes qui s’appellent Sainte-Colombe.', cards: colombe },
    { id: 's:memo', name: 'Mémoire de Verdun', icon: 'flag', desc: 'Les six villages détruits pendant la bataille de Verdun en 1916 et jamais reconstruits. Ils n’ont plus d’habitants mais restent des communes, « mortes pour la France ».', cards: memo, souvenir: true }
  ];
  FT.SPECIALS.forEach(function (s) { s.kind = 'special'; s.album = 'spec'; FT.SETS[s.id] = s; });
  FT.MEMO = memo;
  const specOf = {};
  FT.SPECIALS.forEach(function (s) { s.cards.forEach(function (i) { (specOf[i] = specOf[i] || []).push(s.id); }); });
  FT.specialsOf = function (i) { return specOf[i] || []; };

  /* ---------- tirage : rareté puis commune, pondérée par la population ---------- */
  // dans une même rareté, plus une commune est peuplée, plus elle est rare (petit bonus pour départager les ex æquo)
  const W = FT.W = new Float64Array(N);
  for (let i = 0; i < N; i++) W[i] = RAR[i] === 7 ? 0 : Math.pow(POP[i] + 20, -0.35) * (1 + 0.002 * i / N);
  const pools = {};
  function buildPool(key, filter) {
    const by = [];
    for (let r = 0; r < 7; r++) by.push({ ids: [], cum: [], tot: 0 });
    for (let i = 0; i < N; i++) {
      if (RAR[i] === 7 || (filter && !filter(i))) continue;
      const p = by[RAR[i]];
      p.tot += W[i]; p.ids.push(i); p.cum.push(p.tot);
    }
    pools[key] = by;
    return by;
  }
  FT.THEMES = {
    all: { name: 'Toute la France', filter: null },
    mont: { name: 'Montagne', filter: function (i) { return AMAX[i] !== NOALT && AMAX[i] >= 1200; } },
    mer: { name: 'Littoral', filter: function (i) { return AMIN[i] !== NOALT && AMIN[i] <= 1 && !FT.DEPS[DEP[i]].om; } },
    om: { name: 'Outre-mer', filter: function (i) { return FT.DEPS[DEP[i]].om; } },
    big: { name: 'Grandes villes', filter: function (i) { return POP[i] >= 2000; } }
  };
  FT.ALBUMS.forEach(function (a) {
    FT.THEMES['a:' + a.id] = { name: a.name, filter: function (i) { return albByReg[FT.DEPS[DEP[i]].reg] === a.id; } };
  });
  FT.pool = function (theme) {
    theme = FT.THEMES[theme] ? theme : 'all';
    return pools[theme] || buildPool(theme, FT.THEMES[theme].filter);
  };
  function pickW(p, r) {
    const x = (r || Math.random)() * p.tot;
    let lo = 0, hi = p.cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (p.cum[m] < x) lo = m + 1; else hi = m; }
    return p.ids[lo];
  }
  // une carte de rareté r dans le thème (redescend d'une rareté si le thème n'en a pas)
  FT.pickCard = function (theme, r, rnd) {
    const P = FT.pool(theme);
    for (let k = r; k >= 0; k--) if (P[k].ids.length) return pickW(P[k], rnd);
    for (let k = r + 1; k < 7; k++) if (P[k].ids.length) return pickW(P[k], rnd);
    return 0;
  };
  FT.poolHas = function (theme, r) { return FT.pool(theme)[r].ids.length > 0; };
  // chance qu'une carte tirée dans une Pochette Découverte soit celle-ci (« 1 sur X »)
  FT.oddsOf = function (i) {
    if (RAR[i] === 7) return 0;
    const P = FT.pool('all')[RAR[i]];
    return FT.RARITIES[RAR[i]].chance / 100 * W[i] / P.tot;
  };

  /* ---------- épreuves de duel (valeurs réelles, notées de 0 à 100 par rang) ---------- */
  FT.CRIT = [
    { id: 'pop', name: 'Population', verb: 'le plus d’habitants', icon: 'people', val: function (i) { return POP[i]; }, fmt: function (v) { return FT.fmt(v) + ' hab.'; } },
    { id: 'calm', name: 'Tranquillité', verb: 'le moins d’habitants', icon: 'calm', low: true, val: function (i) { return POP[i]; }, fmt: function (v) { return FT.fmt(v) + ' hab.'; } },
    { id: 'surf', name: 'Superficie', verb: 'la plus vaste', icon: 'area', val: function (i) { return SURF[i] < 0 ? 0 : SURF[i] / 100; }, fmt: function (v) { return FT.fmt1(v, v < 10 ? 2 : 1) + ' km²'; } },
    { id: 'alt', name: 'Altitude', verb: 'le point le plus haut', icon: 'mountain', val: function (i) { return AMAX[i] !== NOALT ? AMAX[i] : AMOY[i] !== NOALT ? AMOY[i] : 0; }, fmt: function (v) { return FT.fmt(v) + ' m'; } },
    { id: 'dens', name: 'Densité', verb: 'la plus dense', icon: 'density', val: function (i) { return SURF[i] > 0 ? POP[i] / (SURF[i] / 100) : 0; }, fmt: function (v) { return FT.fmt1(v, v < 10 ? 1 : 0) + ' hab./km²'; } },
    { id: 'north', name: 'Cap au Nord', verb: 'la plus au nord', icon: 'north', val: function (i) { return LAT[i] / 1000; }, fmt: function (v) { return FT.fmt1(Math.abs(v), 2) + '° ' + (v >= 0 ? 'N' : 'S'); } },
    { id: 'south', name: 'Plein Sud', verb: 'la plus au sud', icon: 'south', low: true, val: function (i) { return LAT[i] / 1000; }, fmt: function (v) { return FT.fmt1(Math.abs(v), 2) + '° ' + (v >= 0 ? 'N' : 'S'); } },
    { id: 'name', name: 'Nom à rallonge', verb: 'le nom le plus long', icon: 'text', val: function (i) { return letters(i); }, fmt: function (v) { return v + ' lettres'; } }
  ];
  FT.crit = function (id) { return FT.CRIT.filter(function (c) { return c.id === id; })[0]; };
  const scoreCache = {};
  // note de 0 à 100 selon le rang de la commune parmi toutes les autres (ex æquo = même note)
  FT.critScores = function (cid) {
    if (scoreCache[cid]) return scoreCache[cid];
    const C = FT.crit(cid), vals = new Float64Array(N), order = new Int32Array(N);
    for (let i = 0; i < N; i++) { vals[i] = C.val(i); order[i] = i; }
    const arr = Array.prototype.slice.call(order).sort(function (a, b) { return C.low ? vals[b] - vals[a] : vals[a] - vals[b]; });
    const sc = new Float32Array(N);
    let k = 0;
    while (k < N) {
      let j = k;
      while (j + 1 < N && vals[arr[j + 1]] === vals[arr[k]]) j++;
      const s = ((k + j) / 2) / (N - 1) * 100;
      for (let t = k; t <= j; t++) sc[arr[t]] = s;
      k = j + 1;
    }
    scoreCache[cid] = sc;
    return sc;
  };
  FT.critScore = function (cid, i) { return FT.critScores(cid)[i]; };
  FT.levelBonus = function (lv) { return 3 * (Math.max(1, lv) - 1); };
  // puissance d'une carte pour une épreuve : note de rang + bonus de rareté, de niveau et de finition
  FT.power = function (cid, i, lv, fin) {
    return Math.round((FT.critScore(cid, i) + FT.rar(RAR[i]).duel + FT.levelBonus(lv || 1) + FT.FINS[fin || 0].bonus) * 10) / 10;
  };
  // force générale (pour les adversaires et la lignée automatique) : moyenne des 3 meilleures épreuves
  FT.strength = function (i, lv, fin) {
    const s = FT.CRIT.map(function (c) { return FT.power(c.id, i, lv, fin); }).sort(function (a, b) { return b - a; });
    return (s[0] + s[1] + s[2]) / 3;
  };

  /* ---------- carte de France : projection ---------- */
  let la0 = 90, la1 = -90, lo0 = 180, lo1 = -180;
  for (let i = 0; i < N; i++) {
    if (FT.DEPS[DEP[i]].om) continue;
    const la = LAT[i] / 1000, lo = LON[i] / 1000;
    if (la < la0) la0 = la; if (la > la1) la1 = la; if (lo < lo0) lo0 = lo; if (lo > lo1) lo1 = lo;
  }
  const KX = Math.cos((la0 + la1) / 2 * Math.PI / 180);
  const spanX = (lo1 - lo0) * KX, spanY = la1 - la0, span = Math.max(spanX, spanY) * 1.06;
  const offX = (span - spanX) / 2, offY = (span - spanY) / 2;
  // coordonnées 0..1 dans un carré qui contient la France métropolitaine
  FT.proj = function (lat, lon) { return [((lon - lo0) * KX + offX) / span, ((la1 - lat) + offY) / span]; };
  // positions projetées calculées une fois pour toutes (la carte redessine 35 000 points à chaque geste)
  let PX = null, PY = null, OM = null;
  function projAll() {
    PX = new Float32Array(N); PY = new Float32Array(N); OM = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const p = FT.proj(LAT[i] / 1000, LON[i] / 1000); PX[i] = p[0]; PY[i] = p[1]; OM[i] = FT.DEPS[DEP[i]].om ? 1 : 0; }
    FT.PX = PX; FT.PY = PY; FT.OMI = OM;
  }
  FT.projAll = function () { if (!PX) projAll(); };
  // inverse de la projection (pour le GuessR : un point touché sur la carte → latitude, longitude)
  FT.PROJ_KM = span * 111.195;   // une unité de la carte projetée, en kilomètres
  FT.unproj = function (x, y) { return [la1 + offY - y * span, (x * span - offX) / KX + lo0]; };
  FT.distKm = function (la1_, lo1_, la2, lo2) {
    const r = Math.PI / 180, a = Math.sin((la2 - la1_) * r / 2), b = Math.sin((lo2 - lo1_) * r / 2);
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a * a + Math.cos(la1_ * r) * Math.cos(la2 * r) * b * b)));
  };
  FT.projI = function (i) { if (!PX) projAll(); return [PX[i], PY[i]]; };

  FT.TOTAL = N;
})(window.FT);
