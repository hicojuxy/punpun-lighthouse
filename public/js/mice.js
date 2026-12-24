// 天黑才出来的老鼠：听见动静就跑，跑一阵钻洞。只管行为，不碰渲染
import { ground, near, inside, slope } from './level.js';

export const MICE = {
  gray: { name: '灰老鼠', v: 6.1, ear: 7, pearl: 3, xp: 12, color: 0x8d8798, text: '最常见的一种。总觉得自己跑得很快。' },
  brown: { name: '面包鼠', v: 6.6, ear: 6, pearl: 4, xp: 15, color: 0xb98352, text: '身上一股面包味，多半刚从谁家厨房出来。' },
  snow: { name: '糯米鼠', v: 7, ear: 7.5, pearl: 5, xp: 18, color: 0xf2f5fb, text: '只在雪糕岛。趴着不动的时候，看着就是个雪团。' },
  glow: { name: '荧光鼠', v: 7.2, ear: 8, pearl: 5, xp: 18, color: 0x79f0d6, text: '只在夜光沼。吃多了蘑菇，自己也亮了，很吃亏。' },
  gold: { name: '金元宝鼠', v: 9, ear: 9.5, pearl: 20, xp: 45, color: 0xffc93a, text: '少见，跑得比胖胖快。悄悄靠近，或者冻住它。' },
};
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const dry = (x, z) => { const y = ground(x, z); return y > 1 && slope(x, z)[2] < 0.85 && !near(x, z).some((s) => !s.off && s.y0 < y + 1 && s.y1 > y + 0.2 && inside(s, x, z, 0.35)); };

export class Mice {
  constructor(rnd = Math.random) { this.rnd = rnd; this.list = []; this.wait = 0; this.id = 0; }
  kind(isle) { if (this.rnd() < 0.09) return 'gold'; if (isle === 'snow' && this.rnd() < 0.6) return 'snow'; if (isle === 'glow' && this.rnd() < 0.6) return 'glow'; return this.rnd() < 0.6 ? 'gray' : 'brown'; }
  spawn(P, isle, close = 11) { for (let i = 0; i < 12; i++) { const a = this.rnd() * 6.28, d = close + this.rnd() * 14, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (!dry(x, z)) continue; const m = { id: ++this.id, kind: this.kind(isle), x, z, y: ground(x, z), yaw: a, st: 'roam', t: this.rnd(), cold: 0, home: { x, z } }; this.list.push(m); return m; } return null; }
  // 离多近会被听见：冲刺最响，站着不动几乎没声音，巨胖脚步重
  hear(m, P) { const v = Math.hypot(P.vx, P.vz); return MICE[m.kind].ear * (P.dashing ? 1.5 : v > 4 ? 1 : v > 0.6 ? 0.55 : 0.3) * (P.weight === 3 ? 1.3 : 1); }
  update(dt, P, night, isle, out) {
    this.wait -= dt; if (night && isle && P.y < 40 && this.list.length < 6 && this.wait <= 0) { this.wait = 1.4; this.spawn(P, isle); }
    for (const m of [...this.list]) {
      const k = MICE[m.kind], d = far(P, m); m.t -= dt; if (d > 48) { this.drop(m); continue; } if (m.cold > 0) { m.cold -= dt; m.run = 0; continue; }
      if (m.st === 'dig') { m.y -= dt * 0.9; if (m.t <= 0) this.drop(m); continue; } if (!night) { m.st = 'dig'; m.t = 0.7; continue; }
      if (m.st !== 'flee' && d < this.hear(m, P) && Math.abs(P.y - m.y) < 4) { m.st = 'flee'; m.t = 6; out.push({ t: 'squeak', m }); }
      if (m.st === 'flee') { if (d > 17) { m.st = 'roam'; m.t = 1; } else if (m.t <= 0) { m.st = 'dig'; m.t = 0.7; out.push({ t: 'dig', m }); continue; } const away = Math.atan2(m.x - P.x, m.z - P.z) + Math.sin(m.t * 3 + m.id) * 0.55; this.go(m, away, k.v * dt); m.run = 1; }
      else { if (m.t <= 0) { m.t = 0.8 + this.rnd() * 2; m.pause = this.rnd() < 0.45; m.way = far(m, m.home) > 6 ? Math.atan2(m.home.x - m.x, m.home.z - m.z) : this.rnd() * 6.28; } m.run = m.pause ? 0 : 0.4; if (!m.pause) this.go(m, m.way ?? 0, 1.7 * dt); }
    }
  }
  go(m, a, d) { for (const o of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2]) { const x = m.x + Math.sin(a + o) * d, z = m.z + Math.cos(a + o) * d; if (!dry(m.x + Math.sin(a + o) * 0.6, m.z + Math.cos(a + o) * 0.6)) continue; m.x = x; m.z = z; m.y = ground(x, z); m.yaw += Math.atan2(Math.sin(a + o - m.yaw), Math.cos(a + o - m.yaw)) * 0.35; return true; } return false; }
  drop(m) { this.list = this.list.filter((q) => q !== m); }
  grab(p, r, tall = 1.6) { const got = this.list.filter((m) => m.st !== 'dig' && far(p, m) < r && Math.abs(m.y - p.y) < tall); for (const m of got) this.drop(m); return got; }
}
