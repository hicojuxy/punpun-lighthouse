// 画质分档。ao 和 water：0 关，1 屏幕空间，2 光线追踪
export const TIERS = {
  low: { name: '流畅', note: '手机和核显', ao: 0, water: 0, rays: 0, shadow: 1024, range: 27, grass: 9000, reach: 34, fur: 6, bloom: 1, dense: 0.62 },
  mid: { name: '标准', note: '入门独显', ao: 0, water: 0, rays: 0, shadow: 2048, range: 27, grass: 30000, reach: 58, fur: 12, bloom: 1, dense: 1 },
  high: { name: '精细', note: '主流独显', ao: 1, water: 1, rays: 1, shadow: 3072, range: 32, grass: 42000, reach: 75, fur: 16, bloom: 1, dense: 1 },
  ultra: { name: '极致', note: '中高端独显', ao: 1, water: 1, rays: 2, shadow: 4096, range: 40, grass: 75000, reach: 110, fur: 22, bloom: 1, dense: 1 },
  ray: { name: '光追', note: '高端独显', ao: 2, water: 2, rays: 2, shadow: 4096, range: 40, grass: 75000, reach: 110, fur: 22, bloom: 1, dense: 1 },
};
export const SIZES = { auto: '自动', native: '屏幕原生', 1080: '1080p', 1440: '1440p', 2160: '4K', 2880: '5K', 4320: '8K' };
export const PARTS = [
  ['ao', '环境光', [[0, '关'], [1, '屏幕空间'], [2, '光线追踪']]],
  ['water', '水面反射', [[0, '关'], [1, '屏幕空间'], [2, '光线追踪']]],
  ['rays', '光柱', [[0, '关'], [1, '开'], [2, '细腻']]],
  ['shadow', '阴影', [[1024, '低'], [2048, '中'], [3072, '高'], [4096, '极致'], [8192, '8192']]],
  ['grass', '草地', [[9000, '稀疏'], [30000, '标准'], [42000, '茂密'], [75000, '极密']]],
  ['fur', '绒毛', [[6, '低'], [12, '中'], [16, '高'], [22, '极致']]],
  ['bloom', '泛光', [[0, '关'], [1, '开']]],
];
const near = (list, key, v) => Object.values(TIERS).find((t) => t[key] === v) ?? list;
export function settle(g = {}, fallback = 'mid') { // 存档里的选择 → 真正要用的参数，认不出的值一律退回这一档的默认
  const tier = Object.hasOwn(TIERS, g.tier) ? g.tier : fallback, q = { ...TIERS[tier], tier, size: Object.hasOwn(SIZES, g.size) ? String(g.size) : 'auto' };
  for (const [k, , list] of PARTS) if (list.some(([v]) => v === g.set?.[k])) q[k] = g.set[k];
  q.range = q.shadow > 4096 ? 46 : near(q, 'shadow', q.shadow).range; q.reach = near(q, 'grass', q.grass).reach; q.custom = PARTS.some(([k]) => q[k] !== TIERS[tier][k]); return q;
}
export function guess(gpu, touch) { // 第一次打开时按显卡猜一档；光追不自动开
  if (touch) return 'low'; if (/swiftshader|llvmpipe|basic render/i.test(gpu)) return 'low'; if (/RTX|RX\s?[6-9]\d{3}|Apple M\d/i.test(gpu)) return 'high'; return /Intel|UHD|Iris|Vega/i.test(gpu) && !/Arc/i.test(gpu) ? 'low' : 'mid';
}
