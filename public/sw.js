// MessMate Service Worker v6 — for offline and PWA caching
const CACHE_NAME = "messmate-static-v6";
const PRECACHE_URLS = ["/share-card.jpg?v=6"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(PRECACHE_URLS);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const oldCaches = (await caches.keys()).filter(
      (name) => name.startsWith("messmate-static-") && name !== CACHE_NAME,
    );
    await Promise.all(oldCaches.map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin || requestUrl.pathname !== "/share-card.jpg") return;

  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
