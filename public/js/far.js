// 远海的数据：点亮灯塔以后才去得了的地方。只有数字，不碰渲染，测试直接用
import { solids, box, post, ground, inside, near, sea, slope, HALF } from './level.js';

export const FAR = 180;
export const ISLES = [
  { id: 'flute', name: '竹笛岛', x: 128, z: 6, r: 38, about: '风在竹子里吹口哨', elem: 'wind' },
  { id: 'stove', name: '暖炉岛', x: 14, z: 132, r: 38, about: '地底下烧着一锅汤', elem: 'fire' },
  { id: 'snow', name: '雪糕岛', x: -6, z: -130, r: 40, about: '坡很长，肚皮很滑', elem: 'ice' },
  { id: 'glow', name: '夜光沼', x: -130, z: 4, r: 37, about: '蘑菇比房子高', elem: 'bolt' },
  { id: 'cloud', name: '云脚礁', x: 108, z: -108, r: 16, about: '抬头，云上有路' },
  { id: 'wreck', name: '沉船湾', x: 112, z: 108, r: 17, about: '船底朝天，宝贝朝下' },
  { id: 'stump', name: '树桩岛', x: -108, z: 104, r: 16, about: '这棵树以前顶着天' },
  { id: 'ring', name: '石环岛', x: -106, z: -106, r: 17, about: '石头围成一圈，像在开会' },
];
export const isle = Object.fromEntries(ISLES.map((i) => [i.id, i]));

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
// 台地：顶是平的，四面是崖；edge 越大坡越缓
const MESAS = [
  { x: 143, z: -9, r: 9, y: 16 }, { x: 118, z: -14, r: 5.5, y: 10 }, { x: 139, z: 24, r: 6.5, y: 13 }, { x: 113, z: 24, r: 4.5, y: 8 }, { x: 153, z: 12, r: 5, y: 9 },
  { x: -28, z: -134, r: 4, y: 7, edge: 5 }, { x: 22, z: -132, r: 5, y: 6, edge: 5 }, { x: 34, z: 108, r: 4, y: 5, edge: 5 }, { x: -150, z: 18, r: 5, y: 5.5, edge: 5 },
];
// 山：从 r1 到 r0 一路升到 y；hole 是火山口
const PEAKS = [{ x: 18, z: 142, r0: 9, r1: 28, y: 22, hole: 17.5, core: 3.2, coreY: 20.6 }, { x: -6, z: -144, r0: 4, r1: 28, y: 27 }];
const FLATS = [ // 平整出来盖房子的地
  [110, 6, 10, 2.4], [126, 10, 4.5, 2.6], [12, 103, 10, 2.3], [30, 112, 3, 2.6], [-14, 128, 6, 2.2], [-6, -101, 10, 2.3], [14, -108, 4, 2.4], [-105, 6, 9, 2], [-114, 17, 4, 2.1], [-135, 4, 8, 2],
  [108, -108, 6, 2.2], [112, 108, 8, 1.9], [-108, 104, 8, 2], [-106, -106, 9, 2.2],
];
const PONDS = [[-121, -10, 5], [-124, 20, 4.5], [-146, -9, 5.5], [-140, 20, 4], [-118, 3, 3]];
function shape(x, z) {
  let h = -3; let own = null;
  for (let i = 0; i < ISLES.length; i++) {
    const s = ISLES[i], dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); if (d > s.r + 10) continue;
    const a = Math.atan2(dz, dx), t = s.r * (1 + 0.06 * Math.sin(3 * a + i * 2) + 0.04 * Math.sin(5 * a + i) + 0.02 * Math.sin(9 * a - i)) - d;
    const v = t < 0 ? Math.max(-3, t * 0.5) : t < 5 ? t * 0.3 : 1.5 + 0.5 * smooth((t - 5) / 4) + (s.r > 20 ? 0.75 : 0.25) * (Math.sin(x * 0.21 + i) * Math.cos(z * 0.24 - i) + 0.35 * Math.sin(x * 0.5) * Math.cos(z * 0.47)) * smooth((t - 7) / 6);
    if (v > h) { h = v; own = s; }
  }
  if (!own) return -3;
  for (const m of PEAKS) { const d = Math.hypot(x - m.x, z - m.z); if (d > m.r1) continue; const a = Math.atan2(z - m.z, x - m.x), k = clamp((m.r1 - d) / (m.r1 - m.r0)); let y = h + (m.y - h) * (k * 0.86 + 0.14 * smooth(k)) + Math.sin(a * 7) * 0.55 * Math.sin(k * Math.PI); if (m.hole && d < m.r0) y = d < m.core ? m.coreY : m.y - (m.y - m.hole) * smooth((m.r0 - d) / 1.6); h = Math.max(h, y); if (m.hole && d < m.r0) h = y; }
  for (const [px, pz, r, y] of FLATS) { const d = Math.hypot(x - px, z - pz); if (d < r + 3) h += (y - h) * smooth((r + 3 - d) / 3); }
  for (const [px, pz, r] of PONDS) { const d = Math.hypot(x - px, z - pz); if (d < r + 1.5) h += (-0.45 - h) * smooth((r + 1.5 - d) / 2.2); }
  for (const m of MESAS) { const e = m.edge ?? 1, d = Math.hypot(x - m.x, z - m.z); if (d < m.r + e) h += Math.max(0, m.y - h) * smooth((m.r + e - d) / e); }
  return h;
}
const N = FAR * 2 + 1;
export const HEIGHTS = new Float32Array(N * N).fill(-3);
for (const s of ISLES) for (let j = Math.floor(s.z - s.r - 9); j <= s.z + s.r + 9; j++) for (let i = Math.floor(s.x - s.r - 9); i <= s.x + s.r + 9; i++) if (Math.abs(i) <= FAR && Math.abs(j) <= FAR) HEIGHTS[(j + FAR) * N + i + FAR] = shape(i, j);
sea.half = FAR;
sea.ground = (x, z) => {
  const u = clamp(x + FAR, 0, FAR * 2 - 1e-4), v = clamp(z + FAR, 0, FAR * 2 - 1e-4), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i;
  const p = HEIGHTS[k], q = HEIGHTS[k + 1], r = HEIGHTS[k + N], s = HEIGHTS[k + N + 1];
  return a + b <= 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b);
};
export const LAVA = [{ x: 18, z: 142, r: 8.6, y: 19 }]; sea.lava = LAVA;

// 某处不高于 max 的最高落脚面
export function top(x, z, max = 99) { let y = ground(x, z); for (const s of near(x, z)) if (!s.off && s.y1 > y && s.y1 <= max && inside(s, x, z, 0)) y = s.y1; return y; }
const put = (x, z, more = {}) => ({ x, z, y: top(x, z), ...more });

// ---- 建筑 ----
export const HOUSES = [
  [106, -1, 0.2, 'flute'], [113, 13, 2.7, 'flute'], [104, 12.5, 1.7, 'flute'],
  [4, 102, 0.3, 'stove'], [21, 101, -0.5, 'stove'], [9, 110, 3.1, 'stove'],
  [-14, -101, 0.4, 'snow'], [1, -97.5, 3.0, 'snow'], [-10, -108.5, 0.1, 'snow'],
  [-103, -1.5, -0.3, 'glow'], [-100, 11, 3.5, 'glow'], [-110, 11.5, 2.2, 'glow'],
].map(([x, z, yaw, style], i) => ({ x, z, yaw, style, y: ground(x, z), w: 4.4, d: 3.8, h: 2.9, i }));
for (const h of HOUSES) h.style === 'glow' || h.style === 'snow' ? post(h.x, h.z, 2.2, 0, h.y + (h.style === 'snow' ? 2.3 : 3.6)) : (box(h.x, h.z, h.w / 2, h.d / 2, 0, h.y + h.h + 0.4, { yaw: h.yaw }), box(h.x, h.z, h.w / 4, h.d / 2, 0, h.y + h.h + 1.3, { yaw: h.yaw }));

// 五座远灯
export const LAMPS = [
  { id: 'flute', name: '竹笛灯', ...put(143, -9) }, { id: 'stove', name: '暖炉灯', ...put(18, 142) }, { id: 'snow', name: '雪糕灯', ...put(-6, -144) },
];
export const STUMP = { x: -135, z: 4, r: 5, y: 13 }; post(STUMP.x, STUMP.z, STUMP.r, 0, STUMP.y);
LAMPS.push({ id: 'glow', name: '夜光灯', ...put(STUMP.x, STUMP.z) });

// 云上的浮岛
export const SKY = [[97, -99, 7, 46], [84, -112, 5, 49.5], [88, -130, 7.5, 53], [105, -139, 5.5, 57], [126, -126, 16, 62], [112, -152, 4, 66], [146, -110, 4.5, 67]].map(([x, z, r, y], i) => ({ x, z, r, y, i, solid: post(x, z, r, y - 1.6, y) }));
export const ARENA = SKY[4];
LAMPS.push({ id: 'sky', name: '云顶灯', x: 135, z: -135, y: ARENA.y });
export const lamp = Object.fromEntries(LAMPS.map((l) => [l.id, l]));
for (const l of LAMPS) l.solid = post(l.x, l.z, 1.15, l.y - 0.5, l.y + 7);
const ALL = ISLES.concat({ id: 'sky', name: '云顶', ...ARENA, r: 60, about: '灰尘都堆在这儿' });
export const where = (p) => (p.y > 40 && p.z < -80 && p.x > 70 ? ALL.at(-1) : ISLES.find((s) => Math.hypot(p.x - s.x, p.z - s.z) < s.r + 6));

// 大蘑菇：踩上去会弹
export const SHROOMS = [
  [-121.5, 8, 2.1, 2.2, 7.4], [-127.5, 10.5, 2.4, 6.6, 9.2], [-143, -1, 2.6, 7.5, 8], [-131, -14, 2.2, 2.4, 7], [-137, -19, 2.5, 6.8, 8], [-152, 4, 2.2, 2.5, 8], [-117, 25, 2.2, 2.6, 8], [-110, -14, 2, 2.2, 8],
  [-104, 96, 1.8, 2, 8], [-116, 99, 2, 5.5, 9],
].map(([x, z, r, h, power], i) => { const y = ground(x, z), s = { x, z, r, y, h, i }; post(x, z, 0.5, 0, y + h - 0.6); s.solid = post(x, z, r, y + h - 0.7, y + h, { bounce: true, power }); return s; });
export const TREE = { x: -108, z: 104, r: 5.2, y: 9 }; post(TREE.x, TREE.z, TREE.r, 0, TREE.y);
export const STEPS = [[-101.6, 107, 1.1, 3.2], [-104.5, 110.8, 1.1, 5.4], [-109.6, 110.9, 1.1, 7.4]].map(([x, z, r, h]) => ({ x, z, r, y: ground(x, z) + h, solid: post(x, z, r, ground(x, z) + h - 0.35, ground(x, z) + h) }));
export const STONES = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, x = -106 + Math.cos(a) * 9.5, z = -106 + Math.sin(a) * 9.5, h = 3 + (i % 3) * 0.8; return { x, z, h, y: ground(x, z), yaw: -a, solid: box(x, z, 0.55, 1, 0, ground(x, z) + h, { yaw: -a }) }; });
export const WRECK = { x: 112, z: 106, y: ground(112, 106), yaw: 0.6 };
box(WRECK.x, WRECK.z, 2.6, 6.6, 0, WRECK.y + 2.7, { yaw: WRECK.yaw }); box(WRECK.x, WRECK.z, 1.2, 6, 0, WRECK.y + 3.6, { yaw: WRECK.yaw });
export const SPA = { x: -14, z: 128, r: 3.6, y: ground(-14, 128) };

// ---- 每座灯的机关 ----
export const SHRINES = [
  { id: 'wind', isle: 'flute', ...put(126, 10) }, { id: 'fire', isle: 'stove', ...put(30, 112) }, { id: 'ice', isle: 'snow', ...put(14, -108) }, { id: 'bolt', isle: 'glow', ...put(-114, 17) },
];
export const TASKS = {
  flute: { name: '风铃', verb: '敲响风铃', need: 3, at: [[118, -14], [139, 24], [113, 24]] },
  stove: { name: '炉子', verb: '点着炉子', need: 4, at: [[-8, 118], [38, 124], [36, 158], [-8, 150]] },
  snow: { name: '泉眼', verb: '冻住泉眼', need: 3, at: [[-28, -121], [20, -120], [18, -150]] },
  glow: { name: '电桩', verb: '接通电桩', need: 3, at: [[-119, -18], [-153, -8], [-140, 29]] },
};
for (const [id, t] of Object.entries(TASKS)) t.at = t.at.map(([x, z], i) => { const y = ground(x, z), r = { flute: 0.35, stove: 0.95, snow: 0.7, glow: 0.45 }[id]; return { x, z, y, i, r, solid: post(x, z, r, y - 0.5, y + { flute: 2.8, stove: 2, snow: 0.5, glow: 3 }[id]) }; });

// 上升气流：在里面张开桌布就往上飘
export const DRAFTS = [
  { id: 'hub', x: -5.5, z: 34.5, r: 2.4, up: 38 }, { id: 'f1', x: 103, z: -7, r: 2.4, up: 27 }, { id: 'f2', x: 129, z: -3, r: 2.4, up: 26 }, { id: 'f3', x: 128, z: 24, r: 2.4, up: 24 },
  { id: 's1', x: -4, z: 109, r: 2.4, up: 27 }, { id: 's2', x: 44, z: 136, r: 2.4, up: 32 }, { id: 'n1', x: 7, z: -111, r: 2.4, up: 24 }, { id: 'n2', x: 24, z: -141, r: 2.4, up: 34 }, { id: 'g1', x: -113, z: -5, r: 2.4, up: 26 }, { id: 'g2', x: -150, z: 12, r: 2.4, up: 27 },
  { id: 'c1', x: 100, z: -114, r: 3.4, up: 56, need: 4 }, { id: 'w1', x: 104, z: 100, r: 2.4, up: 34 }, { id: 't1', x: -99, z: 100, r: 2.4, up: 34 }, { id: 'r1', x: -106, z: -117, r: 2.4, up: 34 }, { id: 'k1', x: 100.5, z: -133, r: 1.8, y: 45, up: 64 },
].map((d) => ({ ...d, y: d.y ?? ground(d.x, d.z), off: Boolean(d.need) })); sea.drafts = DRAFTS;

// 爪印石碑：摸过就能传送回来
export const WAYS = [
  { id: 'hub', name: '灯塔岛', ...put(-3, 31.5) }, { id: 'flute', name: '竹笛岛', ...put(99, 6) }, { id: 'stove', name: '暖炉岛', ...put(13, 97.5) }, { id: 'snow', name: '雪糕岛', ...put(-5, -95) }, { id: 'glow', name: '夜光沼', ...put(-97, 5) },
  { id: 'cloud', name: '云脚礁', ...put(106, -99) }, { id: 'wreck', name: '沉船湾', ...put(103, 109) }, { id: 'stump', name: '树桩岛', ...put(-99, 108) }, { id: 'ring', name: '石环岛', ...put(-106, -103) }, { id: 'sky', name: '云顶', ...put(99, -96) },
];

export const FOLK = [
  { id: 'swift', name: '燕子小剪', ...put(2.6, 35.6), yaw: -0.5 }, { id: 'fox', name: '狐狸阿金', ...put(-4.4, 28.2), yaw: 0.9 },
  { id: 'panda', name: '熊猫阿笛', ...put(110, 5), yaw: -1.4 }, { id: 'rabbit', name: '兔子年糕', ...put(108.5, 9.5), yaw: -2 },
  { id: 'redpanda', name: '陶匠阿炉', ...put(12, 104), yaw: 3.0 }, { id: 'gecko', name: '壁虎泡泡', ...put(-9, 124.5), yaw: 2.4 },
  { id: 'penguin', name: '企鹅哒哒', ...put(-5, -103), yaw: 0.1 }, { id: 'seal', name: '海豹圆子', ...put(-6, -138.4), yaw: 0.1 },
  { id: 'owl', name: '猫头鹰咕咕', ...put(-106, 5), yaw: 1.5 }, { id: 'snail', name: '蜗牛慢慢', ...put(-107.5, 0.5), yaw: 1.2 },
  { id: 'sheep', name: '绵羊棉花', ...put(105, -105), yaw: 2.2 },
];
export const folk = Object.fromEntries(FOLK.map((f) => [f.id, f]));

// 走丢的小蜗牛、吹散的信、滑雪门、飞圈
export const SNAILS = [[-118, -26], [-158, 0], [-128, 31]].map(([x, z], i) => put(x, z, { i }));
export const LETTERS = [[118, -11], [154, 12], [-13.5, 134.5], [34, 108], [22, -132], [-100.5, 11.5], [112, 104], [-108, 106]].map(([x, z], i) => put(x, z, { i }));
export const RACES = {
  slide: { name: '肚皮滑雪', time: 24, r: 2.8, from: put(-3, -136.5), gates: [[2, -130], [8, -125], [3, -119], [-7, -116], [-15, -114], [-18, -109], [-22, -104]].map(([x, z]) => ({ x, z, y: ground(x, z) + 1.2 })) },
  rings: { name: '竹林飞圈', time: 40, r: 3, from: put(108.5, 7), gates: [[103, 20, -7], [115, 21, -4], [128, 22, -12], [143, 21, 4], [150, 17, 18], [139, 17.5, 32], [126, 21, 26], [115, 15, 16], [103, 8, 10]].map(([x, y, z]) => ({ x, y, z })) },
};

// 灰团子的地盘。clear 之后宝箱才打得开，过几分钟会再聚起来
export const CAMPS = [
  ['f1', 121, 17, 'ppp'], ['f2', 143, 3, 'pps'], ['f3', 142, -9, 'ppsb', 5], ['f4', 104, -14, 'pp'], ['s1', 28, 120, 'ppp'], ['s2', -9, 140, 'pps', 4, 'spa'], ['s3', 42, 146, 'pbs'], ['s4', 22, 164, 'pp'],
  ['n1', -24, -112, 'ppp'], ['n2', 20, -111, 'pps'], ['n3', 12, -140, 'pb'], ['n4', -34, -142, 'pps'], ['g1', -114, -10, 'ppp'], ['g2', -146, 24, 'pps'], ['g3', -143, -20, 'pbs'], ['g4', -124, 13, 'pp'],
  ['w1', 118, 114, 'ppbs'], ['t1', -113, 95, 'ppps'], ['r1', -106, -108, 'bbss'], ['c1', 114, -105, 'pps'], ['k1', 88, -130, 'ppss', 4], ['k2', 105, -139, 'pb', 3],
].map(([id, x, z, who, r = 3.5, tag]) => ({ id, x, z, y: id[0] === 'k' ? top(x, z) : ground(x, z), r, tag, who: [...who].map((c) => ({ p: 'puff', b: 'big', s: 'spit' })[c]) }));

export const CHESTS = [
  [122, 20, 'f1', 8], [146, 5, 'f2', 8], [154, 14, 0, 6], [113, 26, 0, 6], [32, 122, 's1', 8], [44, 150, 's3', 12], [18, 145, 0, 10], [35, 106, 0, 5], [-27, -112, 'n1', 8], [22, -114, 'n2', 8], [13, -137, 'n3', 12], [-28, -135, 0, 6],
  [-112, -13, 'g1', 8], [-148, 27, 'g2', 8], [-146, -21, 'g3', 12], [121, 116, 'w1', 14], [112, 107, 0, 8], [-116, 93, 't1', 12], [-108, 102, 0, 10], [-106, -106, 'r1', 18], [117, -103, 'c1', 10], [91, -133, 'k1', 15], [112, -152, 0, 15], [146, -110, 0, 15],
].map(([x, z, camp, pearl], i) => ({ id: `c${i}`, x, z, y: top(x, z), camp: camp || null, pearl }));

// 月光羽毛：每五根，力气上限长一截
export const FEATHERS = [
  ...DRAFTS.filter((d) => !d.need).map((d) => [d.x, d.up - 4, d.z]), ...SHROOMS.slice(0, 8).map((s) => [s.x, s.y + s.h + 4.5, s.z]), ...LAMPS.map((l) => [l.x, l.y + 9.4, l.z]),
  [139, 14.4, 22], [118, 11.4, -17], [18, 0, 128, 1], [36, 0, 142, 1], [2, 0, 158, 1], [-6, 0, -128, 1], [-22, 0, -148, 1], [12, 0, -156, 1], [-160, 0, 12, 1], [-134, 0, -28, 1], [118, 0, 100, 1], [-116, 0, 112, 1], [-112, 0, -98, 1], [84, 51, -112], [126, 63.4, -114],
].map(([x, y, z, low], i) => ({ i, x, z, y: low ? ground(x, z) + 1 : y }));

// ---- 草木 ----
export const PLANTS = [];
{
  let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const spots = [...FOLK, ...WAYS, ...SHRINES, ...CHESTS, ...SNAILS, ...LETTERS, ...DRAFTS, ...RACES.slide.gates, ...Object.values(TASKS).flatMap((t) => t.at)], keep = [...HOUSES.map((h) => [h.x, h.z, 4]), ...CAMPS.map((c) => [c.x, c.z, c.r + 0.5]), [110, 6, 7], [12, 103, 6], [-6, -101, 6], [-105, 6, 6], [SPA.x, SPA.z, 6], [18, 142, 11], [STUMP.x, STUMP.z, 7.5], [WRECK.x, WRECK.z, 8]];
  const want = { flute: 120, stove: 46, snow: 62, glow: 60, cloud: 8, wreck: 10, stump: 12, ring: 10 };
  for (const s of ISLES) for (let k = 0, n = 0; k < 2600 && n < want[s.id]; k++) {
    const a = rnd() * 6.2832, d = Math.sqrt(rnd()) * (s.r - 3), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, y = ground(x, z);
    if (y < 1.1 || slope(x, z)[2] > 0.95 || (s.id === 'snow' && x > -26 && x < 13 && z > -139 && z < -98 && Math.abs(x + 6) < 22) || keep.some(([p, q, r]) => Math.hypot(x - p, z - q) < r) || spots.some((o) => Math.hypot(x - o.x, z - o.z) < 2.4) || near(x, z).some((o) => o.y0 < y + 3 && inside(o, x, z, 1.2))) continue;
    if (PLANTS.some((o) => Math.hypot(x - o.x, z - o.z) < (s.id === 'flute' ? 1.5 : 3))) continue;
    const kind = { flute: 'bamboo', snow: 'fir', glow: rnd() < 0.55 ? 'cap' : 'willow', stove: y > 9 ? 'ember' : 'maple', cloud: 'puff', wreck: 'palm', stump: 'round', ring: 'fir2' }[s.id], size = 0.9 + rnd() * 0.6;
    PLANTS.push({ x, z, y, kind, size, yaw: a, isle: s.id }); post(x, z, kind === 'bamboo' ? 0.16 : 0.32, 0, y + 1.6 * size); n++;
  }
}
