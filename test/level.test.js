import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../public/js/level.js';
import { step, spawn, HEIGHT } from '../public/js/physics.js';

// 机器猫：朝路点走；路点带 j 就起跳，带 s 就在空中坐下去
function walk(p, points, limit = 12) {
  const log = [];
  for (const [x, z, o = {}] of points) {
    let t = 0, jumped = false;
    for (;;) {
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      if (d < (o.near ?? 0.35) && (p.grounded || o.fly) && (!o.j || jumped) && (!o.y || p.y >= o.y - 0.1)) break;
      if ((t += 1 / 60) > limit) return { ok: false, stuck: [x, z], p, log };
      const jump = Boolean(o.j) && !jumped && p.grounded;
      if (jump) jumped = true;
      const k = d < 0.15 ? 0 : Math.min(1, d);
      log.push(...step(p, { x: (dx / (d || 1)) * k, z: (dz / (d || 1)) * k, jump, hold: true, act: false }, 1 / 60));
      if (log.at(-1) === 'splash') return { ok: false, stuck: 'water', p, log };
    }
  }
  return { ok: true, p, log };
}
const from = (x, z, w = 1) => spawn({ x, z, y: L.surface(x, z) }, w);
const can = (id) => L.CANS.find((c) => c.id === id);
const got = (r, id) => assert.ok(r.ok && Math.hypot(r.p.x - can(id).x, r.p.z - can(id).z) < 1.3 && Math.abs(r.p.y - can(id).y) < 1, `${id}: ${JSON.stringify(r.stuck)} ${r.p.x.toFixed(1)},${r.p.y.toFixed(1)},${r.p.z.toFixed(1)}`);

test('道具都在够得着的地方，不在墙里也不在水里', () => {
  for (const [kind, list] of Object.entries({ fish: L.FISH.filter((f) => !f.inside), treat: L.TREATS, litter: L.LITTERS, chick: L.CHICKS, npc: L.NPCS, perch: L.PERCHES, vase: L.VASES })) {
    for (const o of list) {
      assert.ok(o.y > 0.2, `${kind} ${o.x},${o.z} 在水里 y=${o.y}`);
      const own = o.solid;
      const wall = L.solids.find((s) => s !== own && s.y1 > o.y + 0.5 && s.y0 < o.y + HEIGHT && L.inside(s, o.x, o.z, 0.3));
      assert.ok(!wall, `${kind} ${o.x},${o.z} 被挡住 ${JSON.stringify(wall)}`);
    }
  }
});

test('四座桥都走得通，断桥要跳', () => {
  const across = (id, w, back) => {
    const A = L.at.light, B = L.at[id], d = Math.hypot(B.x - A.x, B.z - A.z), u = [(B.x - A.x) / d, (B.z - A.z) / d];
    const pt = (s) => [A.x + u[0] * s, A.z + u[1] * s];
    if (back) return walk(from(...pt(d - B.r + 5), w), [pt(A.r - 4.5)]);
    const p = from(...pt(A.r - 4.5), w);
    if (id !== 'castle') return walk(p, [pt(d - B.r + 5)]);
    const mid = (A.r - 4 + (d - B.r + 4)) / 2;
    return walk(p, [pt(mid - 1.9), [...pt(mid + 2.2), { j: 1 }], pt(d - B.r + 5)]);
  };
  for (const id of ['mill', 'books', 'bay']) for (const w of [1, 2, 3]) for (const back of [false, true]) { const r = across(id, w, back); assert.ok(r.ok, `${id} ${w} ${back} ${r.stuck}`); }
  assert.ok(across('castle', 1).ok); assert.ok(across('castle', 2).ok);
});

test('屋顶：踩着木箱跳上去', () => {
  got(walk(from(-1, 21.5), [[-2.7, 19.6, { j: 1 }], [-3.0, 17.4, { j: 1 }], [-5.4, 18, { j: 1 }], [-6.9, 18, { j: 1, near: 0.6 }]]), 'roof');
});

test('风车：巨胖才顶得住风，崖壁也爬不上去', () => {
  const route = [[36, -2], [44, -2], [47, 2], [53, 1], [53.6, -3]];
  got(walk(from(33, -2, 3), route, 15), 'mill');
  for (const w of [1, 2]) assert.ok(!walk(from(33, -2, w), route, 6).ok, `体重 ${w} 不该上得去`);
  for (let a = 0; a < 6.28; a += 0.2) {
    const x = 49 + Math.cos(a) * 10, z = -2 + Math.sin(a) * 10;
    if (Math.cos(a) < -0.9 || L.ground(x, z) < 0.3) continue;
    const p = from(x, z);
    for (let t = 0; t < 400; t++) step(p, { x: -Math.cos(a), z: -Math.sin(a), jump: p.grounded, hold: true }, 1 / 60);
    assert.ok(p.y < 5.5, `从 ${x.toFixed(1)},${z.toFixed(1)} 跳上了台地`);
  }
});

test('城堡：门关着进不去；进去后只有苗条能登顶', () => {
  assert.ok(!walk(from(4, -25), [[4, -34]], 4).ok);
  L.GATE.off = true;
  const climb = [[4, -34], [8.4, -34.6], [8.4, -37.2, { j: 1 }], [8.4, -42.2, { j: 1 }], [5.7, -45.4, { j: 1 }], [5, -42.4, { j: 1 }], [4, -41]];
  got(walk(from(4, -25), climb), 'castle');
  assert.ok(!walk(from(4, -25, 2), climb, 5).ok);
  L.GATE.off = false;
});

test('书堆：越胖弹得越高，巨胖才到顶', () => {
  const go = (w) => { const p = from(-43, 4.5, w); return walk(p, [[-43, 1.7, { j: 1, fly: 1 }], [-43, -4.4, { near: 0.8, y: L.BOOKS.y + 8 }]], 6); };
  got(go(3), 'books');
  assert.ok(!go(1).ok); assert.ok(!go(2).ok);
});

test('胖猫会漂，瘦猫落水回岸上', () => {
  const p = from(22, 36, 3);
  p.x = 24; p.z = 40;
  const r = walk(p, [[36, 42]], 20);
  assert.ok(r.ok && r.log.includes('float'));
  const q = from(L.START.x, L.START.z, 1);
  let wet = false;
  for (let t = 0; t < 600 && !wet; t++) wet = step(q, { x: 0, z: 1 }, 1 / 60).includes('splash');
  assert.ok(wet && q.y > 0.2);
});

test('乱跑乱跳一分钟，不会穿模或掉出世界', () => {
  let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 24; k++) {
    const i = L.ISLANDS[k % 7], p = from(i.x + 6 * (rnd() - 0.5), i.z + i.r * 0.5, 1 + (k % 3));
    let a = 0;
    for (let t = 0; t < 3600; t++) {
      if (t % 40 === 0) a = rnd() * 6.3;
      step(p, { x: Math.cos(a), z: Math.sin(a), jump: rnd() < 0.05, act: rnd() < 0.02, hold: true }, 1 / 60);
      assert.ok(Number.isFinite(p.x + p.y + p.z) && p.y > -1 && p.y < 30);
      assert.ok(p.y >= L.ground(p.x, p.z) - 0.35, `陷进地里 ${p.x},${p.y},${p.z} ${L.ground(p.x, p.z)}`);
    }
  }
});
