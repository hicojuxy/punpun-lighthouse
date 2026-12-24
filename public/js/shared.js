// 前后端共用：爪印留言的词、成绩核验
import { CANS, START, DOOR, at } from './level.js';

export const PHRASES = ['前方有', '小心', '试试', '好想要', '这里没有', '多谢', '别忘了'];
export const WORDS = ['冻干', '小鱼干', '海鸥', '大风', '跳一下', '变胖', '变瘦', '坐下去', '好风景', '午睡', '秘密', '回头', '喵一声', '漂过去', '花瓶', '猫砂盆'];
export const TICK = 0.5; // 路线每半秒记一个点：x、y、z、朝向各乘 10，加上体重
export const NAME = /^[\p{L}\p{N}·_\- ]{1,8}$/u;

// 服务器拿到的是整条路线。走得到、走得快慢合理、每罐都在该在的地方拿到，才算数。
export function checkRun({ time, path, splits, fish } = {}) {
  if (!Number.isFinite(time) || time < 60 || time > 3600) return '用时不在 1 到 60 分钟之间';
  if (!Number.isInteger(fish) || fish < 0 || fish > 200) return '小鱼干数目不对';
  if (!Array.isArray(path) || path.length % 5 || !path.every((v) => Number.isInteger(v) && Math.abs(v) < 2000)) return '路线格式不对';
  const n = path.length / 5, p = (i) => { const k = Math.max(0, Math.min(n - 1, i)) * 5; return { x: path[k] / 10, y: path[k + 1] / 10, z: path[k + 2] / 10, w: path[k + 4] }; };
  if (Math.abs(n - time / TICK) > 4) return '路线和用时对不上';
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  if (far(p(0), START) > 4) return '不是从码头出发的';
  if (far(p(n - 1), DOOR) > 5) return '没有回到灯塔';
  let hops = 0;
  for (let i = 1; i < n; i++) {
    const d = far(p(i), p(i - 1));
    if (![1, 2, 3].includes(p(i).w) || d > 12 || p(i).y - p(i - 1).y > 13) return '路线断开了';
    if (d > 12 * TICK + 0.1) hops++; // 冲刺每秒 11.5 米；落水回岸会瞬移，但不会一直瞬移
  }
  if (hops > 3 + n * 0.03) return '跑得太快了';
  for (const c of CANS) {
    const s = splits?.[c.id];
    if (!Number.isFinite(s) || s < 0 || s > time) return `缺少${c.name}`;
    const near = [-1, 0, 1, 2].map((k) => p(Math.floor(s / TICK) + k));
    if (c.id === 'gull' ? far(near[1], at.bay) > 20 : !near.some((q) => far(q, c) < 4.5 && Math.abs(q.y - c.y) < 4)) return `${c.name}拿得不对`;
    const need = { mill: 3, castle: 1, books: 3 }[c.id];
    if (need && !near.some((q) => q.w === need)) return `${c.name}拿得不对`;
  }
  return null;
}
