// Cloudflare 版：一个 Durable Object 就是整座邮局，自带 SQLite 和 WebSocket
import { DurableObject } from 'cloudflare:workers';
import { Harbor } from './harbor.js';

export class HarborObject extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.harbor = new Harbor({ sql: (q, ...p) => ctx.storage.sql.exec(q, ...p).toArray() }); }
  fetch(request) {
    if (new URL(request.url).pathname !== '/api/sea') return this.harbor.handle(request, request.headers.get('cf-connecting-ip') ?? '');
    if (request.headers.get('upgrade') !== 'websocket') return new Response(null, { status: 426 });
    const [client, server] = Object.values(new WebSocketPair()); server.accept();
    const cat = this.harbor.join(server), bye = () => this.harbor.leave(cat);
    server.addEventListener('message', (e) => cat && this.harbor.hear(cat, e.data)); server.addEventListener('close', bye); server.addEventListener('error', bye);
    return new Response(null, { status: 101, webSocket: client });
  }
}
// 设了 PAGES 时，页面也从这里发：向 GitHub Pages 取一份放在边缘节点，玩家只需要连得上这个域名
export async function page(request, base, get = fetch) {
  const { pathname } = new URL(request.url), lib = pathname.startsWith('/vendor/');
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  const r = await get(base + pathname, { redirect: 'manual', cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': lib ? 604800 : 120, '300-599': 0 } } });
  if (r.status !== 200) return new Response(r.status === 404 || r.status < 400 ? '没有这个页面' : '暂时取不到页面，过一会儿再试', { status: r.status === 404 || r.status < 400 ? 404 : 502, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const headers = new Headers({ 'cache-control': lib ? 'public, max-age=604800' : 'public, max-age=120', 'x-content-type-options': 'nosniff' });
  for (const k of ['content-type', 'etag', 'last-modified']) if (r.headers.has(k)) headers.set(k, r.headers.get(k));
  return new Response(request.method === 'HEAD' ? null : r.body, { headers });
}
export default { fetch: (request, env) => env.PAGES && !new URL(request.url).pathname.startsWith('/api/') ? page(request, env.PAGES) : env.HARBOR.get(env.HARBOR.idFromName('main')).fetch(request) };
