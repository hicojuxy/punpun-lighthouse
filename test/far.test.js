import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../public/js/level.js';
import * as F from '../public/js/far.js';
import { step, spawn } from '../public/js/physics.js';
import { Foes, KIND, react } from '../public/js/foes.js';
import { Kit, ORDER, FORMS } from '../public/js/powers.js';

const able = { glide: true }, dt = 1 / 60;
const cat = (x, z, form = null, y = F.top(x, z)) => Object.assign(spawn({ x, y, z }), { able, form });
function fly(p, to, { secs = 60, near = 2, hold = false, up = 0 } = {}) { // 朝一处飞过去；up 是先升到多高再走
  const log = []; for (let t = 0; t < secs; t += dt) { const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz), go = p.y >= up || !up ? 1 : 0; if (d < near && (!to.y || Math.abs(p.y - to.y) < 1.2) && (p.grounded || to.air)) return { ok: true, t, p, log }; if (p.y >= up) up = 0; log.push(...step(p, { x: (dx / (d || 1)) * go, z: (dz / (d || 1)) * go, jump: p.grounded, hold, run: false }, dt)); if (log.at(-1) === 'splash') break; } return { ok: false, p, log };
}

test('远海：道具都站得住，没有泡在水里或埋在墙里', () => {
  for (const k of ['LAMPS', 'WAYS', 'FOLK', 'SHRINES', 'CHESTS', 'LETTERS', 'SNAILS']) for (const o of F[k]) {
    assert.ok(o.y > 0.5, `${k} ${o.id ?? o.i} 在水里 ${o.y}`); const wall = L.near(o.x, o.z).find((s) => s !== o.solid && s.y1 > o.y + 0.6 && s.y0 < o.y + 1.1 && L.inside(s, o.x, o.z, 0.35)); assert.ok(!wall, `${k} ${o.id ?? o.i} ${o.x},${o.z} 被挡住 ${JSON.stringify(wall)}`);
  }
  for (const f of F.FEATHERS) assert.ok(f.y > 1 && !L.near(f.x, f.z).some((s) => f.y > s.y0 && f.y < s.y1 && L.inside(s, f.x, f.z, 0.1)), `羽毛 ${f.i} ${f.x},${f.y},${f.z}`);
  for (const [id, t] of Object.entries(F.TASKS)) for (const q of t.at) assert.ok(q.y > 1, `${id} 机关 ${q.i} y=${q.y}`);
});
test('桌布：从灯塔岛的气流起飞，四座大岛都滑得到', () => {
  const d = F.DRAFTS[0]; for (const id of ['flute', 'stove', 'snow', 'glow']) { const w = F.WAYS.find((q) => q.id === id), p = cat(d.x, d.z), r = fly(p, w, { up: d.up - 1.5, near: 9 }); assert.ok(r.ok, `${id} 没到：${r.p.x.toFixed(0)},${r.p.y.toFixed(1)},${r.p.z.toFixed(0)} 力气 ${r.p.stam.toFixed(0)}`); }
});
test('第一章不能滑翔、冲刺，手感和以前一样', () => {
  const p = spawn({ x: 0, y: L.surface(0, 28), z: 28 }); for (let i = 0; i < 90; i++) step(p, { x: 0, z: -1, run: true, jump: i % 20 === 0, hold: true }, dt); assert.ok(Math.hypot(p.vx, p.vz) < 7.3 && !p.gliding && p.stam === 100);
});
test('风猫能从平地飞上最高的台地，别的猫飞不上去', () => {
  const up = (form) => { const p = cat(133, 4, form); step(p, { x: 0, z: 0, jump: true, hold: true }, dt); for (let i = 0; i < 12; i++) step(p, { x: 0, z: 0, hold: true }, dt); step(p, { x: 0, z: 0, jump: true, hold: true }, dt); let best = 0; for (let i = 0; i < 400; i++) { step(p, { x: 0, z: 0, hold: true }, dt); best = Math.max(best, p.y); } return best; }; assert.ok(up('wind') > 18, `风猫 ${up('wind')}`); assert.ok(up(null) < 7);
});
test('冰猫踩水不沉，火猫踩岩浆不烫，别的猫都不行', () => {
  const sea = (form) => { const p = cat(60, 60, form, 0); p.y = 0.2; let wet = false; for (let i = 0; i < 120; i++) wet ||= step(p, { x: 1, z: 0 }, dt).includes('splash'); return !wet; }; assert.ok(sea('ice')); assert.ok(!sea('fire'));
  const q = F.LAVA[0], hot = (form) => { const p = cat(q.x + 6, q.z, form, q.y + 0.5); let burn = false; for (let i = 0; i < 60; i++) burn ||= step(p, { x: 0, z: 0 }, dt).includes('burn'); return burn; }; assert.ok(!hot('fire')); assert.ok(hot('ice')); assert.ok(hot(null));
});
test('肚皮滑雪：顺坡越滑越快，七道门来得及', () => {
  const R = F.RACES.slide, p = cat(R.from.x, R.from.z); let g = 0, t = 0, fast = 0; for (; g < R.gates.length && t < R.time; t += dt) { const q = R.gates[g], d = Math.hypot(q.x - p.x, q.z - p.z); if (d < R.r) { g++; continue; } step(p, { x: (q.x - p.x) / d, z: (q.z - p.z) / d, run: true }, dt); fast = Math.max(fast, Math.hypot(p.vx, p.vz)); } assert.equal(g, R.gates.length, `只过了 ${g} 道，用时 ${t.toFixed(1)}`); assert.ok(fast > 11, `最快 ${fast}`);
});
test('夜光沼：踩着蘑菇能弹上树桩顶', () => {
  const [a, b] = F.SHROOMS, p = cat(a.x + 3.4, a.z - 1.5), go = (to, until) => { for (let i = 0; i < 600; i++) { const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d); step(p, { x: (dx / d) * k, z: (dz / d) * k, jump: p.grounded, hold: true }, dt); if (until(p)) return true; } return false; };
  assert.ok(go(a, () => p.y > 6.8), `第一朵 ${p.y}`); assert.ok(go(b, () => p.y > b.y + b.h + 3), `第二朵 ${p.y}`); assert.ok(go({ x: F.STUMP.x + 3.2, z: F.STUMP.z + 1.5 }, () => p.grounded && p.y > 12.5), `树桩 ${p.y}`);
});
test('云顶：气流送上第一座浮岛，再一路飞到擂台', () => {
  const d = F.DRAFTS.find((q) => q.id === 'c1'); d.off = false; let r = fly(cat(d.x, d.z), { ...F.SKY[0] }, { up: 53, near: 5 }); assert.ok(r.ok, `S0 ${r.p.y}`); r = fly(r.p, { ...F.SKY[1] }, { near: 4 }); assert.ok(!r.ok || r.p.y > 48); d.off = true;
  const k = F.DRAFTS.find((q) => q.id === 'k1'); for (const [from, to, up, x] of [[2, 4, 63.2, k]]) { const p = cat(k.x, k.z, null, 50); p.grounded = false; p.gliding = true; const q = fly(p, F.SKY[to], { up, near: 12 }); assert.ok(q.ok, `擂台 ${q.p.x.toFixed(0)},${q.p.y.toFixed(1)},${q.p.z.toFixed(0)} ${from}${x.id}`); }
});
test('灰团子：会追、会咬、打得死，营地清空会报信', () => {
  const foes = new Foes([F.CAMPS[0]], () => 0.5), c = F.CAMPS[0], p = cat(c.x, c.z + 3), out = []; for (let i = 0; i < 600; i++) foes.update(dt, p, out); assert.ok(out.some((e) => e.t === 'hurt'), '没咬到');
  const kit = new Kit(); out.length = 0; for (let i = 0; i < 40 && foes.list.length; i++) foes.area(p, 30, 2, null, out); assert.ok(out.some((e) => e.t === 'clear' && e.camp === c.id)); assert.equal(out.filter((e) => e.t === 'die').length, 3); assert.ok(kit.energy === 0);
});
test('五种变身：技能和绝技都伤得到灰团，冷却和能量管用', () => {
  for (const id of ORDER) { const foes = new Foes([], () => 0.5), p = cat(110, 6, id === 'cat' ? null : id), kit = new Kit(), out = []; p.yaw = 0; const f = foes.add('big', 110, 9.5, p.y, null); assert.ok(kit.skill(p, foes, 0, out, () => {})); for (let i = 0; i < 60; i++) { foes.update(dt, p, out, true); kit.tick(dt, p, foes, out); } assert.ok(f.hp < f.max, `${id} 技能没打中`); assert.ok(kit.cd[id] > 0 || FORMS[id].skill.cd <= 1); const cd = kit.cd[id]; assert.ok(cd <= 0 || !kit.skill(p, foes, 0, out, () => {}));
    assert.ok(!kit.burst(p, foes, 0, out)); kit.energy = 100; const hp = f.hp; Object.assign(p, { x: f.x, z: f.z - 2.5 }); assert.ok(kit.burst(p, foes, 0, out)); if (id !== 'cat') { for (let i = 0; i < 90; i++) kit.tick(dt, p, foes, out); assert.ok(f.hp < hp, `${id} 绝技没打中`); } else assert.ok(kit.drop > 0); }
  assert.equal(react('ice', 'fire')[0], '化开'); assert.equal(react('fire', 'fire'), null);
});
test('灰大王：套壳时要用对应的变身才敲得碎，最后打得倒', () => {
  const foes = new Foes([], () => 0.5), k = foes.crown(['fire', 'ice', 'bolt']), p = cat(F.ARENA.x, F.ARENA.z + 8), out = []; assert.equal(k.y, F.ARENA.y); let shells = 0, turns = 0;
  for (let i = 0; i < 60 * 240 && k.hp > 0; i++) { foes.update(dt, p, out); if (i % 60 === 0) { if (k.shell) { const hp = k.hp; foes.hit(k, 5, k.shell === 'fire' ? 'ice' : 'fire', out); assert.ok(hp - k.hp < 1.5, '硬壳没起作用'); foes.hit(k, 5, k.shell, out); assert.equal(k.shell, null); shells++; } else foes.hit(k, 4, null, out); turns++; } } assert.ok(k.hp <= 0); assert.equal(shells, 3); assert.ok(out.some((e) => e.t === 'slam' && e.king)); assert.ok(turns > 30 && KIND.king.hp > 100);
});
test('远海乱飞乱跑，不会掉出世界', () => {
  let s = 9; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 20; k++) { const i = F.ISLES[k % 8], p = cat(i.x, i.z, ['wind', 'fire', 'ice', 'bolt', null][k % 5]); let a = 0; for (let t = 0; t < 2400; t++) { if (t % 50 === 0) a = rnd() * 6.3; step(p, { x: Math.cos(a), z: Math.sin(a), jump: rnd() < 0.05, act: rnd() < 0.02, hold: rnd() < 0.7, run: rnd() < 0.6 }, dt); assert.ok(Number.isFinite(p.x + p.y + p.z) && p.y > -1.2 && p.y < 160 && Math.abs(p.x) <= 178 && Math.abs(p.z) <= 178); assert.ok(p.y >= L.ground(p.x, p.z) - 0.4, `陷进地里 ${p.x},${p.y},${p.z}`); } }
});
test('炉火猫：站在炉子四周朝它吐火球，大多数位置都点得着', () => {
  for (const q of F.TASKS.stove.at) { let ok = 0; for (let a = 0; a < 12; a++) { const x = q.x + Math.sin(a * 0.5236) * 4, z = q.z + Math.cos(a * 0.5236) * 4, p = cat(x, z, 'fire'), foes = new Foes([]), out = []; p.yaw = Math.atan2(q.x - x, q.z - z); new Kit().skill(p, foes, 0, out, () => {}); for (let i = 0; i < 90; i++) foes.update(dt, p, out, true); const e = out.find((o) => o.t === 'boom'); if (e && Math.hypot(e.x - q.x, e.z - q.z) < 2.6 && Math.abs(e.y - q.y) < 4) ok++; } assert.ok(ok >= 6, `炉子 ${q.i} 只有 ${ok}/12`); }
});
