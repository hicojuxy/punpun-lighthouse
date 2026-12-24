// 成长和指引：等级、任务、图鉴、新手教学，还有第一章每一步该干什么。只有规则和文字
import * as L from './level.js';
import { ISLES, FOLK } from './far.js';
import { MICE } from './mice.js';
import { FORMS, ORDER } from './powers.js';

// ---- 等级 ----
export const need = (lv) => 40 + lv * 30;                 // 从 lv 升到下一级要多少经验
export function level(xp) { let lv = 1, left = Math.max(0, xp); while (left >= need(lv) && lv < 30) { left -= need(lv); lv++; } return { lv, left, need: need(lv), full: lv >= 30 }; }
export const lives = (s) => 9 + Math.floor(level(s.xp).lv / 5);   // 每五级多一格体力
export const might = (s) => 1 + (level(s.xp).lv - 1) * 0.05;      // 每级伤害多 5%
export const stout = (s) => (level(s.xp).lv - 1) * 5;             // 每级力气上限多 5
export const TITLES = [[1, '家养小猫'], [4, '码头巡逻员'], [8, '群岛探险家'], [12, '远海点灯人'], [17, '灰团克星'], [23, '云上大猫'], [30, '传说中的胖胖']];
export const title = (lv) => TITLES.filter(([n]) => lv >= n).at(-1)[1];

// ---- 任务：手上总有三件，办完当场给奖励，再补一件 ----
export const JOBS = {
  fish: ['找到 # 条小鱼干', 4, 25, 5], vase: ['挥爪拍碎 # 个花瓶', 2, 20, 5], treat: ['吃 # 份冻干', 2, 15, 4], bounce: ['在会弹的东西上弹 # 次', 3, 20, 5], meow: ['对着大海喵 # 声', 5, 10, 3], run: ['冲刺跑 # 米', 150, 20, 5], slam: ['空中坐下去 # 次', 4, 15, 4],
  mouse: ['天黑后抓 # 只老鼠', 3, 45, 12, 'far'], foe: ['打散 # 团灰团子', 6, 40, 10, 'far'], big: ['打散 # 团大灰团', 1, 45, 12, 'far'], chest: ['打开 # 个宝箱', 1, 35, 10, 'far'], react: ['让元素反应 # 次', 4, 45, 12, 'two'], skill: ['放 # 次技能', 6, 25, 6, 'far'], burst: ['放 # 次绝技', 2, 40, 10, 'far'], glide: ['滑翔 # 米', 250, 30, 8, 'glide'], slide: ['肚皮滑行 # 米', 80, 30, 8, 'glide'], feather: ['找到 # 根月光羽毛', 2, 30, 8, 'glide'],
};
const fits = (id, S) => { const w = JOBS[id][4], f = S.far; if (id === 'fish' && S.fish.length > L.FISH.length - 5) return false; if (id === 'vase' && L.VASES.filter((v) => !S.broken.includes(v.id)).length < 2) return false; if (id === 'chest' && f.chests.length > 22) return false; if (id === 'feather' && f.feathers.length > 38) return false; return !w || (S.done && (w === 'far' || (w === 'glide' && f.glide) || (w === 'two' && f.forms.length > 1))); };
export function deal(S, rnd = Math.random) { const f = S.far; f.jobs = f.jobs.filter((j) => JOBS[j.id]).slice(0, 3); for (let k = 0; f.jobs.length < 3 && k < 200; k++) { const all = Object.keys(JOBS).filter((id) => fits(id, S) && !f.jobs.some((j) => j.id === id) && (k > 60 || id !== f.lastJob)), far = all.filter((id) => JOBS[id][4]), pool = far.length && rnd() < 0.75 ? far : all; if (!pool.length) break; f.jobs.push({ id: pool[Math.floor(rnd() * pool.length)], n: 0 }); } return f.jobs; }
export const jobText = (j) => JOBS[j.id][0].replace('#', JOBS[j.id][1]);
export function count(S, ev, n = 1) { // 记一笔；返回办完的任务
  const done = []; for (const j of S.far.jobs) if (j.id === ev) { j.n += n; if (j.n >= JOBS[ev][1]) done.push(j); } if (done.length) { S.far.jobs = S.far.jobs.filter((j) => !done.includes(j)); S.far.lastJob = ev; S.far.jobsDone += done.length; deal(S); } return done;
}

// ---- 图鉴 ----
const people = { otter: '灯塔看守，嗓门大，心软。那盏提灯从不离手。', crab: '帽子铺老板。八条腿里只有两条会缝纫。', hen: '三个孩子的妈，数数只数到三。', frog: '城堡门卫。规矩是他定的，也只有他记得。', worm: '住在书堆里，啃过的书都能背。', swift: '跑远海的信差，红帽子是别人寄丢的。', fox: '打铁的。你带珍珠来，它给你磨爪子。', panda: '吹竹笛的。吹得慢，因为要想下一个音。', rabbit: '做年糕的，自己吃掉一半。', redpanda: '陶匠，烧坏的罐子都留着养花。', gecko: '泡温泉的。理想是泡一整天。', penguin: '送雪橇的邮差，走平路反而会摔。', seal: '滑雪冠军，参赛选手一名。', owl: '蘑菇学博士，论文还差结论。', snail: '说话很慢，孩子们跑得更慢。', sheep: '身上那团云是真的，下雨天会变重。' };
export const BOOK = {
  folk: ['居民', [...L.NPCS, ...FOLK].map((n) => [n.id, n.name, people[n.id]])],
  foe: ['灰团子', [['puff', '灰团', '最小的一种。先蹲一下再扑过来，蹲的时候打它就扑不成。'], ['big', '大灰团', '跳起来砸地。看它蹲下就起跳，震不着你。'], ['spit', '飞灰', '飘在半空吐灰球。火球和闪身够得着它。'], ['king', '灰大王', '云顶那一堆。捡了顶王冠，就当自己是王。']]],
  mouse: ['老鼠', Object.entries(MICE).map(([id, m]) => [id, m.name, m.text])],
  form: ['变身', ORDER.map((id) => [id, FORMS[id].name, `${FORMS[id].note}。技能是${FORMS[id].skill.name}，绝技是${FORMS[id].burst.name}。`])],
  place: ['地方', [...L.ISLANDS.map((i) => [i.id, i.name, { light: '胖胖的家。码头、小屋、灯塔，都在这儿。', mill: '风大得能把瘦猫吹跑，巨胖才站得稳。', castle: '门口有块认体重的石板。', books: '橡皮弹床，越胖弹得越高。', bay: '石头招财猫底下，住着一只不讲理的海鸥。', isletA: '漂着才到得了。', isletB: '漂着才到得了，蘑菇很多。' }[i.id]]), ...ISLES.map((i) => [i.id, i.name, `${i.about}。`]), ['sky', '云顶', '浮在云上的岛，灰尘都堆在这儿。']]],
};
export function seen(S, page, id) { const f = S.far; if (f.seen[`${page}:${id}`]) return true; if (page === 'folk') return Boolean(S.met[id] || f.met[id]); if (page === 'form') return id === 'cat' || f.forms.includes(id); if (page === 'foe' && id === 'king') return f.king; if (page === 'place') return f.ways.includes(id) && id !== 'hub'; return false; }
export const pageDone = (S, page) => BOOK[page][1].every(([id]) => seen(S, page, id));
export const PAGE_GIFT = { folk: 60, foe: 40, mouse: 80, form: 60, place: 60 };

// ---- 新手教学：做到了就划掉 ----
export const LESSONS = [['walk', '[WASD] 走几步', '左边摇杆 走几步'], ['look', '[拖动鼠标] 转转视角', '拖动画面 转转视角'], ['jump', '[空格] 跳一下，按久一点跳得高', '点“跳”，按久一点跳得高'], ['run', '[按住 Shift] 冲刺跑', '点“冲” 冲刺跑'], ['claw', '[J] 或点鼠标 挥一爪', '点“爪” 挥一爪'], ['meow', '[E] 喵一声，在人旁边就是说话', '点“喵”，在人旁边就是说话']];
export const INTRO = ['好大一阵怪风，刮得窗户直响。', '灯塔里的五罐月光罐头，全给吹到了海岛各处。', '没有月光罐头，灯就亮不了。灯不亮，出海的船就回不了家。', '岛上鼻子最灵、肚子最大的，是一只叫胖胖的猫。', '胖胖本来在睡觉。'];

// ---- 第一章：眼下这一步 ----
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), nearest = (P, l) => l.reduce((a, b) => (d2(P, a) < d2(P, b) ? a : b));
const ROUTE = ['roof', 'books', 'mill', 'castle', 'gull'], HOME = { roof: 'light', books: 'books', mill: 'mill', castle: 'castle', gull: 'bay' };
export function guide(S, P, { treats = L.TREATS, gull = L.PERCHES[0], can = null } = {}) {
  if (!S.met.otter) return { text: '去灯塔门口找老獭', at: L.NPCS[0], tip: '跟着黄色标记走。走到它旁边，按 [E] 说话。' };
  if (S.cans.length === 5) return { text: '带着五罐罐头回灯塔', at: L.DOOR, tip: '走到灯塔门口，按 [E] 把灯点亮。' };
  const here = L.ISLANDS.find((s) => d2(P, s) < s.r + 2)?.id, left = ROUTE.filter((c) => !S.cans.includes(c)), id = left.find((c) => HOME[c] === here) ?? left[0], isle = L.at[HOME[id]], go = here === HOME[id], c = L.CANS.find((q) => q.id === id), w = P.weight;
  const fat = () => ({ text: w === 1 ? '吃冻干变胖，还差两份' : '再吃一份冻干，变成巨胖', at: nearest(P, treats.length ? treats : L.TREATS), tip: '走过去就会吃。胖了力气大、吹不走，但是跳不高。' }), thin = (why) => ({ text: '去猫砂盆，瘦下来', at: nearest(P, L.LITTERS), tip: `站进猫砂盆按 [E]。${why}` });
  if (id === 'roof') return w > 1 ? thin('太胖跳不上屋顶。') : { text: '跳上自家屋顶拿第一罐', at: c, tip: '小屋右边有两只木箱：先跳矮的，再跳高的，再上屋顶。按住 [空格] 跳得更高。' };
  if (!go) return { text: `过桥去${isle.name}`, at: isle, tip: { books: '这罐在书堆顶上，得靠橡皮弹上去。', mill: '那边风大，得吃胖了才站得住。', castle: '桥中间断了一截，跑起来跳过去。', gull: '一只海鸥叼走了罐头，得去跟它讲讲道理。' }[id] };
  if (id === 'books') return w < 3 ? fat() : { text: '跳上粉色橡皮，弹到书堆顶', at: P.y > 6 ? c : L.PADS_BOUNCE[0], tip: '巨胖压得最狠，弹得最高。弹起来以后往书堆那边推。' };
  if (id === 'mill') return w < 3 ? fat() : { text: '顶着风上坡，罐头在风车背后', at: P.x < 43 && P.y < 5 ? { x: 44, z: -2, y: 6 } : c, tip: '巨胖才顶得住风。从西边那条坡往上走，冲刺在大风里不管用。' };
  if (id === 'castle') return !S.gate ? (w < 3 ? fat() : { text: '站到红色石板上', at: L.PLATE, tip: '够重才压得下去，压下去城门就开了。' }) : w > 1 ? thin('主楼外的木台要跳得高才上得去。') : { text: '踩着木台登上主楼', at: P.y < 4 ? L.LEDGES[0] : P.y < 6.5 ? L.LEDGES[1] : P.y < 9 ? L.LEDGES[2] : c, tip: '木台一级比一级高，按住 [空格] 跳。' };
  if (can) return { text: '捡起海鸥松口的罐头', at: can, tip: '走过去就行。' }; return w > 1 ? thin('脚步太重，海鸥会先听见。') : { text: `悄悄靠近海鸥，拍它三下（${S.gull}/3）`, at: gull, tip: '走近了按 [J]。它会换地方，跟过去接着拍。' };
}
