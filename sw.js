/* Planetary Hours service worker - makes the app work without data */
const VERSION = "ph-1.7.1";
const SHELL_CACHE = "ph-shell-" + VERSION;
// the seal pictures rarely change, so they are kept across versions; seals.js asks for them once after the first start
const SEAL_CACHE = "ph-seals-2"; // raise the number when a picture changes
// scripts are cached as name.js?v=X.Y.Z, exactly as index.html loads them
const SCRIPTS = ["app.js", "engine.js", "data.js", "prefs.js", "plan.js", "lore.js", "seals.js", "guide.js", "backup.js", "version.js"].map((f) => f + "?v=" + VERSION.slice(3));
const SHELL = ["./", "index.html", ...SCRIPTS, "manifest.webmanifest",
  "fonts/cormorant-garamond-latin-300-normal.woff2", "fonts/cormorant-garamond-latin-400-normal.woff2",
  "fonts/jost-latin-300-normal.woff2", "fonts/jost-latin-400-normal.woff2",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((k) => (k.startsWith("ph-shell-") && k !== SHELL_CACHE) || (k.startsWith("ph-seals-") && k !== SEAL_CACHE))
    .map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    // app page: network first and revalidated (to pick up updates), this version's own page when offline or on a server error.
    // A redirect means the site has moved to its own address: keep opening here, so the page can carry the saved tasks over (backup.js).
    // It is not stored here: install keeps the page and scripts of one version together, and an error page can never replace it.
    const saved = () => caches.match("index.html", { ignoreSearch: true });
    e.respondWith(fetch(req, { cache: "no-cache" }).then((res) => res.status >= 500 || res.type === "opaqueredirect" ? saved().then((hit) => hit || res) : res).catch(saved));
    return;
  }
  // scripts are loaded as name.js?v=X.Y.Z, so a new version never runs with an old cached script
  e.respondWith(caches.match(req, { ignoreSearch: !url.searchParams.has("v") }).then((hit) => {
    if (hit) return hit;
    return fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(url.pathname.includes("/seals/") ? SEAL_CACHE : SHELL_CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((any) => any || Response.error()));
  }));
});

// a tap on an alert brings the app to the front, or opens it
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const win = list.find((c) => c.url.startsWith(self.registration.scope));
    return win ? win.focus() : self.clients.openWindow("./");
  }));
});
