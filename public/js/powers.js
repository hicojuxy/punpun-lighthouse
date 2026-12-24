// 变身和技能：数值、冷却，以及放出来时对灰团子和机关做什么。画面效果由 out 里的事件去演
import { dash, lift } from './physics.js';
import { TASKS } from './far.js';

export const FORMS = {
  cat: { name: '本色胖胖', note: '能吃能胖，一屁股坐扁', color: 0xf0a660, skill: { name: '大喵一声', cd: 7, text: '震开身边的灰团，越胖越响' }, burst: { name: '泰山压顶', text: '瞬间胖成球，从天上砸下来' } },
  wind: { name: '风铃猫', note: '张开桌布时按住跳，一直往上飞', color: 0x6fd8ac, skill: { name: '旋风', cd: 6, text: '卷起一阵风，把自己送上半空' }, burst: { name: '龙卷风', text: '往前推一股龙卷，把灰团吸成一堆' } },
  fire: { name: '炉火猫', note: '不怕岩浆，能点着炉子', color: 0xff7a3a, skill: { name: '火毛球', cd: 3.5, text: '吐一颗火球，炸开一片' }, burst: { name: '炸锅', text: '全身着火，烧光身边一大圈' } },
  ice: { name: '雪糕猫', note: '踩在水上，脚下就结冰', color: 0x7fd0f5, skill: { name: '冰花', cd: 6, text: '冻住身边的灰团和泉眼' }, burst: { name: '暴风雪', text: '身边下起雪，持续掉血变慢' } },
  bolt: { name: '雷毛猫', note: '跑得最快，一闪就到', color: 0xb48bff, skill: { name: '闪身', cd: 3, text: '化成一道电往前窜，穿过灰团' }, burst: { name: '炸毛', text: '闪电在灰团之间连着跳' } },
};
export const ORDER = Object.keys(FORMS);
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const power = (lv = 0) => 1 + lv * 0.35;            // 每升一级多三成半
export const PRICE = [20, 45, 80, 130];

export class Kit {
  constructor() { this.cd = {}; this.energy = 0; this.auras = []; }
  tick(dt, P, foes, out) {
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    for (const a of this.auras) {
      a.life -= dt; if (a.vx) { a.x += a.vx * dt; a.z += a.vz * dt; } if (a.follow) { a.x = P.x; a.y = P.y; a.z = P.z; }
      if (a.pull) for (const f of foes.list) { const d = far(a, f); if (d < 7 && d > 0.6 && f.kind !== 'king') foes.move(f, ((a.x - f.x) / d) * a.pull * dt, ((a.z - f.z) / d) * a.pull * dt, dt); }
      if ((a.t -= dt) <= 0) { a.t = a.every; foes.area({ x: a.x, y: a.y, z: a.z, push: 0 }, a.r, a.n, a.elem, out, 5); }
    }
    this.auras = this.auras.filter((a) => a.life > 0);
  }
  gain(n) { this.energy = Math.min(100, this.energy + n); }
  // 挥爪：元素形态会带上属性
  claw(P, foes, lv, out) { const s = 1.1 + (P.weight - 1) * 0.15, p = { x: P.x + Math.sin(P.yaw) * s, y: P.y, z: P.z + Math.cos(P.yaw) * s, push: 0.8 }; const n = foes.area(p, 1.35, (P.form ? 1.6 : 1.3 + P.weight * 0.4) * power(lv), P.form, out, 1.8); if (n) this.gain(5); return n; }
  skill(P, foes, lv, out, tasks) {
    const id = P.form ?? 'cat', s = FORMS[id].skill, k = power(lv); if (this.cd[id] > 0) return false; this.cd[id] = s.cd; const fx = (o) => out.push({ t: 'cast', id, x: P.x, y: P.y, z: P.z, yaw: P.yaw, ...o }); let hits = 0;
    if (id === 'cat') { const r = 4 + P.weight; hits = foes.area({ ...P, push: 1.8 }, r, (1 + P.weight) * k, null, out); for (const f of foes.list) if (far(f, P) < r + 1 && f.kind !== 'king') f.stun = Math.max(f.stun, 1.2); fx({ r }); }
    if (id === 'wind') { hits = foes.area({ ...P, push: 1.6 }, 4.2, 3 * k, 'wind', out); P.vy = lift(7.5); P.grounded = P.floating = false; P.coyote = 0; P.gliding = false; P.slam = 0; fx({ r: 4.2 }); }
    if (id === 'fire') { let aim = P.yaw, best = 15; const marks = this.marks ?? foes.list.concat(TASKS.stove.at.map((q) => ({ x: q.x, y: q.y + 0.6, z: q.z }))); for (const f of marks) { const d = far(f, P), a = Math.atan2(f.x - P.x, f.z - P.z) - P.yaw; if (d < best && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.75 && Math.abs(f.y - P.y) < 5) { best = d; aim = P.yaw + Math.atan2(Math.sin(a), Math.cos(a)); this.aim = f; } } const f = best < 15 ? this.aim : null, v = 16, tt = best / v; foes.shoot({ mine: true, elem: 'fire', x: P.x + Math.sin(aim) * 0.8, y: P.y + 1, z: P.z + Math.cos(aim) * 0.8, vx: Math.sin(aim) * v, vz: Math.cos(aim) * v, vy: f ? (f.y + 0.7 - P.y - 1) / Math.max(0.1, tt) + 2 * tt : 1, g: 4, life: 1.4, dmg: 4 * k, blast: 2.2, r: 0.5 }); fx({ r: 0 }); hits = 1; }
    if (id === 'ice') { for (const f of foes.list) if (far(f, P) < 5.6 && Math.abs(f.y - P.y) < 4 && f.kind !== 'king') f.frozen = 3.2; hits = foes.area({ ...P, push: 0 }, 5, 2.5 * k, 'ice', out); fx({ r: 5 }); }
    if (id === 'bolt') { const a = { x: P.x, y: P.y, z: P.z }, dx = Math.sin(P.yaw), dz = Math.cos(P.yaw), went = dash(P, dx, dz, 9); for (const f of [...foes.list]) { const t = Math.max(0, Math.min(went, (f.x - a.x) * dx + (f.z - a.z) * dz)); if (Math.hypot(f.x - a.x - dx * t, f.z - a.z - dz * t) < 2 && Math.abs(f.y - P.y) < 3.5) { foes.hit(f, 3.2 * k, 'bolt', out, { ...a, push: 0.3 }); hits++; } } P.vx = dx * 7; P.vz = dz * 7; P.vy = Math.max(P.vy, 0); fx({ from: a, r: 2 }); }
    if (hits) this.gain(12); for (const [isle, elem] of [['flute', 'wind'], ['snow', 'ice'], ['glow', 'bolt']]) if (elem === P.form) for (const q of TASKS[isle].at) if (far(P, q) < 5 && Math.abs(P.y - q.y) < 4) tasks(isle, q.i);
    return true;
  }
  burst(P, foes, lv, out) {
    if (this.energy < 100) return false; this.energy = 0; const id = P.form ?? 'cat', k = power(lv), fx = (o) => out.push({ t: 'burst', id, x: P.x, y: P.y, z: P.z, yaw: P.yaw, ...o });
    if (id === 'cat') { P.weight = 3; P.vy = lift(6); P.grounded = P.floating = P.gliding = false; P.coyote = 0; this.drop = 12 * k; fx({ r: 0 }); }
    if (id === 'wind') { this.auras.push({ id, elem: 'wind', x: P.x, y: P.y, z: P.z, vx: Math.sin(P.yaw) * 3, vz: Math.cos(P.yaw) * 3, life: 5, t: 0.2, every: 0.5, r: 3.6, n: 1.8 * k, pull: 7 }); fx({ r: 4 }); }
    if (id === 'fire') { foes.area({ ...P, push: 1.4 }, 8, 13 * k, 'fire', out, 5); fx({ r: 8 }); }
    if (id === 'ice') { this.auras.push({ id, elem: 'ice', x: P.x, y: P.y, z: P.z, follow: true, life: 6, t: 0.1, every: 0.6, r: 6.5, n: 1.6 * k }); fx({ r: 6.5 }); }
    if (id === 'bolt') { let at = P; const seen = new Set(), path = [[P.x, P.y + 0.8, P.z]]; for (let i = 0; i < 7; i++) { const f = foes.list.filter((q) => (!seen.has(q) || foes.list.length < 3) && far(q, at) < 11 && Math.abs(q.y - P.y) < 6).sort((a, b) => far(a, at) - far(b, at))[0]; if (!f) break; seen.add(f); path.push([f.x, f.y + 0.8, f.z]); at = { x: f.x, z: f.z }; foes.hit(f, 6.5 * k, 'bolt', out); } fx({ path, r: 3 }); }
    return true;
  }
}
