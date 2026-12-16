/* FTMaster — effets (particules, rayons, anneaux) et ouverture animée des pochettes. */
(function (FT) {
  'use strict';
  const $ = FT.$, A = FT.Art, G = FT.G, S = FT.Snd;
  const FX = FT.FX = {};

  function calm() { return (G.settings().calm) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function fast() { return !!G.settings().fast; }
  FX.calm = calm;
  function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(function (x) { return x + x; }).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  /* ---------- moteur de particules : un calque devant tout, un calque optionnel derrière les cartes ---------- */
  let cvF = null, cxF = null, cvB = null, cxB = null, W = 0, H = 0, dpr = 1, raf = 0, last = 0;
  let parts = [], rays = null;
  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    [cvF, cvB].forEach(function (c) { if (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } });
    if (cxF) cxF.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (cxB) cxB.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  FX.init = function () {
    cvF = $('#fxc'); cxF = cvF.getContext('2d');
    resize();
    addEventListener('resize', resize);
  };
  FX.attachBack = function (c) { cvB = c; cxB = c ? c.getContext('2d') : null; resize(); wake(); };
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    step(dt); draw();
    if (parts.length || rays) raf = requestAnimationFrame(loop);
    else { raf = 0; if (cxF) cxF.clearRect(0, 0, W, H); if (cxB) cxB.clearRect(0, 0, W, H); }
  }
  function step(dt) {
    parts.forEach(function (p) {
      p.life -= dt;
      p.vy += (p.g || 0) * dt;
      p.vx *= p.drag || 1; p.vy *= p.drag || 1;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot = (p.rot || 0) + (p.vr || 0) * dt;
    });
    parts = parts.filter(function (p) { return p.life > 0; });
    if (rays) { rays.a += (rays.target - rays.a) * Math.min(1, dt * 4); rays.rot += dt * 0.3; if (rays.target === 0 && rays.a < 0.01) rays = null; }
  }
  function draw() {
    if (cxF) cxF.clearRect(0, 0, W, H);
    if (cxB) cxB.clearRect(0, 0, W, H);
    const back = cxB || cxF;
    if (rays && back) {
      const c = back, R = Math.hypot(W, H);
      c.save(); c.translate(rays.x, rays.y); c.rotate(rays.rot);
      for (let i = 0; i < rays.n; i++) {
        c.rotate(Math.PI * 2 / rays.n);
        const g = c.createLinearGradient(0, 0, R * 0.6, 0);
        g.addColorStop(0, rgba(rays.c, 0.42 * rays.a)); g.addColorStop(1, rgba(rays.c, 0));
        c.fillStyle = g;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(R, -R * 0.06); c.lineTo(R, R * 0.06); c.closePath(); c.fill();
      }
      c.restore();
      const g2 = back.createRadialGradient(rays.x, rays.y, 0, rays.x, rays.y, 280);
      g2.addColorStop(0, rgba(rays.c, 0.45 * rays.a)); g2.addColorStop(1, rgba(rays.c, 0));
      back.fillStyle = g2; back.fillRect(0, 0, W, H);
    }
    parts.forEach(function (p) {
      const c = p.back && cxB ? cxB : cxF;
      if (!c) return;
      const a = Math.max(0, Math.min(1, p.life / p.max * 1.4));
      if (p.k === 'spark') {
        c.strokeStyle = rgba(p.c, a); c.lineWidth = p.w || 2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); c.stroke();
      } else if (p.k === 'dot') {
        const tw = p.tw ? 0.5 + 0.5 * Math.sin(p.life * 18 + p.x) : 1;
        c.fillStyle = rgba(p.c, a * tw); c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
      } else if (p.k === 'star') {
        const r = p.r * (0.6 + 0.4 * Math.sin(p.life * 10));
        c.fillStyle = rgba(p.c, a);
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
        c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(0, 0, r, 0); c.quadraticCurveTo(0, 0, 0, r); c.quadraticCurveTo(0, 0, -r, 0); c.quadraticCurveTo(0, 0, 0, -r); c.fill();
        c.restore();
      } else if (p.k === 'conf') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = rgba(p.c, a);
        c.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9 * Math.abs(Math.cos(p.rot * 1.7))); c.restore();
      } else if (p.k === 'ring') {
        const k = 1 - p.life / p.max;
        c.strokeStyle = rgba(p.c, (1 - k) * 0.8); c.lineWidth = p.w * (1 - k) + 0.5;
        c.beginPath();
        if (p.hex) { for (let s = 0; s <= 6; s++) { const an = Math.PI / 6 + s * Math.PI / 3, rr = p.r0 + k * p.r1; if (s) c.lineTo(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr); else c.moveTo(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr); } }
        else c.arc(p.x, p.y, p.r0 + k * p.r1, 0, Math.PI * 2);
        c.stroke();
      }
    });
  }
  const lim = function (n) { return calm() ? Math.ceil(n / 4) : n; };
  FX.sparks = function (x, y, hex, n, power, back) {
    const c = hexRgb(hex);
    for (let i = 0; i < lim(n); i++) {
      const a = Math.random() * Math.PI * 2, v = power * (0.35 + Math.random() * 0.8);
      parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 380, drag: 0.985, c: c, life: 0.5 + Math.random() * 0.6, max: 1, w: 1.5 + Math.random() * 2, back: back });
    }
    wake();
  };
  FX.stars = function (x, y, hexes, n, spread) {
    for (let i = 0; i < lim(n); i++) {
      const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * (spread || 260);
      parts.push({ k: 'star', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 60, drag: 0.975, vr: (Math.random() - 0.5) * 4, c: hexRgb(hexes[i % hexes.length]), r: 3 + Math.random() * 6, life: 1 + Math.random() * 1.2, max: 2 });
    }
    wake();
  };
  FX.glitter = function (x, y, n, spread, hexes) {
    for (let i = 0; i < lim(n); i++) {
      const c = hexRgb(hexes[i % hexes.length]);
      parts.push({ k: 'dot', tw: 1, x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread * 1.3, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 50, g: 10, c: c, r: 1 + Math.random() * 2.2, life: 0.8 + Math.random() * 1.2, max: 2 });
    }
    wake();
  };
  FX.confetti = function (x, y, n, cols) {
    cols = cols || ['#5b8cff', '#ffffff', '#ff4f6d', '#ffc845', '#b77dff', '#3ee39a'];
    for (let i = 0; i < lim(n); i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 380 + Math.random() * 520;
      parts.push({ k: 'conf', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, drag: 0.982, vr: (Math.random() - 0.5) * 14, c: hexRgb(cols[i % cols.length]), r: 4 + Math.random() * 4, life: 1.8 + Math.random() * 1.2, max: 3 });
    }
    wake();
  };
  FX.ring = function (x, y, hex, r0, r1, dur, w, hexa) {
    parts.push({ k: 'ring', x: x, y: y, c: hexRgb(hex), r0: r0, r1: r1, life: dur, max: dur, w: w || 6, hex: !!hexa });
    wake();
  };
  FX.rays = function (x, y, hex, n) { rays = { x: x, y: y, c: hexRgb(hex), n: n || 14, a: rays ? rays.a : 0, target: 1, rot: rays ? rays.rot : 0 }; wake(); };
  FX.raysOff = function () { if (rays) rays.target = 0; };
  FX.clear = function () { parts = []; rays = null; };
  // petite fête (victoires)
  FX.burstAt = function (x, y, level) {
    level = level || 1;
    FX.confetti(x, y, 40 * level);
    FX.stars(x, y, ['#ffffff', '#ffd36b', '#9fe8ff'], 14 * level, 320);
    FX.ring(x, y, '#ffffff', 10, 220, 0.8, 5, true);
  };
  function center(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  FX.center = center;
  function anim(el, kf, opt) {
    let a = null;
    try { a = el.animate(kf, opt); } catch (e) { return Promise.resolve(); }
    return Promise.race([a.finished.catch(function () {}), FT.wait((opt.duration || 300) + (opt.delay || 0) + 150)]);
  }
  FX.anim = anim;

  /* ---------- la pochette (dessin) ---------- */
  FX.packArt = function (type, cls) {
    const P = FT.PACKS[type];
    const sub = P.regional ? 'Région' : type === 'tricolore' ? 'Coffret' : 'Pochette';
    return '<div class="pack ' + (cls || '') + '" style="--pc:' + P.color + '" data-type="' + type + '">'
      + '<div class="pkFoil"></div><div class="pkTear"></div>'
      + '<div class="pkSeal">' + FT.logo(58) + '</div>'
      + '<div class="pkName"><small>' + sub + '</small>' + FT.esc(P.short) + '</div>'
      + '<div class="pkBrand">FTMaster</div></div>';
  };

  /* ---------- ouverture ---------- */
  let O = null;
  let Q = null;   // file d'attente pour « ×5 / ×10 » : les pochettes s'ouvrent l'une après l'autre
  FX.openPack = function (type, queued) {
    if (!queued) Q = null;
    const res = G.open(type);
    if (!res) { Q = null; return; }
    S.unlock();
    const ov = $('#ov');
    ov.hidden = false; ov.className = 'ov opening';
    const best = Math.max.apply(null, res.pulls.map(function (p) { return FT.card(p.id).r; }));
    O = { res: res, k: -1, flipped: [], best: best, type: res.type };
    FT.UI.presence('Ouvre une pochette ' + FT.PACKS[res.type].name, FT.fmt(G.distinct()) + ' communes');
    // ×5 / ×10 : pas de pochette à déchirer, les cartes arrivent directement, l'une après l'autre
    if (Q) {
      ov.innerHTML = '<canvas class="fxBack" id="fxBack"></canvas><div class="opStage" id="opStage"></div>'
        + '<button class="btn ghost sm opSkip" id="opSkip">Tout révéler</button><div class="opQ" id="opQ"></div>';
      FX.attachBack($('#fxBack'));
      $('#opSkip').onclick = revealAll;
      nextCard();
      return;
    }
    ov.innerHTML = '<canvas class="fxBack" id="fxBack"></canvas><div class="opStage" id="opStage">'
      + '<div class="opPackWrap" id="opPackWrap">' + (res.secret ? '<div class="opSecret">Pochette surprise ! C’était une ' + FT.esc(FT.PACKS[res.type].name) + '</div>' : '')
      + FX.packArt(res.type, 'big' + (best >= 3 ? ' tease r' + best : '')) + '<div class="opHint">Touche la pochette pour l’ouvrir</div></div>'
      + '</div><button class="btn ghost sm opSkip" id="opSkip">Tout révéler</button>'
      + (Q ? '<div class="opQ">Pochette <b>' + Q.k + '</b> / ' + Q.n + '</div>' : '');
    FX.attachBack($('#fxBack'));
    const pk = $('.pack', ov);
    pk.style.setProperty('--tc', FT.rar(best).color);
    if (res.secret) S.magic();
    anim(pk, [{ transform: 'translateY(40px) scale(.7) rotate(-6deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    let opened = false;
    pk.onclick = function () { if (!opened) { opened = true; tear(pk); } };
    $('#opSkip').onclick = function () { if (!opened) { opened = true; tear(pk, true); } else summary(); };
    if (fast()) setTimeout(function () { if (!opened) { opened = true; tear(pk); } }, 250);
  };
  function tear(pk, skip) {
    const c = center(pk), col = FT.rar(O.best).color;
    const hint = $('.opHint'); if (hint) hint.remove();
    S.charge();
    pk.classList.add('charging');
    if (O.best >= 3) FX.rays(c[0], c[1], col, 10 + O.best * 2);
    FX.ring(c[0], c[1], O.best >= 2 ? col : '#9fb4ff', 20, 140, 0.9, 4, true);
    setTimeout(function () {
      S.burst();
      FX.sparks(c[0], c[1], O.best >= 2 ? col : '#cfd8ff', 50 + O.best * 15, 700);
      FX.stars(c[0], c[1], ['#ffffff', O.best >= 2 ? col : '#9fb4ff'], 18 + O.best * 4, 360);
      FX.ring(c[0], c[1], '#ffffff', 10, Math.max(innerWidth, innerHeight) * 0.6, 0.7, 10, true);
      pk.classList.add('burst');
      setTimeout(function () {
        const w = $('#opPackWrap'); if (w) w.remove();
        if (skip) summary(); else nextCard();
      }, fast() ? 120 : 380);
    }, fast() ? 250 : 900);
  }
  function nextCard() {
    O.k++;
    const stg = $('#opStage');
    if (O.k >= O.res.pulls.length) { if (Q) queueNext(); else summary(); return; }
    const qc = $('#opQ'); if (qc && Q) qc.innerHTML = 'Pochette <b>' + Q.k + '</b> / ' + Q.n + ' · carte ' + (O.k + 1) + ' / ' + O.res.pulls.length;
    const p = O.res.pulls[O.k], c = FT.card(p.id);
    FX.raysOff();
    stg.innerHTML = '<div class="opCount">' + (O.k + 1) + ' / ' + O.res.pulls.length + '</div>'
      + '<div class="opFocus' + (c.r >= 3 ? ' aura' : '') + '" style="--rc:' + FT.rar(c.r).color + '">'
      + '<div class="flipper big" id="opFlip"><div class="fb">' + A.back(G.back()) + '</div><div class="ff">' + A.card(p.id, { fin: p.fin, lv: G.lv(p.id) }) + '</div></div>'
      + '<div class="opInfo" id="opInfo"></div></div>'
      + '<div class="opHint">Touche la carte pour la retourner</div>';
    const fl = $('#opFlip');
    anim(fl, [{ transform: 'translateY(60px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-out' });
    S.whoosh();
    let state = 0;
    fl.onclick = function () {
      if (state === 0) { state = 1; flip(p, c, fl); setTimeout(function () { state = 2; }, fast() ? 150 : 500); }
      else if (state === 2) { state = 3; anim(fl, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-80px) rotate(-8deg) scale(.85)', opacity: 0 }], { duration: 220 }).then(nextCard); }
    };
    if (c.r <= 1 && fast()) setTimeout(function () { if (state === 0) fl.onclick(); }, 200);
  }
  function flip(p, c, fl) {
    fl.classList.add('on');
    O.flipped.push(O.k);
    const R = FT.rar(c.r), pt = center(fl);
    const hint = $('.opHint'); if (hint) hint.textContent = O.k < O.res.pulls.length - 1 ? 'Touche encore pour la carte suivante' : 'Touche encore pour le récapitulatif';
    setTimeout(function () {
      S.flip(c.r);
      if (c.r >= 2) setTimeout(function () { S.reveal(c.r); }, 80);
      if (c.r >= 1) FX.sparks(pt[0], pt[1], R.color, 12 + c.r * 14, 300 + c.r * 90);
      if (c.r >= 3) { FX.rays(pt[0], pt[1], R.color, 12 + c.r * 2); FX.ring(pt[0], pt[1], R.color, 40, 260, 0.9, 6, true); }
      if (c.r >= 4) { FX.stars(pt[0], pt[1], [R.color, '#ffffff'], 30, 420); FX.confetti(pt[0], pt[1] - 60, 60, [R.color, '#ffffff', '#5b8cff', '#ff4f6d']); }
      if (c.r >= 5) { FX.ring(pt[0], pt[1], '#ffffff', 20, 600, 1.4, 12, true); FX.stars(pt[0], pt[1], ['#ff4f6d', '#ffffff', '#5b8cff'], 50, 600); }
      if (p.fin) FX.glitter(pt[0], pt[1], 40, 220, [FT.FINS[p.fin].color, '#ffffff']);
      let info = '<span class="rpill" style="--rc:' + R.color + '">' + A.gem(R.color) + R.name + '</span>';
      if (p.wish) {   // carte souhait : pluie dorée et bandeau
        fl.parentNode.classList.add('wish');
        FX.rays(pt[0], pt[1], '#ffd36b', 26);
        FX.ring(pt[0], pt[1], '#ffd36b', 30, 460, 1.3, 9, true);
        FX.stars(pt[0], pt[1], ['#ffd36b', '#ffffff', '#ff8fd8'], 80, 560);
        FX.confetti(pt[0], pt[1] - 80, 110, ['#ffd36b', '#ffffff', '#ff8fd8', '#7c8cff']);
        S.reveal(6);
        info = '<span class="wishb">' + FT.icon('sparkle') + ' Souhait exaucé !</span>' + info;
        wishNotice(p);
      }
      if (p.isNew) info += '<span class="newb">Nouvelle !</span>';
      else info += '<span class="dupb">Doublon · ×' + G.count(p.id) + '</span>';
      if (p.fin) info += '<span class="finb f' + p.fin + '">' + FT.FINS[p.fin].name + '</span>';
      if (c.r >= 4) info += '<span class="odds">1 chance sur ' + FT.fmt(1 / FT.oddsOf(c.i)) + '</span>';
      if (c.r >= 3) FT.UI.presence('Ouvre une pochette ' + FT.PACKS[O.res.type].name, 'Vient de tirer ' + c.name + ' (' + R.name + ')');
      $('#opInfo').innerHTML = info;
    }, fast() ? 60 : 200);
  }
  function wishNotice(p) { if (p.wish && !p.wishSeen) { p.wishSeen = true; FT.UI.wishToast(p.id); } }
  const wishBadge = function (p) { return p.wish ? '<span class="wishb mini">' + FT.icon('sparkle') + ' Souhait</span>' : ''; };
  function summary() {
    FX.raysOff();
    const stg = $('#opStage');
    const sk = $('#opSkip'); if (sk) sk.remove();
    if (!O.done) { O.done = true; G.finishOpen(O.res); }
    const more = G.inv(O.res.orig) > 0;
    stg.innerHTML = '<div class="opSum"><div class="opSumT">' + FT.esc(FT.PACKS[O.res.type].name) + ' <span class="xpv">+' + O.res.xp + ' XP</span></div><div class="opGrid">'
      + O.res.pulls.map(function (p, k) {
        const c = FT.card(p.id);
        wishNotice(p);
        return '<button class="opMini" data-id="' + p.id + '" style="--d:' + (k * 70) + 'ms">' + A.card(p.id, { fin: p.fin, lv: G.lv(p.id) }) + wishBadge(p) + (p.isNew ? '<span class="newb">Nouvelle</span>' : '<span class="dupb">×' + G.count(p.id) + '</span>') + '</button>';
      }).join('') + '</div>'
      + '<div class="opBtns"><button class="btn" id="opClose">Continuer</button>'
      + (more ? '<button class="btn primary" id="opAgain">' + FT.icon('pack') + ' Ouvrir la suivante <span class="cnt">' + G.inv(O.res.orig) + '</span></button>' : '') + '</div></div>';
    FT.$$('.opMini', stg).forEach(function (b) { b.onclick = function () { FT.UI.cardDetail(b.dataset.id); }; });
    // les cartes encore cachées se dévoilent avec leurs effets
    O.res.pulls.forEach(function (p, k) {
      if (O.flipped.indexOf(k) >= 0) return;
      const c = FT.card(p.id);
      if (c.r >= 3) setTimeout(function () { const el = FT.$$('.opMini', stg)[k]; if (!el) return; const pt = center(el); FX.sparks(pt[0], pt[1], FT.rar(c.r).color, 30, 380); S.reveal(c.r); }, 300 + k * 90);
    });
    $('#opClose').onclick = FX.closeOpen;
    const ag = $('#opAgain');
    if (ag) ag.onclick = function () { const t = O.res.orig; FX.clear(); FX.openPack(t); };
    FT.UI.flush(900);
  }
  // ×5 / ×10 : les cartes s'enchaînent d'une pochette à l'autre, sans animation de pochette ni récapitulatif entre deux
  FX.openMany = function (type, n) {
    n = Math.min(n, G.inv(type));
    if (n < 1) return;
    Q = { type: type, n: n, k: 1, pulls: [], xp: 0 };
    FX.openPack(type, true);
  };
  function packDone() {
    if (!O || O.done) return;
    O.done = true; G.finishOpen(O.res);
    Q.xp += O.res.xp;
    O.res.pulls.forEach(function (p) { Q.pulls.push(p); });
  }
  function queueNext() {
    packDone();
    if (Q.k >= Q.n || !G.inv(Q.type)) { manySummary(); return; }
    const res = G.open(Q.type);
    if (!res) { manySummary(); return; }
    Q.k++;
    O = { res: res, k: -1, flipped: [], best: Math.max.apply(null, res.pulls.map(function (p) { return FT.card(p.id).r; })), type: res.type };
    nextCard();
  }
  // « Tout révéler » : on ouvre d'un coup ce qui reste de la série
  function revealAll() {
    packDone();
    while (Q.k < Q.n && G.inv(Q.type)) {
      const res = G.open(Q.type);
      if (!res) break;
      Q.k++; O = { res: res, k: 0, flipped: [] };
      packDone();
    }
    manySummary();
  }
  // récapitulatif de la série : les nouvelles et les plus rares d'abord, 15 cartes au plus à l'écran
  function manySummary() {
    FX.raysOff();
    const sk = $('#opSkip'); if (sk) sk.remove();
    const qc = $('#opQ'); if (qc) qc.remove();
    const pulls = Q.pulls.slice(), type = Q.type, n = Q.n, opened = Q.k;
    const rk = function (p) { const r = FT.card(p.id).r; return r === 7 ? -1 : r; };
    pulls.sort(function (a, b) { return (b.wish ? 1 : 0) - (a.wish ? 1 : 0) || (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || rk(b) - rk(a) || (b.fin || 0) - (a.fin || 0); });
    pulls.forEach(wishNotice);
    const news = pulls.filter(function (p) { return p.isNew; }).length, show = pulls.slice(0, 15), rest = pulls.length - show.length;
    const best = pulls.slice().sort(function (a, b) { return rk(b) - rk(a); })[0], bc = FT.card(best.id);
    const more = G.inv(type);
    $('#opStage').innerHTML = '<div class="opSum"><div class="opSumT">' + opened + ' × ' + FT.esc(FT.PACKS[type].name) + ' <span class="xpv">+' + FT.fmt(Q.xp) + ' XP</span></div>'
      + '<p class="muted center manyInfo">' + pulls.length + ' cartes · ' + news + ' nouvelle' + (news > 1 ? 's' : '') + ' · la plus rare : <b style="color:' + FT.rar(bc.r).color + '">' + FT.esc(bc.name) + '</b></p>'
      + '<div class="opGrid many">' + show.map(function (p, k) {
        return '<button class="opMini" data-id="' + p.id + '" style="--d:' + (k * 40) + 'ms">' + A.card(p.id, { fin: p.fin, lv: G.lv(p.id), nofx: true }) + wishBadge(p) + (p.isNew ? '<span class="newb">Nouvelle</span>' : '<span class="dupb">×' + G.count(p.id) + '</span>') + '</button>';
      }).join('') + '</div>'
      + (rest > 0 ? '<p class="muted center sm">… et ' + rest + ' autre' + (rest > 1 ? 's' : '') + ' carte' + (rest > 1 ? 's' : '') + ', à retrouver dans ta collection</p>' : '')
      + '<div class="opBtns"><button class="btn" id="opClose">Continuer</button>'
      + (more ? '<button class="btn primary" id="opAgain">' + FT.icon('pack') + ' Encore ×' + Math.min(more, n) + '</button>' : '') + '</div></div>';
    FT.$$('.opMini').forEach(function (b) { b.onclick = function () { FT.UI.cardDetail(b.dataset.id); }; });
    $('#opClose').onclick = FX.closeOpen;
    const ag = $('#opAgain');
    if (ag) ag.onclick = function () { FX.clear(); FX.openMany(type, Math.min(G.inv(type), n)); };
    if (bc.r >= 2) S.reveal(bc.r);
    FT.UI.flush(900);
  }
  FX.closeOpen = function () {
    const ov = $('#ov');
    FX.clear(); FX.attachBack(null);
    ov.hidden = true; ov.innerHTML = ''; ov.className = 'ov';
    O = null; Q = null;
    FT.UI.refresh();
  };
})(window.FT);
