// Service Worker: macht die App offline nutzbar.
// Bei Änderungen an App-Dateien CACHE_VERSION erhöhen.
const CACHE_VERSION = "pace-rechner-v21";
const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/archivo.woff2",
  "./assets/paul.webp",
  "./assets/hilfe/bereiche.webp",
  "./assets/hilfe/strecke.webp",
  "./assets/hilfe/pace.webp",
  "./assets/hilfe/zielzeit.webp",
  "./assets/hilfe/eintippen.webp",
  "./assets/hilfe/zwischenzeiten.webp",
  "./assets/hilfe/bestzeiten.webp",
  "./assets/hilfe/profil.webp",
  "./assets/hilfe/eigene.webp",
  "./assets/hilfe/teilen.webp",
  "./assets/hilfe/bild.webp",
  "./assets/logo-192.png",
  "./assets/logo-512.png",
  "./assets/icon-maskable-512.png",
  "./assets/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  // Bestzeiten immer aus dem Netz, die App merkt sich die letzte Fassung selbst.
  if (new URL(req.url).pathname.endsWith("/bestzeiten.json")) return;

  // Seite selbst: zuerst Netz (damit Updates ankommen), offline aus dem Cache.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) event.waitUntil(caches.open(CACHE_VERSION).then((c) => c.put("./index.html", copy)));
          // Zugang gesperrt: gespeicherte App löschen, damit sie auch offline nicht mehr aufgeht
          if (res.status === 401) event.waitUntil(caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))));
          return res;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Bilder, Manifest usw.: zuerst Cache.
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      if (res.ok) event.waitUntil(caches.open(CACHE_VERSION).then((c) => c.put(req, copy)));
      return res;
    }))
  );
});
