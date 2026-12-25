// 整包存到本机：第一次在后台按 pack.json 把游戏下齐，以后直接从本机打开；有新版只补下变了的文件，下齐并核对过才换上
const PRE = 'punpun-pack-', SCOPE = self.registration.scope, at = (p) => new URL(p, SCOPE).href, INDEX = at('index.html'), READY = at('__ready');
const tell = async (m) => { for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage(m); };
async function packs() { // 下齐了的包，旧的在前
  const out = []; for (const name of await caches.keys()) if (name.startsWith(PRE)) { const r = await (await caches.open(name)).match(READY); if (r) out.push({ name, ...(await r.json()) }); } return out.sort((a, b) => a.at - b.at);
}
let cur = null; const current = () => (cur ??= packs().then((l) => { if (!l.length) cur = null; return l[0] ?? null; }));
async function promote() { const l = await packs(), top = l.at(-1); for (const p of l) if (p !== top) await caches.delete(p.name); cur = null; return top ?? null; }

let busy = null; const build = () => (busy ??= fill().finally(() => { busy = null; }));
async function fill() {
  const r = await fetch(at('pack.json'), { cache: 'no-store' }); if (!r.ok) throw new Error('没有清单'); const m = await r.json(), list = await packs(), top = list.at(-1), name = PRE + m.version;
  if (top?.version === m.version) return list.length > 1 ? 'new' : 'ok';
  for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== name && !list.some((p) => p.name === k)) await caches.delete(k); // 没下完又过时的
  const c = await caches.open(name), old = top && await caches.open(top.name), todo = Object.entries(m.files), all = todo.reduce((n, [, f]) => n + f[1], 0); let got = 0;
  const one = async () => { for (let e; (e = todo.shift());) { const [path, [hash, size]] = e, url = at(path);
    if (!(await c.match(url))) { // 上次下到一半的不用重下
      const same = top?.files[path]?.[0] === hash && await old.match(url);
      if (same) await c.put(url, same); else {
        const f = await fetch(url, { cache: 'no-cache' }); if (!f.ok) throw new Error(path); const body = await f.arrayBuffer(), sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', body))].map((b) => b.toString(16).padStart(2, '0')).join('');
        if (!sum.startsWith(hash)) throw new Error(`${path} 和清单对不上`); // 多半是刚发布，边缘节点还没换新，下次再来
        await c.put(url, new Response(body, { headers: { 'content-type': f.headers.get('content-type') ?? 'application/octet-stream', 'x-content-type-options': 'nosniff' } }));
      } }
    got += size; if (!top) tell({ pack: 'load', p: got / all }); } };
  await Promise.all([one(), one(), one(), one()]);
  await c.put(READY, new Response(JSON.stringify({ at: Date.now(), version: m.version, files: m.files }))); cur = null; return top ? 'new' : 'ok';
}
const check = () => build().then((s) => tell({ pack: s }), () => tell({ pack: 'later' }));

self.addEventListener('install', (e) => e.waitUntil(build().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => { await caches.delete('punpun-1'); await self.clients.claim(); })()));
self.addEventListener('message', (e) => { if (e.data === 'check') e.waitUntil(check()); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== location.origin) return; const key = url.origin + url.pathname;
  if (e.request.mode === 'navigate') {
    if (key !== SCOPE && key !== INDEX) return;
    e.respondWith((async () => { // 只在打开页面这一刻换版本，加载途中不会新旧文件混着用
      const p = await promote(); return (p && await (await caches.open(p.name)).match(INDEX)) || fetch(e.request);
    })());
    return void e.waitUntil(check());
  }
  if (/\/(api|download)\//.test(url.pathname) || /\/(pack\.json|sw\.js)$/.test(url.pathname)) return;
  e.respondWith((async () => { const p = await current(); return (p && await (await caches.open(p.name)).match(key)) || fetch(e.request); })());
});
