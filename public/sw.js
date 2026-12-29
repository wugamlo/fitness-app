const prefix = 'home-strength-' + self.registration.scope + '-';
const version = prefix + 'local-build';
const files = [
  './', 'index.html', 'app.js', 'storage.js', 'activity.js', 'plans.js', 'guides.js',
  'style.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  ...'bridge bug classic close crunch curl dbRow dive handles hinge incline lateral lunge prone scap side split trxCurl trxRow'
    .split(' ').flatMap(id => [0, 1].map(n => 'poses/' + id + '-' + n + '.webp'))
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(files.map(file => new Request(file, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(version).then(async cache =>
    await cache.match(request, { ignoreSearch: true }) || fetch(request)));
});

self.addEventListener('message', event => {
  if (event.data === 'activate') event.waitUntil(self.skipWaiting());
});
