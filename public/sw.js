const CACHE = 'zootopia-memory-v2';
const IMAGE_ASSETS = [
  '/characters/judy.png',
  '/characters/nick.png',
  '/characters/finnick.png',
  '/characters/flash.png',
  '/characters/clawhauser.png',
  '/characters/gazelle.png',
  '/characters/mrbig.png',
  '/characters/bellwether.png',
  '/characters/bogo.png',
  '/characters/yax.png',
  '/characters/bonnie.png',
  '/characters/stu.png',
  '/characters/weaselton.png',
  '/characters/otterton.png',
  '/characters/frufru.png',
  '/characters/koslov.png',
  '/characters/lionheart.png',
  '/characters/nangi.png',
  '/characters/delgato.png',
  '/characters/moosebridge.png',
  '/icon-192.png',
  '/icon-512.png',
  '/icon.svg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(IMAGE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  // Delete all old caches
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  // HTML navigation: always network-first so the app never serves stale HTML
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).catch(() => caches.match(e.request))
    );
    return;
  }
  // Images and static assets: cache-first for speed
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request))
  );
});
