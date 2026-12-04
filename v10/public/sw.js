const CACHE_PREFIX = 'mission-os-shell-';
const CACHE_NAME = CACHE_PREFIX + 'v2';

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
    await cache.put(indexUrl, response);
    const precacheUrls = [...new Set([
      shellUrl.href,
      new URL('manifest.webmanifest', scope).href,
      new URL('icon.svg', scope).href,
      new URL('icon-192.svg', scope).href,
      new URL('icon-512.svg', scope).href,
      ...assetUrls,
    ])];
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
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(new URL('index.html', self.registration.scope), response.clone());
        }
        return response;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        const scope = self.registration.scope;
        return (await cache.match(request)) ||
          (await cache.match(new URL('./', scope))) ||
          (await cache.match(new URL('index.html', scope))) ||
          Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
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
