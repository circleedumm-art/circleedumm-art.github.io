/* CLC service worker. Keeps the app opening quickly and shows a friendly page when there is no signal.
   It never stores Firebase data or logins. Static shell uses stale-while-revalidate + navigation preload; updates still appear straight away; offline shows offline.html.
   If you ever need to force everyone to refresh, change the version number below. */
const VERSION = "clc-v35";
const SHELL = ["index.html", "offline.html", "maintenance.html", "student.html", "teacher.html", "admin.html", "student.js", "teacher.js", "admin.js", "certificate.html", "portal-notices.js", "student-apply.js", "student-homework.js", "teacher-homework.js", "student-quiz.js", "teacher-quiz.js", "style.css", "common.js", "defaults.js", "firebase-config.js", "app.js", "festive.js", "pwa.js", "manifest.webmanifest", "favicon-48.png", "icon-maskable-512.png", "logo.png", "logo-dark.png",
  "icon-192.png", "icon-512.png", "signature.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await Promise.all(SHELL.map(u => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    if (self.registration.navigationPreload) { try { await self.registration.navigationPreload.enable(); } catch {} }
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("message", e => { if (e.data === "skipWaiting") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;   // Firebase, fonts etc. go straight to the network
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (req.mode === "navigate") {   // pages: network first (navigation preload), offline fallback
      if (e.preloadResponse) { try { const p = await e.preloadResponse; if (p) return p; } catch {} }
      try { const res = await fetch(req); if (res.ok) cache.put(req, res.clone()); return res; }
      catch {
        // The portals need Firebase online, so offline they show the friendly page instead of a half-loaded screen.
        if (/(student|teacher|admin)\.html$/.test(url.pathname)) return cache.match("offline.html");
        const hit = await cache.match(req); if (hit) return hit;
        return (await cache.match("offline.html")) || (await cache.match("index.html")) || Response.error();
      }
    }
    // static shell: stale-while-revalidate
    const hit = await cache.match(req);
    const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || Response.error();
  })());
});
