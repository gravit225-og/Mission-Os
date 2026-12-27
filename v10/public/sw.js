const CACHE_PREFIX = 'mission-os-shell-';
const CACHE_NAME = CACHE_PREFIX + 'v4';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const scope = self.registration.scope;
    const shellUrl = new URL('./', scope);
    const indexUrl = new URL('index.html', scope);
    const response = await fetch(indexUrl);
    if (!response.ok) throw new Error('Mission OS app shell could not be fetched');

    const html = await response.clone().text();
    const assetUrls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
      .map(match => new URL(match[1], shellUrl))
      .filter(url => url.origin === self.location.origin)
      .map(url => url.href);

    const cache = await caches.open(CACHE_NAME);
    await Promise.all([
      cache.put(shellUrl, response.clone()),
      cache.put(indexUrl, response.clone()),
    ]);

    const precacheUrls = [...new Set([
      new URL('manifest.webmanifest', scope).href,
      new URL('icon.svg', scope).href,
      new URL('icon-192.svg', scope).href,
      new URL('icon-512.svg', scope).href,
      ...assetUrls,
    ])].filter(url => url !== shellUrl.href && url !== indexUrl.href);
    await cache.addAll(precacheUrls);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const scope = self.registration.scope;
      const shellUrl = new URL('./', scope);
      const indexUrl = new URL('index.html', scope);

      // Navigation is cache-first: a reload must remain available even when
      // the network disappears between the browser's request and SW startup.
      const cacheOptions = { ignoreSearch: true, ignoreVary: true };
      const cachedShell = await cache.match(request, cacheOptions) ||
        await cache.match(shellUrl, { ignoreVary: true }) ||
        await cache.match(indexUrl, { ignoreVary: true });
      if (cachedShell) return cachedShell;

      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(indexUrl, response.clone());
          await cache.put(shellUrl, response.clone());
        }
        return response;
      } catch {
        return Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request, { ignoreSearch: true, ignoreVary: true });
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      return Response.error();
    }
  })());
});
