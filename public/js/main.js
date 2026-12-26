import { makeCourier, routes } from './courier.js';
import * as L from './level.js';
import { step, spawn, HEIGHT } from './physics.js';
import { World } from './world.js';
import { Cat } from './cat.js';
import { T, label } from './build.js';
import { can, fish as fishModel } from './cast.js';
import * as A from './audio.js';
import { sfx, meow } from './audio.js';
import { api, online, Sea, along, local } from './net.js';
import { talk } from './story.js';
import { TIERS, SIZES, PARTS, settle, guess } from './quality.js';
import { PHRASES, WORDS, TICK, NAME } from './shared.js';
import { adventure } from './adventure.js';
import { ISLES, WAYS, FAR, LAMPS, FOLK, where } from './far.js';
import { farFresh, farClean, tally, SIDE, ENDING } from './quest.js';
import { FORMS, ORDER, PRICE } from './powers.js';
import { Trail, Radar } from './trail.js';
import { guide, level, title, LESSONS, INTRO, JOBS, jobText, BOOK, seen, pageDone, PAGE_GIFT } from './grow.js';

const $ = (id) => document.getElementById(id), touch = matchMedia('(pointer: coarse)').matches;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const mem = { get(k) { try { return JSON.parse(localStorage.getItem(`punpun.${k}`)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(`punpun.${k}`, JSON.stringify(v)); } catch { /* 存不下就算了 */ } } };
const relay = makeCourier(L.NPCS, WAYS, mem, toast);
const fresh = () => ({ cans: [], fish: [], broken: [], chicks: [], met: {}, gate: false, gull: 0, reward: false, hat: 'none', time: 0, path: [], splits: {}, weight: 1, at: null, done: false, far: farFresh() });
const clean = (d) => { const s = { ...fresh(), ...d }; for (const k of ['cans', 'fish', 'broken', 'chicks', 'path']) if (!Array.isArray(s[k])) s[k] = []; if (!s.met) s.met = {}; if (![1, 2, 3].includes(s.weight)) s.weight = 1; s.gull = Math.min(3, Math.max(0, s.gull | 0)); s.far = farClean(d?.far); return s; };

const boot = window.boot, breathe = () => new Promise((ok) => { let gone = false; const go = () => { if (!gone) { gone = true; ok(); } }; requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 80); }); // 让出一帧，进度条才画得出来
boot.at(56, '铺开大海和天空'); await breathe(); const world = new World($('view')); { let n = 0; for (const label of world.build()) { boot.at(57 + Math.min(16, n++ * 0.75), label); await breathe(); } } const cat = new Cat(world.scene);
let S = fresh(), P = spawn(L.START), mode = 'title', t = 0, connected = false, sea = null, ghost = null;
const cam = { yaw: Math.PI, pitch: 0.42, dist: 8.5, at: new T.Vector3(L.START.x, 2, L.START.z), hold: 0, shake: 0, near: 8.5 };
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), near3 = (a, r, h = 1.6) => far(P, a) < r && Math.abs(P.y - a.y) < h;

// ---- 小图：开场时给真模型拍的照片 ----

const PIC = { weight: [], hat: {}, face: {}, form: {} }; let model = null;
function* photos() {
  PIC.can = world.snap(can(null, false), { size: 256, y: 0.58, h: 1.2, yaw: 0.1, up: 0.5 }); PIC.fish = world.snap(fishModel(null), { size: 128, y: 0, h: 1, yaw: Math.PI / 2 + 0.3 });
  const k = (model = new Cat(null)), pose = (w, y = 0) => { for (let i = 0; i < 40; i++) k.update(1 / 20, 1, { x: 0, y: 0, z: 0, yaw: y, weight: w, speed: 0, grounded: true, vy: 0 }); };
  for (const w of [1, 2, 3]) { pose(w); PIC.weight[w] = world.snap(k.root, { y: 0.92, h: [0, 1.75, 1.95, 2.35][w], yaw: 0.3 }); } pose(1); yield;
  for (const h of L.HATS) { k.wear(h.id); PIC.hat[h.id] = world.snap(k.root, { y: 1.22, h: 1.5, yaw: 0.35 }); } yield;
  for (const [id, y, h] of [['otter', 1.5, 1.7], ['crab', 0.85, 2.1], ['hen', 0.95, 1.45], ['frog', 1.2, 1.75], ['worm', 1.15, 1.75]]) PIC.face[id] = world.snap(world.npcs[id], { size: 320, y, h, yaw: 0.25, up: 0.08 });
  k.wear('none'); $('fish').querySelector('img').src = PIC.fish; $('found').querySelector('img').src = PIC.can;
}
const portrait = (id) => { if (PIC.form[id]) return PIC.form[id]; model.form(id === 'cat' ? null : id); const src = (PIC.form[id] = world.snap(model.root, { size: 160, y: 1.12, h: 1.45, yaw: 0.3 })); model.form(null); return src; };
const visage = (id) => { if (PIC.face[id]) return PIC.face[id]; if (ORDER.includes(id)) return portrait(id); const o = adv.items.folk[id], was = o.visible; o.visible = true; PIC.face[id] = world.snap(o, { size: 320, y: o.tall * 0.62, h: o.tall * 0.86, yaw: 0.25, up: 0.08 }); o.visible = was; return PIC.face[id]; }; // 离得远的居民平时不画，拍照时要先亮出来
// 圆圈转场：收拢到胖胖身上，换好场景再打开
let wipe = null;
function enter(fn) { if (wipe?.fn) return; wipe = { t: 0, fn }; }

// ---- 进度 ----

const treatWait = L.TREATS.map(() => 0);
const chicks = L.CHICKS.map((c) => ({ ...c, follow: false }));
const gull = { x: 0, y: 0, z: 0, fly: 1, from: null, to: null, can: null };
function apply() { // 按存档摆好世界
  L.GATE.off = S.gate;
  for (const b of [...L.BREAKABLES, ...L.VASES]) { b.solid.off = S.broken.includes(b.id); (world.breakables[b.id] ?? world.vases[b.id]).visible = !b.solid.off; }
  chicks.forEach((c, i) => { Object.assign(c, L.CHICKS[i], { follow: false }); if (S.chicks.includes(i)) Object.assign(c, { x: L.NPCS[2].x + 0.9 + i * 0.5, z: L.NPCS[2].z + 1 - i * 0.7 }); c.y = L.ground(c.x, c.z); });
  Object.assign(gull, L.PERCHES[S.gull % 4], { fly: 1, can: S.gull >= 3 ? { ...L.PERCHES[3] } : null });
  seenCans = S.cans.length; cat.wear(S.hat); world.setTime(S.done ? 6 : S.cans.length, true); world.light(S.done ? 1 : 0); adv.apply(); hud();
}
function save() { if (mode === 'title') return; S.weight = P.form ? adv.belly : P.weight; S.at = [P.safe.x, P.safe.y, P.safe.z]; mem.set('save', S); }
function begin(data) {
  relay.stop();
  S = clean(data); P = spawn(S.at ? { x: S.at[0], y: S.at[1], z: S.at[2] } : L.START, S.weight); if (S.done && P.y < 0) Object.assign(P, { x: WAYS[0].x, y: WAYS[0].y, z: WAYS[0].z + 1.5 }); treatWait.fill(0);
  Object.assign(cam, { yaw: 0, pitch: 0.4 }); cam.at.set(P.x, P.y + 1.2, P.z); mode = 'play'; apply();
  here = ''; $('title').hidden = $('ending').hidden = true; $('hud').hidden = false; $('pad').hidden = !touch; A.start(); running = false; hint(data ? '' : touch ? '左边摇杆走路，拖动画面转视角' : 'WASD 走路，空格跳，拖动鼠标转视角', 6); $('tags').replaceChildren(); growth(); if (!data && !ghost) { cam.yaw = 0.5; say('昨天夜里', INTRO, () => hint('先活动活动手脚，再去找老獭', 5), 'cat'); }
  sea?.hi(myName(), S.hat);
}
const myName = () => mem.get('name') ?? '路过的胖胖';

// ---- 界面 ----

const ICON = { roof: '屋顶', mill: '风车', castle: '城堡', books: '书堆', gull: '海鸥' };
const FAT = [, ['苗条', '跳得高，走路轻'], ['圆润', '不高不低，刚刚好'], ['巨胖', '压得动、吹不走、会漂']];
let seenCans = 0, seenFish = 0; const replay = (n, c) => { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); };
const tins = () => L.CANS.map((c) => el('figure', { className: S.cans.includes(c.id) ? (S.cans.at(-1) === c.id && S.cans.length > seenCans ? 'got new' : 'got') : '' }, el('img', { src: PIC.can, alt: '' }), ICON[c.id]));
function hud() {
  $('stamps').replaceChildren(...tins()); seenCans = S.cans.length; $('stamps').setAttribute('aria-label', `月光罐头 ${S.cans.length}，共 5 罐`);
  const f = $('fish'); f.querySelector('b').textContent = S.fish.length; f.querySelector('i').textContent = `/ ${L.FISH.length}`; if (S.fish.length > seenFish) replay(f, 'bump'); seenFish = S.fish.length; $('goal').querySelector('span').textContent = now().text; adv.hud();
  const pic = $('scale').querySelector('img'), look = P.form ?? String(P.weight), [name, about] = P.form ? [FORMS[P.form].name, FORMS[P.form].note] : FAT[P.weight]; $('scale').classList.toggle('formed', Boolean(P.form)); if (pic.dataset.w !== look) { pic.dataset.w = look; pic.src = P.form ? portrait(P.form) : PIC.weight[P.weight]; replay($('scale'), 'bump'); setTimeout(() => $('scale').classList.remove('bump'), 260); } $('scale').querySelectorAll('.pips i').forEach((q, i) => { q.className = i < P.weight ? 'on' : ''; }); $('scaleName').textContent = name; $('scaleNote').textContent = about; $('scale').setAttribute('aria-label', P.form ? `变身：${name}` : `体重：${name}`);
}
// 眼下这一步：第一章和远海都从这里问，界面和标记都用它
const now = () => { if (relay.running) return relay.aim(); if (S.done) { const [text, at, tip] = adv.aim(); return { text, at, tip }; } return guide(S, P, { treats: L.TREATS.filter((_, i) => treatWait[i] <= 0), gull, can: gull.can }); };
const KEYS = { 'WASD': '摇杆', '空格': '跳', 'E': '用', 'J': '爪', 'Q': '技能', 'M': '地图', 'T': '任务', 'B': '图鉴' };
const rich = (s) => (s ?? '').split(/(\[[^\]]+\])/).filter(Boolean).map((x) => { if (x[0] !== '[') return x; const k = x.slice(1, -1); return touch ? `“${KEYS[k] ?? (/^\d$/.test(k) ? '右边第 ' + k + ' 个头像' : k)}”` : el('kbd', { textContent: k }); });
let tipNow = '', jobsKey = '';
function panel() { // 左边的小本子：提示、教学、手上的任务
  const n = now(), tip = n.tip ?? ''; if (tip !== tipNow) { tipNow = tip; $('tip').replaceChildren(...rich(tip)); replay($('quest'), 'fresh'); } const left = LESSONS.filter(([id]) => !S.far.tut.includes(id)), teach = !S.done && left.length, key = teach ? left.map((l) => l[0]).join() : S.far.jobs.map((j) => `${j.id}${j.n}`).join(); if (key === jobsKey) return; jobsKey = key;
  $('questHead').textContent = teach ? '先活动活动' : '手上的任务'; $('todo').replaceChildren(...(teach ? left.slice(0, 3).map(([, pc, hand]) => el('li', {}, ...rich(touch ? hand : pc))) : S.far.jobs.map((j) => { const li = el('li', { className: 'job' }, el('span', { textContent: jobText(j) }), el('em', { textContent: `${Math.min(j.n, JOBS[j.id][1])}/${JOBS[j.id][1]}` })); li.style.setProperty('--k', Math.min(1, j.n / JOBS[j.id][1])); return li; })));
}
function learn(id) { if (S.done || S.far.tut.includes(id)) return; S.far.tut.push(id); sfx.fish(S.far.tut.length); if (LESSONS.every(([k]) => S.far.tut.includes(k))) { toast('手脚活动开了，经验 +30'); adv.xp(30); } }
function growth() { const q = level(S.far.xp); $('lv').textContent = q.lv; $('lvBar').style.setProperty('--k', q.full ? 1 : (q.left / q.need).toFixed(3)); $('lv').parentElement.title = `${title(q.lv)}，还差 ${q.need - q.left} 经验升级`; }
const toasts = []; function toast(text) { const n = el('p', { textContent: text }); $('toasts').append(n); toasts.push(n); while (toasts.length > 3) toasts.shift().remove(); setTimeout(() => { n.classList.add('bye'); setTimeout(() => n.remove(), 400); }, 3600); }
const lampRow = () => $('lampRow').replaceChildren(...LAMPS.map((l) => { const n = el('figure', { className: S.far.lamps.includes(l.id) ? `got ${l.id}` : '' }, el('i'), l.name.slice(0, 2)); return n; }));
let hintUntil = 0; const tell = (s) => { if ($('hint').dataset.s === s) return; $('hint').dataset.s = s; const m = /^按 E：(.*)$/.exec(s); $('hint').replaceChildren(...(m ? [el('kbd', { textContent: 'E' }), m[1]] : s ? [s] : [])); }, hint = (s, sec = 3) => { tell(s); hintUntil = t + sec; };
let lines = [], shown = 0, after = null;
function say(who, list, then, face) { mode = 'talk'; $('face').src = visage(face); keys.clear(); lines = [...list]; after = then; $('who').textContent = who; $('talk').hidden = false; $('pad').hidden = true; tell(''); nextLine(); }
function nextLine() {
  const full = $('words').dataset.full ?? ''; if (shown < full.length) { shown = full.length; $('words').textContent = full; return; }
  if (!lines.length) { $('talk').hidden = true; $('pad').hidden = !touch; $('words').dataset.full = ''; mode = 'play'; const f = after; after = null; f?.(); return; }
  $('words').dataset.full = lines.shift(); $('words').textContent = ''; shown = 0; $('next').textContent = lines.length ? '继续' : '好的';
}
$('talk').onclick = nextLine;
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.floor((s % 1) * 10)}`;
function sheet(title, ...body) { $('sheet').classList.toggle('side', title === '画质'); $('sheetTitle').textContent = title; $('sheetBody').replaceChildren(...body); if (!$('sheet').open) $('sheet').showModal(); }
const note = (s) => el('p', { textContent: s });
const banner = (a, b) => { $('place').firstChild.textContent = a; $('place').lastChild.textContent = b; replay($('place'), 'go'); };
const ask = (title, text, yes, fn) => sheet(title, note(text), el('button', { className: 'big', textContent: yes, onclick: () => { $('sheet').close(); fn(); } }));
function shop() { // 狐狸阿金：花珍珠把某一种样子磨得更利
  const s = S.far, rows = ORDER.filter((id) => id === 'cat' || s.forms.includes(id)).map((id) => { const l = s.lv[id] ?? 0, cost = PRICE[l], b = el('button', { textContent: cost ? `${cost} 珍珠` : '磨到头了', disabled: !cost || s.pearls < cost, onclick: () => { s.pearls -= cost; s.lv[id] = l + 1; sfx.solve(); save(); hud(); shop(); } }); return el('li', {}, el('img', { src: portrait(id), alt: '' }), el('div', {}, el('b', { textContent: `${FORMS[id].name}　${l} 级` }), el('span', { textContent: `伤害 ${Math.round(100 + l * 35)}%` })), b); });
  sheet('阿金的铺子', note(`你有 ${s.pearls} 颗珍珠。磨一次爪子，那一种样子的伤害多三成半。`), el('ul', { className: 'shop' }, ...rows));
}
function mailbag() {
  const items = [note('先跟着箭头到起点，进入三米内才开始计时。沿途靠近各站自动交接。暂停时计时也暂停，成绩只保存在本设备。')];
  if (relay.running) items.push(el('button',{textContent:'结束本次接力', onclick:()=>{relay.stop(); jobs();}}));
  routes.forEach(([name,story,ids,letter],i)=>{
    const best=relay.best(i), available=(i>=2)===!!S.done;
    const row=el('div',{className:'relay-card'},el('b',{textContent:name+'  /  '+(best?best.toFixed(2)+' 秒':i<2?'近岸':'远海')}),note(story),note(ids.map(relay.place).join(' → ')));
    if(best)row.append(note('✉ '+letter));
    if(available)row.append(el('button',{textContent:relay.running?'重开这条路线':'接下委托',onclick:()=>{
      relay.begin(i);$('sheet').close();$('pause').close();toast('前往起点 · '+relay.aim().at.name);
    }}));
    else row.append(note(i>=2?'进入远海后可接取':'第一章限定'));
    items.push(row);
  });
  items.push(el('button',{textContent:'返回任务',onclick:jobs}));
  sheet('邮差接力',...items);
}
function jobs() { // 任务板
  const s = S.far, q = level(s.xp); sheet('任务', el('button',{textContent:relay.running?'接力中 · 查看或结束':'邮差接力 · 四封回信',onclick:mailbag}), el('p', { textContent: `${title(q.lv)}，${q.lv} 级${q.full ? '' : `，还差 ${q.need - q.left} 经验升级`}。每升一级，伤害多 5%，力气上限多 5；每五级体力多一格。` }), el('ul', { className: 'board' }, ...s.jobs.map((j) => { const [, n, x, p] = JOBS[j.id], li = el('li', {}, el('b', { textContent: jobText(j) }), el('span', { textContent: `${Math.min(j.n, n)}/${n}　办完得 ${p} 颗珍珠、${x} 经验` })); li.style.setProperty('--k', Math.min(1, j.n / n)); return li; })), note(`办完当场给奖励，马上换新的一件。每办完五件，多给 30 颗珍珠。已经办完 ${s.jobsDone} 件。`), note(S.done ? '珍珠可以找狐狸阿金磨爪子，它在灯塔岛码头边。' : '珍珠先攒着，点亮灯塔以后，会来一位磨爪子的铁匠。'));
}
let page = 'folk', entry = null; PIC.book = {};
function plate(p, id) { if (PIC.book[p + id]) return PIC.book[p + id]; let src = null; if (p === 'form') src = portrait(id); else if (p === 'folk') src = PIC.face[id] ?? (adv.items ? visage(id) : null); else if (p !== 'place') src = adv.picture(p, id); else if (world.far.ready) { wide ??= world.map(1200, 172); const i = id === 'sky' ? { x: 110, z: -126, r: 24 } : L.at[id] ?? ISLES.find((q) => q.id === id), c = document.createElement('canvas'), m = (v) => ((v + 172) / 344) * 1200, w = (i.r + 5) * 2 * (1200 / 344); c.width = c.height = 200; c.getContext('2d').drawImage(wide, m(i.x) - w / 2, m(i.z) - w / 2, w, w, 0, 0, 200, 200); src = c.toDataURL(); } if (src) PIC.book[p + id] = src; return src; }
function book(p = page) { // 图鉴
  if (p !== page) entry = null; page = p; const s = S.far, [name, list] = BOOK[p], have = list.filter(([id]) => seen(S, p, id)), tabs = el('div', { className: 'chips' }, ...Object.entries(BOOK).map(([k, [t, l]]) => { const b = el('button', { textContent: `${t} ${l.filter(([id]) => seen(S, k, id)).length}/${l.length}`, onclick: () => book(k) }); b.setAttribute('aria-pressed', k === p); return b; }));
  entry = have.some(([id]) => id === entry) ? entry : have[0]?.[0]; const cur = list.find(([id]) => id === entry), done = pageDone(S, p), paid = s.pages.includes(p);
  sheet('图鉴', tabs, el('div', { className: 'plates' }, ...list.map(([id, t]) => { const yes = seen(S, p, id), src = yes ? plate(p, id) : null, b = el('button', { disabled: !yes, onclick: () => { entry = id; book(p); } }, src ? el('img', { src, alt: '' }) : el('i', { textContent: '？' }), yes ? t : '没见过'); b.setAttribute('aria-pressed', id === entry); return b; })), cur ? el('p', { className: 'lore', textContent: `${cur[1]}：${cur[2]}` }) : note({ mouse: '点亮灯塔以后，天黑了老鼠才出来。悄悄靠近，一爪拍住。', foe: '远海没有光的岛上才有。' }[p] ?? `还没遇到过，出去走走。`),
    el('button', { className: 'big', disabled: !done || paid, textContent: paid ? '奖励领过了' : done ? `领 ${PAGE_GIFT[p]} 颗珍珠` : `“${name}”收齐得 ${PAGE_GIFT[p]} 颗珍珠`, onclick: () => { s.pages.push(p); s.pearls += PAGE_GIFT[p]; sfx.chest(); adv.xp(50); save(); hud(); book(p); } }));
}
function powers() { // 变身手册
  const s = S.far; sheet('变身手册', el('ul', { className: 'shop book' }, ...ORDER.map((id) => { const has = id === 'cat' || s.forms.includes(id), f = FORMS[id]; return el('li', { className: has ? '' : 'none' }, el('img', { src: portrait(id), alt: '' }), el('div', {}, el('b', { textContent: has ? f.name : '还没学会' }), el('span', { textContent: has ? f.note : `在${{ wind: '竹笛岛', fire: '暖炉岛', ice: '雪糕岛', bolt: '夜光沼' }[id]}` }), ...(has ? [el('span', { textContent: `技能　${f.skill.name}：${f.skill.text}` }), el('span', { textContent: `绝技　${f.burst.name}：${f.burst.text}` })] : []))); })), note('火碰冰、雷碰冰、雷碰火、风碰什么都会起反应，伤害翻倍。先用一种样子打，再换一种。'));
}

async function ranks() {
  const mine = mem.get('best'), out = [];
  const race = (id, who) => el('button', { textContent: '和它赛跑', onclick: async () => { try { ghost = { path: id === 'me' ? mine.path : (await api(`runs/${id}`)).path, name: who }; $('sheet').close(); $('pause').close(); const g = ghost; enter(() => { ghost = g; restart(); hint(`影子是${who}，从码头一起出发`, 5); }); } catch (e) { sheet('最快的猫', note(e.message)); } } });
  const row = (n, name, time, fish, b) => el('tr', {}, ...[n, name, clock(time), `${fish} 条`].map((x) => el('td', { textContent: x })), el('td', {}, b));
  if (mine) out.push(el('table', {}, row('我', '自己最快', mine.time, mine.fish, race('me', '上次的自己'))));
  if (connected) { try { const d = await api('runs'); out.push(d.runs.length ? el('table', {}, ...d.runs.map((r, i) => row(i + 1, r.name, r.time, r.fish, race(r.id, r.name)))) : note('还没有猫点亮过灯塔，第一名空着。')); } catch (e) { out.push(note(e.message)); } } else out.push(note(mine ? '这个页面没有接后端，只记录你自己的成绩。' : '点亮一次灯塔，你的航线就会记在这里，下次可以和自己赛跑。'));
  sheet('最快的猫', ...out);
}
function hats() {
  sheet('换帽子', el('div', { className: 'hats' }, ...L.HATS.map((h) => { const b = el('button', { disabled: h.need > S.fish.length, onclick: () => { S.hat = h.id; cat.wear(h.id); save(); sea?.hi(myName(), h.id); hats(); } }, el('img', { src: PIC.hat[h.id], alt: '' }), h.name, el('span', { textContent: h.need > S.fish.length ? `还差 ${h.need - S.fish.length} 条小鱼干` : S.hat === h.id ? '戴着呢' : '戴上' })); b.setAttribute('aria-pressed', S.hat === h.id); return b; })));
}
// ---- 画质 ----
const trail = new Trail(world.scene), radar = new Radar($('radar')); world.unseen = [...trail.marks, trail.ring]; // 拍地图时别把爪印拍进去

const gpu = (() => { try { const g = world.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { return ''; } })();
const home = guess(gpu, touch), saved = mem.get('gfx'); let gfx = saved && typeof saved === 'object' ? saved : { tier: home }, gfxNote = '', fps = 0;
function useGfx(change) {
  if (change) { gfx = { ...gfx, ...change }; mem.set('gfx', gfx); } const q = settle(gfx, home), ray = q.ao === 2 || q.water === 2; $('fps').hidden = !gfx.fps; trail.on = gfx.trail !== false; gfxNote = ray && !world.post.traced ? '正在后台搭光追场景，几秒就好。' : '';
  world.quality(q).then(() => { gfxNote = ''; }, () => { gfxNote = '光追场景没搭起来，先用屏幕空间的效果代替。'; }); if (change && $('sheet').open) gfxSheet();
}
function gfxSheet() {
  const q = settle(gfx, home), press = (b, on) => { b.setAttribute('aria-pressed', on); return b; }, chips = (list, cur, set) => el('div', { className: 'chips' }, ...list.map(([v, s]) => press(el('button', { textContent: s, onclick: () => set(v) }), v === cur)));
  const rows = [['分辨率', chips(Object.entries(SIZES).sort(([a], [b]) => (Number(a) || 0) - (Number(b) || 0)), q.size, (v) => useGfx({ size: v }))], ...PARTS.map(([k, name, list]) => [name, chips(list, q[k], (v) => useGfx({ set: { ...gfx.set, [k]: v } }))]), ['显示帧率', chips([[false, '关'], [true, '开']], Boolean(gfx.fps), (v) => useGfx({ fps: v }))], ['地面带路', chips([[false, '关'], [true, '开']], gfx.trail !== false, (v) => useGfx({ trail: v }))]];
  const top = $('sheet').scrollTop; sheet('画质', el('div', { className: 'tiers' }, ...Object.entries(TIERS).map(([k, t]) => press(el('button', { onclick: () => useGfx({ tier: k, set: {} }) }, t.name, el('span', { textContent: t.note })), q.tier === k && !q.custom))), el('p', { className: 'now', id: 'gfxNow' }), el('div', { className: 'dial' }, ...rows.flatMap(([a, b]) => [el('b', { textContent: a }), b]))); $('sheet').scrollTop = top; gfxNow();
}
function gfxNow() { const n = $('gfxNow'), v = $('view'); if (n) n.textContent = `正在画 ${v.width} × ${v.height}，每秒 ${fps} 帧。${gfxNote || (settle(gfx, home).size === 'auto' ? '分辨率设为自动时，卡了会自己降低清晰度。' : '分辨率已固定，卡了不会自动降。')}`; }
let shape = ''; setInterval(() => { posture(); const now_ = `${innerWidth}x${innerHeight}`; if (shape && shape !== now_) world.resize(); shape = now_; if (!$('fps').hidden) $('fps').textContent = `${fps} 帧　${$('view').width} × ${$('view').height}`; if ($('sheet').open) gfxNow(); }, 500);

let phrase = 0, word = 0;
function paw() {
  if (!connected) return sheet('留个爪印', note('这个页面没有接后端，爪印寄不出去。')); if (Math.max(Math.abs(P.x), Math.abs(P.z)) > 73 || P.y > 30) return sheet('留个爪印', note('远海浪大，爪印留不住。回灯塔群岛再按。'));
  const chips = (list, cur, set) => el('div', { className: 'chips' }, ...list.map((s, i) => { const b = el('button', { textContent: s, onclick: () => { set(i); paw(); } }); b.setAttribute('aria-pressed', i === cur); return b; }));
  sheet('留个爪印', note('拼一句话留在脚下，别的猫路过就能看到。'), el('output', { className: 'ticket', textContent: `${PHRASES[phrase]}${WORDS[word]}` }), chips(PHRASES, phrase, (i) => { phrase = i; }), chips(WORDS, word, (i) => { word = i; }),
    el('button', { className: 'big', textContent: '按下爪印', onclick: async () => { try { addNote(await api('notes', 'POST', { x: P.x, y: P.y, z: P.z, phrase, word })); $('sheet').close(); $('pause').close(); hint('爪印留好了'); } catch (e) { sheet('留个爪印', note(e.message)); } } }));
}
function pass() {
  if (!connected) return sheet('胖胖护照', note('这个页面没有接后端。进度已经自动存在这个浏览器里。'));
  const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', input = el('input', { maxLength: 12, autocomplete: 'off', placeholder: '12 位护照号' }), msg = note(''); input.setAttribute('aria-label', '护照号');
  const kids = [];
  if (mode !== 'title') kids.push(note('把进度寄存到邮局，换台设备也能接着玩。护照号等于钥匙，自己收好。'), el('button', { className: 'big', textContent: '寄存现在的进度', onclick: async () => { try { let c = mem.get('code'); if (!c) { c = [...crypto.getRandomValues(new Uint8Array(12))].map((v) => AB[v % 32]).join(''); mem.set('code', c); } save(); await api(`saves/${c}`, 'PUT', S); msg.textContent = `已寄存。护照号：${c}`; } catch (e) { msg.textContent = e.message; } } }));
  kids.push(input, el('button', { textContent: '用这本护照继续', onclick: async () => { try { const c = input.value.trim().toUpperCase(); if (!/^[A-HJ-NP-Z2-9]{12}$/.test(c)) throw new Error('护照号是 12 位字母和数字'); const d = await api(`saves/${c}`); mem.set('code', c); $('sheet').close(); $('pause').close(); enter(() => { ghost = null; begin(d); save(); }); } catch (e) { msg.textContent = e.message; } } }), msg);
  sheet('胖胖护照', ...kids);
}
function restart() { mem.set('save', null); begin(null); }
const stats = (rows) => rows.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })));
function journal() {
  for (const k of ['powers', 'nap']) $('pause').querySelector(`[data-do=${k}]`).hidden = !S.done; $('pause').querySelector('[data-do=nap] span').textContent = adv.night() ? '睡到天亮' : '睡到天黑'; if (S.done) { const s = S.far; $('log').replaceChildren(el('h3', { textContent: `远海的灯 ${s.lamps.length}/5` }), el('dl', { className: 'stats' }, ...stats(tally(s))), el('ul', { className: 'side' }, ...SIDE.map(([id, name, n]) => { const [a, b] = n(s), met = s.met[id], done = s.paid[id]; return el('li', { className: done ? 'done' : '' }, el('b', { textContent: met ? name : '？？？' }), el('span', { textContent: done ? '办妥了' : met ? (b > 1 ? `${a}/${b}` : a ? '去领奖' : '没办完') : '还没遇到' })); })), el('p', { textContent: `眼下：${now().text}。小鱼干 ${S.fish.length}/${L.FISH.length}，出门 ${clock(S.time).split('.')[0]} 点亮了灯塔。` })); return; }
  $('log').replaceChildren(el('h3', { textContent: `月光罐头 ${S.cans.length}/5` }), el('div', { className: 'cans' }, ...tins()), el('dl', { className: 'stats' }, ...stats([['小鱼干', `${S.fish.length}/${L.FISH.length}`], ['小鸡', `${S.chicks.length}/3`], ['出门多久', clock(S.time).split('.')[0]]])), el('p', { textContent: S.done ? '灯塔亮着，船都回来了。剩下的小鱼干可以慢慢找。' : { 1: '现在很苗条：跳得高，脚步轻。风大的地方站不住。', 2: '现在很圆润：不高不低，刚刚好。', 3: '现在是巨胖：压得动石板，吹不走，会漂。想瘦就去猫砂盆。' }[P.weight] })); }
let sure = 0;
$('pause').onclick = (e) => {
  const b = e.target.closest('[data-do]'), d = b?.dataset.do; if (!d) return; const word_ = b.querySelector('span');
  if (d === 'restart') { if (!sure) { sure = 1; word_.textContent = '清空进度，再点确定'; return; } $('pause').close(); enter(() => { ghost = null; restart(); }); }
  ({ close: () => $('pause').close(), paw, hats, ranks, pass, gfx: gfxSheet, powers, jobs, book: () => book(), nap: () => { $('pause').close(); adv.nap(); }, sound: () => { const m = !mem.get('mute'); mem.set('mute', m); A.mute(m); word_.textContent = m ? '打开声音' : '关掉声音'; } })[d]?.();
};
function pause() { if (mode !== 'play') return; sure = 0; $('pause').querySelector('[data-do=restart] span').textContent = '从头再来'; journal(); $('pause').querySelector('[data-do=sound] span').textContent = mem.get('mute') ? '打开声音' : '关掉声音'; $('pause').showModal(); save(); }
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
$('pauseBtn').onclick = pause; $('mapBtn').onclick = $('radar').onclick = () => chart(); $('jobBtn').onclick = () => mode === 'play' && jobs(); $('bookBtn').onclick = () => mode === 'play' && book();
$('begin').onclick = () => { if (mem.get('save') && !$('begin').dataset.sure) { $('begin').dataset.sure = 1; $('begin').textContent = '清空进度，重新出门'; return; } enter(() => { ghost = null; restart(); }); };
$('resume').onclick = () => enter(() => begin(mem.get('save'))); $('titleRanks').onclick = ranks; $('titlePass').onclick = pass; $('titleGfx').onclick = gfxSheet; $('endRanks').onclick = ranks; $('endAgain').onclick = () => enter(() => { ghost = null; restart(); });
$('titleFar').onclick = () => { const s = mem.get('save'); if (s && !s.done && !$('titleFar').dataset.sure) { $('titleFar').dataset.sure = 1; $('titleFar').querySelector('span').textContent = '会跳过第一章，再点确定'; return; } enter(() => { ghost = null; begin(s?.done ? s : { ...(s ?? {}), cans: L.CANS.map((c) => c.id), gate: true, gull: 3, done: true, at: null, weight: 1, met: { ...(s?.met ?? {}), otter: true } }); save(); hint('去码头边上，找那只戴红帽子的燕子', 6); }); };
$('endStay').onclick = () => { mode = 'play'; adv.apply(); hint('码头边来了只戴红帽子的燕子，去找它聊聊', 7); $('ending').hidden = true; $('hud').hidden = false; $('pad').hidden = !touch; };

// ---- 手机横屏 ----
const upright = matchMedia('(orientation: portrait)'); let stay = false;
async function sideways() { // 全屏以后才准锁方向；苹果手机不让网页锁，只能请人自己转
  if (!touch) return true; try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* 不给全屏就算了 */ } try { await screen.orientation.lock('landscape'); return true; } catch { return !upright.matches; }
}
function posture() { // 浏览器自己已经让开刘海时，界面别再让一次
  document.documentElement.classList.toggle('boxed', touch && !upright.matches && innerWidth < Math.max(screen.width, screen.height) - 30); const show = touch && upright.matches && !stay; if ($('turn').hidden === !show) return; $('turn').hidden = !show; if (show) { stick.x = stick.z = 0; keys.clear(); } }
$('turnGo').onclick = async () => { if (await sideways()) return setTimeout(posture, 300); $('turnTip').textContent = '这台手机不让网页自己转。把手机横过来就行；没反应的话，从屏幕顶上往下划，关掉“竖屏锁定”（方向锁定）再转。'; $('turnGo').textContent = '再试一次'; };
$('turnNo').onclick = () => { stay = true; posture(); };
upright.addEventListener('change', posture); if (touch) for (const id of ['begin', 'resume', 'titleFar', 'endAgain']) $(id).addEventListener('click', () => { if (!stay) sideways(); });
// ---- 本地版 ----
let setup = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); setup = e; });
if ('serviceWorker' in navigator && !local && location.hostname !== 'localhost') { // 整包在后台存到本机，进度写在标题画面
  const sw = navigator.serviceWorker, tip = $('packed'), swap = $('packNew'), say = (s) => { tip.textContent = s; tip.hidden = !s; };
  sw.addEventListener('message', ({ data: { pack, p } }) => {
    if (pack === 'load') say(`正在存到本机 ${Math.floor(p * 100)}%，不耽误玩`); if (pack === 'later') say(sw.controller ? '已存在本机，断网也能玩' : '');
    if (pack === 'ok' || pack === 'new') { say(pack === 'new' ? '' : '已存在本机，下次直接打开'); swap.hidden = pack !== 'new'; if (!/Firefox/.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {}); } // 火狐会弹窗问，不打扰
  });
  swap.onclick = () => location.reload();
  const had = sw.controller; had ? had.postMessage('check') : say('正在存到本机，不耽误玩'); sw.register('sw.js', { updateViaCache: 'none' }).then((r) => { (r.installing ?? r.waiting)?.addEventListener('statechange', (e) => { if (e.target.state === 'redundant' && !sw.controller) say(''); }); return sw.ready; }).then((r) => { if (!had) r.active.postMessage('check'); }).catch(() => had || say(''));
}
$('titleApp').hidden = local || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches; $('titleApp').onclick = () => {
  const kids = [note('装好以后像普通游戏一样从图标打开，断网也能玩。存档跟着各自的版本走，用护照可以搬。')];
  if (setup) kids.push(el('button', { className: 'big', textContent: touch ? '装到手机桌面' : '装成应用', onclick: () => { setup.prompt(); setup = null; $('sheet').close(); } }));
  if (/Windows/.test(navigator.userAgent)) kids.push(el('a', { className: 'big', href: 'download/PunpunLighthouse.exe', download: '胖胖历险记.exe', textContent: '下载 Windows 版' }), note('一个文件，不用安装，双击就玩。它没有买签名证书，Windows 可能拦一下，点“更多信息”再点“仍要运行”。'));
  if (!setup && touch) kids.push(note(/iPhone|iPad/.test(navigator.userAgent) ? '点浏览器的分享按钮（方框里一个向上的箭头），选“添加到主屏幕”。以后从桌面图标打开，就没有上面那条地址栏了。' : '点浏览器右上角的菜单，选“添加到主屏幕”或“安装应用”。')); else if (!setup) kids.push(note('也可以在 Chrome 或 Edge 的地址栏右边点安装图标，装成应用。')); sheet('装到自己设备上', ...kids);
};
let base = null; const picture = (src) => Object.assign(new Image(), { src });
function chart() { // 底图是从正上方给真场景拍的一张照片
  if (mode !== 'play') return; if (S.done) return seaChart(); $('chart').querySelector('h2').textContent = '胖胖群岛'; $('chartPins').replaceChildren(); document.querySelector('.legend').hidden = false; const c = $('chartView'), k = c.getContext('2d'), N = 1200, m = (v) => ((v + L.HALF) / L.SIZE) * N; base ??= world.map(N); PIC.tin ??= picture(PIC.can);
  k.drawImage(base, 0, 0); k.textAlign = 'center'; k.lineJoin = 'round';
  const dot = (f, x, y, r, sq) => { k.fillStyle = f; k.strokeStyle = '#143a45'; k.lineWidth = 5; k.beginPath(); sq ? k.roundRect(x - r, y - r, r * 2, r * 2, 5) : k.arc(x, y, r, 0, 7); k.stroke(); k.fill(); };
  for (const l of L.LITTERS) dot('#4fc4b8', m(l.x), m(l.z), 10, true); for (const q of L.TREATS) dot('#c4664a', m(q.x), m(q.z), 8);
  k.font = '46px Guan, "Microsoft YaHei", sans-serif'; for (const i of L.ISLANDS) { const x = m(i.x), y = m(i.z) + i.r * 8 - 14; k.lineWidth = 12; k.strokeStyle = '#143a45'; k.strokeText(i.name, x, y); k.fillStyle = '#fff3d4'; k.fillText(i.name, x, y); }
  const cans = () => { for (const q of L.CANS) if (!S.cans.includes(q.id)) { const x = m(q.x), y = m(q.z); k.fillStyle = '#ffdc7799'; k.beginPath(); k.arc(x, y, 38, 0, 7); k.fill(); k.drawImage(PIC.tin, x - 40, y - 40, 80, 80); } }; PIC.tin.complete ? cans() : (PIC.tin.onload = cans);
  k.save(); k.translate(m(P.x), m(P.z)); k.rotate(-P.yaw); k.fillStyle = '#e94b2b'; k.strokeStyle = '#fff3d4'; k.lineWidth = 8; k.beginPath(); k.moveTo(0, 30); k.lineTo(-20, -20); k.lineTo(0, -9); k.lineTo(20, -20); k.closePath(); k.stroke(); k.fill(); k.restore(); $('chart').showModal();
}

let wide = null;
function seaChart() { // 远海大图，亮着的石碑点一下就传送
  const c = $('chartView'), k = c.getContext('2d'), N = 1200, half = 172, m = (v) => ((v + half) / (half * 2)) * N, s = S.far; if (!world.far.ready) return hint('海图还没画好，等两秒'); wide ??= world.map(N, half); k.drawImage(wide, 0, 0); k.textAlign = 'center'; k.lineJoin = 'round'; k.font = '34px Guan, "Microsoft YaHei", sans-serif';
  for (const [x, z, r, name] of [[0, 0, 0, '灯塔群岛'], ...ISLES.map((i) => [i.x, i.z, i.r, i.name]), [104, -124, 0, '云顶']]) { const y = m(z) + (r ? r * 3.1 + (r < 20 ? 26 : 8) : 0); k.lineWidth = 10; k.strokeStyle = '#143a45'; k.strokeText(name, m(x), y); k.fillStyle = '#fff3d4'; k.fillText(name, m(x), y); }
  for (const l of LAMPS) { const on = s.lamps.includes(l.id), x = m(l.x), y = m(l.z); if (on) { const q = k.createRadialGradient(x, y, 0, x, y, 60); q.addColorStop(0, '#ffe9a0cc'); q.addColorStop(1, '#ffe9a000'); k.fillStyle = q; k.fillRect(x - 60, y - 60, 120, 120); } k.fillStyle = on ? '#ffdc77' : '#8a8798'; k.strokeStyle = '#143a45'; k.lineWidth = 5; k.beginPath(); k.moveTo(x, y - 17); k.lineTo(x + 11, y); k.lineTo(x, y + 17); k.lineTo(x - 11, y); k.closePath(); k.stroke(); k.fill(); }
  const to = adv.aim()[1]; if (to) { k.strokeStyle = '#e94b2b'; k.lineWidth = 7; k.beginPath(); k.arc(m(to.x), m(to.z), 27, 0, 7); k.stroke(); }
  k.save(); k.translate(m(P.x), m(P.z)); k.rotate(-P.yaw); k.fillStyle = '#e94b2b'; k.strokeStyle = '#fff3d4'; k.lineWidth = 7; k.beginPath(); k.moveTo(0, 25); k.lineTo(-17, -17); k.lineTo(0, -8); k.lineTo(17, -17); k.closePath(); k.stroke(); k.fill(); k.restore();
  $('chart').querySelector('h2').textContent = '远海海图'; document.querySelector('.legend').hidden = true; $('chartPins').replaceChildren(...WAYS.filter((w) => s.ways.includes(w.id)).map((w) => { const b = el('button', { title: `传送到${w.name}`, onclick: () => { $('chart').close(); if (adv.race || adv.boss) return hint('现在走不开'); sfx.solve(); enter(() => adv.goWay(w.id)); } }, el('span', { textContent: w.name })); b.setAttribute('aria-label', `传送到${w.name}`); b.style.left = `${(m(w.x) / N) * 100}%`; b.style.top = `${(m(w.z) / N) * 100 - (w.id === 'sky' ? 6 : 0)}%`; return b; }), el('p', { textContent: '点蓝色圆点，传送过去。红圈是眼下要去的地方。' })); $('chart').showModal();
}

// ---- 操作 ----

const keys = new Set(), tap = { jump: false, act: false, use: false, skill: false, burst: false, form: 0 }, stick = { x: 0, z: 0 };
const MAP = { Space: 'jump', KeyJ: 'act', KeyF: 'act', KeyE: 'use', Enter: 'use', KeyQ: 'skill', KeyR: 'burst' }; let running = false;
addEventListener('keydown', (e) => {
  if (e.target.matches?.('input') || document.querySelector('dialog[open]') || mode === 'title' || mode === 'end') return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return; if (mode === 'talk') { if (['jump', 'act', 'use'].includes(MAP[e.code])) { e.preventDefault(); nextLine(); } return; }
  keys.add(e.code); if (MAP[e.code]) { e.preventDefault(); tap[MAP[e.code]] = true; } if (/^Digit[1-5]$/.test(e.code)) tap.form = Number(e.code[5]); if (e.code === 'KeyM') chart(); if (e.code === 'KeyT') jobs(); if (e.code === 'KeyB') book(); if (e.code === 'Escape') { e.preventDefault(); pause(); }
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => { A.hush(document.hidden); if (document.hidden) save(); });
let drag = null, turned = 0, walked = 0;
$('view').addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; $('view').setPointerCapture(e.pointerId); });
$('view').addEventListener('pointermove', (e) => { if (drag?.id !== e.pointerId || mode === 'title') return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; cam.yaw -= dx * 0.006; cam.pitch = Math.max(-0.05, Math.min(1.25, cam.pitch + dy * 0.005)); cam.hold = t + 2.5; if (mode === 'play' && (turned += Math.abs(dx)) > 160) learn('look'); });
for (const n of ['pointerup', 'pointercancel']) $('view').addEventListener(n, (e) => { if (drag?.id === e.pointerId) { if (drag.moved < 5 && mode === 'play' && e.pointerType === 'mouse') tap.act = true; drag = null; } });
$('view').addEventListener('wheel', (e) => { cam.dist = Math.max(4.5, Math.min(14, cam.dist + e.deltaY * 0.006)); }, { passive: true });
let thumb = null; const knob = $('stick').firstChild;
const moveStick = (e) => { const r = $('stick').getBoundingClientRect(); let x = (e.clientX - r.x - r.width / 2) / 44, y = (e.clientY - r.y - r.height / 2) / 44; const d = Math.max(1, Math.hypot(x, y)); stick.x = x / d; stick.z = y / d; knob.style.transform = `translate(${stick.x * 34}px, ${stick.z * 34}px)`; };
$('stick').onpointerdown = (e) => { thumb = e.pointerId; $('stick').setPointerCapture(thumb); moveStick(e); }; $('stick').onpointermove = (e) => { if (e.pointerId === thumb) moveStick(e); };
$('stick').onpointerup = $('stick').onpointercancel = () => { thumb = null; stick.x = stick.z = 0; knob.style.transform = ''; };
let holdJump = false;
for (const b of document.querySelectorAll('#pad button')) { b.onpointerdown = (e) => { e.preventDefault(); if (mode === 'talk') return nextLine(); if (b.dataset.key === 'run') { running = !running; b.classList.toggle('on', running); return; } tap[b.dataset.key] = true; if (b.dataset.key === 'jump') holdJump = true; }; b.onpointerup = b.onpointercancel = () => { if (b.dataset.key === 'jump') holdJump = false; }; }
function read() {
  const k = (...c) => c.some((x) => keys.has(x)); let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + stick.x, z = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + stick.z; const d = Math.max(1, Math.hypot(x, z)); x /= d; z /= d;
  const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); const out = { x: x * c + z * s, z: -x * s + z * c, side: x, jump: tap.jump, act: tap.act, use: tap.use, skill: tap.skill, burst: tap.burst, form: tap.form, run: k('ShiftLeft', 'ShiftRight') || running, hold: k('Space') || holdJump }; tap.jump = tap.act = tap.use = tap.skill = tap.burst = false; tap.form = 0; return out;
}

// ---- 玩法 ----

let foundTimer = 0;
function take(id) {
  S.cans.push(id); S.splits[id] = S.time; adv.xp(60); sfx.can(); world.puff(P.x, P.y + 1, P.z, 16, 0xffd35a, 4); world.setTime(S.cans.length); hud(); save();
  const f = $('found'), left = 5 - S.cans.length; f.hidden = true; void f.offsetWidth; f.querySelector('b').textContent = L.CANS.find((c) => c.id === id).name; f.querySelector('span').textContent = left ? `还差 ${left} 罐，天又晚了一点` : '五罐齐了！天快黑了，回灯塔去'; f.hidden = false; clearTimeout(foundTimer); foundTimer = setTimeout(() => { f.hidden = true; }, 3000);
}
function smash(b, vase) {
  S.broken.push(b.id); b.solid.off = true; (vase ? world.vases : world.breakables)[b.id].visible = false;
  world.puff(b.x, b.y + 0.4, b.z, vase ? 9 : 16, vase ? 0x3076aa : b.rock ? 0x9fb0aa : 0xc97f3e, vase ? 2.5 : 4, vase ? 0.14 : 0.35); vase ? sfx.crash() : sfx.break(); adv.xp(4); if (vase) adv.track('vase'); save();
}
function fat(n) { if (P.weight === n) return; P.weight = n; cat.squash = 0.35; hud(); }
function spook(hit) {
  if (gull.fly < 1 || gull.can || S.cans.includes('gull')) return;
  sfx.gull(); if (hit) { S.gull++; world.puff(gull.x, gull.y + 0.8, gull.z, 9, 0xffffff, 3); save(); }
  if (S.gull >= 3) { gull.can = { x: gull.x, y: gull.y, z: gull.z }; gull.from = { ...gull }; gull.to = { x: gull.x - 40, y: 26, z: gull.z + 30 }; gull.fly = 0; hint('海鸥松口了，快捡罐头！', 4); return; }
  if (!hit) gull.seat = ((gull.seat ?? S.gull) + 1) % 4; else gull.seat = ((gull.seat ?? S.gull - 1) + 1) % 4;
  gull.from = { x: gull.x, y: gull.y, z: gull.z }; gull.to = L.PERCHES[gull.seat]; gull.fly = 0;
  hint(hit ? `拍中了！再来 ${3 - S.gull} 下` : P.weight > 1 ? '脚步太重，海鸥听见了。瘦一点再靠近' : '海鸥被吓跑了', 3);
}
function call() { // 喵
  cat.meowing = 0.5; learn('meow'); if (L.ground(P.x + Math.sin(P.yaw) * 9, P.z + Math.cos(P.yaw) * 9) < 0.3) adv.track('meow'); meow(P.weight); sea?.send({ t: 'meow' });
  chicks.forEach((c, i) => { if (!S.chicks.includes(i) && !c.follow && far(P, c) < 6) { c.follow = true; sfx.chick(); hint('小鸡跟上来了，带它回风车岛找妈妈', 4); } });
  if (S.done) adv.call(); if (far(P, gull) < 9 && Math.abs(P.y - gull.y) < 4) spook(false);
}
function usable() {
  if (S.done) { const u = adv.usable(); if (u) return u; }
  const n = L.NPCS.find((q) => near3(q, 2.4)); if (n) return { text: `和${n.name}说话`, go: () => meet(n) };
  if (S.cans.length === 5 && !S.done && near3(L.DOOR, 3.2)) return { text: '点亮灯塔', go: finish };
  const l = L.LITTERS.find((q) => near3(q, 1.5)); if (l && P.weight > 1 && !P.form) return { text: '用猫砂盆', go: () => { mode = 'litter'; litter = 1.4; P.x = l.x; P.z = l.z; P.vx = P.vz = 0; P.yaw = 0; sfx.litter(); } };
  const m = nearNote(); if (m && !liked.has(m.id)) return { text: '给这枚爪印点赞', go: () => { liked.add(m.id); mem.set('liked', [...liked].slice(-300)); api(`notes/${m.id}/like`, 'POST').then((r) => { m.likes = r.likes; }, (e) => hint(e.message)); } };
  return null;
}
let litter = 0;
function meet(n) {
  P.yaw = Math.atan2(n.x - P.x, n.z - P.z); world.npcs[n.id].rotation.y = Math.atan2(P.x - n.x, P.z - n.z); const list = talk[n.id](S);
  say(n.name, list, () => { learn('meow'); if (!S.met[n.id]) { adv.note('folk', n.id); adv.xp(10); } S.met[n.id] = true; if (n.id === 'hen' && S.chicks.length === 3 && !S.reward) { S.reward = true; const free = L.FISH.filter((f) => !S.fish.includes(f.id)).slice(-8); S.fish.push(...free.map((f) => f.id)); sfx.can(); hint(`得到 ${free.length} 条小鱼干`, 4); } if (n.id === 'otter' && S.cans.length === 5 && !S.done) finish(); hud(); save(); }, n.id);
}
let endAt = 0, finale = null;
function finish() {
  record(true); S.done = true; mode = 'end'; $('place').classList.remove('go'); $('found').hidden = true; endAt = t; world.setTime(6); sfx.win(); $('hud').hidden = $('pad').hidden = true;
  const best = mem.get('best'); if (!best || S.time < best.time) mem.set('best', { time: S.time, fish: S.fish.length, path: S.path }); mem.set('save', S);
  finale = () => { $('ending').hidden = false; $('endStats').className = 'stats'; $('endStats').replaceChildren(...stats([['用时', clock(S.time)], ['小鱼干', `${S.fish.length}/${L.FISH.length}`], ['小鸡', `${S.chicks.length}/3`]])); $('endText').textContent = `${best && S.time < best.time ? `比上次快了 ${(best.time - S.time).toFixed(1)} 秒。` : '夜里的船看见光，一艘接一艘回来了。'}`; $('endName').value = mem.get('name') ?? ''; $('record').hidden = !connected; $('endNote').textContent = ''; };
}
$('record').onsubmit = async (e) => {
  e.preventDefault(); const name = $('endName').value.trim(); if (!NAME.test(name)) { $('endNote').textContent = '名字要 1 到 8 个字，只用文字和数字'; return; }
  const b = $('record').querySelector('button'); b.disabled = true;
  try { const r = await api('runs', 'POST', { name, time: S.time, fish: S.fish.length, hat: S.hat, path: S.path, splits: S.splits }); mem.set('name', name); sea?.hi(name, S.hat); $('record').hidden = true; $('endNote').textContent = `寄到了，目前第 ${r.rank} 名。别的猫可以和你的影子赛跑。`; } catch (x) { $('endNote').textContent = x.message; }
  b.disabled = false;
};
function record(force) { const n = S.path.length / 5; if (S.done || (!force && S.time < n * TICK)) return; S.path.push(...[P.x, P.y, P.z, Math.atan2(Math.sin(P.yaw), Math.cos(P.yaw))].map((v) => Math.round(v * 10)), P.weight); }

let lastSafe = 0, stepAt = 0;
function play(dt) {
  relay.tick(dt,P,!!S.done);
  const input = read(); if (!S.done) S.time += dt; record();
  adv.play(dt, input); if (mode !== 'play') return; const spot = usable(); if (input.use) spot ? spot.go() : call(); if (mode !== 'play') return;
  if (touch) { const b = $('pad').querySelector('[data-key=use]'), s = spot ? '用' : '喵'; if (b.textContent !== s) b.textContent = s; }
  if (input.act && (P.grounded || (P.form && !P.gliding)) && cat.swat <= 0) { cat.swat = 0.28; sfx.swat(); learn('claw'); if (S.done) adv.claw(); const hx = P.x + Math.sin(P.yaw) * 0.9, hz = P.z + Math.cos(P.yaw) * 0.9, h = { x: hx, z: hz }; for (const v of L.VASES) if (!v.solid.off && far(h, v) < 1.3 && Math.abs(P.y - v.y) < 1) smash(v, true); if (far(h, gull) < 2 && Math.abs(P.y - gull.y) < 1.8) spook(true); }
  if (P.form && !P.gliding) input.act = false; for (const e of step(P, input, dt)) { if (S.done) adv.moved(e); if (e === 'jump') learn('jump'); if (e === 'slam') adv.track('slam'); if (e === 'bounce') adv.track('bounce');
    if (e === 'jump') { sfx.jump(P.weight); cat.squash = -0.25; world.puff(P.x, P.y, P.z, 4); } if (e === 'land' || e === 'step') { sfx.land(P.weight); cat.squash = e === 'land' ? 0.3 : 0.12; if (e === 'land') world.puff(P.x, P.y, P.z, 4 + P.weight * 2); }
    if (e === 'slam') { sfx.slam(P.weight); cat.squash = 0.4; cam.shake = P.weight * 0.14; world.puff(P.x, P.y, P.z, 8 + P.weight * 4, 0xfff4dc, 2 + P.weight * 1.6, 0.3); for (const v of L.VASES) if (!v.solid.off && near3(v, 0.9 + P.weight * 0.6)) smash(v, true); for (const b of L.BREAKABLES) if (!b.solid.off && far(P, b) < b.r + 1.5 && P.y < b.y + b.h + 1.2) { if (P.weight === 3) smash(b); else hint('坐不碎，还得再胖一点'); } }
    if (e === 'bounce') { sfx.bounce(); cat.squash = -0.35; world.puff(P.x, P.y, P.z, 6); const i = L.PADS_BOUNCE.findIndex((s) => far(s, P) < 2); if (i >= 0) world.bouncers[i].kick = 1; if (P.weight < 3 && !P.form && far(P, L.BOOKS) < 9) hint('够不着顶，再重一点会弹得更高'); } if (e === 'splash') { sfx.splash(); cat.squash = 0.3; hint(S.done ? '胖胖讨厌水。雪糕猫能踩着水走' : '胖胖讨厌水。吃到巨胖就会漂起来'); } if (e === 'float') { sfx.float(); world.puff(P.x, 0, P.z, 10, 0xe8ffff, 3); hint('巨胖浮起来了，可以慢慢漂过去'); }
  }
  const speed = Math.hypot(P.vx, P.vz); if ((walked += speed * dt) > 4) learn('walk'); if (P.dashing) learn('run'); if (P.grounded && !P.floating && speed > 2 && t > stepAt) { stepAt = t + 1.5 / speed; sfx.step(P.weight); if (P.weight === 3) world.puff(P.x, P.y, P.z, 2, 0xfff4dc, 1, 0.14); }
  if (P.windy && P.weight < 3) hint('风太大了，吹得站不住。要更重才行', 1);

  for (const f of L.FISH) if (!S.fish.includes(f.id) && (!f.inside || S.broken.includes(f.inside)) && far(P, f) < 1.15 && P.y > f.y - 1 && P.y < f.y + 1.7) { S.fish.push(f.id); sfx.fish(S.fish.length); adv.xp(3); adv.track('fish'); hud(); const h = L.HATS.find((q) => q.need === S.fish.length); if (h) hint(`攒到 ${h.need} 条，${h.name}归你了。在暂停菜单里换`, 5); }
  L.TREATS.forEach((f, i) => { if (treatWait[i] > 0) treatWait[i] -= dt; else if (near3(f, 0.95, 1.2)) { if (P.form) { treatWait[i] = 9; cat.eat = 0.7; sfx.eat(); adv.track('treat'); adv.hearts(3); } else if (P.weight === 3) { if (t > lastSafe) { hint('吃不下了。想变瘦，去找猫砂盆'); lastSafe = t + 3; } } else { treatWait[i] = 9; cat.eat = 0.7; sfx.eat(); adv.track('treat'); fat(P.weight + 1); if (S.done) adv.hearts(3); hint(P.weight === 3 ? '巨胖！跳起来再按 J，一屁股坐下去' : '圆润了一圈'); } } });
  for (const c of L.CANS) if (c.id !== 'gull' && !S.cans.includes(c.id) && far(P, c) < 1.3 && Math.abs(P.y - c.y) < 1.4) take(c.id);
  if (gull.can && !S.cans.includes('gull') && near3(gull.can, 1.3)) { take('gull'); }
  if (!gull.can && gull.fly >= 1 && P.weight > 1 && far(P, gull) < 7 && Math.abs(P.y - gull.y) < 4 && speed > 1) spook(false);
  if (!S.gate && P.grounded && near3(L.PLATE, L.PLATE.r, 0.7)) { if (P.weight === 3) { S.gate = L.GATE.off = true; sfx.gate(); cam.shake = 0.3; hint('石板沉下去了，城门开了', 4); save(); } else hint('石板纹丝不动，还不够重', 1); }
  chicks.forEach((c, i) => { if (!c.follow) return; const d = far(P, c), gap = 1.3 + i * 0.6; if (d > gap) { const k = Math.min(1, (dt * Math.min(9, (d - gap) * 4)) / d); c.x += (P.x - c.x) * k; c.z += (P.z - c.z) * k; } c.yaw = Math.atan2(P.x - c.x, P.z - c.z); const g = L.surface(c.x, c.z); c.y += ((Math.abs(g - P.y) < 2 ? g : P.y) - c.y) * Math.min(1, dt * 10); if (far(c, L.NPCS[2]) < 4) { c.follow = false; S.chicks.push(i); sfx.chick(); hint(S.chicks.length === 3 ? '三只都到家了，去和芦花鸡说一声' : '小鸡到家了', 4); save(); } });
  if (spot) { tell(`${touch ? '按“用”' : '按 E'}：${spot.text}`); hintUntil = t + 0.1; } else if (t > hintUntil) tell(''); compass();
  if (t > saveAt) { saveAt = t + 4; save(); }
  if (!cam.hold || t > cam.hold) cam.yaw -= input.side * dt * (P.sliding ? 1.9 : 1.15);
}
let saveAt = 0;
// 目标箭头，还有踏上新岛时的地名
let here = '';
const ABOUT = { light: '胖胖的家', mill: '风能把瘦猫吹飞', castle: '进门先称体重', books: '橡皮弹力很足', bay: '有只海鸥不太讲理', isletA: '漂着才到得了', isletB: '漂着才到得了' };
function compass() {
  const n = now(), aim = n.at, g = $('goal'), a = g.querySelector('svg'), d = g.querySelector('i'), w = g.querySelector('span'); if (w.textContent !== n.text) w.textContent = n.text; panel(); target = aim;
  a.style.display = aim ? '' : 'none'; if (aim) { a.style.transform = `rotate(${cam.yaw + Math.PI - Math.atan2(aim.x - P.x, aim.z - P.z)}rad)`; const m = `${Math.round(far(P, aim))} 米`; if (d.textContent !== m) d.textContent = m; } else if (d.textContent) d.textContent = '';
  const isle = P.grounded && (L.ISLANDS.find((s) => far(P, s) < s.r - 1.5) ?? (S.done && where(P))); if (isle && isle.id !== here) { here = isle.id; $('place').firstChild.textContent = isle.name; $('place').lastChild.textContent = isle.about ?? ABOUT[here]; replay($('place'), 'go'); adv.note('place', here); }
}
let target = null, sheetAt = 0;
function pathway(dt) { // 地上的爪印和小地图，用的是同一条路
  const on = mode === 'play' && !wipe?.fn; trail.draw(dt, t, P, target, on && Boolean(target), `${S.gate}${S.broken.length}${S.done}`); if ($('hud').hidden || mode === 'show') return; const chapter2 = S.done;
  if (chapter2 ? !wide && world.far.ready && !wipe : !base && !wipe) { if (!sheetAt) sheetAt = t + 0.3; else if (t > sheetAt) { sheetAt = 0; chapter2 ? (wide = world.map(1200, 172)) : (base = world.map(1200)); } } // 转场结束后再拍底图，免得卡在圆圈里
  const dots = []; const add = (list, c, r, sq) => { for (const q of list) if (far(P, q) < 46) dots.push({ x: q.x, z: q.z, c, r, sq }); }; add(L.LITTERS, '#4fc4b8', 4, true); add(L.TREATS.filter((_, i) => treatWait[i] <= 0), '#c4664a', 3.4); if (!chapter2) add(L.CANS.filter((c) => c.id !== 'gull' && !S.cans.includes(c.id)), '#ffdc77', 5.5); add(L.NPCS, '#fff3d4', 4.4); if (chapter2) dots.push(...adv.blips()); for (const p of peers.values()) if (p.seen) add([p.s], '#8fe3ff', 4);
  radar.draw(t, P, { base: chapter2 ? wide : base, half: chapter2 ? 172 : L.HALF, yaw: cam.yaw, goal: target, path: trail.path, dots });
}
function beacon() { // 悬在目标头上的标记；看不到时贴在屏幕边上指方向
  const m = $('mark'), on = mode === 'play' && target; m.hidden = !on; if (!on) return; const d = Math.hypot(target.x - P.x, target.z - P.z), W = innerWidth, H = innerHeight; v3.set(target.x, (target.y ?? 2) + 2.9, target.z).project(world.camera); let x = v3.x, y = v3.y; const back = v3.z > 1; if (back) { x = -x; y = -y; } const out = back || Math.abs(x) > 0.86 || Math.abs(y) > 0.7; if (out) { const k = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.62, back ? 0.001 : 0) || 1; x /= k; y /= k; } m.classList.toggle('edge', out); m.style.transform = `translate(${((x + 1) / 2) * W}px, ${((1 - y) / 2) * H}px) translate(-50%, -100%)`; m.firstChild.style.transform = out ? `rotate(${Math.atan2(x * W, y * H) + Math.PI}rad)` : ''; const s = d > 3 ? `${Math.round(d)} 米` : ''; if (m.lastChild.textContent !== s) m.lastChild.textContent = s; m.style.opacity = d < 3 ? 0 : 1;
}

// ---- 爪印与其他猫 ----

const notes = [], liked = new Set(mem.get('liked') ?? []), peers = new Map();
const pawShape = (() => { const s = new T.Shape(); s.absellipse(0, -0.1, 0.26, 0.2, 0, Math.PI * 2); return [s, ...[[-0.3, 0.16], [-0.1, 0.32], [0.12, 0.32], [0.31, 0.15]].map(([x, y]) => { const q = new T.Shape(); q.absellipse(x, y, 0.09, 0.12, 0, Math.PI * 2); return q; })]; })();
const pawGeo = new T.ShapeGeometry(pawShape, 8), pawMat = new T.MeshBasicMaterial({ color: 0xf06a48, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
function addNote(n) { if (notes.some((x) => x.id === n.id)) return; const m = new T.Mesh(pawGeo, pawMat); m.rotation.set(-Math.PI / 2, 0, n.id * 1.7); m.position.set(n.x, n.y + 0.06, n.z); world.scene.add(m); notes.push(n); }
const nearNote = () => notes.find((n) => near3(n, 1.3));
function hear(m) {
  if (m.t === 'lost') { for (const id of peers.keys()) drop(id); return; } if (m.t === 'all') m.cats.forEach(join); if (m.t === 'in') join(m); if (m.t === 'out') drop(m.id); if (m.t === 'note') addNote(m.note);
  if (m.t === 'meow') { const p = peers.get(m.id); if (p?.seen) { p.cat.meowing = 0.5; const d = far(P, p.s); if (d < 30) meow(p.s.weight, 0.22 * (1 - d / 30)); } }
  if (m.t === 's') for (const [id, x, y, z, yaw, w, f] of m.c) { const p = peers.get(id); if (!p) continue; p.to = { x: x / 10, y: y / 10, z: z / 10, yaw: yaw / 10 }; p.s.weight = Math.min(3, Math.max(1, w)); p.s.grounded = !(f & 1); p.s.floating = Boolean(f & 2); p.s.slam = f & 4 ? 0.2 : 0; p.s.gliding = Boolean(f & 8); p.s.sliding = Boolean(f & 128); const kind = ORDER[(f >> 4) & 7]; p.cat.form(kind === 'cat' ? null : kind ?? null); if (!p.seen) { p.seen = true; Object.assign(p.s, p.to); p.cat.root.visible = true; } }
  $('online').textContent = peers.size ? `岛上还有 ${peers.size} 只猫` : '';
}
function join(c) { let p = peers.get(c.id); if (!p) { p = { cat: new Cat(world.scene), s: { x: 0, y: 0, z: 0, yaw: 0, weight: 1, speed: 0, grounded: true, vy: 0 } }; p.cat.root.visible = false; peers.set(c.id, p); } p.cat.wear(c.hat); p.tag?.removeFromParent(); p.tag = label(c.name); p.tag.position.y = 2.3; p.cat.root.add(p.tag); }
function drop(id) { peers.get(id)?.cat.root.removeFromParent(); peers.delete(id); }
const shade = new Cat(world.scene, { ghost: true }); shade.root.visible = false; const v3 = new T.Vector3(); let sent = 0;

// ---- 画面 ----

function scenery(dt) {
  L.FISH.forEach((f, i) => { const g = world.fish[i]; g.visible = !S.fish.includes(f.id) && (!f.inside || S.broken.includes(f.inside)) && far(P, f) < 60; if (g.visible) { g.rotation.y = t * 2 + i; g.position.y = f.y + 0.75 + Math.sin(t * 2.5 + i) * 0.1; } });
  world.treats.forEach((g, i) => { g.food.visible = treatWait[i] <= 0; });
  for (const c of L.CANS) { const g = world.cans[c.id]; g.visible = !S.cans.includes(c.id) && (c.id !== 'gull' || Boolean(gull.can)); if (c.id === 'gull' && gull.can) g.position.set(gull.can.x, gull.can.y, gull.can.z); g.spin.rotation.y = t * 1.5; g.spin.position.y = 0.6 + Math.sin(t * 2) * 0.1; }
  const G = world.gull, flying = gull.fly < 1; if (flying) { gull.fly = Math.min(1, gull.fly + dt / (gull.can ? 4 : 1.7)); const u = gull.fly, a = gull.from, b = gull.to; gull.x = a.x + (b.x - a.x) * u; gull.z = a.z + (b.z - a.z) * u; gull.y = a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * (gull.can ? 0 : 5); G.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); } else if (!gull.can) G.rotation.y = Math.atan2(P.x - gull.x, P.z - gull.z);
  G.visible = !S.cans.includes('gull') && (!gull.can || flying); G.position.set(gull.x, gull.y + (flying || gull.can ? 0 : 0.3), gull.z); G.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (flying ? Math.sin(t * 22) * 0.8 : -1.25); w.scale.x = flying ? 1 : 0.6; });
  if (!G.canMesh) { G.canMesh = world.can(G.hold); G.canMesh.ray.position.y = 10; } G.hold.visible = !gull.can;
  chicks.forEach((c, i) => { const g = world.chicks[i]; g.position.set(c.x, c.y + Math.abs(Math.sin(t * (c.follow ? 11 : 3) + i)) * (c.follow ? 0.22 : 0.05), c.z); g.rotation.y = c.yaw ?? i * 2; });
  L.NPCS.forEach((n, i) => { world.npcs[n.id].scale.y = 1 + Math.sin(t * 2.4 + i) * 0.025; });
  for (const p of peers.values()) { if (!p.to) continue; const k = 1 - Math.exp(-dt * 9), ox = p.s.x, oz = p.s.z, oy = p.s.y; if (Math.hypot(p.to.x - ox, p.to.z - oz) > 12) Object.assign(p.s, p.to); p.s.x += (p.to.x - ox) * k; p.s.y += (p.to.y - oy) * k; p.s.z += (p.to.z - oz) * k; p.s.yaw += Math.atan2(Math.sin(p.to.yaw - p.s.yaw), Math.cos(p.to.yaw - p.s.yaw)) * k; p.s.speed = Math.hypot(p.s.x - ox, p.s.z - oz) / Math.max(dt, 1e-3); p.s.vy = (p.s.y - oy) / Math.max(dt, 1e-3); p.cat.update(dt, t, p.s); }
  shade.root.visible = Boolean(ghost) && mode !== 'title' && !S.done; if (shade.root.visible) shade.update(dt, t, { ...along(ghost.path, S.time), grounded: true, vy: 0 });
}
function tags() {
  const list = []; const n = nearNote(); if (mode === 'play' && n) list.push([n, 1, `${PHRASES[n.phrase]}${WORDS[n.word]}${n.likes ? `　${n.likes} 个赞` : ''}`]);
  if (mode === 'play') for (const q of L.NPCS) if (far(P, q) < 9) list.push([q, 2.6, q.name]); if (mode === 'play') list.push(...adv.names());
  while ($('tags').children.length < list.length) $('tags').append(el('div')); while ($('tags').children.length > list.length) $('tags').lastChild.remove();
  list.forEach(([o, h, s, hp, mark], i) => { const d = $('tags').children[i], bar = hp !== undefined; d.className = bar ? `foe ${mark ?? ''}` : ''; if (bar) d.style.setProperty('--k', hp); v3.set(o.x, o.y + h, o.z).project(world.camera); if (d.textContent !== s) d.textContent = s; d.style.visibility = v3.z < 1 ? '' : 'hidden'; d.style.transform = `translate(${((v3.x + 1) / 2) * innerWidth}px, ${((1 - v3.y) / 2) * innerHeight}px) translate(-50%, -100%)`; });
}
const POSE = { x: 1.2, z: 27, yaw: -0.08, cam: -0.13 }; // 标题画面里胖胖坐的地方
function camera(dt) {
  const c = world.camera;
  if (mode === 'title') { const a = POSE.cam + Math.sin(t * 0.15) * 0.05, w = innerWidth < innerHeight, d = w ? 7.2 : 5.4, y = L.ground(POSE.x, POSE.z); c.position.set(POSE.x + Math.sin(a) * d, y + (w ? 1.3 : 1.05), POSE.z + Math.cos(a) * d); c.lookAt(POSE.x - (w ? 0 : 1.5) * Math.cos(a), y + (w ? 1.5 : 1.75), POSE.z + (w ? 0 : 1.5) * Math.sin(a)); return; }
  if (mode === 'end') { const u = Math.min(1, (t - endAt) / 6), e = u * u * (3 - 2 * u), a = 0.5 + (t - endAt) * 0.035; v3.set(L.LIGHT.x + Math.sin(a) * 30 * e + (P.x - L.LIGHT.x) * (1 - e), 4 + 15 * e, L.LIGHT.z + Math.cos(a) * 30 + 6); c.position.lerp(v3, Math.min(1, dt * 1.6)); c.lookAt(L.LIGHT.x - 6 * e, 4 + 6 * e, L.LIGHT.z); world.light(Math.max(0, Math.min(1, (t - endAt - 2.6) / 1.2))); return; }
  if (mode === 'show' && adv.camera(c)) return;
  const k = 1 - Math.exp(-dt * 12); cam.at.x += (P.x - cam.at.x) * k; cam.at.z += (P.z - cam.at.z) * k; cam.at.y += (P.y + 1.25 - cam.at.y) * (1 - Math.exp(-dt * 7));
  const dx = Math.sin(cam.yaw) * Math.cos(cam.pitch), dy = Math.sin(cam.pitch), dz = Math.cos(cam.yaw) * Math.cos(cam.pitch), want = cam.dist * (mode === 'talk' ? 0.72 : P.gliding || adv.boss ? 1.3 : P.sliding ? 1.12 : 1); let d = want;
  for (let s = 0.9; s < want; s += 0.25) { const x = cam.at.x + dx * s, y = cam.at.y + dy * s, z = cam.at.z + dz * s; if (L.ground(x, z) > y - 0.25 || L.near(x, z).some((o) => !o.off && !o.plank && !o.rail && y > o.y0 - 0.2 && y < o.y1 + 0.2 && (o.kind === 'box' || o.r > 0.5) && L.inside(o, x, z, 0.25))) { d = Math.max(0.9, s - 0.3); break; } }
  cam.near += (d - cam.near) * (d < cam.near ? 1 : 1 - Math.exp(-dt * 4)); cam.shake *= Math.exp(-dt * 7); const j = cam.shake * Math.sin(t * 70);
  c.position.set(cam.at.x + dx * cam.near, Math.max(cam.at.y + dy * cam.near + j, 0.35), cam.at.z + dz * cam.near); c.lookAt(cam.at.x, cam.at.y + j * 0.5, cam.at.z);
}
let last = 0, bank = 0, ticks = 0, tickAt = 0;
function frame(now, manual) {
  if (!manual && (++ticks, now - tickAt > 500)) { fps = Math.round((ticks * 1000) / (now - tickAt)); ticks = 0; tickAt = now; }
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; const frozen = Boolean(document.querySelector('dialog[open]')) || !$('turn').hidden;
  if (!frozen) { t += dt;
    if (mode === 'end' && finale && t - endAt > 6.5) { finale(); finale = null; }
    if (mode === 'play') { bank += dt; while (bank >= 1 / 60 && mode === 'play') { bank -= 1 / 60; play(1 / 60); } }
    if (mode === 'litter' && (litter -= dt) <= 0) { mode = 'play'; fat(1); cat.squash = -0.3; hint('一身轻'); save(); }
    if (mode === 'talk') { const full = $('words').dataset.full ?? ''; if (shown < full.length) { const n = Math.min(full.length, shown + dt * 34); if (Math.floor(n) > Math.floor(shown) && Math.floor(n) % 3 === 0) sfx.talk(); shown = n; $('words').textContent = full.slice(0, Math.floor(n)); } }
  }
  if (wipe) { wipe.t += Math.min(0.1, dt || 1 / 60); const u = wipe.t / 0.42; if (u >= 1 && wipe.fn) { wipe.fn(); wipe.fn = null; } world.iris = wipe.fn ? 1.3 * (1 - u) ** 1.4 : 1.6 * Math.min(1, (u - 1) / 1.5) ** 1.6; if (u >= 2.5) { wipe = null; world.iris = 3; } }
  const title = mode === 'title', run = mode === 'play' ? Math.hypot(P.vx, P.vz) : 0; cat.root.visible = !(mode === 'play' && cam.near < 1.4) && mode !== 'show';
  cat.update(dt, t, { ...P, ...(title ? { x: POSE.x, y: L.ground(POSE.x, POSE.z), z: POSE.z, weight: 2 } : {}), speed: run, sit: mode === 'title' || mode === 'litter' || mode === 'end', yaw: title ? POSE.yaw : P.yaw, grounded: P.grounded });
  scenery(dt); adv.draw(dt, t); camera(dt); tags(); beacon(); pathway(dt); adv.overlay(); world.render(t, dt, mode === 'end' ? L.LIGHT : mode === 'show' ? adv.shot?.l ?? P : title ? { x: POSE.x, y: 2, z: POSE.z } : P, mode === 'play' || mode === 'talk' || mode === 'litter');
  if (sea && mode !== 'title' && now > sent) { sent = now + 125; sea.at([...[P.x, P.y, P.z, Math.atan2(Math.sin(P.yaw), Math.cos(P.yaw))].map((v) => Math.round(v * 10)), P.weight, (P.grounded ? 0 : 1) | (P.floating ? 2 : 0) | (P.slam ? 4 : 0) | (P.gliding ? 8 : 0) | (ORDER.indexOf(P.form ?? 'cat') << 4) | (P.sliding ? 128 : 0)]); }
  if (!manual) requestAnimationFrame(frame);
}
const adv = adventure({ world, cat, cam, el, touch, hint, enter, say, banner, lampRow, growth, toast, ask, shop, portrait, save, hud, meow: () => meow(P.weight), get S() { return S; }, get P() { return P; }, get t() { return t; }, get mode() { return mode; }, set mode(m) { mode = m; if (m === 'play') $('pad').hidden = !touch; else if (m === 'show') $('pad').hidden = true; }, tapForm: (i) => { tap.form = i; }, epilogue: () => say('夜里', ENDING, () => { banner('灯都亮了', '谢谢你陪胖胖走到这儿'); hint('现在飞多久都不会累了', 6); }, 'cat') });
$('skill').onclick = () => { tap.skill = true; }; $('burst').onclick = () => { tap.burst = true; };
addEventListener('resize', () => { world.resize(); setTimeout(() => world.resize(), 350); }); addEventListener('pagehide', save);
boot.at(74, '给胖胖拍证件照'); await breathe(); useGfx(); { let n = 0; for (const _ of photos()) { boot.at(76 + n++ * 2, '给胖胖拍证件照'); await breathe(); } } A.mute(Boolean(mem.get('mute'))); apply(); world.setTime(3, true); $('resume').hidden = !mem.get('save'); if (mem.get('save')?.done) $('titleFar').hidden = true; if (mem.get('save')) { $('begin').classList.add('second'); $('begin').textContent = '重新出门'; }
$('title').hidden = false; $('hud').hidden = true; posture();
if (location.hostname === 'localhost' && new URLSearchParams(location.search).has('debug')) window.game = { get P() { return P; }, get S() { return S; }, get mode() { return mode; }, L, tap, keys, cam, world, adv, cat, trail, begin, finish, gull, chicks, step: (n) => { for (let i = 0; i < n && mode === 'play'; i++) { t += 1 / 60; play(1 / 60); } }, frames: (n) => { for (let i = 0; i < n; i++) frame(last + 33, true); } };
boot.at(81, '编译着色器'); await breathe(); await world.compile((n, all) => boot.at(81 + (n / all) * 14, `编译着色器 ${n}/${all}`)); boot.at(96, '开灯'); await breathe();
world.iris = 0; last = performance.now(); frame(last, true); boot.at(98, '开灯'); await breathe(); await boot.done(); wipe = { t: 0.42, fn: null }; requestAnimationFrame((n) => { last = n; frame(n); });
online.then((yes) => { connected = yes; if (!yes) { for (const b of [$('titlePass'), ...document.querySelectorAll('[data-do=paw], [data-do=pass]')]) b.hidden = true; return; } sea = new Sea(hear); if (mode !== 'title') sea.hi(myName(), S.hat); api('notes').then((d) => d.notes.forEach(addNote), () => {}); });
