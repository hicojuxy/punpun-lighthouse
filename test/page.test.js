import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';

registerHooks({ resolve: (s, c, next) => s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject{}', shortCircuit: true } : next(s, c) });
const { default: worker, page } = await import('../server/cloudflare.js');

test('预加载清单和真正用到的模块一致', () => {
  const root = new URL('../public/', import.meta.url), html = fs.readFileSync(new URL('index.html', root), 'utf8'), seen = new Set();
  const walk = (f) => { if (seen.has(f)) return; seen.add(f); for (const [, , s] of fs.readFileSync(new URL(f, root), 'utf8').matchAll(/(?:^|[;}\n])\s*(?:import|export)\b[^;'"]*?from\s*(['"])(\.[^'"]+)\1/g)) walk(path.posix.join(path.posix.dirname(f), s)); };
  walk('js/main.js'); seen.delete('js/main.js');
  assert.deepEqual([...html.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]).sort(), [...seen].sort());
});
test('页面代理：只取固定来源，接口照旧交给后端', async () => {
  const asked = [], get = async (u) => { asked.push(u); return u.endsWith('/gone.js') ? new Response('', { status: 404 }) : u.endsWith('/docs') ? new Response(null, { status: 301, headers: { location: 'https://elsewhere.test/' } }) : new Response('ok', { headers: { 'content-type': 'text/html', 'set-cookie': 'a=1' } }); };
  const go = (p, o) => page(new Request('https://game.test' + p, o), 'https://pages.test/base', get);
  const a = await go('/?x=1'); assert.deepEqual([a.status, a.headers.get('content-type'), a.headers.get('set-cookie'), asked.at(-1)], [200, 'text/html', null, 'https://pages.test/base/']);
  await go('/../../%2e%2e/x.js'); assert.equal(asked.at(-1), 'https://pages.test/base/x.js');
  assert.equal((await go('/gone.js')).status, 404); assert.equal((await go('/docs')).status, 404); assert.equal((await go('/', { method: 'POST' })).status, 405);
  const HARBOR = { idFromName: () => 1, get: () => ({ fetch: async () => new Response('邮局') }) };
  assert.equal(await (await worker.fetch(new Request('https://game.test/api/hello'), { HARBOR, PAGES: 'https://pages.test' })).text(), '邮局');
});
