/* Talktonic service worker: keeps the app working without internet.
   Code, texts and courses: network first (updates arrive at once), the saved copy when offline.
   Audio, fonts and pictures: the saved copy first, they do not change.
   Everything the app opens is saved as it goes; ui/offline.js adds what the first visit loaded before this worker started,
   and saves the rest of the audio on request. Paths are relative, so it works on any domain. */
const CACHE = 'talktonic-app-v1', AUDIO = 'talktonic-audio-v1';   // the same names as in ui/offline.js

/* Which way to answer a request for a path of this site */
function policy(path) {
  if (/\.mp3$/.test(path)) return 'audio';
  if (/\.(woff2|png|svg|jpg|webp|ico)$/.test(path)) return 'static';
  return 'network';
}

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'index.html'])).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('talktonic-') && k !== CACHE && k !== AUDIO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' }) || (req.mode === 'navigate' && await cache.match('index.html'));
    if (hit) return hit;
    throw e;
  }
}
async function cacheFirst(req, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range')) return;   // a seek inside a long mp3 goes straight to the network
  const p = policy(url.pathname);
  e.respondWith(p === 'network' ? networkFirst(req) : cacheFirst(req, p === 'audio' ? AUDIO : CACHE));
});
