// MessMate Service Worker v7 — offline caching and web push
const CACHE_NAME = "messmate-static-v7";
const PRECACHE_URLS = ["/share-card.jpg?v=7"];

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

self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data?.json() || {}; } catch { payload = { body: event.data?.text() || "" }; }
  const message = payload.notification || payload.data || payload;
  event.waitUntil(self.registration.showNotification(message.title || "A little meal-time nudge", {
    body: message.body || "Your meal window is open. See you there!",
    icon: "/messmate-icon-192.png",
    badge: "/messmate-icon-192.png",
    data: { url: message.url || "/" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
    if (existing) { await existing.focus(); if ("navigate" in existing) await existing.navigate(target); }
    else await self.clients.openWindow(target);
  })());
});
