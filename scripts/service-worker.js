self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(APP_FILES.map((path) => new Request(path, { cache: 'reload' }))),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(async (names) => {
      const previousBuilds = names.filter((name) => name.startsWith('ministry-app-') && name !== CACHE_NAME);
      await Promise.all(previousBuilds.map((name) => caches.delete(name)));
      await self.clients.claim();
    }),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  const isAppPage = request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html');
  const cachedPath = isAppPage ? '/index.html' : url.pathname;
  if (!APP_FILES.includes(cachedPath)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(cachedPath);
      return cached ?? fetch(request);
    }),
  );
});
