/* Daily Mind Session — service worker
   Strategy: stale-while-revalidate.
   - First visit: caches the app (and fonts as they load).
   - Every later visit: serves instantly from cache (works fully offline),
     while quietly fetching the latest version in the background.
   - Updates you push to GitHub appear automatically on the NEXT open
     after the background fetch succeeds. No cache version bumping needed. */

const CACHE = 'dms-cache-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(['./', './index.html']))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Only handle GET requests (the grading API POST, if reachable, passes through untouched)
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(event.request);
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.ok) cache.put(event.request, response.clone());
          return response;
        })
        .catch(() => null);
      // Serve cache immediately if available; otherwise wait for network
      return cached || networkFetch.then((r) => r || new Response('Offline and not yet cached.', { status: 503 }));
    })
  );
});
