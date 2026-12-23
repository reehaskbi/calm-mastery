// Offline support: network first (so updates show up), cache as fallback.
const CACHE = "neurolens-v26";
const FILES = ["./", "index.html", "styles.css", "content.js", "app.js", "reset.js", "settings.js", "ambient.js", "habits.js", "emotions.js", "respond.js", "priorities.js", "mood.js", "relations.js", "eq.js", "decide.js", "shield.js", "renew.js", "body.js", "sadhana.js", "manifest.json", "icon.svg", "art/dawn.svg", "art/dusk.svg", "art/dunes.svg",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" }) // always revalidate, so a stale HTTP-cached copy never hides an update
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request).then(r => r || caches.match("index.html")))
  );
});
