import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../public/js/level.js';
import * as F from '../public/js/far.js';
import { Nav, beads, length } from '../public/js/nav.js';
import { step, spawn } from '../public/js/physics.js';

const dt = 1 / 60;
function follow(p, path) { for (const [x, , z] of path.slice(1)) { let t = 0; for (;;) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < 0.6) break; if ((t += dt) > 14) return `卡在 ${p.x.toFixed(1)},${p.z.toFixed(1)}`; if (step(p, { x: dx / d, z: dz / d, hold: true, jump: t > 4 && p.grounded }, dt).includes('splash')) return `掉进水里 ${x},${z}`; } } return ''; }
test('认路：第一章每个要去的地方都有路，机器猫照着走得到', () => {
  const nav = new Nav(); let slow = 0; for (const [name, to, w] of [['老獭', L.NPCS[0], 1], ['书堆弹床', L.PADS_BOUNCE[0], 3], ['风车坡', { x: 34, z: -2, y: 2 }, 3], ['冻干', L.TREATS[3], 1], ['猫爪湾', L.PERCHES[0], 1], ['猫砂盆', L.LITTERS[3], 3]]) { const t = performance.now(), path = nav.path(L.START, to); slow = Math.max(slow, performance.now() - t); assert.ok(path, `${name} 没有路`); const end = path.at(-1); assert.ok(Math.hypot(end[0] - to.x, end[2] - to.z) < 4, `${name} 差 ${end}`); const why = follow(Object.assign(spawn({ x: path[0][0], y: path[0][1], z: path[0][2] }, w), { able: {} }), path); assert.ok(!why, `${name}：${why} ${JSON.stringify(path)}`); } assert.ok(slow < 400, `太慢 ${slow}`);
});
test('认路：断桥算得过去，城门关着绕不进去，开了就进得去', () => { const nav = new Nav(), a = { x: 4, y: 2, z: 10 }; assert.ok(nav.path(a, L.PLATE)); L.GATE.off = false; const shut = nav.path(a, { x: 4, y: 2, z: -33 }); assert.ok(!shut || shut.at(-1)[2] > -29.5); L.GATE.off = true; nav.forget(); const open = nav.path(a, { x: 4, y: 2, z: -33 }); assert.ok(open.at(-1)[2] < -31.5); L.GATE.off = false; });
test('认路：远海村子到石龛都通，隔着海就说没路', () => { const nav = new Nav(); for (const [a, b] of [['flute', 'wind'], ['stove', 'fire'], ['snow', 'ice'], ['glow', 'bolt']]) { const p = nav.path(F.WAYS.find((w) => w.id === a), F.SHRINES.find((s) => s.id === b)); assert.ok(p && length(p) > 8, a); } assert.equal(nav.path(L.START, F.isle.flute), null); });
test('地上的爪印：间隔均匀，顺着路走', () => { const p = beads([[0, 1, 0], [10, 1, 0], [10, 1, 10]], 2, 50); assert.equal(p.length, 11); assert.ok(Math.abs(p[1][3] - Math.PI / 2) < 1e-6 && Math.abs(p[9][3]) < 1e-6); });
