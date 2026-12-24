// 第二章的剧情、任务和奖励。只看存档说话，不碰画面
import { JOBS, lives, stout } from './grow.js';
import { TASKS, FEATHERS, CHESTS, LETTERS, SNAILS, RACES, folk, lamp, isle, SHRINES, DRAFTS, ARENA, where } from './far.js';



export const farFresh = () => ({ glide: false, forms: [], tasks: { flute: [], stove: [], snow: [], glow: [] }, lamps: [], met: {}, ways: ['hub'], last: 'hub', feathers: [], chests: [], letters: [], snails: [], paid: {}, best: {}, spa: false, pearls: 0, lv: {}, hp: 9, king: false, end: false, sun: 0, xp: 0, jobs: [], jobsDone: 0, lastJob: '', seen: {}, pages: [], tut: [] });
export function farClean(d) { const f = farFresh(), s = { ...f, ...(d && typeof d === 'object' ? d : {}) }; for (const k of ['forms', 'lamps', 'ways', 'feathers', 'chests', 'letters', 'snails', 'jobs', 'pages', 'tut']) if (!Array.isArray(s[k])) s[k] = f[k]; for (const k of ['met', 'paid', 'best', 'lv', 'seen']) if (!s[k] || typeof s[k] !== 'object') s[k] = {}; const t = s.tasks && typeof s.tasks === 'object' ? s.tasks : {}; s.tasks = Object.fromEntries(Object.keys(TASKS).map((k) => [k, Array.isArray(t[k]) ? t[k].filter((i) => i >= 0 && i < TASKS[k].need) : []])); s.xp = Math.max(0, Number(s.xp) || 0); s.jobsDone = Math.max(0, Number(s.jobsDone) || 0); s.jobs = s.jobs.filter((j) => j && JOBS[j.id] && Number.isFinite(j.n)); s.hp = Math.min(lives(s), Math.max(1, Number(s.hp) || 9)); s.pearls = Math.max(0, Number(s.pearls) || 0); s.sun = Number(s.sun) || 0; return s; }

export const BIG = ['flute', 'stove', 'snow', 'glow'];
export const GUIDE = { flute: 'panda', stove: 'redpanda', snow: 'penguin', glow: 'owl' };
export const GIFT = { flute: 'wind', stove: 'fire', snow: 'ice', glow: 'bolt' };
const ELEM = { wind: '风铃猫', fire: '炉火猫', ice: '雪糕猫', bolt: '雷毛猫' };
export const solved = (s, id) => s.tasks[id].length >= TASKS[id].need;
export const stamina = (s) => 100 + Math.floor(s.feathers.length / 5) * 20 + stout(s);

// 眼下该干什么，箭头指哪儿
export function aim(s, P) {
  const d = (a) => Math.hypot(P.x - a.x, P.z - a.z); if (!s.met.swift) return ['去码头找燕子小剪', folk.swift, '它戴着红帽子，走近按 [E]。它有样好东西给你。'];
  if (s.lamps.filter((l) => l !== 'sky').length < 4) {
    const here = where(P)?.id, id = BIG.includes(here) && !s.lamps.includes(here) ? here : BIG.find((i) => !s.lamps.includes(i)); if (here !== id) { const near = d(DRAFTS[0]) < 40 && P.y < 12; return [`飞去${isle[id].name}`, near ? DRAFTS[0] : isle[id], near ? '踩进绿光柱跳一下，会被风托到半空，再往标记那边飘。' : s.ways.includes(id) ? '去过的岛按 [M] 打开海图，点一下就传过去。' : '空中按 [空格] 张开桌布。力气快没了就先落地歇一歇。']; }
    if (!s.met[GUIDE[id]]) return [`找${folk[GUIDE[id]].name}问问`, folk[GUIDE[id]], '岛上出了什么事，它最清楚。']; if (!s.forms.includes(GIFT[id])) return ['接受爪印晶石的考验', SHRINES.find((q) => q.isle === id), '走进石头圈按 [E]。通过考验，就能学会一种新样子。'];
    if (!solved(s, id)) { const t = TASKS[id], left = t.at.filter((q) => !s.tasks[id].includes(q.i)); return [`${t.verb}，${s.tasks[id].length}/${t.need}`, left.reduce((a, b) => (d(a) < d(b) ? a : b)), { flute: '按 [2] 变风铃猫，飞上台子，站到风铃下按 [Q]。', stove: '按 [3] 变炉火猫，对着炉子按 [Q] 吐火球。', snow: '按 [4] 变雪糕猫，站到泉眼边按 [Q]。', glow: '按 [5] 变雷毛猫，站到电桩边按 [Q]。' }[id]]; } return [`点亮${lamp[id].name}`, lamp[id], '先赶走灯旁边的灰团子，再到灯下按 [E]。'];
  }
  if (!s.met.sheep) return ['去云脚礁找绵羊棉花', folk.sheep, '云梯开了，它知道怎么上去。']; if (!s.king) return ['飞上云顶，会会灰大王', P.y > 40 ? ARENA : DRAFTS.find((q) => q.id === 'c1'), P.y > 40 ? '最大的那座浮岛就是擂台。壳是红的用火，蓝的用冰，紫的用雷。' : '踩进云脚礁的大光柱，一路飘上去。']; if (!s.lamps.includes('sky')) return ['点亮云顶灯', lamp.sky, '走到灯下按 [E]。']; return ['五座灯都亮着，随便逛', null, '还有任务、图鉴和夜里的老鼠等着你。按 [T] 看任务，按 [B] 翻图鉴。'];
}

// 晶石的考验：四种脾气，四种玩法
export const TRIALS = {
  wind: { name: '风的考验', time: 45, how: 'touch', say: ['想飞？光有桌布可不行。', '我先借你一双翅膀。跳起来再按一次跳，然后按住，就会一直往上。', '天上有五朵风花，追到它们，翅膀就归你。'], tip: '按住 [空格] 往上飞，追五朵风花' },
  fire: { name: '火的考验', time: 45, how: 'boom', say: ['哼，肉乎乎的，禁得住烫吗？', '我把火借给你。按 Q，把毛球吐出去。', '周围有五盏灭了的灯笼，全给我点着。光用爪子碰可不算。'], tip: '对着灯笼按 [Q] 吐火球' },
  ice: { name: '冰的考验', time: 50, how: 'touch', say: ['你怕水。每只猫都怕。', '可水要是硬的，就没什么好怕了。', '往海上走，别停。脚下会结冰的。拿到海上那五片雪花再回来。'], tip: '踩着海面走，拿五片雪花' },
  bolt: { name: '雷的考验', time: 45, how: 'dash', say: ['慢，太慢了。', '闪电从来不走路，它只有“在这儿”和“在那儿”。', '按 Q 闪身，从那五颗电珠中间穿过去。跑着碰可抓不住。'], tip: '面朝电珠按 [Q]，闪过去' },
};

const n5 = (n) => ['零', '一', '两', '三', '四', '五'][n] ?? n;
export const words = {
  swift: (s) => !s.met.swift ? ['嘿，点灯的！我是送信的小剪，从远海一路飞来的。', '你家灯塔一亮，光照得老远。我这才看清，外头还有四座灯，全是黑的。', '没有光的地方会积灰。灰积久了就成团，团久了就长眼睛，还咬人。', '以前这五座灯连成一条线，给云鲸指路。灯灭了，云鲸找不着家，急得打转，一打转就刮大风。', '对，吹灭你家灯的就是它。它不是故意的。', '这块桌布你拿着。跳起来再按一次跳，把它张开，能飘好远。', '看见旁边那根绿光柱没有？那是上升的风，踩进去，跳！', '哦对，还有一条路叫云顶，得四座灯都亮了才上得去。先从东边的竹笛岛开始吧。']
    : s.lamps.length >= 5 ? ['我今天看见云鲸从港口上头飞过去，影子把整条街都盖住了。', '一个信差，这辈子能看一回就够本了。'] : s.letters.length >= LETTERS.length && !s.paid.swift ? ['八封信，一封不少！你比我还像信差。', '这是跑腿钱，别嫌我抠，燕子没有口袋。'] : [`现在亮了${n5(s.lamps.length)}座灯。摸过的爪印石碑，打开地图就能传回去。`, s.paid.swift ? '信都送到了，谢谢你。' : `上次刮风，我丢了 ${LETTERS.length} 封信，散在各个岛上。你捡到 ${s.letters.length} 封了，捡齐了来找我。`, '力气不够飞？去找月光羽毛，每五根，力气就长一截。'],
  fox: (s) => !s.met.fox ? ['叫我阿金。打铁的，也收珍珠。', '灰团子肚子里有珍珠，宝箱里也有。拿来，我给你磨爪子。', '你会变身是吧？每一种样子都能单独磨，磨一次，打得更疼。'] : ['珍珠带来了？', '看看想磨哪一副爪子。'],
  panda: (s) => !s.met.panda ? ['嘘……你听。', '没声音吧？这岛叫竹笛岛，本来风一吹，满岛都在吹口哨。', '现在三座风铃叫灰堵住了，风也不走这儿了，灯自然就灭了。', '往东走，石头圈里有块会发光的晶石。它要考你，考过了就教你一种新样子。', '变了身，按 Q 放一阵旋风，风铃就响了。'] : s.lamps.includes('flute') ? ['听见了吗？这一段叫《胖猫过竹林》，我刚写的。', '第三个音是你落地的声音。'] : solved(s, 'flute') ? ['都响了！', '灯就在最高的那座台子上。张开翅膀以后按住跳，能一直往上飞。小心，上头有团大的。'] : [`风铃响了${n5(s.tasks.flute.length)}座，一共三座，都在台子顶上。`, '旁边有绿光柱，也可以自己飞上去。站到风铃底下，按 Q。'],
  rabbit: (s) => s.best.rings && !s.paid.rabbit ? ['你钻完了！一个都没碰歪！', '年糕给你……哎，怎么一口就没了。那珍珠也给你。'] : s.paid.rabbit ? [`你最快用了 ${s.best.rings.toFixed(1)} 秒。想再来一次吗？`] : s.forms.includes('wind') ? ['我在竹林上头挂了九个圈，本来想自己钻，结果忘了我不会飞。', '你会飞！四十秒之内钻完，年糕管够。要试试吗？'] : ['你好你好，吃年糕吗？', '等你学会变身了再来找我，我有个好玩的，得会飞才行。'],
  redpanda: (s) => !s.met.redpanda ? ['哎，客人！别坐那只罐子，还没干透。', '我们岛底下是口大锅，一直咕嘟咕嘟烧着，全岛做陶都靠它。', '前阵子灰团子把四座炉子全闷灭了。灯也跟着灭了，我半个月没开张。', '村口东边那块晶石是火脾气的。过了它的考验，就能变成炉火猫，对着炉子按 Q 吐火球。', '山顶那圈红的是岩浆，炉火猫踩着不烫，别的猫别试。'] : s.lamps.includes('stove') ? ['开张了！第一窑烧的全是你。', '……胖的那几只没立住，趴窝里了，看着更像。'] : solved(s, 'stove') ? ['四座炉子都旺起来了！', '灯在火山口正中间，周围一圈岩浆。变成炉火猫走过去，或者从天上落下去。'] : [`点着了${n5(s.tasks.stove.length)}座，一共四座，绕着火山分布。`, '对准了再吐火球，三步以内最稳。'],
  gecko: (s) => s.spa && !s.paid.gecko ? ['哎哟，清净了。', '下来泡会儿？……你们猫不爱水是吧。那这个你拿着。'] : s.paid.gecko ? ['水温四十二度，灰团子零只。', '人生啊。'] : ['我就想泡个澡。', '山坡上那窝灰团子天天往池子里滚，水都成芝麻糊了。', '你把温泉南边那窝清掉，我送你好东西。'],
  penguin: (s) => !s.met.penguin ? ['站稳！这儿滑。', '我是哒哒，管送雪橇的。雪糕岛原来没这么冷，灯一灭，雪就下个没完。', '底下的热泉倒是喷个不停，把灯座的地基都泡软了，谁也不敢上去点灯。', '村东头那块冰晶石会考你。考过了就能变成雪糕猫，把三口泉眼冻住。', '雪糕猫踩水面会结冰，去哪个岛都能走着去。还有，下坡按住 Shift，肚皮着地，嗖——'] : s.lamps.includes('snow') ? ['太阳出来了！雪还在，但是是好看的那种雪。', '我给雪橇涂了层蜡，现在它比我快。'] : solved(s, 'snow') ? ['三口泉都冻上了，地基硬邦邦的。', '灯在山顶。爬上去，或者找根风柱飘上去。'] : [`冻住了${n5(s.tasks.snow.length)}口，一共三口。站到泉眼边上按 Q。`],
  seal: (s) => s.best.slide && !s.paid.seal ? ['你滑得比我还快！我可是天生的圆！', '说好的奖品，拿去拿去。'] : s.paid.seal ? [`你的纪录是 ${s.best.slide.toFixed(1)} 秒。再来一趟？`] : ['我是圆子，这条雪道的冠军，也是唯一的选手。', '规矩是：从这儿往下，七道门，二十四秒。按住 Shift，肚皮贴地就行。', '比不比？'],
  owl: (s) => !s.met.owl ? ['咕。来者何猫。', '老夫在此研究一件事：蘑菇为何会弹。研究三十年了，结论是，因为它们高兴。', '沼泽里有三根老电桩，灯就靠它们供电。灰团子把线啃了，只能找会放电的来接。', '那边的晶石带电，要考你身手。考过了就能变成雷毛猫，在电桩旁边按 Q，闪过去就接通了。', '灯在大树桩顶上。踩蘑菇，一朵比一朵高，就上去了。'] : s.lamps.includes('glow') ? ['咕！论文写好了，题目是《论胖猫与蘑菇的共同点》。', '答案是，坐下去都会弹。'] : solved(s, 'glow') ? ['电来了，老夫的头发也竖起来了。', '去树桩顶上点灯吧，先踩村子西边那朵矮的，再踩高的。'] : [`接通${n5(s.tasks.glow.length)}根，还差${n5(3 - s.tasks.glow.length)}根。`, '电桩旁边常有灰团子守着，闪身能直接穿过去，还能电它们一下。'],
  snail: (s) => s.snails.length >= SNAILS.length ? [s.paid.snail ? '孩子们……在……睡午觉……' : '都……回来……了……', s.paid.snail ? '从……上周……开始……' : '谢……谢……你……这个……给……你……'] : ['我……叫……慢……慢……', '三个……孩子……出去……玩……三……年……了……', '没……走……远……就在……沼泽……边上……', '对……它们……喵……一声……就会……跟……你……走……', `回来……${s.snails.length}……个……了……`],
  sheep: (s) => s.lamps.filter((l) => l !== 'sky').length < 4 ? ['咩……你想上云顶？', '云梯要四座灯一起照着才会亮。', `现在亮了${n5(s.lamps.length)}座，不够呢。`] : s.end ? ['云鲸昨天蹭了蹭我，我现在有一半是真的云。'] : s.king ? ['灰大王散了！上面好亮！', '快去把云顶灯点上，云鲸就在附近转圈呢。'] : ['咩！四座灯都亮了，云梯开了。', '五座灯里掉下来的灰，全堆在云顶，堆成了一个灰大王。它还捡了顶王冠。', '它会给自己套上硬壳。壳是什么颜色，就用什么样子去打：红的用火，蓝的用冰，紫的用雷。', '它跳起来砸地的时候，会推出一圈波，跳起来就躲过去了。', '其实它也不坏，就是没人给它点过灯。'],
};
export const LAMP_WORDS = { flute: '风回来了，满岛的竹子都在吹口哨', stove: '炉子重新烧旺，灰被热气顶上了天', snow: '雪停了，太阳照在山顶上', glow: '沼泽醒了，蘑菇一朵接一朵亮起来', sky: '五座灯连成一条线，照到了云的尽头' };
export const ENDING = ['灰大王散开以后，里头只剩一颗很小的灯芯。', '胖胖把它放进云顶灯里，喵了一声。', '灯亮了。很远的地方，有什么东西也应了一声。', '云鲸顺着五座灯，慢慢游回来了。', '它绕着群岛飞了一圈，在灯塔上头停了停，像是说了句谢谢。', '从那天起，港口再没刮过大风。', '至于胖胖，第二天早上照样被一碗冻干叫醒。'];

// 奖励：说完话以后发
export const REWARD = { swift: [40, (s) => s.letters.length >= LETTERS.length], rabbit: [30, (s) => s.best.rings], gecko: [25, (s) => s.spa], seal: [30, (s) => s.best.slide], snail: [35, (s) => s.snails.length >= SNAILS.length] };
export const SIDE = [
  ['swift', '吹散的信', (s) => [s.letters.length, LETTERS.length]], ['rabbit', RACES.rings.name, (s) => [s.best.rings ? 1 : 0, 1]], ['gecko', '还我温泉', (s) => [s.spa ? 1 : 0, 1]], ['seal', RACES.slide.name, (s) => [s.best.slide ? 1 : 0, 1]], ['snail', '慢慢的孩子', (s) => [s.snails.length, SNAILS.length]],
];
export const tally = (s) => [['羽毛', `${s.feathers.length}/${FEATHERS.length}`], ['宝箱', `${s.chests.length}/${CHESTS.length}`], ['珍珠', String(s.pearls)]];
export const formName = (id) => ELEM[id];
