/* FTMaster — GuessR : une photo, une carte de France, place l'épingle là où se trouve la commune.
 * 5 manches de 45 s, 1 000 points par manche (moins les indices achetés), carte gagnée si on la repère à quelques km près.
 * Défi du jour : les 5 mêmes communes pour tout le monde, une seule tentative, classement. */
(function (FT) {
  'use strict';
  const $ = FT.$, $$ = FT.$$, G = FT.G, A = FT.Art, S = FT.Snd, esc = FT.esc, fmt = FT.fmt;
  const GR = FT.Guess = {};
  const ROUNDS = 5, TIME = 45000;
  // grandes villes affichées sur la carte pour s'orienter (jamais tirées au sort)
  const LABELS = ['75056', '13055', '69123', '31555', '06088', '44109', '67482', '33063', '59350', '35238', '29019', '63113', '21231', '87085', '2A004', '66136', '38185', '34172', '45234', '51454', '14118', '86194', '64445'];
  const TIERS = {
    ville: { name: 'Villes', desc: '10 000 à 200 000 habitants', radius: 8, mult: 1, color: '#b77dff', icon: 'city' },
    bourg: { name: 'Bourgs', desc: '500 à 10 000 habitants', radius: 12, mult: 1.4, color: '#4fb0ff', icon: 'tower' },
    village: { name: 'Villages', desc: 'Moins de 500 habitants', radius: 15, mult: 1.8, color: '#3ee39a', icon: 'mountain' }
  };
  const DAILY_PLAN = ['ville', 'bourg', 'bourg', 'village', 'village'];
  const CLUES = [
    { id: 'name', name: 'Nom', cost: 15, icon: 'text' },
    { id: 'pop', name: 'Habitants', cost: 10, icon: 'people' },
    { id: 'alt', name: 'Altitude', cost: 10, icon: 'mountain' },
    { id: 'reg', name: 'Région', cost: 25, icon: 'compass' },
    { id: 'dep', name: 'Département', cost: 25, icon: 'flag', needs: 'reg' }
  ];
  GR.TIERS = TIERS;

  /* ---------- tirage ---------- */
  let POOLS = null;
  function tierOf(i) { const r = FT.RAR[i]; return r >= 3 ? 'ville' : r >= 1 ? 'bourg' : 'village'; }
  // une photo qui donne la réponse (carte postale légendée, panneau d'entrée, blason, plan, carte de situation) ne sert pas au GuessR
  const SPOILER = /carte[ _-]?postale|\bcpa\b|postcard|panneau|entr[ée]e|ortsschild|\bsigns?\b|blason|armoiries|coat[ _]of[ _]arms|wappen|logo|\bmaps?\b|\bcarte\b|locali[sz]ation|location|\bplan\b|cadastre|\.(svg|png|gif|tiff?)$/i;
  function goodPhoto(i) {
    if (!A.imageURL(i)) return false;
    const c = A.imageCredit(i);
    return !(c && SPOILER.test(c.file));
  }
  function pools() {
    const img = A.hasImages();
    if (POOLS && POOLS.img === img) return POOLS;
    const lab = {};
    LABELS.forEach(function (c) { const i = FT.idx(c); if (i != null) lab[i] = 1; });
    POOLS = { img: img, ville: [], bourg: [], village: [] };
    for (let i = 0; i < FT.N; i++) {
      if (FT.isOM(i) || lab[i] || FT.RAR[i] > 4) continue;
      if (img && !goodPhoto(i)) continue;   // avec les photos : seulement celles qui ne trahissent pas la réponse
      POOLS[tierOf(i)].push(i);
    }
    return POOLS;
  }
  let recent = [];
  function drawFree(tier) {
    const P = pools()[tier], out = [];
    let guard = 0;
    while (out.length < ROUNDS && guard++ < 500) {
      const i = P[Math.floor(Math.random() * P.length)];
      if (out.indexOf(i) >= 0 || recent.indexOf(i) >= 0) continue;
      out.push(i);
    }
    recent = recent.concat(out).slice(-60);
    return out.map(function (i) { return { i: i, tier: tier }; });
  }
  function drawDaily(day) {
    const R = FT.rng('guessr:' + day), P = pools(), out = [];
    DAILY_PLAN.forEach(function (t) {
      let i, guard = 0;
      do { i = P[t][Math.floor(R() * P[t].length)]; } while (out.some(function (o) { return o.i === i; }) && guard++ < 50);
      out.push({ i: i, tier: t });
    });
    return out;
  }

  /* ---------- menu ---------- */
  GR.open = function () {
    const inf = G.guessInfo(), today = FT.dayKey(), played = inf.lastDay === today;
    const tierBtn = function (t) {
      const T = TIERS[t];
      return '<button class="gsTier" data-tier="' + t + '" style="--mc:' + T.color + '"><span class="mIc">' + FT.icon(T.icon) + '</span><div><b>' + T.name + '</b><small>' + T.desc + ' · repérée à ' + T.radius + ' km · gains ×' + FT.fmt1(T.mult) + '</small></div></button>';
    };
    FT.UI.modal('<h2>' + FT.icon('pin') + ' GuessR</h2>'
      + '<p class="muted">Une photo, la carte de France : place ton épingle là où tu crois que se trouve la commune. 5 manches de 45 secondes, jusqu’à <b>1 000 points</b> par manche selon la distance. Besoin d’aide ? Les indices (nom, habitants, région…) coûtent une part des points.</p>'
      + '<p class="gsRule">' + FT.icon('check') + '<span><b>Repère-la à quelques kilomètres près</b> et sa carte est à toi : une nouvelle commune (jusqu’à Rare) en partie libre, un exemplaire de plus au défi du jour. Tes communes brillent sur la carte : plus ta collection est grande, plus tu as de repères.</span></p>'
      + '<div class="gsDaily' + (played ? ' done' : '') + '">' + FT.icon('clock') + '<div><b>Défi du jour</b><small>' + (played
        ? 'Fait : <b>' + fmt(inf.lastScore) + ' points</b>. Nouveau défi demain !'
        : 'Les 5 mêmes communes pour tout le monde, une seule tentative. Gros gains, une pochette dès 2 500 points, et le classement GuessR.')
      + (inf.streak > 1 ? ' · Série : ' + inf.streak + ' jours' : '') + (inf.best ? ' · Record : ' + fmt(inf.best) : '') + '</small></div>'
      + (played ? (inf.share ? '<button class="btn sm" id="gsShare">' + FT.icon('copy') + ' Copier</button>' : '') : '<button class="btn primary" id="gsDailyGo">Jouer</button>') + '</div>'
      + '<h3 class="sec sm">Partie libre</h3><div class="gsTiers">' + tierBtn('ville') + tierBtn('bourg') + tierBtn('village') + '</div>'
      + (A.hasImages() ? '' : '<p class="muted sm">Les photos ne sont pas disponibles ici : chaque manche t’offre les indices Habitants et Altitude.</p>')
      + '<div class="mBtns"><button class="btn" data-close>Fermer</button></div>', { cls: 'wide' });
    const dg = $('#gsDailyGo');
    if (dg) dg.onclick = function () {
      if (!G.guessStart(true)) { FT.UI.toast('Défi du jour déjà joué', 'clock', '#8784b4'); return; }
      FT.UI.closeModal(); start(drawDaily(today), true, null);
    };
    const sh = $('#gsShare');
    if (sh) sh.onclick = function () { copy(inf.share); };
    $$('[data-tier]').forEach(function (b) { b.onclick = function () { FT.UI.closeModal(); G.guessStart(false); start(drawFree(b.dataset.tier), false, b.dataset.tier); }; });
  };
  function copy(txt) {
    const ok = function () { FT.UI.toast('Résultat copié : colle-le où tu veux !', 'copy', '#3ee39a'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { FT.UI.toast('Copie impossible ici', 'close', '#ff4f6d'); });
    else FT.UI.toast('Copie impossible ici', 'close', '#ff4f6d');
  }

  /* ---------- partie ---------- */
  let GS = null;
  function start(list, daily, tier) {
    if (!list.length || list.some(function (o) { return o.i == null; })) { FT.UI.toast('Pas de commune à deviner', 'close', '#ff4f6d'); return; }
    S.unlock();
    GS = { list: list, daily: daily, tier: tier, k: 0, total: 0, rounds: [], labels: LABELS.map(FT.idx).filter(function (i) { return i != null; }) };
    const ov = $('#ov');
    ov.hidden = false; ov.className = 'ov guess';
    round();
  }
  function maxPts(R) { let pen = 0; CLUES.forEach(function (c) { if (R.clues[c.id]) pen += c.cost; }); return Math.round(1000 * Math.max(0.15, 1 - pen / 100)); }
  function altTxt(c) {
    if (c.amin != null && c.amax != null) return c.amin === c.amax ? fmt(c.amin) + ' m' : fmt(c.amin) + ' à ' + fmt(c.amax) + ' m';
    return c.amoy != null ? 'environ ' + fmt(c.amoy) + ' m' : 'inconnue';
  }
  function clueVal(id, c) {
    if (id === 'name') return esc(c.name);
    if (id === 'pop') return fmt(c.pop) + ' hab. · ' + FT.LANDSCAPE[c.grille];
    if (id === 'alt') return altTxt(c);
    if (id === 'reg') return esc(c.regName);
    if (id === 'dep') return esc(c.depName) + ' (' + c.depCode + ')';
    return '';
  }
  function glowFor(R, c) {
    if (!R.clues.reg) return null;
    const out = [], byDep = !!R.clues.dep;
    for (let i = 0; i < FT.N; i++) {
      if (FT.isOM(i)) continue;
      const d = FT.DEPS[FT.DEPI[i]];
      if (byDep ? FT.DEPI[i] === FT.DEPI[c.i] : d.reg === c.reg) out.push(i);
    }
    return out;
  }
  function round() {
    const o = GS.list[GS.k], c = FT.card(o.i), T = TIERS[o.tier];
    const url = A.hasImages() ? A.imageURL(o.i) : null;
    const R = { i: o.i, tier: o.tier, clues: {}, pin: null, free: !url };
    if (!url) { R.clues.pop = 'free'; R.clues.alt = 'free'; }
    GS.cur = R;
    const ov = $('#ov');
    ov.innerHTML = '<div class="gsWrap"><div class="gsTop"><button class="iconbtn" id="gsQuit" aria-label="Quitter">' + FT.icon('close') + '</button>'
      + '<div class="gsRound">' + (GS.daily ? 'Défi du jour · ' : T.name + ' · ') + 'Manche <b>' + (GS.k + 1) + '</b> / ' + ROUNDS + '</div><div class="gsTot"><b>' + fmt(GS.total) + '</b> pts</div></div>'
      + '<div class="qTime gsTime" aria-hidden="true"><i id="gsBar"></i></div>'
      + '<div class="gsBody"><div class="gsSide" id="gsSide">'
      + '<div class="gsImg" id="gsImg">' + (url ? '<img src="' + esc(url) + '" alt="Photo de la commune à trouver" referrerpolicy="no-referrer">' : A.scene(c.id)) + '<button class="gsZoom" id="gsBig" aria-label="Agrandir la photo">' + FT.icon('search') + '</button></div>'
      + '<div class="gsClues" id="gsClues"></div></div>'
      + '<div class="gsMapCol"><div class="gsMap" id="gsMap"></div>'
      + '<div class="gsAct" id="gsAct"><span class="muted sm" id="gsHint">Touche la carte pour placer ton épingle (glisse et zoome pour viser)</span><button class="btn primary" id="gsGo" disabled>' + FT.icon('pin') + ' Valider</button></div></div></div></div>';
    const img = $('#gsImg img');
    if (img) img.onerror = function () { $('#gsImg').innerHTML = A.scene(c.id); if (!R.clues.pop) { R.clues.pop = 'free'; R.clues.alt = 'free'; R.free = true; drawClues(); } };
    $('#gsBig').onclick = function () { $('#gsImg').classList.toggle('big'); };
    $('#gsQuit').onclick = function () {
      FT.UI.confirm('Quitter la partie ?', GS.daily ? 'Le défi du jour compte comme joué : tu ne pourras pas le recommencer.' : 'Tu perdras les points de cette partie.', 'Quitter', close);
    };
    FT.MapView.mount($('#gsMap'), { guess: { labels: GS.labels, onTap: function (p) { if (R.done) return; R.pin = p; FT.MapView.guessState({ pin: p }); $('#gsGo').disabled = false; const h = $('#gsHint'); if (h) h.textContent = 'Tu peux encore déplacer l’épingle'; S.click(); } } });
    $('#gsGo').onclick = function () { if (R.pin) validate(); };
    drawClues();
    FT.UI.presence('GuessR' + (GS.daily ? ' · défi du jour' : ' · ' + T.name), 'Manche ' + (GS.k + 1) + ' / ' + ROUNDS + ' · ' + fmt(GS.total) + ' pts');
    // chrono
    const bar = $('#gsBar');
    bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth;
    bar.style.transition = 'width ' + TIME + 'ms linear'; bar.style.width = '0%';
    clearTimeout(GS.timer); clearTimeout(GS.lowT);
    GS.lowT = setTimeout(function () { if (bar.isConnected) bar.classList.add('low'); }, TIME - 10000);
    const me = GS, kk = GS.k;
    GS.timer = setTimeout(function () { if (GS === me && GS.k === kk && !R.done) validate(true); }, TIME);
  }
  function drawClues() {
    const R = GS.cur, c = FT.card(R.i), el = $('#gsClues');
    if (!el) return;
    el.innerHTML = '<div class="gsMax">Cette manche : jusqu’à <b>' + fmt(maxPts(R)) + '</b> pts' + (R.free ? ' <span class="muted">(pas de photo : 2 indices offerts)</span>' : '') + '</div>'
      + CLUES.map(function (k) {
        if (R.clues[k.id]) return '<div class="gsClue on">' + FT.icon(k.icon) + '<span><small>' + k.name + '</small><b>' + clueVal(k.id, c) + '</b></span></div>';
        const lock = k.needs && !R.clues[k.needs];
        return '<button class="gsClue" data-clue="' + k.id + '"' + (lock || R.done ? ' disabled' : '') + '>' + FT.icon(k.icon) + '<span><small>' + k.name + '</small><b>−' + k.cost + ' %</b></span></button>';
      }).join('');
    $$('[data-clue]', el).forEach(function (b) {
      b.onclick = function () {
        if (R.done) return;
        const id = b.dataset.clue;
        R.clues[id] = 1; S.click();
        if (id === 'reg' || id === 'dep') FT.MapView.guessState({ glow: glowFor(R, c) });
        drawClues();
      };
    });
  }
  function validate(late) {
    const R = GS.cur, c = FT.card(R.i), T = TIERS[R.tier];
    if (R.done) return;
    R.done = true;
    clearTimeout(GS.timer); clearTimeout(GS.lowT);
    const bar = $('#gsBar'); if (bar) { const w = getComputedStyle(bar).width; bar.style.transition = 'none'; bar.style.width = w; }
    const target = FT.projI(R.i);
    if (R.pin) {
      const ll = FT.unproj(R.pin[0], R.pin[1]);
      R.d = FT.distKm(ll[0], ll[1], c.lat, c.lon);
      R.pts = Math.round((R.d <= 1 ? 1000 : 1000 * Math.exp(-R.d / 150)) * maxPts(R) / 1000);
      R.spot = R.d <= T.radius;
    } else { R.d = null; R.pts = 0; R.spot = false; }
    R.win = R.spot && (GS.daily || (!G.own(c.id) && c.r <= 2));
    GS.total += R.pts;
    GS.rounds.push(R);
    FT.MapView.guessState({ target: target, radiusKm: T.radius, kmPerUnit: FT.PROJ_KM });
    FT.MapView.frame(R.pin ? [R.pin, target] : [target]);
    if (R.spot) { S.win(); if (FT.FX) { const r = $('#gsMap').getBoundingClientRect(); FT.FX.burstAt(r.left + r.width / 2, r.top + r.height / 2, 2); } }
    else if (R.pts >= 500) S.magic(); else S.lose();
    const tot = $('.gsTot b'); if (tot) tot.textContent = fmt(GS.total);
    const credit = A.imageCredit ? A.imageCredit(R.i) : null;
    $('#gsSide').innerHTML = '<div class="gsRes ' + (R.spot ? 'spot' : R.pts >= 500 ? 'good' : 'bad') + '">'
      + '<div class="gsResT">' + (R.spot ? 'Repérée !' : !R.pin ? (late ? 'Temps écoulé !' : 'Pas d’épingle') : R.pts >= 800 ? 'Tout près !' : R.pts >= 500 ? 'Pas mal !' : R.pts >= 150 ? 'Un peu loin…' : 'Très loin…') + '</div>'
      + '<div class="gsResD">' + (R.pin ? 'à <b>' + km(R.d) + '</b> · ' : '') + '<b>+' + fmt(R.pts) + '</b> pts</div>'
      + (R.win ? '<div class="gsWin">' + FT.icon('gift') + ' ' + (G.own(c.id) ? 'Un exemplaire de plus' : 'Nouvelle carte') + ' à la fin de la partie</div>' : R.spot ? '<div class="gsWin off">Déjà dans ta collection</div>' : '')
      + '<div class="gsResCard">' + A.card(c.id, { lv: G.lv(c.id), fin: G.bestFin(c.id), nofx: true }) + '</div>'
      + (credit && credit.file ? '<p class="gsCredit">Photo : ' + esc(credit.file) + '</p>' : '') + '</div>';
    const cardBtn = $('.gsResCard');
    if (cardBtn) cardBtn.onclick = function () { FT.UI.cardDetail(c.id); };
    $('#gsAct').innerHTML = '<span class="muted sm">' + esc(c.name) + ' · ' + esc(c.depName) + '</span><button class="btn primary" id="gsNext">' + (GS.k < ROUNDS - 1 ? 'Manche suivante' : 'Voir le résultat') + '</button>';
    $('#gsNext').onclick = function () { GS.k++; if (GS.k >= ROUNDS) end(); else round(); };
  }
  function km(d) { return d < 1 ? 'moins d’1 km' : (d < 10 ? FT.fmt1(d) : fmt(d)) + ' km'; }
  function emoji(R) { return R.spot ? '🎯' : R.pts >= 800 ? '🟩' : R.pts >= 500 ? '🟨' : R.pts >= 200 ? '🟧' : '🟥'; }
  function end() {
    FT.MapView.unmount();
    const daily = GS.daily, score = GS.total, T = GS.tier ? TIERS[GS.tier] : null;
    const ecus = daily ? Math.round(score / 12) : Math.round(score / 50 * T.mult);
    const xp = daily ? Math.round(score / 10) : Math.round(score / 40 * T.mult);
    const cards = GS.rounds.filter(function (R) { return R.win; }).map(function (R) { return FT.codeOf(R.i); });
    const d = new Date();
    const share = daily ? 'FTMaster GuessR · ' + d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) + '\n' + GS.rounds.map(emoji).join('') + ' ' + fmt(score) + ' / 5 000\nhttps://azeleonze.github.io/ftmaster/' : '';
    const out = G.guessResult({ daily: daily, score: score, ecus: ecus, xp: xp, cards: cards, share: share });
    const ov = $('#ov');
    const rows = GS.rounds.map(function (R) {
      const c = FT.card(R.i);
      return '<div class="rl ' + (R.spot ? 'w' : R.pts >= 500 ? 'd' : 'l') + '"><span class="gsE">' + emoji(R) + '</span><b>' + esc(c.name) + '</b><small>' + esc(c.depName) + '</small><i>' + (R.d == null ? '—' : km(R.d)) + '</i><b>' + fmt(R.pts) + '</b></div>';
    }).join('');
    const good = score >= 2500;
    if (good) S.win();
    ov.className = 'ov';
    ov.innerHTML = '<div class="dEnd ' + (score >= 3500 ? 'win' : score >= 2000 ? 'draw' : 'lose') + '"><div class="dEndT">' + (daily ? 'Défi du jour' : 'GuessR · ' + T.name) + '</div>'
      + '<div class="dEndS">' + fmt(score) + '<small> / 5 000</small></div>'
      + (daily && out.best ? '<div class="dEndSub">Nouveau record !</div>' : '')
      + '<div class="recap gsRecap">' + rows + '</div>'
      + '<div class="rewards">' + FT.ecu(ecus) + '<span class="xpv">+' + fmt(xp) + ' XP</span>' + (out.pack ? '<span class="pk" style="--pc:#6d8bff">' + FT.icon('pack') + ' Pochette Découverte</span>' : '')
      + (cards.length ? '<span class="pk" style="--pc:#3ee39a">' + FT.icon('cards') + ' ' + cards.length + ' carte' + (cards.length > 1 ? 's' : '') + ' repérée' + (cards.length > 1 ? 's' : '') + '</span>' : '') + '</div>'
      + (cards.length ? '<div class="gsWon">' + cards.map(function (id) { return '<button class="gItem" data-card="' + id + '">' + A.card(id, { lv: G.lv(id), nofx: true }) + '</button>'; }).join('') + '</div>' : '')
      + '<div class="dEndB"><button class="btn" id="gsBack">Retour</button>' + (daily ? '<button class="btn" id="gsCopy">' + FT.icon('copy') + ' Copier mon résultat</button>' : '') + '<button class="btn primary" id="gsAgain">' + (daily ? 'Partie libre' : 'Rejouer') + '</button></div></div>';
    if (score >= 3500 && FT.FX) FT.FX.burstAt(innerWidth / 2, innerHeight * 0.3, 3);
    $$('[data-card]', ov).forEach(function (b) { b.onclick = function () { FT.UI.cardDetail(b.dataset.card); }; });
    $('#gsBack').onclick = close;
    const cp = $('#gsCopy'); if (cp) cp.onclick = function () { copy(share); };
    const tier = GS.tier;
    $('#gsAgain').onclick = function () { close(); if (daily) GR.open(); else { G.guessStart(false); start(drawFree(tier), false, tier); } };
  }
  function close() {
    if (GS) { clearTimeout(GS.timer); clearTimeout(GS.lowT); }
    GS = null;
    FT.MapView.unmount();
    const ov = $('#ov'); ov.hidden = true; ov.innerHTML = ''; ov.className = 'ov';
    FT.UI.refresh();
  }
})(window.FT);
