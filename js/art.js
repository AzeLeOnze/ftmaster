/* FTMaster — le dessin des cartes : paysage magique fabriqué à partir des vraies données de la commune
 * (altitude → montagnes, littoral → mer, type d'habitat → gratte-ciel, bourg ou ferme isolée, population → fenêtres allumées),
 * mini-carte de France en points lumineux, cadres de rareté et finitions. */
(function (FT) {
  'use strict';
  const A = FT.Art = {};
  let uid = 0;

  /* ---------- couleurs ---------- */
  function hex(h) { h = h.replace('#', ''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { const x = hex(a), y = hex(b); return '#' + [0, 1, 2].map(function (k) { return ('0' + Math.round(x[k] + (y[k] - x[k]) * t).toString(16)).slice(-2); }).join(''); }
  A.mix = mix;
  // ciels : haut, milieu, lueur d'horizon, teinte des reliefs
  const SKIES = [
    ['#120d3a', '#4b2a8a', '#ff8fb1', '#2a1f5e'],   // crépuscule mauve
    ['#071430', '#173f7d', '#7fd6ff', '#122a55'],   // nuit bleue
    ['#1c0b3c', '#9b3577', '#ffb36b', '#3b1a4f'],   // couchant
    ['#041a26', '#0d5560', '#7dffd8', '#0c3340'],   // aurore boréale
    ['#101a40', '#3d3f94', '#cdb8ff', '#232a63'],   // lavande
    ['#160c2a', '#6e2a58', '#ffd27a', '#341a40'],   // heure dorée
    ['#06122a', '#1b5c8e', '#ffe9a8', '#123050']    // aube
  ];
  const SEPIA = ['#2a2118', '#6b5640', '#e7cf9f', '#463726'];

  function f1(n) { return Math.round(n * 10) / 10; }

  /* ---------- formes ---------- */
  function ridge(R, y0, amp, n, jag, w) {
    // une ligne de crêtes de gauche à droite, fermée vers le bas
    w = w || 100;
    let d = 'M-2 ' + f1(y0 + amp * 0.3);
    const step = (w + 4) / n;
    for (let k = 0; k <= n; k++) {
      const x = -2 + k * step;
      const y = y0 - amp * (jag ? (k % 2 ? 0.35 + R() * 0.65 : R() * 0.35) : (0.35 + 0.65 * Math.sin(k / n * Math.PI * (1 + R())) * R()));
      if (jag) d += ' L' + f1(x) + ' ' + f1(y);
      else d += ' Q' + f1(x - step / 2) + ' ' + f1(y - amp * 0.25 * R()) + ' ' + f1(x) + ' ' + f1(y);
    }
    return d + ' L102 70 L-2 70Z';
  }
  function peaks(R, y0, amp, n) {
    // massif alpin : pics pointus avec neige
    const pts = [];
    let x = -6;
    while (x < 106) {
      const w = 10 + R() * 16, h = amp * (0.55 + R() * 0.45);
      pts.push([x, x + w / 2 + (R() - 0.5) * 4, x + w, h]);
      x += w * (0.55 + R() * 0.3);
    }
    let body = '', snow = '';
    pts.forEach(function (p) {
      const tx = p[1], ty = y0 - p[3];
      body += 'M' + f1(p[0]) + ' ' + y0 + ' L' + f1(tx) + ' ' + f1(ty) + ' L' + f1(p[2]) + ' ' + y0 + 'Z ';
      const sh = p[3] * 0.28;
      snow += 'M' + f1(tx - (tx - p[0]) * sh / p[3]) + ' ' + f1(ty + sh) + ' L' + f1(tx) + ' ' + f1(ty) + ' L' + f1(tx + (p[2] - tx) * sh / p[3]) + ' ' + f1(ty + sh)
        + ' L' + f1(tx + 1.2) + ' ' + f1(ty + sh * 0.7) + ' L' + f1(tx - 0.4) + ' ' + f1(ty + sh * 1.05) + ' L' + f1(tx - 1.6) + ' ' + f1(ty + sh * 0.75) + 'Z ';
    });
    return { body: body + 'M-6 ' + y0 + ' L106 ' + y0 + ' L106 70 L-6 70Z', snow: snow };
  }
  function star4(x, y, r) {
    return 'M' + f1(x) + ' ' + f1(y - r) + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x + r) + ' ' + f1(y) + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x) + ' ' + f1(y + r)
      + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x - r) + ' ' + f1(y) + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x) + ' ' + f1(y - r) + 'Z';
  }
  function house(x, base, w, h, roof) {
    return 'M' + f1(x) + ' ' + base + ' V' + f1(base - h) + ' L' + f1(x + w / 2) + ' ' + f1(base - h - roof) + ' L' + f1(x + w) + ' ' + f1(base - h) + ' V' + base + 'Z ';
  }
  function steeple(x, base, h) {
    const w = 3.2;
    return 'M' + f1(x) + ' ' + base + ' V' + f1(base - h) + ' L' + f1(x + w / 2) + ' ' + f1(base - h - h * 0.75) + ' L' + f1(x + w) + ' ' + f1(base - h) + ' V' + base + 'Z '
      + 'M' + f1(x - 3) + ' ' + base + ' V' + f1(base - h * 0.45) + ' L' + f1(x) + ' ' + f1(base - h * 0.62) + ' V' + base + 'Z ';
  }
  function tree(x, base, h, R) {
    if (R() < 0.5) return 'M' + f1(x) + ' ' + f1(base - h) + ' L' + f1(x + h * 0.32) + ' ' + base + ' L' + f1(x - h * 0.32) + ' ' + base + 'Z ';
    const r = h * 0.38;
    return 'M' + f1(x - 0.3) + ' ' + base + ' V' + f1(base - h * 0.4) + ' H' + f1(x + 0.3) + ' V' + base + 'Z M' + f1(x - r) + ' ' + f1(base - h + r) + ' a' + f1(r) + ' ' + f1(r) + ' 0 1 1 ' + f1(2 * r) + ' 0 a' + f1(r) + ' ' + f1(r * 0.9) + ' 0 1 1 ' + f1(-2 * r) + ' 0Z ';
  }
  function palm(x, base, h, lean) {
    const tx = x + lean, ty = base - h;
    let d = 'M' + f1(x - 0.5) + ' ' + base + ' Q' + f1(x + lean * 0.4) + ' ' + f1(base - h * 0.5) + ' ' + f1(tx) + ' ' + f1(ty) + ' L' + f1(tx + 0.8) + ' ' + f1(ty + 0.4) + ' Q' + f1(x + lean * 0.4 + 0.9) + ' ' + f1(base - h * 0.5) + ' ' + f1(x + 0.6) + ' ' + base + 'Z ';
    [[-6, 2.5], [-4, -1.5], [5, -1], [6.5, 3], [0.5, -3.5]].forEach(function (l) {
      d += 'M' + f1(tx) + ' ' + f1(ty) + ' Q' + f1(tx + l[0] * 0.5) + ' ' + f1(ty + l[1] - 2.5) + ' ' + f1(tx + l[0]) + ' ' + f1(ty + l[1] + 1) + ' Q' + f1(tx + l[0] * 0.5) + ' ' + f1(ty + l[1] - 1) + ' ' + f1(tx) + ' ' + f1(ty + 0.6) + 'Z ';
    });
    return d;
  }
  function eiffel(cx, base, h) {
    const w = h * 0.36;
    return 'M' + f1(cx - w / 2) + ' ' + base + ' Q' + f1(cx - w * 0.2) + ' ' + f1(base - h * 0.32) + ' ' + f1(cx - w * 0.07) + ' ' + f1(base - h * 0.72)
      + ' L' + f1(cx - 0.5) + ' ' + f1(base - h) + ' L' + f1(cx + 0.5) + ' ' + f1(base - h) + ' L' + f1(cx + w * 0.07) + ' ' + f1(base - h * 0.72)
      + ' Q' + f1(cx + w * 0.2) + ' ' + f1(base - h * 0.32) + ' ' + f1(cx + w / 2) + ' ' + base
      + ' L' + f1(cx + w * 0.24) + ' ' + base + ' Q' + f1(cx) + ' ' + f1(base - h * 0.2) + ' ' + f1(cx - w * 0.24) + ' ' + base + 'Z'
      + ' M' + f1(cx - w * 0.3) + ' ' + f1(base - h * 0.24) + ' h' + f1(w * 0.6) + ' v1.1 h' + f1(-w * 0.6) + 'Z'
      + ' M' + f1(cx - w * 0.14) + ' ' + f1(base - h * 0.52) + ' h' + f1(w * 0.28) + ' v0.9 h' + f1(-w * 0.28) + 'Z';
  }
  function abbey(cx, base, h) {
    // le Mont-Saint-Michel : rocher, remparts, abbaye et flèche
    return 'M' + f1(cx - 16) + ' ' + base + ' Q' + f1(cx - 9) + ' ' + f1(base - h * 0.35) + ' ' + f1(cx - 5) + ' ' + f1(base - h * 0.55)
      + ' L' + f1(cx - 4) + ' ' + f1(base - h * 0.72) + ' L' + f1(cx - 1) + ' ' + f1(base - h * 0.75) + ' L' + f1(cx - 0.4) + ' ' + f1(base - h) + ' L' + f1(cx + 0.4) + ' ' + f1(base - h)
      + ' L' + f1(cx + 1) + ' ' + f1(base - h * 0.75) + ' L' + f1(cx + 4.5) + ' ' + f1(base - h * 0.7) + ' L' + f1(cx + 5.5) + ' ' + f1(base - h * 0.52)
      + ' Q' + f1(cx + 10) + ' ' + f1(base - h * 0.32) + ' ' + f1(cx + 17) + ' ' + base + 'Z';
  }

  /* ---------- la scène ---------- */
  const LANDMARK = { '75056': 'eiffel', '50353': 'mont' };
  A.scene = function (id, opt) {
    opt = opt || {};
    const c = FT.card(id);
    const R = FT.rng('scene:' + c.id);
    const u = 'sc' + (++uid);
    const sou = c.r === 7;
    const sky = sou ? SEPIA : SKIES[Math.floor(R() * SKIES.length)];
    const rc = FT.rar(c.r).color;
    const amax = c.amax != null ? c.amax : c.amoy != null ? c.amoy * 1.25 : c.om ? 300 + R() * 600 : 80;
    const amin = c.amin != null ? c.amin : c.amoy != null ? c.amoy * 0.75 : c.om ? 0 : 40;
    const coast = c.om || amin <= 1;
    const g = c.grille;
    let s = '<svg class="scene" viewBox="0 0 100 64" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>'
      + '<linearGradient id="' + u + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset=".62" stop-color="' + sky[1] + '"/><stop offset="1" stop-color="' + sky[2] + '"/></linearGradient>'
      + '<radialGradient id="' + u + 'm" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="' + sky[2] + '" stop-opacity=".55"/><stop offset="1" stop-color="' + sky[2] + '" stop-opacity="0"/></radialGradient>'
      + '<linearGradient id="' + u + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + mix(sky[1], sky[2], 0.35) + '"/><stop offset="1" stop-color="' + mix(sky[0], '#000', 0.3) + '"/></linearGradient>'
      + '</defs><rect width="100" height="64" fill="url(#' + u + 's)"/>';
    // étoiles
    const nst = sou ? 0 : 10 + Math.floor(R() * 16);
    for (let k = 0; k < nst; k++) s += '<circle cx="' + f1(R() * 100) + '" cy="' + f1(R() * 30) + '" r="' + f1(0.18 + R() * 0.4) + '" fill="#fff" opacity="' + f1(0.3 + R() * 0.7) + '"/>';
    // aurore
    if (!sou && R() < 0.35) {
      const ay = 8 + R() * 10;
      s += '<path d="M-5 ' + f1(ay + 6) + ' C25 ' + f1(ay - 6) + ' 45 ' + f1(ay + 14) + ' 105 ' + f1(ay) + '" stroke="' + mix(sky[2], '#7dffd8', 0.5) + '" stroke-width="5" fill="none" opacity=".22" stroke-linecap="round"/>';
    }
    // lune / soleil
    const mx = 12 + R() * 76, my = 8 + R() * 12, mr = 3 + R() * 2.5;
    s += '<circle cx="' + f1(mx) + '" cy="' + f1(my) + '" r="' + f1(mr * 3.2) + '" fill="url(#' + u + 'm)"/><circle cx="' + f1(mx) + '" cy="' + f1(my) + '" r="' + f1(mr) + '" fill="' + mix('#ffffff', sky[2], 0.25) + '"/>';
    const tone = function (t) { return mix(sky[3], '#05060f', t); };
    const horizon = coast ? 47 : 50;
    // reliefs lointains
    if (amax >= 1800) {
      const pk = peaks(R, horizon - 2, Math.min(30, 14 + (amax - 1800) / 150), 6);
      s += '<path d="' + pk.body + '" fill="' + mix(sky[1], sky[3], 0.55) + '" opacity=".95"/><path d="' + pk.snow + '" fill="#f4f1ff" opacity=".85"/>';
    } else if (amax >= 700) {
      s += '<path d="' + ridge(R, horizon - 3, 8 + (amax - 700) / 90, 7, true) + '" fill="' + mix(sky[1], sky[3], 0.5) + '" opacity=".9"/>';
    }
    const relief = Math.max(0, amax - amin);
    s += '<path d="' + ridge(R, horizon, Math.min(9, 1.5 + relief / 60), 6, false) + '" fill="' + tone(0.25) + '"/>';
    // mer
    if (coast) {
      s += '<rect y="' + (horizon + 1) + '" width="100" height="' + (64 - horizon) + '" fill="url(#' + u + 'w)"/>';
      for (let k = 0; k < 7; k++) {
        const yy = horizon + 3 + k * 2.3, xx = R() * 80;
        s += '<path d="M' + f1(xx) + ' ' + f1(yy) + ' h' + f1(6 + R() * 14) + '" stroke="#fff" stroke-opacity="' + f1(0.12 + R() * 0.2) + '" stroke-width=".5" stroke-linecap="round"/>';
      }
      s += '<path d="M' + f1(mx - 2) + ' ' + (horizon + 3) + ' h4 M' + f1(mx - 1.4) + ' ' + (horizon + 6) + ' h2.8 M' + f1(mx - 0.8) + ' ' + (horizon + 9) + ' h1.6" stroke="' + sky[2] + '" stroke-opacity=".6" stroke-width=".8" stroke-linecap="round"/>';
    }
    // le village, la ville ou la métropole
    const base = coast ? horizon + 4 : 56;
    const land = tone(0.55), lit = '#ffe7a3';
    let bld = '', win = '';
    const nWin = Math.round(Math.min(60, Math.log10(Math.max(1, c.pop) + 1) * 9));
    const lm = LANDMARK[c.id];
    const zoneX = coast ? [34, 94] : [4, 92];   // la mer à gauche (la mini-carte occupe le coin bas droit)
    function windows(x, top, w, h, n) {
      for (let k = 0; k < n; k++) {
        const wx = x + 0.8 + R() * Math.max(0.2, w - 2), wy = top + 1 + R() * Math.max(0.2, h - 2.4);
        win += '<rect x="' + f1(wx) + '" y="' + f1(wy) + '" width=".7" height=".9" fill="' + lit + '" opacity="' + f1(0.55 + R() * 0.45) + '"/>';
      }
    }
    if (sou) {
      // Mémoire : forêt revenue sur le village, chapelle du souvenir, bleuets
      for (let k = 0; k < 26; k++) bld += tree(R() * 100, base + R() * 3, 5 + R() * 6, R);
      bld += steeple(46, base, 7);
      for (let k = 0; k < 14; k++) win += '<circle cx="' + f1(R() * 100) + '" cy="' + f1(base + 2 + R() * 5) + '" r=".55" fill="#6f8fff" opacity=".9"/>';
    } else if (lm === 'eiffel') {
      for (let k = 0; k < 18; k++) { const w = 3 + R() * 5, h = 4 + R() * 9, x = R() * 100; bld += 'M' + f1(x) + ' ' + base + ' V' + f1(base - h) + ' H' + f1(x + w) + ' V' + base + 'Z '; windows(x, base - h, w, h, 3); }
      bld += eiffel(58, base, 40);
    } else if (lm === 'mont') {
      bld += abbey(50, base + 1, 30);
    } else if (g <= 2) {
      const n = g === 1 ? 20 : 12, hmax = g === 1 ? 28 : 15;
      for (let k = 0; k < n; k++) {
        const w = 3 + R() * 5, h = 5 + Math.pow(R(), 1.6) * hmax, x = zoneX[0] + R() * (zoneX[1] - zoneX[0]);
        bld += 'M' + f1(x) + ' ' + base + ' V' + f1(base - h) + ' H' + f1(x + w) + ' V' + base + 'Z ';
        if (g === 1 && R() < 0.3) bld += 'M' + f1(x + w / 2 - 0.25) + ' ' + f1(base - h) + ' v-3 h0.5 v3Z ';
        windows(x, base - h, w, h, Math.ceil(nWin / n));
      }
    } else if (g <= 4) {
      for (let k = 0; k < 9; k++) {
        const w = 3.5 + R() * 3, h = 2.5 + R() * 3, x = zoneX[0] + R() * (zoneX[1] - zoneX[0]);
        bld += house(x, base, w, h, 1.6 + R());
        windows(x, base - h, w, h, 1);
      }
      for (let k = 0; k < (g === 3 ? 4 : 1); k++) { const w = 4 + R() * 3, h = 7 + R() * 6, x = zoneX[0] + R() * (zoneX[1] - zoneX[0]); bld += 'M' + f1(x) + ' ' + base + ' V' + f1(base - h) + ' H' + f1(x + w) + ' V' + base + 'Z '; windows(x, base - h, w, h, 4); }
      if (g === 4) bld += steeple(zoneX[0] + 20 + R() * 30, base, 7 + R() * 3);
      for (let k = 0; k < 5; k++) bld += tree(R() * 100, base + 0.5, 4 + R() * 3, R);
    } else if (g === 5) {
      const cx = zoneX[0] + 15 + R() * (zoneX[1] - zoneX[0] - 30);
      bld += steeple(cx, base, 6 + R() * 3);
      for (let k = 0; k < 7; k++) { const x = cx + (R() - 0.5) * 30, w = 3.5 + R() * 2.5, h = 2.5 + R() * 2; bld += house(x, base, w, h, 1.5 + R()); windows(x, base - h, w, h, 1); }
      for (let k = 0; k < 8; k++) bld += tree(R() * 100, base + 0.5, 3.5 + R() * 3, R);
    } else {
      const nh = g === 6 ? 3 : 1;
      for (let k = 0; k < nh; k++) { const x = zoneX[0] + R() * (zoneX[1] - zoneX[0]), w = 4 + R() * 2, h = 2.8 + R() * 1.5; bld += house(x, base, w, h, 1.8); windows(x, base - h, w, h, 1); }
      if (g === 7 && R() < 0.5) bld += steeple(zoneX[0] + R() * (zoneX[1] - zoneX[0]), base, 4.5);
      for (let k = 0; k < (g === 6 ? 12 : 22); k++) bld += tree(R() * 100, base + 0.5 + R() * 2, 3.5 + R() * 4, R);
    }
    if (c.om && !lm) {
      for (let k = 0; k < 3; k++) bld += palm(coast ? zoneX[0] - 6 + R() * 14 : R() * 100, base + 6, 12 + R() * 6, (R() - 0.5) * 8);
    }
    // sol
    s += '<path d="M-2 ' + (base + 0.5) + ' Q30 ' + (base - 1) + ' 60 ' + (base + 0.5) + ' T102 ' + base + ' V70 H-2Z" fill="' + land + '"/>';
    if (coast) {
      const sx = zoneX[0] - 4;
      s += '<path d="M' + sx + ' ' + (base - 0.2) + ' C' + (sx - 6) + ' ' + (base + 3) + ' ' + (sx - 14) + ' ' + (base + 6) + ' ' + (sx - 20) + ' 70 H-2 V' + (base - 0.2) + 'Z" fill="url(#' + u + 'w)"/>'
        + '<path d="M' + sx + ' ' + (base - 0.2) + ' C' + (sx - 6) + ' ' + (base + 3) + ' ' + (sx - 14) + ' ' + (base + 6) + ' ' + (sx - 20) + ' 70" stroke="#fff" stroke-opacity=".35" stroke-width=".5" fill="none"/>';
      for (let k = 0; k < 6; k++) {
        const yy = base + 1.5 + k * 1.9, xx = R() * Math.max(2, sx - 12 - k * 2);
        s += '<path d="M' + f1(xx) + ' ' + f1(yy) + ' h' + f1(3 + R() * 7) + '" stroke="#fff" stroke-opacity="' + f1(0.15 + R() * 0.25) + '" stroke-width=".45" stroke-linecap="round"/>';
      }
    }
    s += '<path d="' + bld + '" fill="' + tone(0.72) + '"/>' + win;
    // touche magique : étincelles de la couleur de la rareté
    if (!sou) {
      const nsp = c.r >= 2 ? 3 + c.r : 2;
      for (let k = 0; k < nsp; k++) s += '<path class="spk" d="' + star4(R() * 100, 6 + R() * 40, 0.8 + R() * (0.6 + c.r * 0.25)) + '" fill="' + (c.r >= 2 ? rc : '#fff') + '" opacity="' + f1(0.5 + R() * 0.5) + '"/>';
    }
    return s + '</svg>';
  };

  /* ---------- mini-carte de France (points) ---------- */
  let mmURL = null;
  A.miniMapURL = function () {
    if (mmURL) return mmURL;
    const G = 46, cv = document.createElement('canvas'), px = 6;
    cv.width = cv.height = G * px;
    const x = cv.getContext('2d'), grid = new Uint8Array(G * G);
    for (let i = 0; i < FT.N; i++) {
      if (FT.isOM(i)) continue;
      const p = FT.projI(i), gx = Math.floor(p[0] * G), gy = Math.floor(p[1] * G);
      if (gx >= 0 && gy >= 0 && gx < G && gy < G) grid[gy * G + gx]++;
    }
    for (let k = 0; k < G * G; k++) {
      if (!grid[k]) continue;
      const gx = k % G, gy = Math.floor(k / G);
      x.fillStyle = 'rgba(255,255,255,' + Math.min(0.95, 0.5 + grid[k] / 30) + ')';
      x.beginPath(); x.arc(gx * px + px / 2, gy * px + px / 2, px * 0.34, 0, Math.PI * 2); x.fill();
    }
    mmURL = cv.toDataURL('image/png');
    return mmURL;
  };
  // outre-mer : la « constellation » des communes du territoire
  const omCache = {};
  function omDots(depIndex) {
    if (omCache[depIndex]) return omCache[depIndex];
    const ids = [];
    for (let i = 0; i < FT.N; i++) if (FT.DEPI[i] === depIndex) ids.push(i);
    let a = 1e9, b = -1e9, cc = 1e9, d = -1e9;
    ids.forEach(function (i) { const la = FT.LAT[i], lo = FT.LON[i]; if (la < a) a = la; if (la > b) b = la; if (lo < cc) cc = lo; if (lo > d) d = lo; });
    const kx = Math.cos(((a + b) / 2000) * Math.PI / 180);
    const sp = Math.max((d - cc) * kx, b - a, 1) * 1.15;
    const pos = {};
    ids.forEach(function (i) {
      pos[i] = [50 + (((FT.LON[i] - cc) * kx) - (d - cc) * kx / 2) / sp * 80, 50 - ((FT.LAT[i] - a) - (b - a) / 2) / sp * 80];
    });
    omCache[depIndex] = { ids: ids, pos: pos };
    return omCache[depIndex];
  }
  A.miniMap = function (id) {
    const c = FT.card(id);
    if (c.om) {
      const o = omDots(c.dep.i);
      let s = '<svg viewBox="0 0 100 100" aria-hidden="true">';
      o.ids.forEach(function (i) { const p = o.pos[i]; s += '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="' + (i === c.i ? 0 : 3.2) + '" fill="#fff" opacity=".55"/>'; });
      const p = o.pos[c.i];
      s += '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="11" fill="' + FT.rar(c.r).color + '" opacity=".35"/><circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="5" fill="#fff"/></svg>';
      return '<div class="mm om" title="' + FT.esc(c.depName) + '">' + s + '</div>';
    }
    const p = FT.projI(c.i);
    return '<div class="mm"><i style="left:' + f1(p[0] * 100) + '%;top:' + f1(p[1] * 100) + '%"></i></div>';
  };

  /* ---------- la carte ---------- */
  function gem(color) {
    return '<svg class="gem" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1 18 7 10 19 2 7z" fill="' + color + '"/><path d="M10 1 13 7 10 19 7 7z" fill="#fff" opacity=".35"/><path d="M2 7h16" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/></svg>';
  }
  A.gem = gem;
  function nameSize(name) {
    const L = name.length;
    return L <= 9 ? 8.6 : L <= 13 ? 7.6 : L <= 17 ? 6.6 : L <= 22 ? 5.7 : L <= 28 ? 5 : L <= 36 ? 4.3 : 3.8;
  }
  function shortNum(n) {
    if (n >= 1e6) return FT.fmt1(n / 1e6, 2) + ' M';
    return FT.fmt(n);
  }
  A.stat = function (c, k) {
    if (k === 'pop') return shortNum(c.pop);
    if (k === 'alt') return c.amax != null ? FT.fmt(c.amax) : c.amoy != null ? '≈' + FT.fmt(c.amoy) : '—';
    if (k === 'km2') return c.km2 == null ? '—' : FT.fmt1(c.km2, c.km2 < 10 ? 2 : c.km2 < 100 ? 1 : 0);
    if (k === 'dens') return c.km2 ? FT.fmt1(c.dens, c.dens < 10 ? 1 : 0) : '—';
    return '';
  };
  // opt : { lv, fin, big, back, cls, nofx }
  /* ---------- photos : l'image principale de la page Wikipédia de chaque commune ----------
   * js/images.js (chargé après le démarrage, hors claude.ai) donne une ligne par commune : le chemin de la vignette sur
   * upload.wikimedia.org. Sans image, hors ligne ou si elle ne charge pas, la carte garde son paysage dessiné. */
  let IMG = null;
  A.setImages = function (txt) { IMG = String(txt || '').split('\n'); };
  A.hasImages = function () { return !!IMG; };
  A.imageURL = function (i) {
    const p = IMG && IMG[i] || '';
    if (!p) return '';
    return p.indexOf('fr:') === 0 ? 'https://upload.wikimedia.org/wikipedia/fr/thumb/' + p.slice(3) : 'https://upload.wikimedia.org/wikipedia/commons/thumb/' + p;
  };
  // page de l'image (auteur et licence) pour les crédits
  A.imageCredit = function (i) {
    const p = IMG && IMG[i] || '';
    if (!p) return null;
    const fr = p.indexOf('fr:') === 0, parts = (fr ? p.slice(3) : p).split('/');
    const file = parts[2] || '';
    return { file: decodeURIComponent(file).replace(/_/g, ' '), page: fr ? 'https://fr.wikipedia.org/wiki/Fichier:' + file : 'https://commons.wikimedia.org/wiki/File:' + file, site: fr ? 'Wikipédia' : 'Wikimedia Commons' };
  };
  function photo(i) {
    const u = A.imageURL(i);
    return u ? '<img class="cPhoto" src="' + FT.esc(u) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '';
  }
  // une photo qui ne charge pas disparaît : le paysage dessiné dessous reste visible
  document.addEventListener('error', function (e) { const t = e.target; if (t && t.classList && t.classList.contains('cPhoto')) t.remove(); }, true);

  A.card = function (id, opt) {
    opt = opt || {};
    const c = FT.card(id), R = FT.rar(c.r);
    const fin = opt.fin || 0, lv = opt.lv || 1;
    let pips = '';
    for (let k = 1; k <= 5; k++) pips += '<i class="' + (k <= lv ? 'on' : '') + '"></i>';
    let tags = (c.id === '75056' ? '<span class="tag">Capitale de la France</span>' : FT.isCapReg(c.i) ? '<span class="tag">Capitale régionale</span>' : FT.isPref(c.i) ? '<span class="tag">Préfecture</span>' : '') + (c.om ? '<span class="tag om">Outre-mer</span>' : '') + (c.r === 7 ? '<span class="tag sou">Mort pour la France</span>' : '');
    if (tags) tags = '<div class="tags">' + tags + '</div>';
    return '<div class="card r' + c.r + ' f' + fin + (opt.cls ? ' ' + opt.cls : '') + '" data-id="' + c.id + '" style="--rc:' + R.color + '">'
      + '<div class="cIn">'
      + '<div class="cTop">' + gem(R.color) + '<b class="rn">' + R.name + '</b><span class="dep" title="' + FT.esc(c.depName) + '">' + c.depCode + '</span></div>'
      + '<div class="cArt">' + A.scene(c.i) + photo(c.i) + A.miniMap(c.i) + tags + '</div>'
      + '<div class="cName" style="--fs:' + nameSize(c.name) + 'cqw">' + FT.esc(c.name) + '</div>'
      + '<div class="cSub">' + FT.esc(c.depName) + (c.depName !== c.regName ? ' · ' + FT.esc(c.regName.replace("Collectivités d'outre-mer", 'Outre-mer')) : '') + '</div>'
      + '<div class="cStats">'
      + '<div>' + FT.icon('people') + '<b>' + A.stat(c, 'pop') + '</b><small>hab.</small></div>'
      + '<div>' + FT.icon('mountain') + '<b>' + A.stat(c, 'alt') + '</b><small>m</small></div>'
      + '<div>' + FT.icon('area') + '<b>' + A.stat(c, 'km2') + '</b><small>km²</small></div>'
      + '<div>' + FT.icon('density') + '<b>' + A.stat(c, 'dens') + '</b><small>/km²</small></div>'
      + '</div>'
      + '<div class="cFoot"><span class="no">N° ' + FT.fmt(c.n) + '</span><span class="pips" title="Niveau ' + lv + '">' + pips + '</span></div>'
      + '</div>' + (fin ? '<div class="cFx"></div>' : '') + (c.r >= 3 && !opt.nofx ? '<div class="cGlow"></div>' : '')
      + '</div>';
  };
  // dos de carte
  A.BACKS = [
    { id: 'nuit', name: 'Nuit étoilée', lv: 1 },
    { id: 'tricolore', name: 'Tricolore', lv: 6 },
    { id: 'aurore', name: 'Aurore boréale', lv: 12 },
    { id: 'carto', name: 'Cartographe', lv: 20 },
    { id: 'or', name: 'Feuille d’or', lv: 30 },
    { id: 'vitrail', name: 'Vitrail', lv: 45 },
    { id: 'hexa', name: 'Hexagone sacré', lv: 60 },
    { id: 'master', name: 'FTMaster', lv: 100 }
  ];
  A.back = function (style, cls) {
    return '<div class="card back b-' + (style || 'nuit') + (cls ? ' ' + cls : '') + '"><div class="bkIn"><div class="bkSeal">' + FT.logo(64) + '</div><div class="bkName">FTMaster</div></div></div>';
  };
  // carte manquante dans un album : un fantôme léger (sans paysage), nom et numéro visibles
  A.ghost = function (id) {
    const c = FT.card(id), R = FT.rar(c.r);
    return '<div class="card ghost r' + c.r + '" data-id="' + c.id + '" style="--rc:' + R.color + '"><div class="cIn">'
      + '<div class="gTop">' + gem(R.color) + '<span>' + R.name + '</span></div>'
      + '<div class="gQ">?</div>'
      + '<div class="gName" style="--fs:' + Math.min(7, nameSize(c.name)) + 'cqw">' + FT.esc(c.name) + '</div>'
      + '<div class="gNo">N° ' + FT.fmt(c.n) + '</div></div></div>';
  };
  // petite vignette (listes) : un médaillon avec le paysage
  A.thumb = function (id) {
    const c = FT.card(id);
    return '<span class="thumb r' + c.r + '" style="--rc:' + FT.rar(c.r).color + '">' + A.scene(c.i) + photo(c.i) + '</span>';
  };
})(window.FT);
