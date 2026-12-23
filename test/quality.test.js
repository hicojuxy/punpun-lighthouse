import test from 'node:test';
import assert from 'node:assert/strict';
import { build, hit, tri } from '../public/js/bvh.js';
import { TIERS, settle, guess } from '../public/js/quality.js';

test('包围盒树：和逐个三角形硬算的结果一致', () => {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, n = 3000, P = new Float32Array(n * 9), K = new Float32Array(n);
  for (let i = 0; i < n; i++) { const c = [r() * 60, r() * 12, r() * 60]; for (let k = 0; k < 9; k++) P[i * 9 + k] = c[k % 3] + r() * 4; K[i] = i; }
  const t = build(P, K); assert.ok(t.deep < 30, `树太深：${t.deep}`); assert.deepEqual([...new Set(Array.from({ length: n }, (_, i) => t.tris[i * 12 + 3]))].length, n);
  let hits = 0; for (let i = 0; i < 400; i++) { const o = [r() * 60, r() * 12, r() * 60], d = [r() - 0.5, r() - 0.5, r() - 0.5]; let want = 1e9; for (let j = 0; j < n; j++) want = tri(t.tris, j, o, d, want); assert.equal(hit(t, o, d), want); if (want < 1e9) hits++; }
  assert.ok(hits > 100);
});
test('包围盒树：一堆重叠的三角形也能收场', () => { const n = 500, t = build(new Float32Array(n * 9).fill(1), new Float32Array(n)); assert.ok(t.deep < 30); });
test('画质：坏存档退回默认，自定义能认出来', () => {
  assert.equal(settle({ tier: 'constructor', size: '__proto__' }).tier, 'mid'); assert.equal(settle({ size: 'toString' }).size, 'auto');
  assert.equal(settle({ tier: 'ray' }).custom, false); const q = settle({ tier: 'low', set: { water: 2, fur: 999 } }); assert.deepEqual([q.water, q.fur, q.custom], [2, TIERS.low.fur, true]);
  assert.equal(guess('ANGLE (NVIDIA GeForce RTX 5070 Ti)', false), 'high'); assert.equal(guess('ANGLE (Intel(R) UHD Graphics)', false), 'low'); assert.equal(guess('RTX', true), 'low');
});
