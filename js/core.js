/* FTMaster — outils communs : espace de noms FT, hasard, stockage, temps, icônes, sons synthétisés. */
(function () {
  'use strict';
  const FT = window.FT = {};
  FT.VERSION = '0.2.13';
  FT.D = window.FTDATA;

  FT.$ = function (s, r) { return (r || document).querySelector(s); };
  FT.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  FT.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  FT.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  FT.fmt = function (n) { return Math.round(n).toLocaleString('fr-FR'); };
  FT.fmt1 = function (n, d) { return Number(n).toLocaleString('fr-FR', { maximumFractionDigits: d == null ? 1 : d, minimumFractionDigits: 0 }); };
  FT.plural = function (n, one, many) { return FT.fmt(n) + ' ' + (Math.abs(n) > 1 ? many : one); };
  FT.wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  // « de » à la française : d’Auxerre, du Havre, des Mureaux, de La Rochelle, de Brest
  FT.de = function (name) {
    name = String(name);
    const ART = { 'Hauts-de-France': 'des ', 'Pays de la Loire': 'des ', 'Grand Est': 'du ', 'Centre-Val de Loire': 'du ' };
    if (ART[name]) return ART[name] + name;
    if (/^Le /.test(name)) return 'du ' + name.slice(3);
    if (/^Les /.test(name)) return 'des ' + name.slice(4);
    if (/^[AEIOUYÂÀÉÈÊËÎÏÔÖÛÜŒaeiouyâàéèêëîïôöûüœ]/.test(name) || /^H[eéèêiyï]/.test(name)) return 'd’' + name;
    return 'de ' + name;
  };
  FT.norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/[-\s]+/g, ' ').trim(); };

  // hasard reproductible : le même texte donne toujours le même nombre
  FT.hash = function (str) {
    let h = 2166136261 >>> 0;
    str = String(str);
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return h >>> 0;
  };
  FT.rng = function (seed) {
    let a = (typeof seed === 'number' ? seed : FT.hash(seed)) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  FT.pick = function (a, r) { return a[Math.floor((r || Math.random)() * a.length)]; };
  FT.shuffle = function (a, r) {
    a = a.slice(); r = r || Math.random;
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  FT.weighted = function (items, wfn, r) {
    let tot = 0;
    items.forEach(function (x) { tot += Math.max(0, wfn(x)); });
    let v = (r || Math.random)() * tot;
    for (let i = 0; i < items.length; i++) { v -= Math.max(0, wfn(items[i])); if (v < 0) return items[i]; }
    return items[items.length - 1];
  };

  // temps
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  FT.dayKey = function (d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  FT.dayDiff = function (a, b) {
    const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 864e5);
  };
  FT.msToMidnight = function () { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).getTime() - n.getTime(); };
  FT.dur = function (ms) {
    const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    return h ? h + ' h ' + pad(m) : pad(m) + ':' + pad(ss);
  };
  FT.durLong = function (ms) {
    const m = Math.round(ms / 60000);
    if (m < 60) return m + ' min';
    const h = Math.floor(m / 60), r = m % 60;
    return h + ' h' + (r ? ' ' + pad(r) : '');
  };

  // stockage du navigateur (peut être bloqué : jamais d'erreur)
  FT.store = {
    get: function (k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  // petit bus d'évènements
  const subs = {};
  FT.on = function (ev, fn) { (subs[ev] = subs[ev] || []).push(fn); };
  FT.emit = function (ev, data) { (subs[ev] || []).forEach(function (fn) { try { fn(data); } catch (e) { console.error(e); } }); };

  /* ---------- icônes (24×24, une seule couleur) ---------- */
  const IC = {
    check: '<path d="M9.5 16.2 5.3 12l-1.6 1.6 5.8 5.8L21 7.9l-1.6-1.6z"/>',
    close: '<path d="M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z"/>',
    back: '<path d="M15.4 4.6 8 12l7.4 7.4 1.4-1.4-6-6 6-6z"/>',
    next: '<path d="M8.6 4.6 7.2 6l6 6-6 6 1.4 1.4L16 12z"/>',
    pack: '<path d="M6 2h12l1 3v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5zm1.4 2-.5 1.5h10.2L16.6 4zM7 7.5V20h10V7.5zm5 2.2 1.1 2.4 2.6.3-1.9 1.8.5 2.6-2.3-1.3-2.3 1.3.5-2.6-1.9-1.8 2.6-.3z"/>',
    cards: '<path d="M8 3h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm0 2v13h11V5zM3 7h1.5v13a1.5 1.5 0 0 0 1.5 1.5h11V23H6a3 3 0 0 1-3-3z"/>',
    play: '<path d="M7 4.5v15l12.5-7.5z"/>',
    shop: '<path d="M4 3h16l1.5 5a3 3 0 0 1-2.5 3.4V21H5v-9.6A3 3 0 0 1 2.5 8zm2.4 9.2V19h4v-5h3.2v5h4v-6.8a3 3 0 0 1-2.6-1.4 3 3 0 0 1-5 0 3 3 0 0 1-3.6 1.4z"/>',
    user: '<path d="M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 12c5 0 9 2.5 9 6v2H3v-2c0-3.5 4-6 9-6z"/>',
    home: '<path d="M12 3 2 11.5l1.3 1.5L5 11.6V21h5.5v-6h3v6H19v-9.4l1.7 1.4 1.3-1.5z"/>',
    duel: '<path d="M3 3h5l8 8-1.5 1.5L13 11l-6 6 1.5 1.5L7 20l-1.5-1.5L3 21l-1-1 2.5-2.5L3 16l1.5-1.5L6 16l6-6-1.5-1.5L12 7 5 3zm18 0v5l-3.5 3.5-3-3zM14 15.5l1.5-1.5 2 2 2.5-2.5 1 1-2.5 2.5 2 2-1.5 1.5-2-2L16.5 21l-1-1 2.5-2.5z"/>',
    quiz: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-.1 13.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM12 6c-2.2 0-3.8 1.3-4 3.4h2.3c.2-.9.8-1.4 1.7-1.4 1 0 1.6.6 1.6 1.4 0 .7-.4 1.1-1.3 1.7-1.2.7-1.7 1.5-1.6 2.9v.4h2.2v-.3c0-.8.3-1.2 1.3-1.8 1.1-.7 1.8-1.5 1.8-2.9C16 7.4 14.4 6 12 6z"/>',
    updown: '<path d="m12 2 6 7H6zm0 20-6-7h12z"/>',
    map: '<path d="M9 3 3 5.5v15.5l6-2.5 6 2.5 6-2.5V3l-6 2.5zm1 2.6 4 1.7v11.1l-4-1.7z"/>',
    pin: '<path d="M12 2a7 7 0 0 1 7 7c0 5.2-7 13-7 13S5 14.2 5 9a7 7 0 0 1 7-7zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/>',
    flag: '<path d="M5 2h2v20H5zm3 1h11l-2.5 4.5L19 12H8z"/>',
    bike: '<path d="M5.5 11a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm13-2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM14 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm-3.6 3.2L14 9.5h3v2h-3.6L12 10.4l-1.6 1.8 2.6 2.3V19h-2v-3.6L8 13.3a1.6 1.6 0 0 1 0-2.3z"/>',
    compass: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm4.2 3.8-2.6 5.8-5.8 2.6 2.6-5.8zM12 10.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/>',
    rise: '<path d="M12 2c.6 0 1 .4 1 1v1.1A8 8 0 0 1 19.9 11H21a1 1 0 1 1 0 2h-1.1A8 8 0 0 1 13 19.9V21a1 1 0 1 1-2 0v-1.1A8 8 0 0 1 4.1 13H3a1 1 0 1 1 0-2h1.1A8 8 0 0 1 11 4.1V3c0-.6.4-1 1-1zm0 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 3 3 3-3 3-3-3z"/>',
    fuse: '<path d="M12 2 4 6v6c0 5 3.4 9.3 8 10 4.6-.7 8-5 8-10V6zm-1 5h2v4h4v2h-4v4h-2v-4H7v-2h4z"/>',
    sell: '<path d="M21.4 11.6 12.4 2.6A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7c0 .6.2 1.1.6 1.4l9 9a2 2 0 0 0 2.8 0l7-7a2 2 0 0 0 0-2.8zM6.5 8A1.5 1.5 0 1 1 6.5 5a1.5 1.5 0 0 1 0 3z"/>',
    gift: '<path d="M20 7h-2.2A3 3 0 0 0 12 4.4 3 3 0 0 0 6.2 7H4a1 1 0 0 0-1 1v3h8V7h2v4h8V8a1 1 0 0 0-1-1zM9 7a1 1 0 1 1 1-1v1zm5 0V6a1 1 0 1 1 1 1zM4 13v7a1 1 0 0 0 1 1h6v-8zm9 0v8h6a1 1 0 0 0 1-1v-7z"/>',
    sound: '<path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/>',
    star: '<path d="m12 2 3 6.6 7.2.7-5.4 4.8 1.6 7.1L12 17.5l-6.4 3.7 1.6-7.1L1.8 9.3 9 8.6z"/>',
    sparkle: '<path d="M12 1.5c.6 4.6 2.4 7.5 7.5 8.6-5.1 1.1-6.9 4-7.5 8.6-.6-4.6-2.4-7.5-7.5-8.6 5.1-1.1 6.9-4 7.5-8.6zM19 15c.3 2 1 3 3 3.5-2 .5-2.7 1.5-3 3.5-.3-2-1-3-3-3.5 2-.5 2.7-1.5 3-3.5z"/>',
    link: '<path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14zM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
    deck: '<path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/>',
    search: '<path d="M10 3a7 7 0 0 1 5.6 11.2l5.6 5.6-1.4 1.4-5.6-5.6A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/>',
    people: '<path d="M9 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm7.5 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM9 13c3.9 0 7 1.8 7 4.5V20H2v-2.5C2 14.8 5.1 13 9 13zm7.6.2c3 .3 5.4 1.8 5.4 4.1V20h-4v-2.5c0-1.7-.5-3.1-1.4-4.3z"/>',
    area: '<path d="M3 3h7v2H5v5H3zm11 0h7v7h-2V5h-5zM3 14h2v5h5v2H3zm16 0h2v7h-7v-2h5zM8 8h8v8H8z"/>',
    mountain: '<path d="m9 4 4.5 7.2 2-3.2L23 20H1zm0 3.8L4.6 15l2.2-.8L9 15.8l2.4-1.6 1.6.7z"/>',
    density: '<path d="M3 21V9h5V4h8v8h5v9zm2-2h3v-2H5zm0-4h3v-2H5zm5 4h4v-2h-4zm0-4h4v-2h-4zm0-4h4V9h-4zm0-4h4V6h-4zm6 12h3v-2h-3zm0-4h3v-2h-3z"/>',
    north: '<path d="M12 2 19 21l-7-4-7 4zm0 5.2-3.6 9.9L12 15l3.6 2.1z"/>',
    south: '<path d="M12 22 5 3l7 4 7-4zm0-5.2 3.6-9.9L12 9 8.4 6.9z"/>',
    calm: '<path d="M12 3c-.8 2.7-2.5 4.4-5 5.2 2.5.8 4.2 2.5 5 5.2.8-2.7 2.5-4.4 5-5.2-2.5-.8-4.2-2.5-5-5.2zM5 14c-.4 1.5-1.4 2.5-3 3 1.6.5 2.6 1.5 3 3 .4-1.5 1.4-2.5 3-3-1.6-.5-2.6-1.5-3-3zm13.5-.5c-.5 2-1.8 3.3-3.5 3.8 1.7.5 3 1.8 3.5 3.7.5-1.9 1.8-3.2 3.5-3.7-1.7-.5-3-1.8-3.5-3.8z"/>',
    text: '<path d="M3 4h18v3h-2V6h-6v12h2v2H9v-2h2V6H5v1H3zm14 9h5v2h-1.5v5h-2v-5H17z"/>',
    trophy: '<path d="M6 2h12v2h3v3a5 5 0 0 1-4.6 5A6 6 0 0 1 13 15.9V18h3v4H8v-4h3v-2.1A6 6 0 0 1 7.6 12 5 5 0 0 1 3 7V4h3zm0 4H5v1a3 3 0 0 0 1.2 2.4A6 6 0 0 1 6 8zm12 0v2c0 .5-.1 1-.2 1.4A3 3 0 0 0 19 7V6z"/>',
    download: '<path d="M11 3h2v9.6l3.3-3.3 1.4 1.4L12 16.4l-5.7-5.7 1.4-1.4 3.3 3.3V3zM5 18h14v2H5z"/>',
    clock: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm1 3v5.4l3.6 2.2-1 1.7L11 13.5V7z"/>',
    wand: '<path d="m14.5 2 1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1zm5 6 .7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7zM13 9.6l1.4 1.4L4.4 21 3 19.6z"/>',
    coin: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 3.2-1.9 4.1-4.5.5 3.4 3-1 4.4 4-2.3 4 2.3-1-4.4 3.4-3-4.5-.5z"/>',
    heart: '<path d="M12 21 3.5 12.7A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 8.5 6.7z"/>',
    lock: '<path d="M12 2a5 5 0 0 1 5 5v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v3h6V7a3 3 0 0 0-3-3z"/>',
    copy: '<path d="M8 2h11a2 2 0 0 1 2 2v13h-2V4H8zM5 6h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm0 2v12h10V8z"/>',
    bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
    filter: '<path d="M3 4h18l-7 8.5V20l-4-2v-5.5z"/>',
    info: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 8v7h2v-7zm1-4a1.3 1.3 0 1 0 0 2.6A1.3 1.3 0 0 0 12 6z"/>',
    crown: '<path d="m3 7 4.5 4L12 4l4.5 7L21 7l-2 12H5zm2.7 14h12.6v-1.5H5.7z"/>',
    wave: '<path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2v2.5c-2.5 0-2.5-2-5-2s-2.5 2-5 2-2.5-2-5-2-2.5 2-5 2zm0-6c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2v2.5c-2.5 0-2.5-2-5-2s-2.5 2-5 2-2.5-2-5-2-2.5 2-5 2z"/>',
    palm: '<path d="M12.5 8.5c1.5-2.8 5-3.7 8.5-2-3.2-.2-5.2.7-6.6 2.2 3.4-.4 5.8 1.2 6.6 4.3-1.8-2.3-4-3.1-6.4-2.8L15 21h-2.2l-1.3-10.7c-2.2.4-4 1.9-5 4.4.1-3.3 2-5.3 5.1-6-1.8-1.1-4-1.1-6.6.1C7.5 6 10.5 5.9 12.5 8.5z"/>',
    city: '<path d="M2 21V10l5-3v3l5-3v3h1V3h6v7h3v11zm4-2h2v-2H6zm0-4h2v-2H6zm5 4h2v-2h-2zm0-4h2v-2h-2zm5 4h2v-2h-2zm0-4h2v-2h-2zm0-4h2V9h-2zm0-4h2V5h-2z"/>',
    tower: '<path d="M11 2h2l.6 5H15l1.4 6h-1.6l2.2 9h-2.3l-.9-3.5h-3.6L9.3 22H7l2.2-9H7.6L9 7h1.4zm-.1 14.5h2.2l-.8-3.5h-.6z"/>'
  };
  Object.assign(IC, window.FT_REGION_ICONS || {});   // contours des régions (js/regions.js, chargé avant)
  FT.icon = function (name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IC[name] || IC.star) + '</svg>';
  };
  FT.iconPath = function (name) { return IC[name] || IC.star; };

  // le sceau de FTMaster : un hexagone (la France) gravé d'une étoile et des initiales
  FT.logo = function (size) {
    const id = 'lg' + Math.floor(Math.random() * 1e9);
    return '<svg viewBox="0 0 64 64" width="' + (size || 40) + '" height="' + (size || 40) + '" aria-hidden="true" class="logo">'
      + '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b8cff"/><stop offset=".5" stop-color="#b78cff"/><stop offset="1" stop-color="#ff5c86"/></linearGradient>'
      + '<radialGradient id="' + id + 'g" cx=".5" cy=".38" r=".6"><stop offset="0" stop-color="#2a2f7a"/><stop offset="1" stop-color="#0d0f2e"/></radialGradient></defs>'
      + '<path d="M32 3 57 17.5v29L32 61 7 46.5v-29z" fill="url(#' + id + 'g)" stroke="url(#' + id + ')" stroke-width="3.2" stroke-linejoin="round"/>'
      + '<path d="M32 10.5 50.5 21v22L32 53.5 13.5 43V21z" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1.2"/>'
      + '<path d="M32 14.5c1 7.6 4 12.4 12.5 14.3C36 30.7 33 35.5 32 43.1c-1-7.6-4-12.4-12.5-14.3C28 26.9 31 22.1 32 14.5z" fill="#fff"/>'
      + '<circle cx="45" cy="44" r="2" fill="#ff5c86"/><circle cx="19" cy="44" r="2" fill="#5b8cff"/></svg>';
  };
  FT.ecu = function (n) { return '<span class="ecu">' + FT.icon('coin') + ' ' + FT.fmt(n) + '</span>'; };

  /* ---------- sons (synthétisés, aucun fichier) ---------- */
  const S = FT.Snd = { on: true, vol: 0.7 };
  let ctx = null, master = null;
  function ac() {
    if (!S.on) return null;
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = S.vol * 0.6;
        const comp = ctx.createDynamicsCompressor();
        master.connect(comp); comp.connect(ctx.destination);
      } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  S.setVol = function (v) { S.vol = v; if (master) master.gain.value = v * 0.6; };
  S.unlock = function () { ac(); };
  function tone(f, t0, dur, type, vol, slide) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, c.currentTime + t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, c.currentTime + t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g); g.connect(master);
    o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
  }
  let noiseBuf = null;
  function noise(t0, dur, f1, f2, vol, q) {
    const c = ac(); if (!c) return;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = q || 1.2;
    f.frequency.setValueAtTime(f1, c.currentTime + t0);
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, c.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, c.currentTime + t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(c.currentTime + t0, Math.random() * 0.5); s.stop(c.currentTime + t0 + dur + 0.05);
  }
  const NOTE = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
  S.click = function () { tone(1500, 0, 0.04, 'triangle', 0.07); };
  S.tab = function () { tone(NOTE(84), 0, 0.06, 'sine', 0.06); tone(NOTE(91), 0.03, 0.08, 'sine', 0.04); };
  S.charge = function () { tone(NOTE(48), 0, 0.9, 'sawtooth', 0.04, NOTE(72)); noise(0, 0.9, 400, 4000, 0.1, 0.8); };
  S.burst = function () { noise(0, 0.5, 6000, 900, 0.35, 0.7); tone(NOTE(60), 0, 0.5, 'sine', 0.25, NOTE(36)); };
  S.whoosh = function (d) { noise(d || 0, 0.25, 700, 3000, 0.16, 0.8); };
  S.flip = function (rank) { noise(0, 0.1, 3500, 1800, 0.14, 1.5); tone(NOTE(74 + (rank || 0) * 2), 0.03, 0.12, 'triangle', 0.08); };
  S.tease = function () { tone(NOTE(55), 0, 0.5, 'sine', 0.08, NOTE(67)); noise(0, 0.5, 3000, 9000, 0.05, 0.6); };
  S.reveal = function (rank) {
    const base = [72, 74, 76, 79, 81, 84, 86][rank] || 72;
    const ch = rank >= 4 ? [0, 4, 7, 12, 16, 19] : rank >= 3 ? [0, 4, 7, 12] : rank >= 2 ? [0, 7, 12] : [0, 12];
    ch.forEach(function (k, i) { tone(NOTE(base + k), i * (rank >= 4 ? 0.07 : 0.06), 0.5 + rank * 0.15, 'triangle', 0.1); });
    if (rank >= 3) { tone(NOTE(base - 12), 0, 1.2, 'sine', 0.16); noise(0.05, 0.8, 5000, 9000, 0.06, 0.5); }
    if (rank >= 5) ch.forEach(function (k, i) { tone(NOTE(base + 12 + k), 0.5 + i * 0.08, 0.9, 'sine', 0.08); });
    if (rank >= 6) [0, 4, 7, 11, 14].forEach(function (k, i) { tone(NOTE(base + 7 + k), 1.1 + i * 0.1, 1.4, 'sine', 0.07); });
  };
  S.coin = function () { tone(NOTE(88), 0, 0.08, 'square', 0.04); tone(NOTE(95), 0.07, 0.18, 'square', 0.04); };
  S.good = function () { tone(NOTE(76), 0, 0.12, 'triangle', 0.12); tone(NOTE(83), 0.09, 0.2, 'triangle', 0.12); };
  S.bad = function () { tone(NOTE(52), 0, 0.25, 'sawtooth', 0.06, NOTE(47)); };
  S.win = function () { [0, 4, 7, 12].forEach(function (k, i) { tone(NOTE(67 + k), i * 0.1, 0.35, 'triangle', 0.12); }); tone(NOTE(79), 0.42, 0.7, 'triangle', 0.12); };
  S.lose = function () { [7, 4, 0].forEach(function (k, i) { tone(NOTE(60 + k), i * 0.16, 0.35, 'triangle', 0.1); }); };
  S.level = function () { [0, 4, 7, 12, 16, 19, 24].forEach(function (k, i) { tone(NOTE(64 + k), i * 0.07, 0.4, 'triangle', 0.1); }); };
  S.clash = function () { noise(0, 0.2, 3000, 800, 0.3, 0.9); tone(220, 0, 0.18, 'square', 0.05, 110); };
  S.magic = function () { [0, 7, 12, 19, 24].forEach(function (k, i) { tone(NOTE(79 + k), i * 0.05, 0.3, 'sine', 0.06); }); };
})();
