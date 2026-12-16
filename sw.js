// FTMaster 0.2.14 : cache hors ligne. Fabrication 20261216-052139 (change à chaque fois, pour que les mises à jour arrivent).
const VERSION = 'ftmaster-20261216-052139';
const FONTS = 'ftmaster-fonts';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png?v=1',
  './icons/icon-512.png?v=1',
  './icons/icon-maskable-512.png?v=1',
  './icons/apple-touch-icon.png?v=1',
  './js/data.js?v=0.2.14',
  './js/regions.js?v=0.2.14',
  './js/core.js?v=0.2.14',
  './js/catalog.js?v=0.2.14',
  './js/art.js?v=0.2.14',
  './js/state.js?v=0.2.14',
  './js/fx.js?v=0.2.14',
  './js/duel.js?v=0.2.14',
  './js/quiz.js?v=0.2.14',
  './js/map.js?v=0.2.14',
  './js/guess.js?v=0.2.14',
  './js/firebase-config.js?v=0.2.14',
  './js/social.js?v=0.2.14',
  './js/ui.js?v=0.2.14',
  './js/legal.js?v=0.2.14',
  './js/main.js?v=0.2.14'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.indexOf('ftmaster-') === 0 && k !== VERSION && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (!url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
    if (req.mode === 'navigate') {          // la page : réseau d'abord (mises à jour), sinon la copie hors ligne
      e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html', { cacheName: VERSION }).then(r => r || caches.match('./index.html'))));
      return;
    }
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {   // polices gardées après la 1re visite
    e.respondWith(caches.open(FONTS).then(c => c.match(req).then(r => r || fetch(req).then(res => { c.put(req, res.clone()); return res; }))));
  }
});