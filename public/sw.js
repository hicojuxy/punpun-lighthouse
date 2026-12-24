// 装成应用以后断网也能玩：有网时取最新的，取不到就用上次存下的
const NAME = 'punpun-1', EXTRA = ['./', 'style.css', 'app.webmanifest', 'icon/192.png', 'js/bvh-worker.js', 'js/boot.js', 'js/main.js', 'font/guan.woff2'];
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const html = await (await fetch('./', { cache: 'no-cache' })).text(), list = [...html.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]), c = await caches.open(NAME);
  await c.addAll([...EXTRA, ...list].map((u) => new Request(u, { cache: 'no-cache' }))); await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('punpun-') && k !== NAME) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== location.origin || /\/(api|download)\//.test(url.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME), old = await c.match(e.request, { ignoreSearch: true }); if (old && url.pathname.includes('/vendor/')) return old;
    const fresh = fetch(e.request).then((r) => { if (r.ok && r.type === 'basic') c.put(url.pathname, r.clone()); return r; }); if (!old) return fresh;
    fresh.catch(() => {}); return Promise.race([fresh.catch(() => old), new Promise((ok) => setTimeout(() => ok(old), 5000))]); // 网太慢也不干等
  })());
});
