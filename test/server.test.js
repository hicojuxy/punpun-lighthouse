import test from 'node:test';
import assert from 'node:assert/strict';
import { serve } from '../server/node.js';
import { START, DOOR, CANS } from '../public/js/level.js';

// 按合理速度依次走过五罐再回灯塔，拼一条合法路线
export function fakeRun(speed = 2) {
  const path = [], splits = {}; let at = { ...START }, w = 1;
  const add = () => path.push(...[at.x, at.y, at.z, 0].map((v) => Math.round(v * 10)), w);
  const go = (to) => { const a = at, n = Math.ceil(Math.hypot(to.x - a.x, to.z - a.z) / speed); for (let i = 1; i <= n; i++) { at = { x: a.x + ((to.x - a.x) * i) / n, y: a.y + ((to.y - a.y) * i) / n, z: a.z + ((to.z - a.z) * i) / n }; add(); } };
  add();
  for (const c of CANS) { w = { mill: 3, books: 3 }[c.id] ?? 1; go(c); splits[c.id] = (path.length / 5 - 1) * 0.5; }
  go(DOOR);
  return { name: '测试猫', time: (path.length / 5 - 1) * 0.5, path, splits, fish: 12, hat: 'cap' };
}
const start = async (t, o) => {
  const app = await serve({ writes: 100, ...o }); t.after(() => app.close());
  const call = async (method, url, body) => { const r = await fetch(app.url + url, { method, body: body && JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  return { ...app, call };
};

test('成绩：合法的上榜，动过手脚的不收', async (t) => {
  const { call } = await start(t), good = fakeRun();
  assert.ok(good.time > 60);
  const a = await call('POST', '/api/runs', good); assert.deepEqual([a.status, a.rank], [201, 1], a.error);
  assert.equal((await call('POST', '/api/runs', good)).id, a.id, '重复提交不会多一条');
  assert.equal((await call('GET', '/api/runs')).runs.length, 1);
  assert.deepEqual((await call('GET', `/api/runs/${a.id}`)).path, good.path);
  const bad = async (change, why) => { const r = await call('POST', '/api/runs', { ...good, ...change }); assert.equal(r.status, 422, why); };
  await bad({ time: good.time / 2 }, '改用时'); await bad(fakeRun(8), '超速'); await bad({ splits: { ...good.splits, roof: undefined } }, '少一罐');
  await bad({ splits: { ...good.splits, books: 5 } }, '没到书堆'); await bad({ path: good.path.map((v, i) => (i % 5 === 4 ? 1 : v)) }, '瘦着过大风'); await bad({ path: 'x' }, '格式');
  await bad({ path: good.path.slice(0, 50), time: 61 }, '半条');
  assert.equal((await call('POST', '/api/runs', { ...good, name: '<b>' })).status, 400);
});

test('爪印留言只能用词表里的话，也只能留在岸上', async (t) => {
  const { call } = await start(t), at = { x: START.x, y: START.y, z: START.z };
  const n = await call('POST', '/api/notes', { ...at, phrase: 0, word: 1 }); assert.equal(n.status, 201);
  assert.equal((await call('POST', `/api/notes/${n.id}/like`)).likes, 1);
  assert.equal((await call('GET', '/api/notes')).notes.length, 1);
  for (const x of [{ ...at, phrase: 99, word: 0 }, { ...at, phrase: 'constructor', word: 0 }, { x: 70, y: 0, z: 70, phrase: 0, word: 0 }, { ...at, y: 30, phrase: 0, word: 0 }]) assert.equal((await call('POST', '/api/notes', x)).status, 400);
});

test('云存档、限流、越界访问', async (t) => {
  const { call, url } = await start(t, { writes: 4 });
  assert.equal((await call('PUT', '/api/saves/ABCDEFGH2345', { fish: [1] })).status, 200);
  assert.deepEqual((await call('GET', '/api/saves/ABCDEFGH2345')).fish, [1]);
  assert.equal((await call('GET', '/api/saves/ABCDEFGH2346')).status, 404);
  assert.equal((await call('PUT', '/api/saves/abc', {})).status, 400);
  assert.equal((await fetch(`${url}/api/saves/ABCDEFGH2345`, { method: 'PUT', body: 'x'.repeat(400000) })).status, 413);
  assert.equal((await call('POST', '/api/notes', {})).status, 400);
  assert.equal((await call('POST', '/api/notes', {})).status, 429);
  assert.equal((await fetch(`${url}/..%2fpackage.json`)).status, 403);
});

test('两只猫能互相看见、听见，走了也知道', async (t) => {
  const { url, harbor } = await start(t);
  const cat = async (name) => {
    const s = new WebSocket(`${url.replace('http', 'ws')}/api/sea`), got = [], wait = [];
    s.onmessage = (e) => { const m = JSON.parse(e.data); got.push(m); wait.splice(0).forEach((f) => f()); };
    await new Promise((r) => { s.onopen = r; }); s.send(JSON.stringify({ t: 'hi', name, hat: 'crown' }));
    const until = async (f) => { while (!got.some(f)) await new Promise((r) => wait.push(r)); return got.find(f); };
    return { s, until, say: (m) => s.send(typeof m === 'string' ? m : JSON.stringify(m)) };
  };
  const a = await cat('甲'), me = (await a.until((m) => m.t === 'all')).me, b = await cat('乙<script>');
  assert.equal((await b.until((m) => m.t === 'all')).cats[0].name, '甲');
  assert.equal((await a.until((m) => m.t === 'in')).name, '路过的胖胖');
  a.say('不是 JSON'); a.say({ t: 'p', d: [1, 2, 'x', 4, 5, 6] }); a.say({ t: 'p', d: [10, 20, 30, 4, 1, 0] }); a.say({ t: 'meow' });
  assert.deepEqual((await b.until((m) => m.t === 's')).c, [[me, 10, 20, 30, 4, 1, 0]]);
  await b.until((m) => m.t === 'meow' && m.id === me);
  a.s.close(); await b.until((m) => m.t === 'out' && m.id === me); assert.equal(harbor.cats.size, 1);
  b.say('x'.repeat(5000)); await new Promise((r) => { b.s.onclose = r; }); assert.equal(harbor.cats.size, 0);
});
