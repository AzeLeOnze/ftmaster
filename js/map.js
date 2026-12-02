/* FTMaster — « Ma carte de France » : toutes les communes en points, celles de la collection allumées. */
(function (FT) {
  'use strict';
  const G = FT.G;
  const M = FT.MapView = {};
  let V = null;

  function hexRgb(h) { h = h.replace('#', ''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  const RC = FT.RARITIES.map(function (r) { return hexRgb(r.color); });

  // encarts d'outre-mer : une petite projection par territoire
  function insets() {
    const out = [];
    FT.DEPS.forEach(function (d) {
      if (!d.om) return;
      const ids = [];
      for (let i = 0; i < FT.N; i++) if (FT.DEPI[i] === d.i) ids.push(i);
      let a = 1e9, b = -1e9, c = 1e9, e = -1e9;
      ids.forEach(function (i) { const la = FT.LAT[i], lo = FT.LON[i]; if (la < a) a = la; if (la > b) b = la; if (lo < c) c = lo; if (lo > e) e = lo; });
      const kx = Math.cos(((a + b) / 2000) * Math.PI / 180);
      const sp = Math.max((e - c) * kx, b - a, 1) * 1.25;
      out.push({ d: d, ids: ids, f: function (i) { return [0.5 + (((FT.LON[i] - c) * kx) - (e - c) * kx / 2) / sp, 0.5 - ((FT.LAT[i] - a) - (b - a) / 2) / sp]; } });
    });
    return out;
  }
  let INS = null;

  M.mount = function (box, opts) {
    opts = opts || {};
    INS = INS || insets();
    box.innerHTML = '<canvas class="mapCv"></canvas><div class="mapTip" hidden></div>'
      + '<div class="mapZoom"><button class="iconbtn" data-z="1" aria-label="Zoomer">+</button><button class="iconbtn" data-z="-1" aria-label="Dézoomer">−</button><button class="iconbtn" data-z="0" aria-label="Recentrer">' + FT.icon('compass') + '</button></div>';
    const cv = box.querySelector('canvas'), cx = cv.getContext('2d');
    V = { box: box, cv: cv, cx: cx, s: 1, tx: 0, ty: 0, W: 0, H: 0, size: 0, ox: 0, oy: 0, only: !!opts.only, hl: opts.highlight || null };
    const owned = new Uint8Array(FT.N);   // 0 = non, sinon rareté + 1
    G.ownedIds().forEach(function (id) { const i = FT.idx(id); owned[i] = FT.RAR[i] + 1; });
    V.owned = owned;
    function fit() {
      const r = box.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      V.W = r.width; V.H = r.height;
      cv.width = Math.round(V.W * dpr); cv.height = Math.round(V.H * dpr);
      cv.style.width = V.W + 'px'; cv.style.height = V.H + 'px';
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const insetW = V.W > 640 ? 92 : 0;
      V.size = Math.min(V.W - insetW - 16, V.H - (insetW ? 16 : 86));
      V.ox = insetW + (V.W - insetW - V.size) / 2; V.oy = insetW ? (V.H - V.size) / 2 : 8;
      V.insetW = insetW;
      draw();
    }
    V.fit = fit;
    fit();
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(box);
    V.ro = ro;
    // interactions : glisser, molette, pincer, toucher une commune
    const pts = new Map();
    let drag = null, moved = false, pinch = null;
    cv.addEventListener('pointerdown', function (e) {
      cv.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      moved = false;
      if (pts.size === 1) drag = [e.clientX, e.clientY, V.tx, V.ty];
      if (pts.size === 2) { const p = Array.from(pts.values()); pinch = [Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), V.s]; }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2 && pinch) {
        const p = Array.from(pts.values()), d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
        const r = cv.getBoundingClientRect();
        zoomAt((p[0][0] + p[1][0]) / 2 - r.left, (p[0][1] + p[1][1]) / 2 - r.top, pinch[1] * d / pinch[0] / V.s);
        moved = true;
      } else if (drag) {
        const dx = e.clientX - drag[0], dy = e.clientY - drag[1];
        if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
        V.tx = drag[2] + dx; V.ty = drag[3] + dy; draw();
      }
    });
    function up(e) {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (!pts.size) {
        if (!moved && drag) pick(e);
        drag = null;
      }
    }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.25 : 0.8);
    }, { passive: false });
    box.querySelectorAll('[data-z]').forEach(function (b) {
      b.onclick = function () {
        const z = +b.dataset.z;
        if (!z) { V.s = 1; V.tx = 0; V.ty = 0; draw(); return; }
        zoomAt(V.W / 2, V.H / 2, z > 0 ? 1.6 : 0.625);
      };
    });
  };
  M.unmount = function () { if (V && V.ro) V.ro.disconnect(); V = null; };
  M.setOnly = function (v) { if (V) { V.only = v; draw(); } };
  M.focus = function (id) {
    if (!V) return;
    const i = FT.idx(id);
    V.hl = i;
    if (!FT.isOM(i)) {
      const p = FT.projI(i);
      V.s = 4;
      V.tx = V.W / 2 - V.ox - p[0] * V.size * V.s;
      V.ty = V.H / 2 - V.oy - p[1] * V.size * V.s;
    }
    draw();
  };
  function zoomAt(x, y, f) {
    const ns = FT.clamp(V.s * f, 1, 40);
    f = ns / V.s;
    V.tx = x - V.ox - (x - V.ox - V.tx) * f;
    V.ty = y - V.oy - (y - V.oy - V.ty) * f;
    V.s = ns;
    if (V.s === 1) { V.tx = 0; V.ty = 0; }
    draw();
  }
  function scr(p) { return [V.ox + V.tx + p[0] * V.size * V.s, V.oy + V.ty + p[1] * V.size * V.s]; }
  function insetRect(k) {
    if (V.insetW) return [8, 8 + k * ((V.H - 16) / 10), 76, (V.H - 16) / 10 - 6];
    const w = (V.W - 16) / 5;
    return [8 + (k % 5) * w, V.H - 76 + Math.floor(k / 5) * 38, w - 6, 34];
  }
  function draw() {
    if (!V) return;
    const cx = V.cx, owned = V.owned;
    cx.clearRect(0, 0, V.W, V.H);
    const dot = Math.max(1.1, Math.min(3, 0.9 + V.s * 0.18));
    FT.projAll();
    const PX = FT.PX, PY = FT.PY, OMI = FT.OMI, k0 = V.size * V.s, ax = V.ox + V.tx, ay = V.oy + V.ty, W = V.W + 2, H = V.H + 2, hd = dot / 2;
    // communes non possédées
    if (!V.only) {
      cx.fillStyle = 'rgba(190,200,255,.24)';
      for (let i = 0; i < FT.N; i++) {
        if (owned[i] || OMI[i]) continue;
        const x = ax + PX[i] * k0, y = ay + PY[i] * k0;
        if (x < -2 || y < -2 || x > W || y > H) continue;
        cx.fillRect(x - hd, y - hd, dot, dot);
      }
    }
    // communes possédées : halo + point de la couleur de la rareté
    const R2 = 2.2 + V.s * 0.25;
    cx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < FT.N; i++) {
      if (!owned[i] || OMI[i]) continue;
      const p = [ax + PX[i] * k0, ay + PY[i] * k0];
      if (p[0] < -10 || p[1] < -10 || p[0] > V.W + 10 || p[1] > V.H + 10) continue;
      const c = RC[owned[i] - 1], big = owned[i] - 1 >= 3 ? 2.2 : 1;
      cx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',.22)';
      cx.beginPath(); cx.arc(p[0], p[1], R2 * 2.2 * big, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',.95)';
      cx.beginPath(); cx.arc(p[0], p[1], R2 * 0.6 * big, 0, Math.PI * 2); cx.fill();
    }
    cx.globalCompositeOperation = 'source-over';
    // encarts d'outre-mer
    cx.font = '600 9px Outfit, sans-serif';
    INS.forEach(function (o, k) {
      const r = insetRect(k);
      cx.fillStyle = 'rgba(20,22,60,.65)'; cx.strokeStyle = 'rgba(255,255,255,.12)';
      cx.beginPath(); if (cx.roundRect) cx.roundRect(r[0], r[1], r[2], r[3], 6); else cx.rect(r[0], r[1], r[2], r[3]); cx.fill(); cx.stroke();
      const sz = Math.min(r[2], r[3]) - 8, ox = r[0] + (r[2] - sz) / 2, oy = r[1] + (r[3] - sz) / 2;
      o.ids.forEach(function (i) {
        const p = o.f(i), x = ox + p[0] * sz, y = oy + p[1] * sz;
        if (owned[i]) { const c = RC[owned[i] - 1]; cx.fillStyle = 'rgb(' + c + ')'; cx.beginPath(); cx.arc(x, y, 2, 0, Math.PI * 2); cx.fill(); }
        else if (!V.only) { cx.fillStyle = 'rgba(190,200,255,.3)'; cx.fillRect(x - 0.7, y - 0.7, 1.4, 1.4); }
      });
      cx.fillStyle = 'rgba(255,255,255,.55)';
      cx.fillText(o.d.code, r[0] + 4, r[1] + 10);
    });
    // commune mise en avant
    if (V.hl != null) {
      let p = null;
      if (FT.isOM(V.hl)) {
        INS.forEach(function (o, k) { if (o.ids.indexOf(V.hl) >= 0) { const r = insetRect(k), sz = Math.min(r[2], r[3]) - 8, q = o.f(V.hl); p = [r[0] + (r[2] - sz) / 2 + q[0] * sz, r[1] + (r[3] - sz) / 2 + q[1] * sz]; } });
      } else p = scr(FT.projI(V.hl));
      if (p) {
        cx.strokeStyle = '#fff'; cx.lineWidth = 2;
        cx.beginPath(); cx.arc(p[0], p[1], 9, 0, Math.PI * 2); cx.stroke();
        cx.strokeStyle = 'rgba(255,255,255,.4)'; cx.beginPath(); cx.arc(p[0], p[1], 15, 0, Math.PI * 2); cx.stroke();
      }
    }
  }
  M.draw = draw;
  function pick(e) {
    const r = V.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bd = 14 * 14;
    for (let i = 0; i < FT.N; i++) {
      if (FT.isOM(i) || (V.only && !V.owned[i])) continue;
      const p = scr(FT.projI(i)), d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
      if (d < bd || (d < bd * 1.8 && V.owned[i] && !V.owned[best])) { bd = d; best = i; }
    }
    INS.forEach(function (o, k) {
      const rr = insetRect(k);
      if (x < rr[0] || y < rr[1] || x > rr[0] + rr[2] || y > rr[1] + rr[3]) return;
      const sz = Math.min(rr[2], rr[3]) - 8;
      o.ids.forEach(function (i) {
        const q = o.f(i), px = rr[0] + (rr[2] - sz) / 2 + q[0] * sz, py = rr[1] + (rr[3] - sz) / 2 + q[1] * sz;
        const d = (px - x) * (px - x) + (py - y) * (py - y);
        if (d < bd) { bd = d; best = i; }
      });
    });
    if (best == null) return;
    V.hl = best; draw();
    FT.UI.cardDetail(FT.codeOf(best));
  }
})(window.FT);
