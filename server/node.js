import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { Harbor } from './harbor.js';
import { accept } from './ws.js';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.exe': 'application/octet-stream' };

export async function serve({ file = ':memory:', port = 0, host = '127.0.0.1', trustProxy = false, ...options } = {}) {
  const db = new DatabaseSync(file); db.exec('PRAGMA journal_mode = WAL');
  const cache = new Map();
  const sql = (q, ...p) => { if (!cache.has(q)) cache.set(q, db.prepare(q)); return cache.get(q).all(...p); };
  const harbor = new Harbor({ sql, ...options });
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname.startsWith('/api/')) {
        const body = ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : new ReadableStream({
          start(c) { req.on('data', (d) => c.enqueue(new Uint8Array(d))); req.on('end', () => { try { c.close(); } catch { /* 已取消 */ } }); req.on('error', (e) => c.error(e)); },
          cancel() { req.removeAllListeners('data'); req.resume(); },
        });
        const ip = (trustProxy && String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1).trim()) || req.socket.remoteAddress;
        const out = await harbor.handle(new Request(url, { method: req.method, body, duplex: 'half' }), ip);
        res.writeHead(out.status, Object.fromEntries(out.headers)); return void res.end(Buffer.from(await out.arrayBuffer()));
      }
      const target = path.join(PUBLIC, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
      if (!target.startsWith(PUBLIC)) return void res.writeHead(403).end();
      const data = await fs.readFile(target).catch(() => null);
      if (!data) return void res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('没有这个页面');
      res.writeHead(200, { 'content-type': TYPES[path.extname(target)] ?? 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }).end(data);
    } catch { if (!res.headersSent) res.writeHead(400); res.end(); }
  });
  server.on('upgrade', (req, socket) => {
    if (req.url !== '/api/sea') return void socket.destroy();
    let cat; accept(req, socket, { open: (s) => { cat = harbor.join(s); }, message: (m) => cat && harbor.hear(cat, m), close: () => harbor.leave(cat) });
  });
  await new Promise((ok, no) => { server.once('error', no); server.listen(port, host, ok); });
  return { harbor, url: `http://${host}:${server.address().port}`, close: () => { for (const c of [...harbor.cats.values()]) c.socket.close(); server.closeAllConnections(); server.close(); db.close(); } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.env.DB_FILE ?? fileURLToPath(new URL('../data/harbor.db', import.meta.url));
  await fs.mkdir(path.dirname(file), { recursive: true });
  const app = await serve({ file, port: Number(process.env.PORT ?? 8788), host: process.env.HOST ?? '127.0.0.1', trustProxy: process.env.TRUST_PROXY === '1' });
  console.log(`灯塔邮局开门了：${app.url}`);
}
