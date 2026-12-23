// 把整座群岛的三角形整理成一棵包围盒树，光线追踪时每条光线只需要看几十个节点。纯计算，放在 Worker 里跑，也能在 Node 里测
export const WIDE = 2048;
export function build(P, K) { // P 每个三角形 9 个数，K 每个三角形一个打包颜色
  const n = K.length, lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), mid = new Float32Array(n * 3), id = new Uint32Array(n);
  for (let i = 0; i < n; i++) { id[i] = i; for (let k = 0; k < 3; k++) { const a = P[i * 9 + k], b = P[i * 9 + 3 + k], c = P[i * 9 + 6 + k]; lo[i * 3 + k] = Math.min(a, b, c); hi[i * 3 + k] = Math.max(a, b, c); mid[i * 3 + k] = (lo[i * 3 + k] + hi[i * 3 + k]) / 2; } }
  const N = new Float32Array(Math.ceil((n * 4) / WIDE + 1) * WIDE * 4), B = 12, cnt = new Uint32Array(B), bl = new Float32Array(B * 3), bh = new Float32Array(B * 3), right = new Float32Array(B); let used = 0, deep = 0;
  const area = (a, b, c) => (a < 0 ? 0 : a * b + b * c + c * a);
  const grow = (from, to, depth) => {
    const me = used++, o = me * 8; deep = Math.max(deep, depth); const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], ca = [1e9, 1e9, 1e9], cb = [-1e9, -1e9, -1e9];
    for (let i = from; i < to; i++) { const t = id[i] * 3; for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], lo[t + k]); b[k] = Math.max(b[k], hi[t + k]); ca[k] = Math.min(ca[k], mid[t + k]); cb[k] = Math.max(cb[k], mid[t + k]); } }
    N.set(a, o); N.set(b, o + 4); const size = to - from; let axis = 0; for (let k = 1; k < 3; k++) if (cb[k] - ca[k] > cb[axis] - ca[axis]) axis = k; const span = cb[axis] - ca[axis];
    if (size <= 3 || span < 1e-6 && size <= 8) { N[o + 3] = -(from + 1); N[o + 7] = size; return; }
    let cut = -1;
    if (span > 1e-6 && depth < 22) {
      cnt.fill(0); bl.fill(1e9); bh.fill(-1e9); const s = (B * 0.9999) / span; for (let i = from; i < to; i++) { const t = id[i] * 3, q = Math.floor((mid[t + axis] - ca[axis]) * s); cnt[q]++; for (let k = 0; k < 3; k++) { bl[q * 3 + k] = Math.min(bl[q * 3 + k], lo[t + k]); bh[q * 3 + k] = Math.max(bh[q * 3 + k], hi[t + k]); } }
      const x = [1e9, 1e9, 1e9], y = [-1e9, -1e9, -1e9]; let c = 0; for (let q = B - 1; q > 0; q--) { c += cnt[q]; for (let k = 0; k < 3; k++) { x[k] = Math.min(x[k], bl[q * 3 + k]); y[k] = Math.max(y[k], bh[q * 3 + k]); } right[q] = c * area(y[0] - x[0], y[1] - x[1], y[2] - x[2]); }
      x.fill(1e9); y.fill(-1e9); c = 0; let best = 1e30; for (let q = 0; q < B - 1; q++) { c += cnt[q]; for (let k = 0; k < 3; k++) { x[k] = Math.min(x[k], bl[q * 3 + k]); y[k] = Math.max(y[k], bh[q * 3 + k]); } if (!c || c === size) continue; const w = c * area(y[0] - x[0], y[1] - x[1], y[2] - x[2]) + right[q + 1]; if (w < best) { best = w; cut = q; } }
      if (cut >= 0) { let i = from, j = to - 1; while (i <= j) { if (Math.floor((mid[id[i] * 3 + axis] - ca[axis]) * s) <= cut) i++; else { const t = id[i]; id[i] = id[j]; id[j] = t; j--; } } cut = i; }
    }
    if (cut <= from || cut >= to) { id.subarray(from, to).sort((p, q) => mid[p * 3 + axis] - mid[q * 3 + axis]); cut = (from + to) >> 1; }
    grow(from, cut, depth + 1); N[o + 3] = used; N[o + 7] = axis; grow(cut, to, depth + 1);
  };
  grow(0, n, 0);
  const T = new Float32Array(Math.ceil((n * 3) / WIDE) * WIDE * 4); for (let i = 0; i < n; i++) { const s = id[i] * 9, o = i * 12; for (let k = 0; k < 3; k++) { T[o + k] = P[s + k]; T[o + 4 + k] = P[s + 3 + k] - P[s + k]; T[o + 8 + k] = P[s + 6 + k] - P[s + k]; } T[o + 3] = K[id[i]]; }
  return { nodes: N.slice(0, Math.ceil((used * 2) / WIDE) * WIDE * 4), tris: T, count: n, used, deep };
}
// 和着色器里同一套走法，给测试对答案用
export function hit({ nodes: N, tris: T }, o, d, far = 1e9) {
  const st = []; let n = 0, best = far; for (;;) {
    const q = n * 8; let a = 0, b = best; for (let k = 0; k < 3; k++) { const x = (N[q + k] - o[k]) / d[k], y = (N[q + 4 + k] - o[k]) / d[k]; a = Math.max(a, Math.min(x, y)); b = Math.min(b, Math.max(x, y)); }
    if (a <= b) { if (N[q + 3] >= 0) { const flip = d[N[q + 7]] < 0; st.push(flip ? n + 1 : N[q + 3]); n = flip ? N[q + 3] : n + 1; continue; } for (let i = -N[q + 3] - 1, e = i + N[q + 7]; i < e; i++) best = tri(T, i, o, d, best); }
    if (!st.length) return best; n = st.pop();
  }
}
export function tri(T, i, o, d, best) { const t = i * 12, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], e1 = [T[t + 4], T[t + 5], T[t + 6]], e2 = [T[t + 8], T[t + 9], T[t + 10]], h = x(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-9) return best; const s = [o[0] - T[t], o[1] - T[t + 1], o[2] - T[t + 2]], u = dot(s, h) / det; if (u < 0 || u > 1) return best; const q = x(s, e1), v = dot(d, q) / det; if (v < 0 || u + v > 1) return best; const w = dot(e2, q) / det; return w > 1e-4 && w < best ? w : best; }
