// Veilleurs de Sion — service worker PWA (v2).
// Objectif : application mobile installable + lecture hors-ligne des
// contenus publics déjà consultés.
//
// Stratégies :
//  - navigations (pages) : réseau d'abord, sinon cache, sinon /offline
//  - navigations RSC (changements de page côté client) : idem
//  - images/assets (/_next/static, /images, /icons, /fonts, /uploads,
//    manifest) : cache-first — les URLs /uploads contiennent des UUID
//    donc sont immuables et sûres à mettre en cache
//  - back-office, auth et API : jamais interceptés (données sensibles,
//    toujours en ligne)

const CACHE = "vs-cache-v3";

const PRECACHE_ASSETS = [
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
  "/logo-sion.jpg",
  "/manifest.webmanifest",
];

// Pages publiques précachées à l'installation (secours hors-ligne
// même sans aucune visite préalable). addAllSettled : une page en
// erreur ne bloque pas l'installation du worker.
const PRECACHE_PAGES = [
  "/",
  "/evenements",
  "/annonces",
  "/affiches",
  "/galerie",
  "/faq",
  "/a-propos",
  "/contact",
  "/offline",
];

function isRscRequest(request) {
  return (
    request.headers.get("RSC") === "1" ||
    new URL(request.url).searchParams.has("_rsc")
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(PRECACHE_ASSETS).catch(() => {});
      await Promise.allSettled(PRECACHE_PAGES.map((p) => cache.add(p)));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        // Conserve le cache précédent en plus de l'actuel : une page HTML
        // encore ouverte ou pré-cachée peut référencer d'anciens chunks
        // hashés qui n'existent plus sur le serveur — sans ce cache,
        // la page s'afficherait sans CSS.
        const others = keys
          .filter((k) => k.startsWith("vs-cache-") && k !== CACHE)
          .sort()
          .reverse();
        return Promise.all(others.slice(1).map((k) => caches.delete(k)));
      })
      .then(() => self.clients.claim())
  );
});

function shouldBypass(url) {
  return (
    url.pathname.startsWith("/api/") ||
    url.pathname === "/intro.mp4" ||
    url.pathname === "/connexion" ||
    url.pathname.startsWith("/connexion/") ||
    url.pathname.startsWith("/messages") ||
    url.pathname.startsWith("/tableau-de-bord") ||
    url.pathname.startsWith("/medias") ||
    url.pathname.startsWith("/personnes") ||
    url.pathname.startsWith("/contenus") ||
    url.pathname.startsWith("/administration") ||
    url.pathname.startsWith("/parametres") ||
    url.pathname.startsWith("/notifications")
  );
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static") ||
    url.pathname.startsWith("/images") ||
    url.pathname.startsWith("/icons") ||
    url.pathname.startsWith("/fonts") ||
    url.pathname.startsWith("/uploads") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/sw.js"
  );
}

// Réseau d'abord : sert le réseau, met en cache, sinon repli cache → /offline.
function networkFirstWithOffline(request) {
  return fetch(request)
    .then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(request, copy));
      }
      return res;
    })
    .catch(async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const offline = await caches.match("/offline");
      return offline || caches.match("/");
    });
}

// Cache d'abord : sert le cache, sinon réseau (et met en cache).
function cacheFirst(request) {
  return caches.match(request).then(
    (cached) =>
      cached ||
      fetch(request).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
        }
        return res;
      })
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (shouldBypass(url)) return;

  // Pages (chargement complet ou navigation RSC interne à Next.js).
  if (request.mode === "navigate" || isRscRequest(request)) {
    event.respondWith(networkFirstWithOffline(request));
    return;
  }

  // Assets statiques et médias : cache-first.
  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request));
  }
});
