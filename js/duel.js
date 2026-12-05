/* FTMaster — les duels de communes (5 manches, une épreuve par manche : population, altitude, superficie…)
 * et le Grand Tour (21 étapes autour de la France, arrivée à Paris). */
(function (FT) {
  'use strict';
  const $ = FT.$, G = FT.G, S = FT.Snd, A = FT.Art;
  const Duel = FT.Duel = {};

  /* ---------- adversaires ---------- */
  const RIVALS = [
    ['Gaspard', 'le Cartographe', 'compass'], ['Margaux', 'des Calanques', 'wave'], ['Yann', 'l’Armoricain', 'wave'], ['Inès', 'la Vigneronne', 'heart'],
    ['Baptiste', 'du Beffroi', 'tower'], ['Lucie', 'la Montagnarde', 'mountain'], ['Théo', 'des Volcans', 'rise'], ['Rose', 'de Provence', 'sparkle'],
    ['Nathan', 'le Navigateur', 'compass'], ['Camille', 'l’Archiviste', 'cards'], ['Léon', 'du Bocage', 'heart'], ['Jade', 'des Îles', 'palm'],
    ['Hugo', 'le Maire', 'flag'], ['Zoé', 'la Préfète', 'star'], ['Anouk', 'des Marais', 'wave'], ['Malo', 'le Corsaire', 'wave'],
    ['Élise', 'la Géomètre', 'area'], ['Sacha', 'le Recenseur', 'people'], ['Louise', 'des Remparts', 'tower'], ['Victor', 'le Grand Voyageur', 'bike']
  ];
  function avatar(icon, color) {
    return '<span class="ava" style="--ac:' + (color || '#7c8cff') + '">' + FT.icon(icon) + '</span>';
  }
  Duel.avatar = avatar;

  // choisit des cartes qui se complètent (pas cinq fois la même force)
  function genDeck(theme, rars, R, lv, fin) {
    const deck = [], best = FT.CRIT.map(function () { return 0; }), used = {};
    rars.slice().sort(function (a, b) { return b - a; }).forEach(function (r) {
      let pick = null, pv = -1;
      for (let k = 0; k < 7; k++) {
        const i = FT.pickCard(theme, r, R);
        if (used[i]) continue;
        let v = 0;
        FT.CRIT.forEach(function (c, ci) { v += Math.max(0, FT.power(c.id, i, lv, fin) - best[ci]); });
        if (v > pv) { pv = v; pick = i; }
      }
      if (pick == null) pick = FT.pickCard(theme, r, R);
      used[pick] = 1;
      deck.push({ i: pick, lv: lv, fin: fin });
      FT.CRIT.forEach(function (c, ci) { best[ci] = Math.max(best[ci], FT.power(c.id, pick, lv, fin)); });
    });
    return deck;
  }

  // adversaire du duel libre, à la mesure du joueur
  Duel.freeOpponent = function () {
    const lv = G.level(), R = Math.random;
    const rv = FT.pick(RIVALS, R), alb = FT.pick(FT.ALBUMS, R);
    const tier = lv < 4 ? 0 : lv < 10 ? 1 : lv < 18 ? 2 : lv < 30 ? 3 : lv < 50 ? 4 : 5;
    const RT = [[0, 0, 0, 1, 1], [0, 0, 1, 1, 2], [0, 1, 1, 2, 2], [1, 1, 2, 2, 3], [1, 2, 2, 3, 3], [2, 2, 3, 3, 4]][tier];
    const clv = 1 + Math.min(4, Math.floor(lv / 12));
    return {
      name: rv[0] + ' ' + rv[1], icon: rv[2], color: alb.color, from: alb.name, tier: tier,
      deck: genDeck('a:' + alb.id, RT, R, clv, lv >= 30 && R() < 0.4 ? 1 : 0),
      skill: 0.35 + tier * 0.11
    };
  };

  /* ---------- le Grand Tour ---------- */
  const T = function (n, name, place, alb, rival, icon, crits, rars, lv, fin, skill) {
    return { n: n, name: name, place: place, alb: alb, rival: rival, icon: icon, crits: crits, rars: rars, lv: lv, fin: fin || 0, skill: skill, boss: n % 7 === 0 };
  };
  FT.TOUR = [
    T(1, 'Le Grand Départ', 'Brest', 'bre', 'Yann l’Armoricain', 'wave', ['pop', 'surf', 'north', 'name', 'calm'], [0, 0, 0, 0, 1], 1, 0, 0.25),
    T(2, 'Les Bords de Loire', 'Nantes', 'pdl', 'Anouk des Marais', 'wave', ['pop', 'south', 'dens', 'surf', 'name'], [0, 0, 0, 1, 1], 1, 0, 0.3),
    T(3, 'Les Falaises d’Étretat', 'Étretat', 'nor', 'Malo le Corsaire', 'wave', ['north', 'calm', 'alt', 'pop', 'surf'], [0, 0, 1, 1, 1], 1, 0, 0.35),
    T(4, 'Les Beffrois du Nord', 'Arras', 'hdf', 'Baptiste du Beffroi', 'tower', ['north', 'dens', 'pop', 'name', 'north'], [0, 1, 1, 1, 2], 1, 0, 0.4),
    T(5, 'Les Coteaux de Champagne', 'Épernay', 'ge', 'Inès la Vigneronne', 'heart', ['surf', 'calm', 'pop', 'dens', 'alt'], [0, 1, 1, 2, 2], 1, 0, 0.45),
    T(6, 'La Route des Vins d’Alsace', 'Colmar', 'ge', 'Louise des Remparts', 'tower', ['name', 'alt', 'dens', 'north', 'pop'], [1, 1, 1, 2, 2], 2, 0, 0.5),
    T(7, 'Les Lacs du Jura', 'Lons-le-Saunier', 'bfc', 'Élise la Géomètre', 'area', ['alt', 'surf', 'calm', 'name', 'pop'], [1, 1, 2, 2, 3], 2, 1, 0.55),
    T(8, 'L’Étape reine des Alpes', 'Chamonix-Mont-Blanc', 'ara', 'Lucie la Montagnarde', 'mountain', ['alt', 'calm', 'alt', 'surf', 'south'], [1, 1, 2, 2, 3], 2, 0, 0.58),
    T(9, 'Lyon, capitale des Gaules', 'Lyon', 'ara', 'Camille l’Archiviste', 'cards', ['pop', 'dens', 'name', 'alt', 'surf'], [1, 2, 2, 3, 3], 2, 0, 0.6),
    T(10, 'La Côte d’Azur', 'Nice', 'paca', 'Rose de Provence', 'sparkle', ['south', 'dens', 'pop', 'alt', 'calm'], [1, 2, 2, 3, 3], 2, 1, 0.63),
    T(11, 'L’Île de Beauté', 'Ajaccio', 'cor', 'Margaux des Calanques', 'wave', ['south', 'alt', 'calm', 'surf', 'name'], [1, 2, 2, 3, 3], 3, 0, 0.66),
    T(12, 'Les Cols des Pyrénées', 'Bagnères-de-Luchon', 'occ', 'Théo des Volcans', 'mountain', ['alt', 'south', 'alt', 'calm', 'surf'], [2, 2, 2, 3, 3], 3, 0, 0.69),
    T(13, 'Le Pays basque', 'Biarritz', 'na', 'Nathan le Navigateur', 'compass', ['south', 'name', 'alt', 'pop', 'dens'], [2, 2, 3, 3, 3], 3, 1, 0.72),
    T(14, 'Les Îles du bout du monde', 'Saint-Denis', 'om', 'Jade des Îles', 'palm', ['south', 'surf', 'alt', 'pop', 'dens'], [1, 2, 2, 3, 3], 2, 1, 0.75),
    T(15, 'La Ville rose', 'Toulouse', 'occ', 'Sacha le Recenseur', 'people', ['pop', 'dens', 'south', 'name', 'surf'], [2, 2, 3, 3, 3], 3, 0, 0.78),
    T(16, 'Les Vignobles du Bordelais', 'Saint-Émilion', 'na', 'Léon du Bocage', 'heart', ['surf', 'pop', 'calm', 'name', 'north'], [2, 3, 3, 4, 4], 4, 1, 0.81),
    T(17, 'Les Châteaux de la Loire', 'Chambord', 'cvl', 'Zoé la Préfète', 'crown', ['name', 'calm', 'surf', 'dens', 'pop'], [2, 2, 3, 3, 4], 3, 1, 0.84),
    T(18, 'La Chaîne des Puys', 'Clermont-Ferrand', 'ara', 'Hugo le Maire', 'rise', ['alt', 'calm', 'surf', 'north', 'name'], [3, 3, 3, 4, 4], 4, 1, 0.87),
    T(19, 'Les Jardins de Versailles', 'Versailles', 'idf', 'Gaspard le Cartographe', 'compass', ['pop', 'dens', 'name', 'calm', 'north'], [3, 3, 4, 4, 4], 4, 2, 0.9),
    T(20, 'La Montée vers Paris', 'Saint-Denis', 'idf', 'Victor le Grand Voyageur', 'bike', ['pop', 'dens', 'surf', 'alt', 'name'], [3, 4, 4, 4, 4], 4, 0, 0.93),
    T(21, 'Les Champs-Élysées', 'Paris', 'idf', 'La Gardienne de la Capitale', 'crown', ['pop', 'south', 'alt', 'surf', 'north'], null, 5, 1, 0.97)
  ];
  const FINAL_DECK = ['13055', '69123', '31555', '06088', '44109'];   // Marseille, Lyon, Toulouse, Nice, Nantes
  Duel.stageOpponent = function (n) {
    const s = FT.TOUR[n - 1], alb = FT.album(s.alb);
    const R = FT.rng('tour:' + n + ':' + (G.tourWins(n) || 0));
    const deck = s.rars ? genDeck('a:' + s.alb, s.rars, R, s.lv, s.fin) : FINAL_DECK.map(function (id) { return { i: FT.idx(id), lv: s.lv, fin: s.fin }; });
    return { name: s.rival, icon: s.icon, color: s.n === 21 ? '#fff4c2' : alb.color, from: s.place, deck: deck, skill: s.skill, stage: s };
  };
  Duel.stageReward = function (n, first) {
    const s = FT.TOUR[n - 1];
    if (!first) return { ecus: 40 + 10 * n, xp: 40 + 5 * n, pack: null };
    return { ecus: 150 + 40 * n, xp: 100 + 30 * n, pack: s.boss ? 'tricolore' : 'decouverte', paris: n === 21 };
  };

  /* ---------- le moteur ---------- */
  let D = null;
  function powerOf(side, card, cid) { return FT.power(cid, card.i, card.lv, card.fin); }
  // l'adversaire répartit ses cartes sur les épreuves restantes (toutes les permutations, avec une part de hasard selon son talent)
  function aiChoose() {
    const hand = D.opp.hand.filter(function (c) { return !c.used; });
    const crits = D.crits.slice(D.round);
    const noise = (1 - D.opp.skill) * 30;
    const P = hand.map(function (c) { return crits.map(function (cid) { return powerOf('o', c, cid) + (Math.random() - 0.5) * noise; }); });
    let best = -1e9, bestFirst = 0;
    const n = hand.length;
    const perm = [];
    const usedK = new Array(n).fill(false);
    (function rec(k, sum) {
      if (k === n) { if (sum > best) { best = sum; bestFirst = perm[0]; } return; }
      for (let j = 0; j < n; j++) {
        if (usedK[j]) continue;
        usedK[j] = true; perm.push(j);
        // gagner une épreuve compte plus que d'y être très fort
        const p = P[j][k];
        rec(k + 1, sum + Math.min(p, 85) + p * 0.15);
        perm.pop(); usedK[j] = false;
      }
    })(0, 0);
    return hand[bestFirst];
  }
  function newCrit(exclude) {
    const pool = FT.CRIT.filter(function (c) { return exclude.indexOf(c.id) < 0; });
    return FT.pick(pool.length ? pool : FT.CRIT).id;
  }

  Duel.start = function (opts) {
    const deck = G.playDeck();
    if (deck.length < 5) { FT.UI.toast('Il te faut au moins 5 communes pour un duel. Ouvre des pochettes !', 'info'); return; }
    const opp = opts.opp;
    D = {
      mode: opts.mode, stage: opts.stage || 0,
      crits: opts.crits ? opts.crits.slice() : FT.shuffle(FT.CRIT.map(function (c) { return c.id; })).slice(0, 5),
      me: { hand: deck.map(function (id) { return { id: id, i: FT.idx(id), lv: G.lv(id), fin: G.bestFin(id), used: false }; }) },
      opp: { name: opp.name, icon: opp.icon, color: opp.color, from: opp.from, skill: opp.skill, hand: opp.deck.map(function (c) { return { i: c.i, id: FT.codeOf(c.i), lv: c.lv, fin: c.fin, used: false }; }) },
      round: 0, score: [0, 0], log: [], spell: true, busy: false, sel: null
    };
    render();
  };

  function critBanner(cid, small) {
    const c = FT.crit(cid);
    return '<div class="crit' + (small ? ' sm' : '') + '">' + FT.icon(c.icon) + '<div><b>' + c.name + '</b>' + (small ? '' : '<span>La commune ' + c.verb + ' l’emporte</span>') + '</div></div>';
  }
  function presenceTitle() { return D.mode === 'tour' ? 'Grand Tour · étape ' + D.stage + ' : ' + FT.TOUR[D.stage - 1].name : 'Duel contre ' + D.opp.name; }
  function render() {
    const ov = $('#ov');
    ov.hidden = false; ov.className = 'ov duel';
    FT.UI.presence(presenceTitle(), 'Manche ' + Math.min(5, D.round + 1) + ' sur 5 · ' + D.score[0] + ' – ' + D.score[1]);
    const cid = D.crits[D.round];
    let me = '', op = '';
    D.opp.hand.forEach(function (c) { op += '<div class="oslot' + (c.used ? ' used' : '') + '">' + (c.used ? A.card(c.i, { lv: c.lv, fin: c.fin, nofx: true }) : A.back(G.back())) + '</div>'; });
    D.me.hand.forEach(function (c, k) {
      const p = powerOf('m', c, cid);
      me += '<button class="hslot' + (c.used ? ' used' : '') + (D.sel === k ? ' sel' : '') + '" data-k="' + k + '" ' + (c.used ? 'disabled' : '') + '>'
        + A.card(c.i, { lv: c.lv, fin: c.fin, nofx: true }) + (c.used ? '' : '<span class="pow">' + Math.round(p) + '</span>') + '</button>';
    });
    const dots = D.crits.map(function (x, k) { const l = D.log[k]; return '<i class="' + (l ? (l.w > 0 ? 'w' : l.w < 0 ? 'l' : 'd') : k === D.round ? 'cur' : '') + '" title="' + FT.crit(x).name + '"></i>'; }).join('');
    ov.innerHTML = '<div class="dTop">'
      + '<button class="iconbtn" id="dQuit" aria-label="Abandonner">' + FT.icon('close') + '</button>'
      + '<div class="dVs"><div class="dSide me">' + avatar('user', '#7c8cff') + '<div><b>' + FT.esc(G.name()) + '</b><small>Niv. ' + G.level() + '</small></div><span class="dSc">' + D.score[0] + '</span></div>'
      + '<div class="dDots">' + dots + '</div>'
      + '<div class="dSide op"><span class="dSc">' + D.score[1] + '</span><div><b>' + FT.esc(D.opp.name) + '</b><small>' + FT.esc(D.opp.from) + '</small></div>' + avatar(D.opp.icon, D.opp.color) + '</div></div>'
      + '</div>'
      + '<div class="dOpp">' + op + '</div>'
      + '<div class="dMid"><div class="dCrit">' + critBanner(cid) + (D.round < 4 ? '<div class="dNext">Ensuite : ' + critBanner(D.crits[D.round + 1], true) + '</div>' : '<div class="dNext">Dernière manche</div>') + '</div>'
      + '<div class="dArena" id="dArena"></div>'
      + '<div class="dAct">' + (D.spell ? '<button class="btn ghost sm" id="dSpell">' + FT.icon('wand') + ' Sortilège : changer l’épreuve</button>' : '') + '<span class="hint" id="dHint">' + (D.sel == null ? 'Choisis la commune à envoyer' : 'Touche encore pour l’envoyer') + '</span></div></div>'
      + '<div class="dHand">' + me + '</div>';
    FT.$$('.hslot', ov).forEach(function (b) {
      b.onclick = function () {
        if (D.busy) return;
        const k = +b.dataset.k;
        if (D.sel === k) { play(k); return; }
        D.sel = k; S.click();
        FT.$$('.hslot', ov).forEach(function (x) { x.classList.toggle('sel', +x.dataset.k === k); });
        $('#dHint').textContent = 'Touche encore pour l’envoyer';
      };
      b.ondblclick = function () { if (!D.busy) play(+b.dataset.k); };
    });
    $('#dQuit').onclick = function () {
      FT.UI.confirm('Abandonner le duel ?', 'La partie sera comptée comme perdue.', 'Abandonner', function () { finish(true); });
    };
    const sp = $('#dSpell');
    if (sp) sp.onclick = function () {
      if (D.busy) return;
      D.spell = false;
      D.crits[D.round] = newCrit(D.crits);
      S.magic();
      render();
      const el = $('.dCrit .crit'); if (el) el.classList.add('pop');
    };
  }

  function play(k) {
    const mine = D.me.hand[k];
    if (!mine || mine.used) return;
    D.busy = true; D.sel = null;
    const cid = D.crits[D.round], C = FT.crit(cid);
    const theirs = aiChoose();
    mine.used = true; theirs.used = true;
    const pm = powerOf('m', mine, cid), po = powerOf('o', theirs, cid);
    const vm = C.val(mine.i), vo = C.val(theirs.i);
    let w = pm > po ? 1 : pm < po ? -1 : 0;
    if (!w) w = C.low ? (vm < vo ? 1 : vm > vo ? -1 : 0) : (vm > vo ? 1 : vm < vo ? -1 : 0);
    D.log.push({ cid: cid, me: mine.id, op: theirs.id, pm: pm, po: po, w: w });
    if (w > 0) D.score[0]++; else if (w < 0) D.score[1]++;
    const ar = $('#dArena');
    ar.innerHTML = '<div class="clash">'
      + '<div class="cside me' + (w > 0 ? ' win' : w < 0 ? ' lose' : '') + '">' + A.card(mine.i, { lv: mine.lv, fin: mine.fin }) + '<div class="cval"><b>' + C.fmt(vm) + '</b><span>Puissance ' + Math.round(pm) + '</span></div></div>'
      + '<div class="vs">VS</div>'
      + '<div class="cside op' + (w < 0 ? ' win' : w > 0 ? ' lose' : '') + '"><div class="flipper"><div class="fb">' + A.back(G.back()) + '</div><div class="ff">' + A.card(theirs.i, { lv: theirs.lv, fin: theirs.fin }) + '</div></div><div class="cval"><b>' + C.fmt(vo) + '</b><span>Puissance ' + Math.round(po) + '</span></div></div>'
      + '</div>';
    FT.$$('.hslot', $('#ov')).forEach(function (b) { b.disabled = true; });
    S.whoosh();
    const fast = G.settings().fast;
    setTimeout(function () {
      const fl = $('.flipper', ar); if (fl) fl.classList.add('on');
      S.flip(FT.card(theirs.i).r);
    }, fast ? 250 : 650);
    setTimeout(function () {
      ar.classList.add('done');
      FT.$$('.cval', ar).forEach(function (x) { x.classList.add('on'); });
      S.clash();
      setTimeout(function () { if (w > 0) S.good(); else if (w < 0) S.bad(); }, 200);
      const res = document.createElement('div');
      res.className = 'rres ' + (w > 0 ? 'w' : w < 0 ? 'l' : 'd');
      res.textContent = w > 0 ? 'Manche gagnée !' : w < 0 ? 'Manche perdue' : 'Égalité parfaite';
      ar.appendChild(res);
    }, fast ? 600 : 1350);
    setTimeout(function () {
      D.round++;
      D.busy = false;
      if (D.round >= 5) finish(false); else render();
    }, fast ? 1500 : 3000);
  }

  function finish(quit) {
    const win = !quit && D.score[0] > D.score[1], draw = !quit && D.score[0] === D.score[1];
    if (!quit) FT.UI.presence(presenceTitle(), (win ? 'Victoire ' : draw ? 'Égalité ' : 'Défaite ') + D.score[0] + ' – ' + D.score[1]);
    let rw;
    if (D.mode === 'tour') {
      const first = win && G.tourBest() < D.stage;
      rw = win ? Duel.stageReward(D.stage, first) : { ecus: quit ? 0 : 25, xp: quit ? 0 : 25 };
      rw.first = first;
    } else {
      const t = (D.opp.skill - 0.35) / 0.11;
      rw = win ? { ecus: 90 + 25 * t, xp: 70 + 20 * t } : draw ? { ecus: 40, xp: 35 } : { ecus: quit ? 0 : 20, xp: quit ? 0 : 20 };
    }
    rw.ecus = Math.round(rw.ecus); rw.xp = Math.round(rw.xp);
    const out = G.duelResult({ win: win, draw: draw, mode: D.mode, stage: D.stage, ecus: rw.ecus, xp: rw.xp, pack: win ? rw.pack : null });
    let paris = false;
    if (win && rw.paris && !G.own('75056')) { G.addCard('75056', 2, true); paris = true; }
    const ov = $('#ov');
    if (win) S.win(); else if (!quit) S.lose();
    const recap = D.log.map(function (l) {
      const C = FT.crit(l.cid);
      return '<div class="rl ' + (l.w > 0 ? 'w' : l.w < 0 ? 'l' : 'd') + '">' + FT.icon(C.icon) + '<span>' + C.name + '</span><b>' + FT.esc(FT.card(l.me).name) + '</b><i>' + Math.round(l.pm) + ' – ' + Math.round(l.po) + '</i><b>' + FT.esc(FT.card(l.op).name) + '</b></div>';
    }).join('');
    ov.innerHTML = '<div class="dEnd ' + (win ? 'win' : draw ? 'draw' : 'lose') + '">'
      + '<div class="dEndT">' + (win ? (D.mode === 'tour' && D.stage === 21 ? 'Maillot jaune !' : 'Victoire !') : draw ? 'Match nul' : quit ? 'Abandon' : 'Défaite') + '</div>'
      + '<div class="dEndS">' + D.score[0] + ' – ' + D.score[1] + '</div>'
      + (D.mode === 'tour' ? '<div class="dEndSub">Étape ' + D.stage + ' · ' + FT.esc(FT.TOUR[D.stage - 1].name) + '</div>' : '<div class="dEndSub">contre ' + FT.esc(D.opp.name) + '</div>')
      + (recap ? '<div class="recap">' + recap + '</div>' : '')
      + '<div class="rewards">' + (rw.ecus ? '<span>' + FT.ecu(rw.ecus) + '</span>' : '') + (rw.xp ? '<span class="xpv">+' + FT.fmt(rw.xp) + ' XP</span>' : '')
      + (win && rw.pack ? '<span class="pk" style="--pc:' + FT.PACKS[rw.pack].color + '">' + FT.icon('pack') + ' ' + FT.PACKS[rw.pack].name + '</span>' : '')
      + (out.firstWin ? '<span class="pk" style="--pc:#6d8bff">' + FT.icon('gift') + ' Première victoire du jour : +1 Découverte</span>' : '') + '</div>'
      + (paris ? '<div class="parisWin"><p>La Gardienne te remet la clé de la capitale…</p>' + A.card('75056', { fin: 2 }) + '</div>' : '')
      + '<div class="dEndB">' + (D.mode === 'tour' ? '<button class="btn' + (win && D.stage === 21 ? ' primary' : '') + '" id="dBack">Retour au Grand Tour</button>' + (win ? (D.stage < 21 ? '<button class="btn primary" id="dNextSt">Étape suivante</button>' : '') : '<button class="btn primary" id="dAgain">Rejouer l’étape</button>')
        : '<button class="btn" id="dBack">Retour</button><button class="btn primary" id="dAgain">Nouveau duel</button>') + '</div>'
      + '</div>';
    if (win && FT.FX) setTimeout(function () { FT.FX.burstAt(innerWidth / 2, innerHeight * 0.3, paris ? 6 : 3); }, 100);
    const close = function () { ov.hidden = true; ov.innerHTML = ''; ov.className = 'ov'; FT.UI.refresh(); };
    $('#dBack').onclick = function () { close(); FT.UI.go(D.mode === 'tour' ? 'tour' : 'play'); };
    const ag = $('#dAgain');
    if (ag) ag.onclick = function () { const m = D.mode, s = D.stage; close(); if (m === 'tour') Duel.startStage(s); else Duel.startFree(); };
    const nx = $('#dNextSt');
    if (nx) nx.onclick = function () { const s = D.stage + 1; close(); Duel.preview(s); };
    if (paris) setTimeout(function () { FT.Snd.reveal(6); }, 400);
  }

  Duel.startFree = function () {
    const o = Duel.freeOpponent();
    Duel.start({ mode: 'free', opp: o });
  };
  Duel.startStage = function (n) {
    if (n !== G.tourBest() + 1 || n > 21) return;
    const o = Duel.stageOpponent(n);
    Duel.start({ mode: 'tour', stage: n, opp: o, crits: o.stage.crits });
  };
  // fiche de l'étape avant le départ
  Duel.preview = function (n) {
    const s = FT.TOUR[n - 1];
    if (!s || n !== G.tourBest() + 1) { FT.UI.go('tour'); return; }
    const rw = Duel.stageReward(n, true);
    const alb = FT.album(s.alb);
    FT.UI.modal('<div class="stPrev" style="--ac:' + (n === 21 ? '#ffd36b' : alb.color) + '">'
      + '<div class="stNo">Étape ' + n + (s.boss ? ' · <b>' + (n === 21 ? 'Finale' : 'Étape de gala') + '</b>' : '') + '</div>'
      + '<h2>' + FT.esc(s.name) + '</h2><p class="muted">Arrivée à ' + FT.esc(s.place) + ' · ' + FT.esc(n === 21 ? 'Paris' : alb.name) + '</p>'
      + '<div class="stRival">' + avatar(s.icon, n === 21 ? '#ffd36b' : alb.color) + '<div><b>' + FT.esc(s.rival) + '</b><small>' + (n === 21 ? 'Ses cartes : Marseille, Lyon, Toulouse, Nice et Nantes, toutes au niveau 5' : 'Ses communes viennent ' + FT.esc(FT.de(alb.name))) + '</small></div></div>'
      + '<div class="stCrits"><div class="muted sm">Les 5 épreuves, dans l’ordre</div>' + s.crits.map(function (c) { return critBanner(c, true); }).join('') + '</div>'
      + '<div class="rewards">' + FT.ecu(rw.ecus) + '<span class="xpv">+' + rw.xp + ' XP</span>' + (rw.pack ? '<span class="pk" style="--pc:' + FT.PACKS[rw.pack].color + '">' + FT.icon('pack') + ' ' + FT.PACKS[rw.pack].name + '</span>' : '') + (rw.paris && !G.own('75056') ? '<span class="pk" style="--pc:#fff4c2">' + FT.icon('crown') + ' La carte Paris</span>' : '') + '</div>'
      + '<div class="mBtns"><button class="btn" data-close>Plus tard</button><button class="btn" id="stDeck">' + FT.icon('deck') + ' Ma délégation</button><button class="btn primary" id="stGo">' + FT.icon('bike') + ' Prendre le départ</button></div></div>', { cls: 'wide' });
    $('#stGo').onclick = function () { FT.UI.closeModal(); Duel.startStage(n); };
    $('#stDeck').onclick = function () { FT.UI.closeModal(); FT.UI.go('deck'); };
  };
})(window.FT);
