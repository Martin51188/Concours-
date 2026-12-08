// Pépite TOEIC — fonctionne hors ligne : tout est gardé sur le téléphone,
// et mis à jour en arrière-plan quand le réseau est là.
const VERSION = 'pepite-v5';
const CORE = [
  './', 'index.html', 'app.css', 'app.js', 'lib.js', 'temps.js', 'outils.js', 'manifest.webmanifest',
  'fonts/bricolage-600-800.woff2', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2', 'fonts/atkinson-400i.woff2',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'data/lessons-a.json', 'data/lessons-b.json', 'data/lessons-c.json', 'data/lessons-d.json',
  'data/p5-a.json', 'data/p5-b.json', 'data/p5-c.json', 'data/p5-d.json',
  'data/reading.json', 'data/listening.json', 'data/vocab.json', 'data/extras.json',
  'data/tenses.json', 'data/tenses-course.json', 'data/tq-mcq.json', 'data/tq-type.json', 'data/tq-error.json',
  'data/tq-mixed.json', 'data/tq-basics.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('pepite-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const key = req.mode === 'navigate' ? new Request(new URL('./', self.registration.scope)) : req;
  const fresh = fetch(req).then(async (res) => {
    if (res.ok) {
      const copy = res.clone();
      const cache = await caches.open(VERSION);
      await cache.put(key, copy);
    }
    return res;
  });
  e.respondWith(
    caches.match(key, { ignoreSearch: true }).then((hit) => hit || fresh).catch(() => caches.match('index.html')),
  );
  e.waitUntil(fresh.then(() => undefined, () => undefined));
});
