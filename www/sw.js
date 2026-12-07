// Caches the game so it works offline after the first visit.
const CACHE = 'atheef-matematik-v3';
const FILES = ['./', './index.html', './manifest.webmanifest', './lib/three.module.min.js', './icon-192.png', './icon-512.png',
  './js/main.js', './js/i18n.js', './js/questions.js', './js/data.js', './js/world.js', './js/weapons3d.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request))
  );
});
