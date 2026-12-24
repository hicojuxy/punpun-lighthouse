import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../public/js/level.js';
import * as F from '../public/js/far.js';
import * as G from '../public/js/grow.js';
import { step, spawn } from '../public/js/physics.js';
import { Mice, MICE } from '../public/js/mice.js';
import { farFresh, farClean, aim, TRIALS } from '../public/js/quest.js';

const dt = 1 / 60, fresh = (more = {}) => ({ cans: [], fish: [], broken: [], met: {}, gate: false, gull: 0, done: false, far: farFresh(), ...more });
test('桥栏杆：走着跑着都掉不下去，跳才下得去', () => {
  for (const id of [0, 1, 2, 3]) for (const w of [1, 2, 3]) for (const side of [-1, 1]) for (const run of [false, true]) { const at = [6, 24, 40, 58][id], b = L.PLANKS[Math.min(at, L.PLANKS.length - 8)], p = Object.assign(spawn({ x: b.x, z: b.z, y: b.y1 }, w), { able: {} }), c = Math.cos(b.yaw), n = -Math.sin(b.yaw); for (let i = 0; i < 150; i++) step(p, { x: c * side * 0.99, z: n * side * 0.99, run }, dt); assert.ok(p.y > 0.4 && p.grounded && L.PLANKS.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.7), `桥 ${id} 体重 ${w} 掉下去了 ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`); }
  const b = L.PLANKS[6], p = spawn({ x: b.x, z: b.z, y: b.y1 }); let wet = false; for (let i = 0; i < 90; i++) wet ||= step(p, { x: Math.cos(b.yaw), z: -Math.sin(b.yaw), jump: i === 5, hold: true }, dt).includes('splash'); assert.ok(wet, '想跳下去却跳不下去');
});
test('第一章也能冲刺，但大风里不行', () => {
  const p = Object.assign(spawn({ x: 0, y: L.surface(0, 33), z: 33 }), { able: {} }); let v = 0; for (let i = 0; i < 40; i++) { step(p, { x: 0, z: -1, run: true }, dt); v = Math.max(v, Math.hypot(p.vx, p.vz)); } assert.ok(v > 10.5 && v < 11.8); assert.ok(p.stam < 100); step(p, { x: 0, z: 0, jump: true }, dt); for (let i = 0; i < 20; i++) step(p, { x: 0, z: -1, jump: i === 15 }, dt); assert.ok(!p.gliding);
  const q = Object.assign(spawn({ x: 37, y: L.ground(37, -2), z: -2 }), { able: {} }); for (let i = 0; i < 180; i++) step(q, { x: 1, z: 0, run: true }, dt); assert.ok(q.x < 43, '靠冲刺顶过了大风');
});
test('老鼠：天黑才出来，听见跑动就逃，拍得着，天亮钻洞', () => {
  let s = 3; const m = new Mice(() => (s = (s * 16807) % 2147483647) / 2147483647), P = { x: 0, z: 24, y: L.ground(0, 24), vx: 0, vz: 0, weight: 1 }, out = []; for (let i = 0; i < 300; i++) m.update(dt, P, false, 'light', out); assert.equal(m.list.length, 0); for (let i = 0; i < 900; i++) m.update(dt, P, true, 'light', out); assert.ok(m.list.length >= 3); for (const r of m.list) assert.ok(L.ground(r.x, r.z) > 0.9 && MICE[r.kind]);
  const r = m.list[0]; Object.assign(P, { x: r.x + 3, z: r.z, y: r.y, vx: 8, dashing: true }); out.length = 0; m.update(dt, P, true, 'light', out); assert.equal(r.st, 'flee'); assert.ok(out.some((e) => e.t === 'squeak')); assert.ok(m.hear(r, { vx: 1, vz: 0, weight: 1 }) < m.hear(r, { vx: 8, vz: 0, weight: 1 })); assert.equal(m.grab(r, 0.5).length, 1); for (let i = 0; i < 90; i++) m.update(dt, P, false, 'light', out); assert.equal(m.list.length, 0);
});
test('冲刺的胖胖追得上普通老鼠', () => {
  let s = 11; const m = new Mice(() => (s = (s * 16807) % 2147483647) / 2147483647); let got = 0; for (let k = 0; k < 12; k++) { m.list = []; const p = Object.assign(spawn({ x: 0, z: 26, y: L.surface(0, 26) }), { able: {} }), r = m.spawn(p, 'light', 5); r.kind = 'gray'; for (let i = 0; i < 480 && m.list.includes(r); i++) { const d = Math.hypot(r.x - p.x, r.z - p.z) || 1; step(p, { x: (r.x - p.x) / d, z: (r.z - p.z) / d, run: true }, dt); m.wait = 9; m.update(dt, p, true, 'light', []); if (d < 1.9) { got++; break; } } } assert.ok(got >= 7, `12 只里追上 ${got}`);
});
test('等级和任务：总有三件不重样的，办完当场换新', () => {
  assert.equal(G.level(0).lv, 1); assert.equal(G.level(G.need(1)).lv, 2); assert.ok(G.level(1e9).full); for (const S of [fresh(), fresh({ done: true }), fresh({ done: true, far: { ...farFresh(), glide: true, forms: ['wind', 'fire'] } })]) { G.deal(S); assert.equal(S.far.jobs.length, 3); if (!S.done) assert.ok(S.far.jobs.every((j) => !G.JOBS[j.id][4])); const j = S.far.jobs[0]; assert.equal(G.count(S, j.id, G.JOBS[j.id][1] - 1).length, 0); assert.equal(G.count(S, j.id, 1).length, 1); assert.equal(S.far.jobs.length, 3); assert.equal(new Set(S.far.jobs.map((q) => q.id)).size, 3); assert.equal(S.far.jobsDone, 1); }
});
test('图鉴每条都有名字和说明；旧存档能补上缺的字段', () => {
  for (const [, list] of Object.values(G.BOOK)) for (const e of list) assert.ok(e.length === 3 && e.every(Boolean), JSON.stringify(e)); const s = farClean({ lamps: ['flute'], hp: 9 }); assert.deepEqual([s.xp, s.jobs, s.tut], [0, [], []]); assert.equal(farClean({ jobs: [{ id: '乱写', n: 1 }, null] }).jobs.length, 0);
});
test('第一章的指引：每一步都有去处，照着做能推进', () => {
  const S = fresh(), P = { x: 0, y: 2, z: 33, weight: 1 }, go = () => G.guide(S, P); assert.match(go().text, /老獭/); S.met.otter = true; assert.match(go().text, /屋顶/); P.weight = 3; assert.match(go().text, /猫砂盆/); S.cans.push('roof'); assert.match(go().text, /书堆岛/); Object.assign(P, L.at.books); assert.match(go().text, /橡皮/); P.weight = 1; assert.match(go().text, /冻干/); S.cans.push('books'); Object.assign(P, L.at.mill); P.weight = 3; assert.match(go().text, /风/); S.cans.push('mill'); Object.assign(P, L.at.castle); assert.match(go().text, /石板/); S.gate = true; assert.match(go().text, /猫砂盆/); P.weight = 1; P.y = 2; assert.match(go().text, /木台/); S.cans.push('castle'); Object.assign(P, L.at.bay); assert.match(go().text, /海鸥/); S.cans.push('gull'); assert.match(go().text, /灯塔/); for (const c of [S]) assert.ok(G.guide(c, P).at.x !== undefined);
});
test('四场考验都有台词和提示；远海每一步也都有提示', () => { for (const t of Object.values(TRIALS)) assert.ok(t.say.length === 3 && t.tip && t.time >= 40); const s = farFresh(), P = { x: 0, y: 2, z: 33 }; for (const more of [{}, { met: { swift: true } }, { met: { swift: true, panda: true } }]) { const [a, b, c] = aim({ ...s, ...more }, { ...P, ...(more.met?.panda ? F.isle.flute : {}) }); assert.ok(a && b && c); } });
