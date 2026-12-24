// 灰团子：没有光的地方积出来的灰。这里只管它们怎么想、怎么动、怎么挨打，不碰渲染
import { ground, near, inside } from './level.js';
import { ARENA } from './far.js';

export const KIND = {
  puff: { name: '灰团', hp: 5, r: 0.55, speed: 3.6, see: 11, dmg: 1, pearl: 1 },
  big: { name: '大灰团', hp: 20, r: 1.15, speed: 2.4, see: 13, dmg: 2, pearl: 4 },
  spit: { name: '飞灰', hp: 7, r: 0.5, speed: 3, see: 17, dmg: 1, pearl: 2, fly: 2.1 },
  king: { name: '灰大王', hp: 320, r: 2.5, speed: 3, see: 40, dmg: 2, pearl: 40 },
};
export const ELEM = { wind: { name: '风', color: 0x8ff0c8 }, fire: { name: '火', color: 0xff8a3a }, ice: { name: '冰', color: 0x9fe4ff }, bolt: { name: '雷', color: 0xc9a0ff } };
// 两种元素先后碰到同一团灰，会起反应
const MIX = { 'fire+ice': ['化开', 2.2], 'bolt+fire': ['炸毛', 2], 'bolt+ice': ['冻麻', 1.7] };
export const react = (a, b) => (!a || !b || a === b ? null : a === 'wind' || b === 'wind' ? ['卷风', 1.5] : MIX[[a, b].sort().join('+')]);

export function floor(x, z, y) { let t = ground(x, z); for (const s of near(x, z)) if (!s.off && s.y1 > t && s.y1 <= y + 0.9 && inside(s, x, z, 0)) t = s.y1; return t; }
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Foes {
  constructor(camps, rnd = Math.random) { this.camps = camps; this.rnd = rnd; this.list = []; this.shots = []; this.back = {}; this.id = 0; for (const c of camps) this.fill(c); }
  fill(c) { c.who.forEach((kind, i) => { const a = (i / c.who.length) * 6.28 + 1, q = c.who.length > 1 ? c.r * 0.6 : 0; this.add(kind, c.x + Math.cos(a) * q, c.z + Math.sin(a) * q, c.y, c.id); }); }
  add(kind, x, z, y, camp) { const k = KIND[kind], f = { id: ++this.id, kind, camp, x, z, y: floor(x, z, y + 1), home: { x, z, y }, hp: k.hp, max: k.hp, st: 'idle', t: this.rnd() * 2, yaw: this.rnd() * 6.28, vx: 0, vz: 0, vy: 0, hop: 0, flash: 0, stun: 0, frozen: 0, mark: null, markT: 0, shell: null, phase: 0 }; this.list.push(f); return f; }
  alive(camp) { return this.list.some((f) => f.camp === camp); }
  king() { return this.list.find((f) => f.kind === 'king'); }

  // 打中一团灰；返回真正掉了多少、有没有起反应
  hit(f, n, elem, out, from) {
    if (f.hp <= 0) return; const k = KIND[f.kind]; let word = null;
    if (f.shell) { if (elem === f.shell) { f.shell = null; f.stun = 3; out.push({ t: 'crack', f }); n *= 2; } else { n *= 0.12; word = '硬壳'; } }
    const mix = react(f.mark, elem); if (mix) { word = mix[0]; n *= mix[1]; f.mark = null; if (word === '卷风' || word === '炸毛') for (const o of this.list) if (o !== f && o.hp > 0 && far(o, f) < 4.5) { this.hurt(o, n * 0.4, out); if (!o.mark) { o.mark = elem === 'wind' ? null : elem; o.markT = 5; } } if (word === '冻麻') f.stun = Math.max(f.stun, 2.5); } else if (elem && elem !== 'wind') { f.mark = elem; f.markT = 6; } else if (elem && !f.mark) { f.mark = elem; f.markT = 4; }
    if (from && f.kind !== 'king') { const d = far(from, f) || 1, p = (f.kind === 'big' ? 3 : 7) * (from.push ?? 1); f.vx += ((f.x - from.x) / d) * p; f.vz += ((f.z - from.z) / d) * p; }
    if (f.kind === 'puff' && f.st === 'wind') { f.st = 'rest'; f.t = 0.5; } if (f.st === 'idle') { f.st = 'chase'; f.t = 0; }
    this.hurt(f, n, out, word, elem);
  }
  hurt(f, n, out, word, elem) {
    n = Math.max(0.5, Math.round(n * 2) / 2); f.hp -= n; f.flash = 0.18; out.push({ t: 'hit', f, n, word, elem });
    if (f.hp <= 0) { out.push({ t: 'die', f, pearl: KIND[f.kind].pearl }); this.list = this.list.filter((o) => o !== f); if (f.camp && !this.alive(f.camp)) { this.back[f.camp] = 240; out.push({ t: 'clear', camp: f.camp }); } }
  }
  area(p, r, n, elem, out, tall = 3.5) { let c = 0; for (const f of [...this.list]) if (far(p, f) < r + KIND[f.kind].r && Math.abs(f.y + KIND[f.kind].r - p.y - 0.6) < tall + KIND[f.kind].r) { this.hit(f, n, elem, out, p); c++; } return c; }
  shoot(s) { this.shots.push({ life: 3, r: 0.6, ...s }); }

  update(dt, P, out, safe = false) {
    for (const [id, t] of Object.entries(this.back)) { const c = this.camps.find((q) => q.id === id); if (t > 0) this.back[id] = t - dt; else if (far(P, c) > 45) { delete this.back[id]; this.fill(c); out.push({ t: 'back', camp: id }); } }
    for (const f of [...this.list]) if (f.hp > 0) { if (far(P, f) > 60 && f.kind !== 'king') { if (f.st !== 'idle') { f.st = 'idle'; f.hp = f.max; Object.assign(f, f.home); } continue; } this.think(f, dt, P, out, safe); }
    for (const s of this.shots) {
      s.life -= dt; s.vy -= (s.g ?? 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      if (s.mine) { const f = this.list.find((q) => q.hp > 0 && Math.hypot(q.x - s.x, q.z - s.z) < KIND[q.kind].r + s.r && Math.abs(q.y + KIND[q.kind].r - s.y) < KIND[q.kind].r + 0.9); if (f || near(s.x, s.z).some((q) => !q.off && s.y > q.y0 && s.y < q.y1 && inside(q, s.x, s.z, 0.1)) || s.y < floor(s.x, s.z, s.y) + 0.1 || s.life <= 0) { s.life = 0; out.push({ t: 'boom', x: s.x, y: s.y, z: s.z, elem: s.elem }); this.area({ x: s.x, y: s.y - 0.6, z: s.z, push: 0.6 }, s.blast, s.dmg, s.elem, out); } }
      else if (!safe && Math.hypot(P.x - s.x, P.z - s.z) < 0.75 && Math.abs(P.y + 0.6 - s.y) < 0.9) { s.life = 0; out.push({ t: 'hurt', n: s.dmg, x: s.x - s.vx, z: s.z - s.vz }); } else if (s.y < floor(s.x, s.z, s.y) + 0.05) { s.life = 0; out.push({ t: 'fizz', x: s.x, y: s.y, z: s.z }); }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }
  move(f, dx, dz, k) { // 不下水、不跳崖
    const x = f.x + dx, z = f.z + dz, y = floor(x, z, f.y); if (y < 0.35 || y < f.y - 1.6 || y > f.y + 1) return false; if (near(x, z).some((s) => !s.off && s.y1 > y + 0.9 && s.y0 < y + 1 && inside(s, x, z, KIND[f.kind].r * 0.8))) return false;
    f.x = x; f.z = z; if (!f.hop && k) f.y += (y - f.y) * Math.min(1, k * 12); return true;
  }
  think(f, dt, P, out, safe) {
    const k = KIND[f.kind], d = far(P, f), dy = P.y - f.y, dir = Math.atan2(P.x - f.x, P.z - f.z); f.flash = Math.max(0, f.flash - dt); if ((f.markT -= dt) <= 0) f.mark = null;
    if (Math.abs(f.vx) + Math.abs(f.vz) > 0.05) { this.move(f, f.vx * dt, f.vz * dt, dt); f.vx *= Math.exp(-dt * 5); f.vz *= Math.exp(-dt * 5); }
    if (f.kind !== 'king' && f.hop) { f.vy -= 22 * dt; f.hop += f.vy * dt; if (f.hop <= 0) f.hop = 0; }
    if (f.frozen > 0) { f.frozen -= dt; return; } if (f.stun > 0) { f.stun -= dt; if (f.kind === 'king' && f.hop) { f.hop = Math.max(0, f.hop - 14 * dt); } return; }
    if (f.kind === 'king') return this.rule(f, dt, P, out, safe, d, dir);
    f.t -= dt; const touch = d < k.r + 0.55 && dy > -0.9 && dy < k.r * 2 + (k.fly ? 1.4 : 0), turn = (a, r) => { f.yaw += Math.atan2(Math.sin(a - f.yaw), Math.cos(a - f.yaw)) * Math.min(1, dt * r); };
    if (!safe && f.st !== 'idle' && (far(f, f.home) > 22 || Math.abs(dy) > 9)) { f.st = 'idle'; f.hp = f.max; f.t = 2; f.goal = f.home; }
    if (f.st === 'idle') {
      if (!safe && d < k.see && Math.abs(dy) < 4.5) { f.st = 'chase'; f.t = 0.4 + this.rnd(); out.push({ t: 'spot', f }); return; }
      if (f.t <= 0) { f.t = 2 + this.rnd() * 2.5; const a = this.rnd() * 6.28, q = this.rnd() * 2.6; f.goal = { x: f.home.x + Math.cos(a) * q, z: f.home.z + Math.sin(a) * q }; } if (f.goal && far(f, f.goal) > 0.3) { const a = Math.atan2(f.goal.x - f.x, f.goal.z - f.z), v = k.speed * 0.4 * dt; turn(a, 5); this.move(f, Math.sin(a) * v, Math.cos(a) * v, dt); f.walk = 0.4; } else f.walk = 0; return;
    }
    if (safe) { f.st = 'idle'; return; } turn(dir, f.st === 'leap' ? 0 : 7); f.walk = 0;
    if (f.kind === 'spit') {
      const want = d < 6 ? -1 : d > 10 ? 1 : 0; if (want) { this.move(f, Math.sin(dir) * want * k.speed * dt, Math.cos(dir) * want * k.speed * dt, dt); f.walk = 1; }
      if (f.t <= 0 && d < 16) { f.t = 2.3 + this.rnd(); const y = f.y + k.fly, q = Math.hypot(d, P.y + 0.6 - y) || 1, v = 9; out.push({ t: 'spit', f }); this.shoot({ x: f.x, y, z: f.z, vx: Math.sin(dir) * v * (d / q), vz: Math.cos(dir) * v * (d / q), vy: ((P.y + 0.6 - y) / q) * v, dmg: 1 }); } return;
    }
    if (f.st === 'chase') { f.walk = 1; if (d > k.r + 0.7) this.move(f, Math.sin(dir) * k.speed * dt, Math.cos(dir) * k.speed * dt, dt); if (f.t <= 0 && d < (f.kind === 'big' ? 4 : 3.2) && Math.abs(dy) < 2) { f.st = 'wind'; f.t = f.kind === 'big' ? 0.75 : 0.5; } }
    else if (f.st === 'wind') { if (f.t <= 0) { f.st = 'leap'; f.t = f.kind === 'big' ? 0.75 : 0.42; f.hop = 0.01; f.vy = f.kind === 'big' ? 8.2 : 4.6; f.dir = dir; f.bit = false; } }
    else if (f.st === 'leap') { const v = (f.kind === 'big' ? 3.5 : 8.5) * dt; this.move(f, Math.sin(f.dir) * v, Math.cos(f.dir) * v, dt); if (touch && !f.bit && f.kind === 'puff') { f.bit = true; out.push({ t: 'hurt', n: k.dmg, x: f.x, z: f.z }); } if (f.t <= 0 && f.hop <= 0.05) { if (f.kind === 'big') { out.push({ t: 'slam', x: f.x, y: f.y, z: f.z, r: 3.6 }); if (d < 3.8 && P.grounded && Math.abs(dy) < 1.5) out.push({ t: 'hurt', n: k.dmg, x: f.x, z: f.z }); } f.st = 'rest'; f.t = f.kind === 'big' ? 1.6 : 1; } }
    else if (f.t <= 0) { f.st = 'chase'; f.t = 0.3 + this.rnd() * 0.6; }
  }
  // 灰大王：跳起来砸地震出一圈波，吐灰球，叫小弟；血掉到四分之三、一半、四分之一时套上元素壳，要用对应的变身才敲得碎
  rule(f, dt, P, out, safe, d, dir) {
    if (safe) return; f.t -= dt; f.yaw += Math.atan2(Math.sin(dir - f.yaw), Math.cos(dir - f.yaw)) * Math.min(1, dt * 3); const left = f.hp / f.max, want = left < 0.25 ? 3 : left < 0.5 ? 2 : left < 0.75 ? 1 : 0;
    if (f.phase < want) { f.phase = want; f.shell = f.shells[want - 1]; f.hop = 0; f.st = 'call'; f.t = 1.2; out.push({ t: 'shell', f }); for (let i = 0; i < want + 1; i++) { const a = i * 2.1 + want; const q = this.add(i % 3 === 2 ? 'spit' : 'puff', ARENA.x + Math.cos(a) * 8, ARENA.z + Math.sin(a) * 8, ARENA.y, null); q.st = 'chase'; q.t = 1; } return; }
    if (f.waves) for (const w of f.waves) { w.r += 9 * dt; if (!w.hit && Math.abs(d === d ? Math.hypot(P.x - w.x, P.z - w.z) - w.r : 9) < 0.6 && P.y < ARENA.y + 0.7) { w.hit = true; out.push({ t: 'hurt', n: 1, x: w.x, z: w.z }); } } f.waves = (f.waves ?? []).filter((w) => w.r < 17);
    const quick = 1 - f.phase * 0.14;
    if (f.st === 'idle' || f.st === 'chase') { f.walk = 1; if (d > 3.4) this.move(f, Math.sin(dir) * KIND.king.speed * dt, Math.cos(dir) * KIND.king.speed * dt, dt); if (f.t <= 0) { f.turn = ((f.turn ?? 0) + 1) % 3; f.st = f.turn === 1 ? 'blow' : 'wind'; f.t = 0.8 * quick; f.shot = 0; } }
    else if (f.st === 'wind') { f.walk = 0; if (f.t <= 0) { f.st = 'leap'; f.vy = 13; f.hop = 0.01; const q = Math.min(1, 9 / (d || 1)); f.goal = { x: f.x + (P.x - f.x) * q, z: f.z + (P.z - f.z) * q }; } }
    else if (f.st === 'leap') { f.vy -= 24 * dt; f.hop += f.vy * dt; const q = Math.min(1, dt * 3); this.move(f, (f.goal.x - f.x) * q, (f.goal.z - f.z) * q, 0); if (f.hop <= 0) { f.hop = 0; f.st = 'rest'; f.t = 1.5 * quick; f.waves.push({ x: f.x, z: f.z, r: 1.5 }); out.push({ t: 'slam', x: f.x, y: f.y, z: f.z, r: 4, king: true }); if (d < 4 && P.y < f.y + 1.8) out.push({ t: 'hurt', n: 2, x: f.x, z: f.z }); } }
    else if (f.st === 'blow') { f.walk = 0; f.shot -= dt; if (f.shot <= 0) { f.shot = 0.34; const n = f.phase + 1; for (let i = 0; i < n; i++) { const a = dir + (i - (n - 1) / 2) * 0.32, y = f.y + 2.6, tt = Math.max(0.6, d / 11); this.shoot({ x: f.x + Math.sin(a) * 2, y, z: f.z + Math.cos(a) * 2, vx: Math.sin(a) * 11, vz: Math.cos(a) * 11, vy: (P.y + 0.6 - y) / tt + 4 * tt, g: 8, dmg: 1 }); } out.push({ t: 'spit', f }); } if (f.t <= -0.9) { f.st = 'rest'; f.t = 1.1 * quick; } }
    else if (f.t <= 0) { f.st = 'chase'; f.t = 1.1 * quick; }
  }
  crown(shells) { const f = this.add('king', ARENA.x + 3, ARENA.z - 5, ARENA.y, null); f.shells = shells; f.st = 'rest'; f.t = 2; f.waves = []; return f; }
}
