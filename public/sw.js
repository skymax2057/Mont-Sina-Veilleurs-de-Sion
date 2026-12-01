// Veilleurs de Sion — service worker minimal (PWA).
// Stratégie : network-first pour les navigations, cache-first pour les
// images statiques. L'HTML n'est jamais mis en cache de façon agressive
// pour éviter les versions obsolètes. /intro.mp4 et /uploads exclus.

const CACHE = "vs-cache-v1";
const PRECACHE = ["/icons/icon-192.png", "/icons/icon-512.png", "/logo-mont-sinai.jpg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function shouldBypass(url) {
  return (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/uploads/") ||
    url.pathname === "/intro.mp4" ||
    url.pathname === "/connexion" ||
    url.pathname.startsWith("/connexion/") ||
    url.pathname.startsWith("/messages") ||
    url.pathname.startsWith("/tableau-de-bord") ||
    url.pathname.startsWith("/personnes") ||
    url.pathname.startsWith("/contenus") ||
    url.pathname.startsWith("/administration") ||
    url.pathname.startsWith("/parametres") ||
    url.pathname.startsWith("/notifications")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (shouldBypass(url)) return;

  // Navigations : réseau d'abord, repli sur le cache (hors-ligne léger).
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request).then((r) => r || caches.match("/")))
    );
    return;
  }

  // Assets statiques (images, fonts, icônes) : cache-first.
  if (url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/images") || url.pathname.startsWith("/icons") || url.pathname.startsWith("/fonts")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
            return res;
          })
      )
    );
  }
});
