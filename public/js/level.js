// 关卡数据：地形、碰撞体、道具。不依赖渲染，服务器和测试也直接用它。
export const SIZE = 150, HALF = 75;

export const ISLANDS = [
  { id: 'light', name: '灯塔岛', x: 0, z: 22, r: 20 },
  { id: 'mill', name: '风车岛', x: 43, z: 4, r: 18 },
  { id: 'castle', name: '城堡岛', x: 4, z: -36, r: 21 },
  { id: 'books', name: '书堆岛', x: -42, z: -2, r: 17 },
  { id: 'bay', name: '猫爪湾', x: -30, z: 43, r: 16 },
  { id: 'isletA', name: '椰子礁', x: 38, z: 42, r: 7 },
  { id: 'isletB', name: '蘑菇礁', x: -34, z: -44, r: 7 },
];
export const at = Object.fromEntries(ISLANDS.map((i) => [i.id, i]));

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// 平整出来盖房子的地
const PADS = [
  [-7, 18, 5, 2.1], [8, 15, 4.5, 2.4], [4, -38, 13, 2.2], [-43, -3, 8, 2], [0, 32, 4, 1.7], [-30, 43, 5, 2],
];
const HILLS = [
  { x: 49, z: -2, r: 7.5, y: 6.2 }, // 风车台地，四面是崖，只有西边一条坡
  { x: -8, z: 30, r: 3.5, y: 3.1, edge: 3 }, { x: 12, z: 26, r: 3, y: 3.4, edge: 3.5 },
  { x: 47, z: 13, r: 3, y: 3.4, edge: 3 }, { x: -48, z: 7, r: 3, y: 3.2, edge: 3 }, { x: -37, z: 49, r: 3, y: 3.6, edge: 3 },
];
const RAMP = { x0: 33.5, x1: 43, z: -2, w: 2.1, y0: 2, y1: 6.2 };

function shape(x, z) {
  let h = -3;
  ISLANDS.forEach((s, i) => {
    const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
    const t = s.r * (1 + 0.05 * Math.sin(3 * a + i * 2) + 0.035 * Math.sin(5 * a + i)) - d;
    const v = t < 0 ? Math.max(-3, t * 0.55) : t < 4 ? t * 0.36 : 1.44 + 0.46 * smooth((t - 4) / 3) + 0.16 * Math.sin(x * 0.45) * Math.cos(z * 0.5) * smooth((t - 6) / 4);
    h = Math.max(h, v);
  });
  for (const [px, pz, r, y] of PADS) h += (y - h) * smooth((r + 2 - Math.hypot(x - px, z - pz)) / 2);
  for (const m of HILLS) h += Math.max(0, m.y - h) * smooth((m.r + (m.edge ?? 0.9) - Math.hypot(x - m.x, z - m.z)) / (m.edge ?? 0.9));
  if (x > RAMP.x0 - 1 && x < RAMP.x1 + 1 && Math.abs(z - RAMP.z) < RAMP.w + 1) {
    const y = RAMP.y0 + (RAMP.y1 - RAMP.y0) * clamp((x - RAMP.x0) / (RAMP.x1 - RAMP.x0));
    h += Math.max(0, y - h) * clamp(RAMP.w + 1 - Math.abs(z - RAMP.z));
  }
  return h;
}

const N = SIZE + 1;
export const HEIGHTS = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) HEIGHTS[j * N + i] = shape(i - HALF, j - HALF);

// 远海（far.js）加载后接到这里；服务器只用近海，不加载远海
export const sea = { half: HALF, ground: null, drafts: [], lava: [] };

// 按画出来的三角面取高度，脚才会正好踩在面上
export function ground(x, z) {
  if (sea.ground && (Math.abs(x) >= HALF || Math.abs(z) >= HALF)) return sea.ground(x, z);
  const u = clamp(x + HALF, 0, SIZE - 1e-4), v = clamp(z + HALF, 0, SIZE - 1e-4);
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i;
  const p = HEIGHTS[k], q = HEIGHTS[k + 1], r = HEIGHTS[k + N], s = HEIGHTS[k + N + 1];
  return a + b <= 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b);
}
export function slope(x, z) {
  const dx = (ground(x + 0.3, z) - ground(x - 0.3, z)) / 0.6, dz = (ground(x, z + 0.3) - ground(x, z - 0.3)) / 0.6;
  return [dx, dz, Math.hypot(dx, dz)];
}

// ---- 碰撞体 ----

export const solids = [];
export function box(x, z, hx, hz, y0, y1, extra = {}) { const s = { kind: 'box', x, z, hx, hz, y0, y1, yaw: 0, ...extra }; solids.push(s); return s; }
export function post(x, z, r, y0, y1, extra = {}) { const s = { kind: 'cyl', x, z, r, y0, y1, ...extra }; solids.push(s); return s; }

// 按 8 米一格索引碰撞体，地图再大也只查身边几个
const cells = new Map(), key = (i, j) => (i + 64) * 128 + j + 64; let counted = -1;
export function near(x, z) {
  if (counted !== solids.length) {
    cells.clear(); counted = solids.length;
    for (const s of solids) { const r = (s.r ?? (s.yaw ? Math.hypot(s.hx, s.hz) : Math.max(s.hx, s.hz))) + 1.5; for (let i = Math.floor((s.x - r) / 8); i <= Math.floor((s.x + r) / 8); i++) for (let j = Math.floor((s.z - r) / 8); j <= Math.floor((s.z + r) / 8); j++) { const k = key(i, j); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); } }
  }
  return cells.get(key(Math.floor(x / 8), Math.floor(z / 8))) ?? NONE;
}
const NONE = [];

export const HOME = { x: -7, z: 18, y: 2.1 };
box(HOME.x, HOME.z, 2.7, 2.3, 0, HOME.y + 3.3);
box(HOME.x, HOME.z, 1.7, 2.3, 0, HOME.y + 4.1);
box(HOME.x, HOME.z, 0.7, 2.3, 0, HOME.y + 4.8);
export const LIGHT = { x: 8, z: 15, y: 2.4 };
post(LIGHT.x, LIGHT.z, 2.3, 0, 20);

export const CASTLE = { x: 4, z: -38, y: 2.2, half: 9, wall: 5.2 };
{
  const { x, z, y, half: h, wall } = CASTLE, top = y + wall;
  box(x, z - h, h + 0.6, 0.6, 0, top); box(x - h, z, 0.6, h, 0, top); box(x + h, z, 0.6, h, 0, top);
  box(x - 5.6, z + h, 3.9, 0.6, 0, top); box(x + 5.6, z + h, 3.9, 0.6, 0, top);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) post(x + a * h, z + b * h, 1.5, 0, top + 1.8);
  box(x, z - 3, 2.8, 2.8, 0, y + 9);
}
export const GATE = box(CASTLE.x, CASTLE.z + CASTLE.half, 1.8, 0.35, 0, CASTLE.y + 4.6, { id: 'gate' });
export const LEDGES = [[8.4, -37.2, 2.4], [8.4, -42.2, 4.8], [5.7, -45.4, 7.2]].map(([x, z, h]) => box(x, z, 0.95, 0.95, CASTLE.y + h - 0.5, CASTLE.y + h));

export const MILL = { x: 50, z: -3, y: 6.2 };
post(MILL.x, MILL.z, 2.1, 0, MILL.y + 7);

export const BOOKS = { x: -43, z: -4.5, y: 2, hx: 4, hz: 2.8, h: 8.4 };
box(BOOKS.x, BOOKS.z, BOOKS.hx, BOOKS.hz, 0, BOOKS.y + BOOKS.h);
export const PADS_BOUNCE = [[-43, 1.6], [-35, 40.2]].map(([x, z]) => box(x, z, 1.3, 1.1, 0, ground(x, z) + 0.45, { bounce: true }));

export const STATUE = { x: -30, z: 43, y: 2 };
post(STATUE.x, STATUE.z, 3.2, 0, STATUE.y + 0.8);
post(STATUE.x, STATUE.z, 1.9, 0, STATUE.y + 7);

const crate = (x, z, h = 1.3, s = 0.7, extra) => box(x, z, s, s, ground(x, z) - 0.2, ground(x, z) + h, { crate: true, ...extra });
crate(-2.7, 19.6); crate(-3.0, 17.4, 2.5); // 上屋顶的台阶
crate(38, 41, 1.2);
box(0, 40.8, 1, 2.6, 0, 0.62); // 码头

// 一屁股坐碎的木桶和裂石
export const BREAKABLES = [
  { id: 'barrel1', x: 13, z: 20, r: 0.8, h: 1.5 }, { id: 'barrel2', x: 14.4, z: 21.2, r: 0.8, h: 1.5 },
  { id: 'rock1', x: -21.5, z: 50.5, r: 1.6, h: 2.4, rock: true }, { id: 'barrel3', x: 38, z: -11, r: 0.8, h: 1.5 },
].map((b) => ({ ...b, y: ground(b.x, b.z), solid: post(b.x, b.z, b.r, 0, ground(b.x, b.z) + b.h, { id: b.id }) }));

// 一爪子拍碎的花瓶
export const VASES = [
  [-11.5, 21.5], [3.8, 13], [37, 9.5], [53, 9], [-3, -42], [11, -33.5], [-37, 2], [-49.5, -8], [-24, 36.5], [-38.5, 43],
].map(([x, z], i) => ({ id: `vase${i}`, x, z, y: ground(x, z), solid: post(x, z, 0.38, ground(x, z) - 0.2, ground(x, z) + 0.85, { id: `vase${i}` }) }));

// 桥：一块块木板拼成，中间微微拱起；gap 是断掉的一段
export const PLANKS = [];
function bridge(a, b, gap = 0, reach = 4) {
  const A = at[a], B = at[b], d = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / d, uz = (B.z - A.z) / d;
  const s = A.r - reach, e = d - (B.r - reach), n = Math.round(e - s), yaw = Math.atan2(ux, uz);
  const ya = ground(A.x + ux * s, A.z + uz * s), yb = ground(B.x + ux * (e - d), B.z + uz * (e - d));
  for (let i = 0; i <= n; i++) {
    if (gap && Math.abs(i - n / 2) < gap / 2) continue;
    const t = i / n, w = s + (e - s) * t, y = ya + (yb - ya) * t + 0.08 + Math.sin(t * Math.PI) * 1.1;
    PLANKS.push(box(A.x + ux * w, A.z + uz * w, 1.35, 0.5, y - 0.25, y, { yaw, plank: true, end: i % 4 === 0 }));
  }
}
bridge('light', 'mill'); bridge('light', 'castle', 3); bridge('light', 'books'); bridge('light', 'bay');

// 某处最高的落脚面
export function surface(x, z) {
  let y = ground(x, z);
  for (const s of near(x, z)) if (s.y1 > y && inside(s, x, z, 0)) y = s.y1;
  return y;
}
export function local(s, x, z) {
  const dx = x - s.x, dz = z - s.z;
  if (!s.yaw) return [dx, dz];
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  return [dx * c - dz * n, dx * n + dz * c];
}
export function inside(s, x, z, pad) {
  if (s.kind === 'cyl') return Math.hypot(x - s.x, z - s.z) < s.r + pad;
  const [a, b] = local(s, x, z);
  return Math.abs(a) < s.hx + pad && Math.abs(b) < s.hz + pad;
}
const put = (x, z, more = {}) => ({ x, z, y: surface(x, z), ...more });

// ---- 目标与道具 ----

export const START = put(0, 33);
export const DOOR = put(8, 18.6);
export const CANS = [
  put(-7, 18, { id: 'roof', name: '屋顶上的罐头' }), put(53.6, -3, { id: 'mill', name: '风车背后的罐头' }),
  put(4, -41, { id: 'castle', name: '主楼顶上的罐头' }), put(-43, -4.5, { id: 'books', name: '书堆顶上的罐头' }),
  { x: -30, z: 43, y: 3, id: 'gull', name: '被海鸥叼走的罐头' },
];
export const PERCHES = [[-24, 40.5], [-36, 36.5], [-39, 47.5], [-28.5, 52]].map(([x, z]) => put(x, z));
export const TREATS = [
  [12, 30], [-12, 24], [36, 11], [46, 9], [-6, -26], [-1.5, -23.5], [-37, -9], [-47, 3.5], [-22, 45], [-26, 50], [31, 7],
].map(([x, z], i) => put(x, z, { id: i }));
export const LITTERS = [[4.5, 30], [37.5, 13], [-1.5, -35], [-36.5, -5], [-24.5, 36]].map(([x, z]) => put(x, z));
export const PLATE = put(11, -24.5, { r: 1.3 });
export const WIND = { x0: 34.6, x1: 43, z0: -4.6, z1: 0.6, y0: 1, y1: 11, push: [0, 9.5, 7, 0] };
export const CHICKS = [[-15, 27], [-34, 9], [-9, -31]].map(([x, z], i) => put(x, z, { id: i }));
export const FISH = [
  // 灯塔岛
  [0, 28], [0, 25], [0, 22], [-2.7, 19.6], [-3, 17.4], [-8, 30], [12, 26], [8, 11.5], [15, 27], [-14, 17],
  // 去各岛的桥
  ...PLANKS.filter((_, i) => i % 9 === 4).map((p) => [p.x, p.z]),
  // 风车岛
  [36, -2], [39, -2], [42, -2], [47, 13], [55, 4], [49, 3],
  // 城堡岛
  [4, -26], [4, -31], [8.4, -37.2], [8.4, -42.2], [5.7, -45.4], [18, -38], [-10, -40], [4, -52],
  // 书堆岛
  [-43, 1.6], [-45.5, -5.5], [-40.5, -3.5], [-48, 7], [-53, -4], [-42, -13],
  // 猫爪湾
  [-37, 49], [-30, 54], [-41, 40], [-20, 52.5], [-21.5, 53], [-19.5, 50.5],
  // 只有漂过去才到得了
  [38, 41], [36, 44], [40.5, 43.5], [38, 46], [-34, -44], [-36, -42], [-32, -42.5], [-34, -47],
].map(([x, z], i) => put(x, z, { id: i }));
VASES.forEach((v) => FISH.push({ x: v.x, z: v.z, y: v.y, id: FISH.length, inside: v.id }));

export const NPCS = [
  { id: 'otter', name: '老獭', ...put(5, 19.3), yaw: 0.4 },
  { id: 'crab', name: '螃蟹裁缝', ...put(4.2, 37), yaw: -0.9 },
  { id: 'hen', name: '芦花鸡', ...put(39.5, 7), yaw: -0.8 },
  { id: 'frog', name: '青蛙卫兵', ...put(7.5, -26.8), yaw: 0.1 },
  { id: 'worm', name: '书虫', ...put(-39.5, 3.4), yaw: 0.6 },
];
export const HATS = [
  { id: 'none', name: '不戴', need: 0 }, { id: 'cap', name: '邮差帽', need: 10 }, { id: 'straw', name: '草帽', need: 25 }, { id: 'crown', name: '王冠', need: 45 },
];

export const TREES = [];
{
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const busy = [[0, 34, 10], [-7, 18, 6.5], [8, 15, 5], [4, -38, 13], [-43, -3, 9.5], [-30, 43, 6.5], [49, -2, 9], [38, -2, 7]];
  for (let k = 0; k < 420 && TREES.length < 74; k++) {
    const s = ISLANDS[Math.floor(rnd() * ISLANDS.length)], a = rnd() * 7, d = Math.sqrt(rnd()) * (s.r - 2.5), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
    const free = busy.every(([p, q, r]) => Math.hypot(x - p, z - q) > r) && TREES.every((t) => Math.hypot(x - t.x, z - t.z) > 3.4)
      && [...FISH, ...TREATS, ...LITTERS, ...CHICKS, ...NPCS, ...PERCHES, ...VASES].every((o) => Math.hypot(x - o.x, z - o.z) > 2)
      && solids.every((o) => Math.hypot(x - o.x, z - o.z) > 2.6);
    if (!free || ground(x, z) < 0.6 || slope(x, z)[2] > 0.7) continue;
    const kind = s.id === 'castle' ? 1 : s.id === 'bay' || s.id === 'isletA' || ground(x, z) < 1.4 ? 2 : s.id === 'books' ? 3 : 0;
    const size = 1.25 + rnd() * 0.6;
    TREES.push({ x, z, y: ground(x, z), kind, size, yaw: a });
    post(x, z, 0.32, 0, ground(x, z) + 1.6 * size);
  }
}
// 桥两边的绳栏杆：走路撞上会被挡住，想下去得自己跳
for (const b of PLANKS) for (const q of [-1, 1]) box(b.x + Math.cos(b.yaw) * q * 1.32, b.z - Math.sin(b.yaw) * q * 1.32, 0.05, 0.56, b.y1 - 0.4, b.y1 + 0.72, { yaw: b.yaw, rail: true });
