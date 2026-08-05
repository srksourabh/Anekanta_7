/* Anekanta service worker — installability without intercepting navigations */
const CACHE_NAME = "anekanta-shell-v2";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

// Chromium installability requires a fetch listener, but wrapping every GET
// in respondWith(fetch()) adds latency to navigations and RSC payloads.
// Leave the listener empty so the network is untouched.
self.addEventListener("fetch", () => {});
