// Service worker de Worldly : permet de jouer hors ligne une fois l'app ouverte une première fois.
// - Pages : réseau d'abord ; hors ligne, la dernière version vue de la page (ou l'accueil).
// - Fichiers statiques (JS, CSS, polices, drapeaux, icônes) : cache d'abord.
const VERSION = "worldly-v2";
const PRECACHE = ["/fr", "/fr/jouer", "/fr/explorer", "/fr/moi", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then(async (c) => {
      await c.addAll(PRECACHE);
      // Drapeaux préchargés pour que toutes les questions de drapeaux marchent hors ligne.
      const flags = await fetch("/flags/list.json").then((r) => r.json()).catch(() => []);
      await c.addAll(flags).catch(() => {});
      await self.skipWaiting();
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match("/fr"))),
    );
    return;
  }

  const isStatic =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/flags/") ||
    /\.(png|svg|woff2?|webmanifest|ico)$/.test(url.pathname);
  if (!isStatic) return;

  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});

// La page envoie la liste des fichiers déjà chargés avant l'installation du service worker,
// pour qu'ils soient aussi disponibles hors ligne dès la première visite.
self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-urls" || !Array.isArray(event.data.urls)) return;
  const urls = event.data.urls.filter((u) => {
    try {
      return new URL(u).origin === self.location.origin;
    } catch {
      return false;
    }
  });
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(urls)).catch(() => {}));
});
