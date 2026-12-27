// Network first. When offline, pages you have opened are shown from the last copy.
const CACHE = "reading-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add("/offline.html")).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  const isStatic = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/");
  if (!isStatic && request.mode !== "navigate") return;

  const save = (response) => {
    // Never keep sign-in redirects or error pages.
    if (response.ok && !response.redirected) {
      const copy = response.clone();
      caches.open(CACHE).then((c) => c.put(request, copy));
    }
    return response;
  };

  if (isStatic) {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then(save)));
  } else {
    event.respondWith(fetch(request).then(save).catch(() => caches.match(request).then((hit) => hit || caches.match("/offline.html"))));
  }
});
