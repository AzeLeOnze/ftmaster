/* FTMaster — le Quiz des Communes (10 questions) et le Plus ou Moins (combien d'habitants ?). */
(function (FT) {
  'use strict';
  const $ = FT.$, G = FT.G, S = FT.Snd, A = FT.Art;
  const Q = FT.Quiz = {};

  // une commune « connue » : parmi les K plus peuplées (la liste est triée par population)
  function known(R, K, filter) {
    for (let t = 0; t < 200; t++) {
      const i = Math.floor(Math.pow(R(), 1.15) * Math.min(K, FT.RANKED_N));
      if (!filter || filter(i)) return i;
    }
    return Math.floor(R() * 50);
  }
  function distinct(R, K, n, ok) {
    const out = [];
    let t = 0;
    while (out.length < n && t++ < 400) {
      const i = known(R, K);
      if (out.indexOf(i) >= 0) continue;
      if (ok && !ok(i, out)) continue;
      out.push(i);
    }
    return out;
  }
  const metro = function (i) { return !FT.isOM(i); };
  // nom porté par une seule commune de France (pas besoin de préciser le département)
  let nameCount = null;
  function unique(i) {
    if (!nameCount) { nameCount = {}; for (let k = 0; k < FT.N; k++) { const n = FT.normName(k); nameCount[n] = (nameCount[n] || 0) + 1; } }
    return nameCount[FT.normName(i)] === 1;
  }
  const metroU = function (i) { return metro(i) && unique(i); };

  /* ---------- fabrique de questions ---------- */
  const MAKERS = {
    pop2: function (R, K) {
      const ids = distinct(R, K, 2, function (i, o) { return !o.length || Math.abs(FT.POP[i] - FT.POP[o[0]]) / Math.max(FT.POP[i], FT.POP[o[0]]) > 0.15; });
      const good = FT.POP[ids[0]] > FT.POP[ids[1]] ? 0 : 1;
      return { q: 'Laquelle est la plus peuplée ?', opts: ids.map(optCommune), good: good, show: ids, explain: ids.map(function (i) { return FT.esc(FT.nameOf(i)) + ' : ' + FT.fmt(FT.POP[i]) + ' hab.'; }).join(' · ') };
    },
    dep: function (R, K) {
      const i = known(R, K, metroU), c = FT.card(i);
      const same = FT.DEPS.filter(function (d) { return d.reg === c.reg && d.code !== c.depCode; });
      const other = FT.DEPS.filter(function (d) { return !d.om && d.reg !== c.reg; });
      const pool = FT.shuffle(same, R).slice(0, 2).concat(FT.shuffle(other, R)).slice(0, 3);
      const opts = FT.shuffle([c.dep].concat(pool), R);
      return { q: 'Dans quel département se trouve <b>' + FT.esc(c.name) + '</b> ?', opts: opts.map(function (d) { return d.name + ' (' + d.code + ')'; }), good: opts.indexOf(c.dep), show: [i] };
    },
    reg: function (R, K) {
      const i = known(R, K * 2, unique), c = FT.card(i);
      const others = FT.shuffle(FT.REGS.map(function (n, k) { return k; }).filter(function (k) { return k !== c.reg; }), R).slice(0, 3);
      const opts = FT.shuffle([c.reg].concat(others), R);
      return { q: 'Dans quelle région se trouve <b>' + FT.esc(c.name) + '</b> ?', opts: opts.map(function (k) { return FT.REGS[k]; }), good: opts.indexOf(c.reg), show: [i] };
    },
    gent: function (R, K) {
      const i = known(R, K, function (x) { return !!FT.card(x).gent && unique(x); }), c = FT.card(i);
      const others = distinct(R, K * 3, 3, function (x) { const g = FT.card(x).gent; return g && g !== c.gent; }).map(function (x) { return FT.card(x).gent; });
      const opts = FT.shuffle([c.gent].concat(others), R);
      return { q: 'Comment s’appellent les habitants ' + deB(c.name) + ' ?', opts: opts, good: opts.indexOf(c.gent), show: [i] };
    },
    alt: function (R, K) {
      const ids = distinct(R, K * 3, 3, function (i, o) { return FT.card(i).amax != null && o.every(function (j) { return Math.abs(FT.card(i).amax - FT.card(j).amax) > 120; }); });
      let g = 0; ids.forEach(function (i, k) { if (FT.card(i).amax > FT.card(ids[g]).amax) g = k; });
      return { q: 'Laquelle culmine le plus haut ?', opts: ids.map(optCommune), good: g, show: ids, explain: ids.map(function (i) { return FT.esc(FT.nameOf(i)) + ' : ' + FT.fmt(FT.card(i).amax) + ' m'; }).join(' · ') };
    },
    surf: function (R, K) {
      const ids = distinct(R, K * 2, 3, function (i, o) { return FT.card(i).km2 && o.every(function (j) { const a = FT.card(i).km2, b = FT.card(j).km2; return Math.abs(a - b) / Math.max(a, b) > 0.25; }); });
      let g = 0; ids.forEach(function (i, k) { if (FT.card(i).km2 > FT.card(ids[g]).km2) g = k; });
      return { q: 'Laquelle est la plus vaste ?', opts: ids.map(optCommune), good: g, show: ids, explain: ids.map(function (i) { return FT.esc(FT.nameOf(i)) + ' : ' + FT.fmt1(FT.card(i).km2) + ' km²'; }).join(' · ') };
    },
    north: function (R, K) {
      const ids = distinct(R, K, 3, function (i, o) { return metro(i) && o.every(function (j) { return Math.abs(FT.LAT[i] - FT.LAT[j]) > 400; }); });
      let g = 0; ids.forEach(function (i, k) { if (FT.LAT[i] > FT.LAT[ids[g]]) g = k; });
      return { q: 'Laquelle est la plus au nord ?', opts: ids.map(optCommune), good: g, show: ids, map: ids };
    },
    rar: function (R, K) {
      const i = known(R, K * 4), c = FT.card(i);
      const rs = [c.r];
      FT.shuffle([0, 1, 2, 3, 4, 5].filter(function (r) { return r !== c.r && Math.abs(r - c.r) <= 2; }), R).slice(0, 3).forEach(function (r) { rs.push(r); });
      rs.sort();
      return { q: 'Quelle est la rareté ' + deB(c.name) + ' <span class="muted">(' + FT.esc(c.depName) + ')</span> dans FTMaster ?', opts: rs.map(function (r) { return FT.rar(r).name + ' · ' + rangeTxt(r); }), good: rs.indexOf(c.r), show: [i] };
    },
    map: function (R, K) {
      const ids = distinct(R, K, 4, function (i, o) {
        if (!metro(i) || (!o.length && !unique(i))) return false;
        const p = FT.projI(i);
        return o.every(function (j) { const q = FT.projI(j); return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.17; });
      });
      return { q: 'Où se trouve <b>' + FT.esc(FT.nameOf(ids[0])) + '</b> ?', opts: ['A', 'B', 'C', 'D'], good: 0, show: [ids[0]], pins: FT.shuffle(ids, R), target: ids[0] };
    },
    pref: function (R, K) {
      const deps = FT.DEPS.filter(function (d) { return FT.SETS['d:' + d.code].cards.length >= 4; });
      const d = FT.pick(deps, R), cards = FT.SETS['d:' + d.code].cards;
      let pref = null;
      cards.forEach(function (i) { if (FT.isPref(i)) pref = i; });
      if (pref == null) return MAKERS.dep(R, K);
      const others = cards.filter(function (i) { return i !== pref; }).slice(0, 6);
      const opts = FT.shuffle([pref].concat(FT.shuffle(others, R).slice(0, 3)), R);
      return { q: 'Département <b>' + FT.esc(d.name) + '</b> (' + d.code + ') : quelle est sa préfecture ?', opts: opts.map(function (i) { return FT.nameOf(i); }), good: opts.indexOf(pref), show: [pref] };
    }
  };
  function optCommune(i) { return FT.nameOf(i) + ' (' + FT.card(i).depName + ')'; }
  // « de <b>Brest</b> », « d’<b>Auxerre</b> », « du <b>Havre</b> »
  function deB(name) { const t = FT.de(name), k = t.indexOf(' ') >= 0 && !/^d’/.test(t) ? t.indexOf(' ') + 1 : 2; return FT.esc(t.slice(0, k)) + '<b>' + FT.esc(t.slice(k)) + '</b>'; }
  function rangeTxt(r) {
    const R = FT.RARITIES;
    if (r === 6) return 'plus d’un million d’hab.';
    return 'de ' + FT.fmt(R[r].min) + ' à ' + FT.fmt(R[r + 1].min - 1) + ' hab.';
  }
  Q.rangeTxt = rangeTxt;
  const ORDER = ['pop2', 'dep', 'map', 'gent', 'reg', 'alt', 'rar', 'north', 'pref', 'surf'];

  /* ---------- le quiz ---------- */
  let QZ = null;
  Q.start = function () {
    const R = Math.random;
    const lv = G.level();
    const types = FT.shuffle(ORDER, R);
    QZ = { k: 0, score: 0, ecus: 0, qs: types.map(function (t, n) { return MAKERS[t](R, Math.round((350 + n * 120) * (1 + Math.min(lv, 40) / 40))); }) };
    show();
  };
  function mapSVG(pins, target, reveal) {
    let s = '<div class="qmap"><img src="' + A.miniMapURL() + '" alt="">';
    pins.forEach(function (i, k) {
      const p = FT.projI(i);
      s += '<button class="qpin' + (reveal ? (i === target ? ' good' : ' bad') : '') + '" data-k="' + k + '" style="left:' + (p[0] * 100) + '%;top:' + (p[1] * 100) + '%">' + 'ABCD'[k] + '</button>';
    });
    return s + '</div>';
  }
  // chrono : une barre qui se vide ; à zéro, la question compte comme ratée (pas le temps de chercher sur Internet)
  const QUIZ_TIME = 20000, PM_TIME = 10000;
  function startBar(el, ms) {
    if (!el) return;
    el.style.transition = 'none'; el.style.width = '100%';
    void el.offsetWidth;   // force le navigateur à poser la barre pleine avant de lancer la transition
    el.style.transition = 'width ' + ms + 'ms linear'; el.style.width = '0%';
    setTimeout(function () { if (el.isConnected) el.classList.add('low'); }, Math.max(0, ms - 5000));
  }
  function stopBar(el) { if (!el) return; const w = getComputedStyle(el).width; el.style.transition = 'none'; el.style.width = w; }
  function show() {
    const ov = $('#ov'), q = QZ.qs[QZ.k];
    FT.UI.presence('Quiz des Communes', 'Question ' + (QZ.k + 1) + ' sur 10 · ' + QZ.score + ' bonne' + (QZ.score > 1 ? 's' : '') + ' réponse' + (QZ.score > 1 ? 's' : ''));
    ov.hidden = false; ov.className = 'ov quiz';
    let body = '';
    if (q.pins) {
      body = mapSVG(q.pins, q.target, false);
      q.good = q.pins.indexOf(q.target);
    } else {
      body = '<div class="qopts">' + q.opts.map(function (o, k) { return '<button class="qopt" data-k="' + k + '"><span>' + 'ABCD'[k] + '</span>' + FT.esc(o) + '</button>'; }).join('') + '</div>';
    }
    ov.innerHTML = '<div class="qWrap"><div class="qTop"><button class="iconbtn" id="qQuit" aria-label="Quitter">' + FT.icon('close') + '</button>'
      + '<div class="qProg">' + QZ.qs.map(function (x, k) { return '<i class="' + (k < QZ.k ? (x.ok ? 'w' : 'l') : k === QZ.k ? 'cur' : '') + '"></i>'; }).join('') + '</div><b class="qSc">' + QZ.score + ' / 10</b></div>'
      + '<div class="qTime" aria-hidden="true"><i id="qBar"></i></div>'
      + '<div class="qNo">Question ' + (QZ.k + 1) + '</div><h2 class="qQ">' + q.q + '</h2>' + body + '<div class="qAns" id="qAns"></div></div>';
    FT.$$('[data-k]', ov).forEach(function (b) { b.onclick = function () { answer(+b.dataset.k); }; });
    $('#qQuit').onclick = function () { FT.UI.confirm('Quitter le quiz ?', 'Tu perdras les réponses de cette partie.', 'Quitter', close); };
    const run = QZ, num = QZ.k;
    startBar($('#qBar'), QUIZ_TIME);
    clearTimeout(QZ.timer);
    QZ.timer = setTimeout(function () { if (QZ === run && QZ.k === num && !q.done && $('#qAns')) answer(-1, true); }, QUIZ_TIME);
  }
  function answer(k, late) {
    const q = QZ.qs[QZ.k];
    if (q.done) return;
    clearTimeout(QZ.timer); stopBar($('#qBar'));
    q.done = true; q.ok = k === q.good;
    if (q.ok) { QZ.score++; QZ.ecus += 15; S.good(); } else S.bad();
    const ov = $('#ov');
    FT.$$('[data-k]', ov).forEach(function (b) {
      const kk = +b.dataset.k;
      b.disabled = true;
      if (kk === q.good) b.classList.add('good'); else if (kk === k) b.classList.add('bad');
    });
    $('.qSc').textContent = QZ.score + ' / 10';
    const cards = (q.show || []).map(function (i) { return '<div class="qCard">' + A.card(i, { lv: G.lv(FT.codeOf(i)), fin: G.bestFin(FT.codeOf(i)), nofx: true }) + (G.own(FT.codeOf(i)) ? '<span class="owned">' + FT.icon('check') + ' Dans ta collection</span>' : '') + '</div>'; }).join('');
    $('#qAns').innerHTML = '<div class="qRes ' + (q.ok ? 'w' : 'l') + '">' + (q.ok ? 'Bonne réponse !' : late ? 'Temps écoulé !' : 'Raté…') + (q.explain ? '<small>' + q.explain + '</small>' : '') + '</div>'
      + '<div class="qCards">' + cards + '</div>'
      + '<button class="btn primary" id="qNext">' + (QZ.k < 9 ? 'Question suivante' : 'Voir le résultat') + '</button>';
    $('#qNext').onclick = function () { QZ.k++; if (QZ.k >= 10) end(); else show(); };
    setTimeout(function () { const n = $('#qNext'); if (n) n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
  }
  function end() {
    const xp = 20 + QZ.score * 12;
    const r = G.quizResult(QZ.score, 10, QZ.ecus, xp);
    const ov = $('#ov');
    if (QZ.score >= 7) S.win();
    ov.innerHTML = '<div class="dEnd ' + (QZ.score >= 7 ? 'win' : QZ.score >= 4 ? 'draw' : 'lose') + '"><div class="dEndT">' + (QZ.score === 10 ? 'Sans-faute !' : QZ.score >= 7 ? 'Bravo !' : QZ.score >= 4 ? 'Pas mal' : 'À revoir') + '</div>'
      + '<div class="dEndS">' + QZ.score + ' / 10</div>'
      + '<div class="rewards">' + FT.ecu(QZ.ecus) + '<span class="xpv">+' + xp + ' XP</span>' + (r.pack ? '<span class="pk" style="--pc:#6d8bff">' + FT.icon('pack') + ' Pochette Découverte</span>' : '') + '</div>'
      + '<div class="dEndB"><button class="btn" id="qBack">Retour</button><button class="btn primary" id="qAgain">Rejouer</button></div></div>';
    if (QZ.score >= 7 && FT.FX) FT.FX.burstAt(innerWidth / 2, innerHeight * 0.3, QZ.score === 10 ? 4 : 2);
    $('#qBack').onclick = close;
    $('#qAgain').onclick = Q.start;
  }
  function close() { if (QZ) clearTimeout(QZ.timer); if (PM) clearTimeout(PM.timer); const ov = $('#ov'); ov.hidden = true; ov.innerHTML = ''; ov.className = 'ov'; FT.UI.refresh(); }

  /* ---------- Plus ou Moins ---------- */
  let PM = null;
  function nextPM(prev) {
    const K = Math.min(FT.RANKED_N, 600 + PM.streak * 140);
    for (let t = 0; t < 300; t++) {
      const i = known(Math.random, K);
      if (i === prev || PM.seen[i]) continue;
      const a = FT.POP[prev], b = FT.POP[i];
      const gap = Math.abs(a - b) / Math.max(a, b);
      const minGap = Math.max(0.04, 0.35 - PM.streak * 0.015);
      if (gap < minGap) continue;
      PM.seen[i] = 1;
      return i;
    }
    return known(Math.random, K);
  }
  Q.startPM = function () {
    PM = { streak: 0, seen: {} };
    PM.a = known(Math.random, 400); PM.seen[PM.a] = 1;
    PM.b = nextPM(PM.a);
    renderPM();
  };
  function renderPM(revealed, ok) {
    const ov = $('#ov');
    FT.UI.presence('Plus ou Moins', 'Série de ' + PM.streak + ' · record ' + G.bestStreak());
    ov.hidden = false; ov.className = 'ov pm';
    const a = FT.card(PM.a), b = FT.card(PM.b);
    ov.innerHTML = '<div class="pmWrap"><div class="qTop"><button class="iconbtn" id="pmQuit" aria-label="Quitter">' + FT.icon('close') + '</button>'
      + '<div class="pmTitle">Plus ou Moins</div><b class="qSc">Série : ' + PM.streak + '</b></div>'
      + '<div class="pmBest">Record : ' + G.bestStreak() + '</div>'
      + '<div class="pmRow">'
      + '<div class="pmCol"><div class="pmCard">' + A.card(a.i, { nofx: true }) + '</div><div class="pmPop"><b>' + FT.fmt(a.pop) + '</b> habitants</div></div>'
      + '<div class="pmQ">' + (revealed ? (ok ? '<span class="ok">' + FT.icon('check') + '</span>' : '<span class="ko">' + FT.icon('close') + '</span>') : '<span>?</span>') + '</div>'
      + '<div class="pmCol"><div class="pmCard">' + A.card(b.i, { nofx: true, cls: revealed ? '' : 'mystery' }) + '</div>'
      + (revealed ? '<div class="pmPop"><b class="count" data-to="' + b.pop + '">0</b> habitants</div>'
        : '<div class="qTime pmTime" aria-hidden="true"><i id="pmBar"></i></div><div class="pmAsk"><span><b>' + FT.esc(b.name) + '</b> a-t-elle plus ou moins d’habitants que ' + FT.esc(a.name) + ' ?</span><div class="pmBtns"><button class="btn up" id="pmUp">' + FT.icon('updown') + ' Plus</button><button class="btn down" id="pmDown">' + FT.icon('updown') + ' Moins</button></div></div>')
      + '</div></div></div>';
    $('#pmQuit').onclick = function () { if (PM.streak > 0) endPM(); else close(); };
    if (!revealed) {
      $('#pmUp').onclick = function () { guess(true); };
      $('#pmDown').onclick = function () { guess(false); };
      const run = PM, turn = PM.turn = (PM.turn || 0) + 1;
      PM.answered = false;
      startBar($('#pmBar'), PM_TIME);
      clearTimeout(PM.timer);
      PM.timer = setTimeout(function () { if (PM === run && PM.turn === turn && !PM.answered && $('#pmUp')) guess(null); }, PM_TIME);
    } else {
      const el = $('.count', ov), to = +el.dataset.to, t0 = performance.now(), dur = G.settings().fast ? 300 : 900;
      (function step(t) {
        const k = Math.min(1, (t - t0) / dur);
        el.textContent = FT.fmt(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }
  }
  function guess(up) {
    if (PM.answered) return;
    PM.answered = true; clearTimeout(PM.timer);
    const ok = up === null ? false : up ? FT.POP[PM.b] >= FT.POP[PM.a] : FT.POP[PM.b] <= FT.POP[PM.a];   // null : temps écoulé
    renderPM(true, ok);
    if (ok) {
      PM.streak++; S.good();
      setTimeout(function () { PM.a = PM.b; PM.b = nextPM(PM.a); renderPM(); }, G.settings().fast ? 700 : 1500);
    } else {
      S.bad();
      setTimeout(endPM, G.settings().fast ? 700 : 1600);
    }
  }
  function endPM() {
    const r = G.streakResult(PM.streak);
    const ov = $('#ov');
    ov.innerHTML = '<div class="dEnd ' + (PM.streak >= 10 ? 'win' : PM.streak >= 4 ? 'draw' : 'lose') + '"><div class="dEndT">' + (r.record ? 'Nouveau record !' : 'Série terminée') + '</div>'
      + '<div class="dEndS">' + PM.streak + '</div><div class="dEndSub">bonnes réponses d’affilée</div>'
      + '<div class="rewards">' + FT.ecu(r.ecus) + '<span class="xpv">+' + PM.streak * 8 + ' XP</span>' + (r.pack ? '<span class="pk" style="--pc:#6d8bff">' + FT.icon('pack') + ' Pochette Découverte (série de 10, une fois par jour)</span>' : '') + '</div>'
      + '<div class="dEndB"><button class="btn" id="qBack">Retour</button><button class="btn primary" id="qAgain">Rejouer</button></div></div>';
    if (r.record && PM.streak >= 5 && FT.FX) FT.FX.burstAt(innerWidth / 2, innerHeight * 0.3, 2);
    $('#qBack').onclick = close;
    $('#qAgain').onclick = Q.startPM;
  }
})(window.FT);
