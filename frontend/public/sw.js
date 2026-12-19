const name = "vividnex-offline-v1"
self.addEventListener("install", event => {
  event.waitUntil(caches.open(name).then(cache => cache.add(new Request("/offline.html", {credentials:"omit"}))))
})
self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim())
})
self.addEventListener("fetch", event => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== "GET" || req.mode !== "navigate" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return
  event.respondWith(fetch(req).catch(() => caches.open(name).then(cache => cache.match("/offline.html"))))
})
