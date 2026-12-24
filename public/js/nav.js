// 认路：把地面切成一米见方的格子，绕开房子、陡坡和海，走桥。只算路，不碰渲染
import { ground, near, inside, sea, PLANKS } from './level.js';

const W = 400, H = W / 2, key = (i, j) => (i + H) * W + j + H, NO = -99;
const GAPS = []; // 断桥缺的那几块：跳得过去，所以也算路
for (let i = 1; i < PLANKS.length; i++) { const a = PLANKS[i - 1], b = PLANKS[i], d = Math.hypot(b.x - a.x, b.z - a.z); if (d > 1.6 && d < 5.5 && Math.abs(a.yaw - b.yaw) < 0.01) for (let k = 0.5; k < d; k += 0.5) GAPS.push([a.x + ((b.x - a.x) * k) / d, a.z + ((b.z - a.z) * k) / d, a.y1 + ((b.y1 - a.y1) * k) / d]); }

export class Nav {
  constructor() { this.cells = new Map(); }
  forget() { this.cells.clear(); }                        // 门开了、桶碎了以后重新认
  floor(i, j) { // 这一格能站的高度；站不了是 NO
    const k = key(i, j); let y = this.cells.get(k); if (y !== undefined) return y; y = ground(i, j); let ok = y > 0.3; const list = near(i, j);
    for (const s of list) if (s.plank && inside(s, i, j, 0.05)) { y = Math.max(y, s.y1); ok = true; } if (!ok) for (const g of GAPS) if (Math.hypot(g[0] - i, g[1] - j) < 0.8) { y = g[2]; ok = true; break; }
    if (ok) for (const s of list) if (!s.off && !s.plank && !s.rail && s.y1 > y + 0.45 && s.y0 < y + 1.1 && inside(s, i, j, 0.45)) { ok = false; break; } if (ok && sea.lava.some((q) => y < q.y && Math.hypot(i - q.x, j - q.z) < q.r + 0.5)) ok = false;
    this.cells.set(k, ok ? y : NO); return ok ? y : NO;
  }
  rail(ax, az, bx, bz, pad) { // 这一段会不会撞上桥栏杆
    const list = near((ax + bx) / 2, (az + bz) / 2); if (!list.some((s) => s.rail)) return false; const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2); for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; if (near(x, z).some((s) => s.rail && inside(s, x, z, pad))) return true; } return false;
  }
  snap(p, r = 3) { let best = null, d = 99; const x = Math.round(p.x), z = Math.round(p.z); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const y = this.floor(x + i, z + j); if (y === NO) continue; const e = Math.hypot(x + i - p.x, z + j - p.z) + Math.abs(y - p.y) * 0.6; if (e < d) { d = e; best = [x + i, z + j]; } } return best; }
  // 从 a 走到 b。到不了就领到最近的地方；离目标还很远就返回 null
  path(a, b, reach = 9) {
    const s = this.snap(a); if (!s) return null; const G = new Map([[key(...s), 0]]), from = new Map(), heap = [[Math.hypot(b.x - s[0], b.z - s[1]), s[0], s[1]]], shut = new Set(); let near_ = null, gap = 1e9, n = 0;
    const push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; }, pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
    while (heap.length && n++ < 14000) {
      const [, i, j] = pop(), k = key(i, j); if (shut.has(k)) continue; shut.add(k); const d = Math.hypot(b.x - i, b.z - j); if (d < gap - 1e-6) { gap = d; near_ = k; } if (d < 1) break; const y = this.floor(i, j), g = G.get(k);
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { if (!u && !v) continue; const q = key(i + u, j + v); if (shut.has(q)) continue; const h = this.floor(i + u, j + v), l = u && v ? 1.414 : 1; if (h === NO || h - y > l * 1.2 || y - h > 2.5) continue; if (u && v && (this.floor(i + u, j) === NO || this.floor(i, j + v) === NO)) continue; if (this.rail(i, j, i + u, j + v, 0.06)) continue; const c = g + l + Math.max(0, h - y) * 0.4 + (h < 0.7 ? 0.4 : 0); if (c < (G.get(q) ?? 1e9)) { G.set(q, c); from.set(q, k); push([c + Math.hypot(b.x - i - u, b.z - j - v), i + u, j + v]); } }
    }
    if (near_ === null || gap > reach) return null; const out = []; for (let k = near_; k !== undefined; k = from.get(k)) { const i = Math.floor(k / W) - H, j = (k % W) - H; out.push([i, this.floor(i, j), j]); } out.reverse(); return this.smooth(out);
  }
  clear(a, b) { if (this.railed(a, b)) return false; const d = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.ceil(d * 2); let y = a[1]; for (let i = 1; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[2] + ((b[2] - a[2]) * i) / n; for (const [u, v] of [[Math.floor(x), Math.floor(z)], [Math.ceil(x), Math.floor(z)], [Math.floor(x), Math.ceil(z)], [Math.ceil(x), Math.ceil(z)]]) { const h = this.floor(u, v); if (h === NO || Math.abs(h - y) > 1.1) return false; } y = this.floor(Math.round(x), Math.round(z)); } return true; }
  railed(a, b) { const d = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.ceil(d / 4)); for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n; if (this.rail(a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u, a[0] + (b[0] - a[0]) * v, a[2] + (b[2] - a[2]) * v, 0.5)) return true; } return false; }
  smooth(p) { const out = [p[0]]; let i = 0; while (i < p.length - 1) { let j = Math.min(p.length - 1, i + 14); while (j > i + 1 && !this.clear(p[i], p[j])) j--; out.push(p[j]); i = j; } return out; } // 能直着走就不拐锯齿
}
// 沿着折线每隔 gap 米取一个点，带方向；y 用真实地面
export function beads(path, gap, count, skip = 0, lift = (x, z, y) => y) { const out = []; let left = skip; for (let i = 1; i < path.length && out.length < count; i++) { const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz); while (left <= d && out.length < count) { const u = d ? left / d : 0, x = a[0] + dx * u, z = a[2] + dz * u; out.push([x, lift(x, z, a[1] + (b[1] - a[1]) * u), z, Math.atan2(dx, dz)]); left += gap; } left -= d; } return out; }
export const length = (p) => { let n = 0; for (let i = 1; i < p.length; i++) n += Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]); return n; };
