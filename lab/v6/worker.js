// Cache only the public V6 shell. Never cache API responses or map tiles.
const cacheName = "fuelsos-v6-logo-2";
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(cacheName);
      const files = [
        "/?ui=v6",
        "/v6.js",
        "/v6.css",
        "/v6-mark.png",
        "/district.webp",
        "/night.webp",
        ...(__HOSTED__ ? ["/"] : ["/switch.js", "/switch.css"]),
      ];
      const entry = await (await fetch("/v6.js")).text();
      for (const [, name] of entry.matchAll(
        /"(?:\.\/)?(v6-[A-Za-z0-9]+\.js)"/g,
      ))
        files.push("/" + name);
      await c.addAll([...new Set(files)]);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    url.origin !== location.origin ||
    e.request.method !== "GET" ||
    e.request.headers.has("range") ||
    url.pathname.endsWith(".mp4") ||
    !(
      (__HOSTED__ && url.pathname === "/") ||
      url.pathname + url.search === "/?ui=v6" ||
      /^\/(v6[.-]|v5-car|v4-service|night.webp|district.webp|switch\.)/.test(
        url.pathname,
      )
    )
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(cacheName);
      try {
        const r = await fetch(e.request);
        if (r.status === 200) await c.put(e.request, r.clone()).catch(() => {});
        return r;
      } catch {
        return (await c.match(e.request)) || Response.error();
      }
    })(),
  );
});
