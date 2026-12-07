// MessMate Service Worker v3 — for offline and PWA caching
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
