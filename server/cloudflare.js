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
export default { fetch: (request, env) => env.HARBOR.get(env.HARBOR.idFromName('main')).fetch(request) };
