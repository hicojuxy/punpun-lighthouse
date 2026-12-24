// 第二章的玩法：变身、技能、灰团子、机关、宝箱、传送、点灯。main 把手柄、存档和界面交给它
import { T, group, ball, mesh, tube, paint } from './build.js';
import * as L from './level.js';
import * as F from './far.js';
import * as K from './farcast.js';
import * as Q from './quest.js';
import { Foes, KIND, ELEM, floor } from './foes.js';
import { Kit, FORMS, ORDER, PRICE } from './powers.js';
import { sfx, mood } from './audio.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), $ = (id) => document.getElementById(id), hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
const LOOKS = { flute: [0, 0xffffff], stove: [-1.1, 0xff8a3a], snow: [2.2, 0xffffff], glow: [0.0, 0xffffff], sky: [-0.25, 0xfff0c0] };

export function adventure(g) { // g：main 给的一把钥匙，P、S、t 都随时取最新的
  const { world, cat, cam, el } = g, scene = world.scene, land = world.far, kit = new Kit(), foes = new Foes(F.CAMPS), root = group(scene), bodies = new Map(), balls = new Map(), fxs = [], pops = [], out = [];
  let safe = 0, belly = 1, gray = 0, shot = null, race = null, combo = 0, calm = 0, spotted = 0, tip = '', boss = null, items = null, whale = null, wasOn = false, icons = {}, lastWay = null;
  const S = () => g.S.far, P = () => g.P, on = () => g.S.done && g.mode !== 'title' && g.mode !== 'end', lv = () => S().lv[P().form ?? 'cat'] ?? 0;

  // ---- 特效 ----
  const ringGeo = new T.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), add = (c, o = 0.8) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  function fx(m, life, fn) { m.castShadow = m.receiveShadow = false; m.traverse?.((o) => { o.castShadow = false; }); root.add(m); fxs.push({ m, life, max: life, fn }); return m; }
  function ring(x, y, z, c, r, life = 0.5, thick = 1) { for (let i = 0; i < thick; i++) { const m = new T.Mesh(ringGeo, add(c, 0.6)); m.position.set(x, y + 0.12 + i * 0.35, z); m.renderOrder = 4; fx(m, life + i * 0.08, (k) => { m.scale.set(0.3 + r * (1 - k * k), 1, 0.3 + r * (1 - k * k)); m.material.opacity = 0.6 * k; }); } }
  function burst(x, y, z, c, n = 12, power = 5, size = 0.5) { for (let i = 0; i < n; i++) { const m = new T.Sprite(new T.SpriteMaterial({ map: glowDot, color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending })), a = Math.random() * 6.28, q = 0.4 + Math.random() * 0.6, v = [Math.cos(a) * power * q, power * (0.3 + Math.random() * 0.8), Math.sin(a) * power * q]; m.position.set(x, y, z); fx(m, 0.5 + Math.random() * 0.4, (k, dt) => { v[1] -= 9 * dt; m.position.x += v[0] * dt; m.position.y += v[1] * dt; m.position.z += v[2] * dt; m.scale.setScalar(size * k); }); } }
  function bolt(a, b, c = 0xd9c0ff, w = 0.07) { const pts = [], n = 7; for (let i = 0; i <= n; i++) { const u = i / n, j = i && i < n ? 0.5 : 0; pts.push(a.map((v, k) => v + (b[k] - v) * u + (Math.random() - 0.5) * j)); } const m = tube(root, new T.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false }), pts, w); fx(m, 0.28, (k) => { m.material.opacity = k; }); }
  const glowDot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const k = c.getContext('2d'), q = k.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(0.4, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = q; k.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
  function slash() { const p = P(), c = p.form ? FORMS[p.form].color : 0xfff1c8, m = new T.Mesh(new T.RingGeometry(0.75, 1.45, 24, 1, -0.9, 1.8), add(c, 0.9)); combo = 1 - combo; m.position.set(p.x, p.y + 0.75, p.z); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2 + (combo ? 0.35 : -0.35), p.yaw - Math.PI / 2, 0); fx(m, 0.18, (k) => { m.material.opacity = k; m.scale.setScalar(1.35 - k * 0.35); }); }
  const pop = (x, y, z, text, cls = '') => { pops.push({ x, y, z, text, cls, life: 0.9, n: null }); if (pops.length > 24) pops.shift().n?.remove(); };

  // ---- 变身 ----
  function turn(id) {
    const p = P(), now = p.form ?? 'cat'; if (id === now || (id !== 'cat' && !S().forms.includes(id)) || g.mode !== 'play') return; if (now === 'cat') belly = p.weight; p.form = id === 'cat' ? null : id; p.weight = id === 'cat' ? belly : 1; p.gliding = false;
    cat.form(p.form); cat.squash = -0.35; const c = FORMS[id].color; ring(p.x, p.y, p.z, c, 2.6, 0.5, 2); burst(p.x, p.y + 0.8, p.z, c, 14, 4); sfx.form(ORDER.indexOf(id)); g.hint(`${FORMS[id].name}：${FORMS[id].note}`, 3.5); g.hud();
  }
  const cycle = () => { const have = ORDER.filter((f) => f === 'cat' || S().forms.includes(f)), i = have.indexOf(P().form ?? 'cat'); turn(have[(i + 1) % have.length]); };

  // ---- 受伤和晕倒 ----
  function heal(n) { const s = S(), was = s.hp; s.hp = Math.min(9, s.hp + n); if (s.hp > was) { pop(P().x, P().y + 1.9, P().z, `+${s.hp - was}`, 'good'); hud(); } }
  function hurt(n, x, z) {
    const p = P(), s = S(); if (safe > 0 || shot || g.mode !== 'play') return; s.hp -= n; safe = 1.1; calm = 0; const d = Math.hypot(p.x - x, p.z - z) || 1; p.vx = ((p.x - x) / d) * 8; p.vz = ((p.z - z) / d) * 8; if (p.grounded) { p.vy = 5; p.grounded = false; p.coyote = 0; } p.daze = 0.25; p.gliding = false; cam.shake = 0.18; cat.squash = 0.3; sfx.hurt(); pop(p.x, p.y + 1.8, p.z, `-${n}`, 'bad'); hud();
    if (s.hp <= 0) { s.hp = 9; race = null; g.enter(() => { goWay(s.last, true); g.hint('胖胖打了个盹，在石碑旁边醒了', 4); }); safe = 4; }
  }
  function goWay(id, quiet) { const w = F.WAYS.find((q) => q.id === id) ?? F.WAYS[0], p = P(); Object.assign(p, { x: w.x + 1.4, z: w.z + 1.2, vx: 0, vy: 0, vz: 0, slam: 0, gliding: false, sliding: false, grounded: true, stam: p.stamMax }); p.y = F.top(p.x, p.z); if (p.y < 0.3 || Math.abs(p.y - w.y) > 1.5) { p.x = w.x; p.z = w.z + 1.6; p.y = Math.max(w.y, F.top(p.x, p.z, w.y + 1)); } p.safe = { x: p.x, y: p.y, z: p.z }; cam.at.set(p.x, p.y + 1.2, p.z); if (!quiet) { const s = S(); s.last = id; s.hp = 9; } if (boss) { foes.list = foes.list.filter((f) => f.camp || F.where(f)?.id !== 'sky'); boss = null; } hud(); g.save(); }

  // ---- 开始、读档 ----
  function apply() {
    const s = S(), p = P(), yes = g.S.done; L.sea.half = yes ? F.FAR : L.HALF; F.DRAFTS.forEach((d) => { d.off = !yes || !s.glide || (d.need ? s.lamps.filter((l) => l !== 'sky').length < d.need : false); });
    for (const [id, t] of Object.entries(F.TASKS)) for (const q of t.at) q.solid.off = false; belly = p.weight; p.form = null; cat.form(null); if (yes) { p.able = { glide: s.glide }; p.stamMax = p.stam = Q.stamina(s); p.free = s.end; } race = null; boss = null; shot = null; foes.list = []; foes.back = {}; foes.shots = []; for (const c of F.CAMPS) foes.fill(c); wasOn = false; sync(); hud();
  }
  function sync() { // 把存档里的进度摆到场景里；远海没搭好就先不动
    if (!land.ready) return; const s = S(), yes = g.S.done; if (!items) stock();
    for (const l of F.LAMPS) land.lamps[l.id].set(yes && s.lamps.includes(l.id) ? 1 : 0); for (const w of F.WAYS) { land.ways[w.id].set(yes && s.ways.includes(w.id)); if (w.id === 'hub') land.ways.hub.visible = yes; } for (const [id, list] of Object.entries(land.tasks)) list.forEach((o, i) => o.set(s.tasks[id].includes(i))); for (const q of F.SHRINES) land.shrines[q.id].gem.visible = true;
    items.feathers.forEach((o, i) => { o.visible = yes && !s.feathers.includes(i); }); items.chests.forEach((o, i) => { o.lid.rotation.x = s.chests.includes(F.CHESTS[i].id) ? -1.9 : 0; }); items.letters.forEach((o, i) => { o.visible = yes && !s.letters.includes(i); }); items.snails.forEach((q, i) => { q.follow = false; const h = F.folk.snail, home = s.snails.includes(i); Object.assign(q, home ? { x: h.x + 1 + i * 0.6, z: h.z + 1.2 } : F.SNAILS[i]); q.y = L.ground(q.x, q.z); }); if (s.end && !whale) callWhale();
  }
  let making = null; const parts = {}; // 居民和道具也是一帧做一个，标题画面停留的工夫就做完了
  function* make() {
    const r = (parts.root = group(root)); r.visible = false; parts.folk = {}; for (const n of F.FOLK) { parts.folk[n.id] = K.folk(r, n); yield; }
    parts.feathers = F.FEATHERS.map((f) => { const o = K.feather(r); o.position.set(f.x, f.y, f.z); return o; }); yield; parts.chests = F.CHESTS.map((c) => K.chest(r, c)); yield; parts.letters = F.LETTERS.map((q) => { const o = K.letter(r); o.position.set(q.x, q.y + 0.7, q.z); return o; }); parts.snails = F.SNAILS.map((q) => ({ ...q, o: K.babySnail(r) })); yield;
    parts.gates = Array.from({ length: 9 }, () => { const o = K.gate(r); o.visible = false; return o; }); for (const k in KIND) { K.foe(null, k); yield; }
  }
  const stock = (all = true) => { making ??= make(); do { if (making.next().done) { items = parts; return; } } while (all); };
  function callWhale() { whale = K.whale(root); whale.scale.setScalar(1.15); }

  // ---- 点灯 ----
  function light(l) {
    const s = S(); s.lamps.push(l.id); shot = { t: 0, l, dur: 6.2 }; g.mode = 'show'; P().vx = P().vz = 0; $('hud').hidden = true; sfx.lamp(); g.save();
    if (s.lamps.filter((q) => q !== 'sky').length === 4) for (const d of F.DRAFTS) if (d.need) d.off = false;
  }
  function endShot() { const l = shot.l, s = S(); shot = null; $('hud').hidden = false; g.mode = 'play'; heal(9); hud(); g.save(); if (l.id === 'sky') { s.end = true; P().free = true; callWhale(); g.epilogue(); return; } const n = s.lamps.length; g.hint(n >= 4 ? '四座灯都亮了！云脚礁升起一道云梯' : `点亮了 ${n} 座远灯，还差 ${4 - n} 座就能上云顶`, 6); }
  function camera(c) { // 点灯时的镜头
    if (!shot) return false; const { l, t } = shot, a = 0.6 + t * 0.16 + (l.id === 'stove' ? 2.4 : l.id === 'sky' ? 2.2 : 0), d = 11 + t * 2.6; c.position.set(l.x + Math.sin(a) * d, l.y + 4 + t * 1.3, l.z + Math.cos(a) * d); c.lookAt(l.x, l.y + 5 + t * 0.7, l.z); return true;
  }

  // ---- 机关 ----
  function solve(id, i) {
    const s = S(), t = F.TASKS[id]; if (s.tasks[id].includes(i)) return; if (!s.forms.includes(Q.GIFT[id])) return; s.tasks[id].push(i); land.tasks[id]?.[i].set(true); const q = t.at[i], c = K.GLOW[id]; ring(q.x, q.y, q.z, c, 4, 0.7, 3); burst(q.x, q.y + 2, q.z, c, 20, 6, 0.7); id === 'flute' ? sfx.chime(i) : sfx.solve(); cam.shake = 0.15;
    const n = s.tasks[id].length; g.hint(n >= t.need ? `${t.name}都弄好了，去点${F.lamp[id].name}` : `${t.name} ${n}/${t.need}`, 4); hud(); g.save();
  }
  function useSkill() { const p = P(), had = kit.energy; if (kit.skill(p, foes, lv(), out, solve)) { cat.squash = -0.25; hud(); } else sfx.no(); return had; }
  function useBurst() { const p = P(); if (kit.energy < 100) { sfx.no(); g.hint('绝技还没攒满，多打几下灰团', 1.5); return; } kit.burst(p, foes, lv(), out); safe = Math.max(safe, 1); cam.shake = 0.3; if ((p.form ?? 'cat') === 'cat') { cat.squash = -0.4; g.hud(); } hud(); }

  // ---- 一步 ----
  function usable() { // 站在旁边能做的事
    const s = S(), p = P(), near = (o, r, h = 2) => far(p, o) < r && Math.abs(p.y - o.y) < h; if (!land.ready) return null;
    const n = F.FOLK.find((q) => near(q, 2.4)); if (n) return { text: `和${n.name}说话`, go: () => meet(n) };
    const q = F.SHRINES.find((o) => near(o, 2.3) && !s.forms.includes(o.id)); if (q) return { text: '摸一摸爪印晶石', go: () => { if (!s.met[Q.GUIDE[q.isle]]) return g.hint(`晶石轻轻亮了一下。先去问问${F.folk[Q.GUIDE[q.isle]].name}`, 4); s.forms.push(q.id); g.save(); turn(q.id); sfx.lamp(); g.banner(FORMS[q.id].name, `学会变身了，按 ${ORDER.indexOf(q.id) + 1} 切换`); } };
    const l = F.LAMPS.find((o) => near(o, 3, 2.5) && !s.lamps.includes(o.id)); if (l) return { text: `点亮${l.name}`, go: () => { if (l.id === 'sky' ? !s.king : !Q.solved(s, l.id)) return g.hint(l.id === 'sky' ? (s.lamps.length < 4 ? '灯芯是凉的，得先点亮另外四座' : '灰大王还挡在这儿') : `灯芯是凉的。还得先${F.TASKS[l.id].verb}`, 3); if (l.id !== 'sky' && foes.list.some((f) => far(f, l) < 9 && Math.abs(f.y - l.y) < 4)) return g.hint('灰团子还围着灯，先赶走它们', 3); light(l); } };
    const c = F.CHESTS.find((o) => near(o, 1.7, 1.5) && !s.chests.includes(o.id)); if (c) { const shut = c.camp && foes.alive(c.camp); return { text: shut ? '宝箱被灰团子看着' : '打开宝箱', go: () => { if (shut) return g.hint('先把附近的灰团子清干净', 2.5); s.chests.push(c.id); s.pearls += c.pearl; sfx.chest(); burst(c.x, c.y + 0.7, c.z, 0xffd35a, 22, 5, 0.6); pop(c.x, c.y + 1.6, c.z, `珍珠 +${c.pearl}`, 'gold'); items.chests[F.CHESTS.indexOf(c)].opening = 1; heal(2); hud(); g.save(); } }; }
    return null;
  }
  function meet(n) {
    const s = S(), p = P(), o = items.folk[n.id]; p.yaw = Math.atan2(n.x - p.x, n.z - p.z); if (n.id !== 'seal') o.rotation.y = Math.atan2(p.x - n.x, p.z - n.z); p.vx = p.vz = 0;
    g.say(n.name, Q.words[n.id](s), () => {
      const first = !s.met[n.id]; if (n.id !== 'sheep' || s.lamps.filter((l) => l !== 'sky').length === 4) s.met[n.id] = true; const r = Q.REWARD[n.id]; if (r && !s.paid[n.id] && r[1](s)) { s.paid[n.id] = true; s.pearls += r[0]; sfx.chest(); g.hint(`${n.name}送你 ${r[0]} 颗珍珠`, 4); }
      else if (n.id === 'swift' && !s.glide) { s.glide = true; p.able = { glide: true }; for (const d of F.DRAFTS) d.off = Boolean(d.need); g.banner('桌布滑翔', '空中再按一次跳，张开'); sfx.lamp(); }
      else if (n.id === 'fox' && !first) g.shop(); else if (n.id === 'seal') g.ask('肚皮滑雪', '七道门，二十四秒。按住 Shift 贴地滑。', '开始', () => startRace('slide')); else if (n.id === 'rabbit' && s.forms.includes('wind')) g.ask('竹林飞圈', '九个圈，四十秒。用风铃猫，张开翅膀后按住跳往上飞。', '开始', () => startRace('rings')); hud(); g.save();
    }, n.id);
  }
  function startRace(id) { const r = F.RACES[id], p = P(); Object.assign(p, { x: r.from.x, y: r.from.y, z: r.from.z, vx: 0, vy: 0, vz: 0, grounded: true, stam: p.stamMax }); if (id === 'rings' && p.form !== 'wind') turn('wind'); race = { id, r, i: 0, t: -1.5 }; const q = r.gates[0]; p.yaw = Math.atan2(q.x - p.x, q.z - p.z); cam.yaw = p.yaw + Math.PI; items.gates.forEach((o, i) => { const e = r.gates[i], n = r.gates[i + 1] ?? r.gates[i - 1]; o.visible = Boolean(e); if (e) { o.position.set(e.x, e.y + (id === 'slide' ? 0.4 : 0), e.z); o.rotation.y = Math.atan2(n.x - e.x, n.z - e.z); } }); }
  function endRace(ok) { const s = S(), { id, t, r } = race; race = null; items.gates.forEach((o) => { o.visible = false; }); $('timer').hidden = true; if (!ok) { g.hint('超时了，回去再找它试一次', 4); sfx.no(); return; } const best = !s.best[id] || t < s.best[id]; if (best) s.best[id] = t; sfx.can(); g.banner(`${t.toFixed(1)} 秒`, s.paid[id === 'slide' ? 'seal' : 'rabbit'] ? (best ? '新纪录' : r.name) : '过关了，回去领奖'); g.save(); }

  function play(dt, input) {
    const p = P(), s = S(); if (!on()) return; if (!wasOn && land.ready) { wasOn = true; sync(); } safe = Math.max(0, safe - dt); calm += dt; kit.tick(dt, p, foes, out); p.stamMax = Q.stamina(s);
    if (input.skill) useSkill(); if (input.burst) useBurst(); if (kit.drop && !p.grounded && !p.slam && p.vy < 1) p.slam = 0.01; if (input.form) input.form === 'next' ? cycle() : turn(ORDER[input.form - 1]);
    foes.update(dt, p, out, g.mode !== 'play' || Boolean(shot)); events(); if (!land.ready) return;
    if (calm > 12 && s.hp < 9) { calm = 9; heal(1); }
    F.FEATHERS.forEach((f, i) => { if (!s.feathers.includes(i) && far(p, f) < 1.3 && Math.abs(p.y + 0.6 - f.y) < 1.7) { s.feathers.push(i); items.feathers[i].visible = false; sfx.fish(i); burst(f.x, f.y, f.z, 0xffd35a, 10, 3); p.stam = p.stamMax; const n = s.feathers.length; g.hint(n % 5 ? `月光羽毛 ${n} 根，再有 ${5 - (n % 5)} 根长力气` : '力气上限变长了！', 3); hud(); g.save(); } });
    F.LETTERS.forEach((f, i) => { if (!s.letters.includes(i) && far(p, f) < 1.3 && Math.abs(p.y - f.y) < 1.8) { s.letters.push(i); items.letters[i].visible = false; sfx.fish(i + 2); g.hint(`捡到一封信，${s.letters.length}/${F.LETTERS.length}${s.letters.length === F.LETTERS.length ? '，去还给小剪' : ''}`, 3); g.save(); } });
    for (const w of F.WAYS) if (far(p, w) < 2.2 && Math.abs(p.y - w.y) < 2) { if (!s.ways.includes(w.id)) { s.ways.push(w.id); land.ways[w.id].set(true); ring(w.x, w.y, w.z, 0x6fe3ff, 3, 0.7, 3); sfx.solve(); g.hint(`${w.name}的石碑亮了，打开地图就能传送过来`, 4); g.save(); } if (lastWay !== w.id) { lastWay = w.id; s.last = w.id; heal(9); } } else if (lastWay === w.id && far(p, w) > 5) lastWay = null;
    items.snails.forEach((q, i) => { if (!q.follow) return; const d = far(p, q), gap = 1.6 + i * 0.7; if (d > gap) { const k = Math.min(1, (dt * Math.min(7, (d - gap) * 3)) / d); q.x += (p.x - q.x) * k; q.z += (p.z - q.z) * k; q.yaw = Math.atan2(p.x - q.x, p.z - q.z); } const y = floor(q.x, q.z, p.y); q.y += (Math.max(0, y) - q.y) * Math.min(1, dt * 8); if (far(q, F.folk.snail) < 4) { q.follow = false; s.snails.push(i); sfx.chick(); g.hint(s.snails.length === 3 ? '三只都到家了，去和慢慢说一声' : '小蜗牛到家了', 4); g.save(); } });
    if (race) { race.t += dt; const e = $('timer'); e.hidden = false; e.textContent = race.t < 0 ? '预备……' : `${(race.r.time - race.t).toFixed(1)} 秒　${race.i}/${race.r.gates.length}`; const q = race.r.gates[race.i]; if (race.t > 0 && far(p, q) < race.r.r && Math.abs(p.y - q.y) < (race.id === 'slide' ? 5 : 2.8)) { items.gates[race.i].visible = false; sfx.fish(race.i); burst(q.x, q.y, q.z, 0xffdc77, 12, 4); race.i++; if (race.i >= race.r.gates.length) endRace(true); } else if (race.t > race.r.time) endRace(false); }
    if (!s.king && !boss && s.lamps.length >= 4 && far(p, F.ARENA) < 10 && Math.abs(p.y - F.ARENA.y) < 4 && p.grounded) { boss = foes.crown(['fire', 'ice', 'bolt']); Object.assign(boss, { hop: 14, vy: 0, st: 'leap', goal: { x: boss.x, z: boss.z } }); g.banner('灰大王', '壳是什么颜色，就用什么样子打'); sfx.roar(); } if (boss && F.where(p)?.id !== 'sky') { foes.list = foes.list.filter((f) => f.camp || f !== boss); boss = null; hud(); }
  }
  function events() {
    const p = P(), s = S(); while (out.length) { const e = out.shift(), f = e.f, r = f ? KIND[f.kind].r : 0;
      if (e.t === 'hurt') hurt(e.n, e.x, e.z);
      if (e.t === 'hit') { calm = 0; const y = f.y + r * 2 + 0.5 + (KIND[f.kind].fly ?? 0) + (f.kind === 'king' ? 2 : 0); pop(f.x + (Math.random() - 0.5) * 0.6, y, f.z, String(e.n), e.elem ?? ''); if (e.word) pop(f.x, y + 0.6, f.z, e.word, 'word'); sfx.hit(); burst(f.x, f.y + r, f.z, e.elem ? ELEM[e.elem].color : 0xfff1c8, 4, 3, 0.35); }
      if (e.t === 'die') { world.puff(f.x, f.y + r, f.z, f.kind === 'king' ? 40 : 10, 0x5d5575, 3 + r, 0.25 + r * 0.12); burst(f.x, f.y + r, f.z, 0xffe9a0, 10, 4); s.pearls += e.pearl; kit.gain(9); pop(f.x, f.y + r * 2 + 1.2, f.z, `珍珠 +${e.pearl}`, 'gold'); sfx.die(); if (Math.random() < 0.3 && s.hp < 9) heal(1); if (f.kind === 'king') { s.king = true; boss = null; foes.list = foes.list.filter((q) => q.camp); g.banner('灰散了', '云顶灯就在台子边上'); sfx.win(); cam.shake = 0.6; } hud(); g.save(); }
      if (e.t === 'clear') { sfx.solve(); if (F.CHESTS.some((c) => c.camp === e.camp && !s.chests.includes(c.id))) g.hint('这一窝清干净了，宝箱可以开了', 3); if (e.camp === 's2' && !s.spa) { s.spa = true; g.hint('温泉清净了，去告诉泡泡', 4); g.save(); } }
      if (e.t === 'crack') { ring(f.x, f.y, f.z, 0xffffff, 6, 0.6, 4); burst(f.x, f.y + 2, f.z, ELEM[f.lastShell]?.color ?? 0xffffff, 30, 9, 0.8); sfx.crash(); cam.shake = 0.5; g.hint('壳碎了，趁它晕着快打！', 2.5); }
      if (e.t === 'shell') { f.lastShell = f.shell; sfx.roar(); g.hint(`灰大王套上了${ELEM[f.shell].name}壳，换${FORMS[f.shell].name}`, 5); }
      if (e.t === 'slam') { ring(e.x, e.y, e.z, 0xc9b8e8, e.r, 0.45, 2); world.puff(e.x, e.y, e.z, 10, 0x8a80a0, 3, 0.3); sfx.slam(2); if (far(p, e) < 14) cam.shake = Math.max(cam.shake, e.king ? 0.4 : 0.18); }
      if (e.t === 'spot' && g.t > spotted) { spotted = g.t + 1.5; sfx.spot(); } if (e.t === 'spot') pop(f.x, f.y + r * 2 + 0.8, f.z, '！', 'word'); if (e.t === 'spit') sfx.swat();
      if (e.t === 'fizz') world.puff(e.x, e.y, e.z, 3, 0x6a6084, 1.5, 0.14); if (e.t === 'boom') { const c = ELEM[e.elem].color; ring(e.x, e.y - 0.3, e.z, c, 2.4, 0.4); burst(e.x, e.y, e.z, c, 18, 6, 0.7); sfx.boom(); if (e.elem === 'fire') for (const q of F.TASKS.stove.at) if (Math.hypot(e.x - q.x, e.z - q.z) < 2.6 && Math.abs(e.y - q.y) < 4) solve('stove', q.i); }
      if (e.t === 'cast') { const c = FORMS[e.id].color; sfx.cast(e.id); if (e.r) ring(e.x, e.y, e.z, c, e.r, 0.45, 2); if (e.id === 'bolt') { bolt([e.from.x, e.from.y + 0.7, e.from.z], [p.x, p.y + 0.7, p.z], 0xe2cfff, 0.12); burst(p.x, p.y + 0.7, p.z, c, 14, 5); safe = Math.max(safe, 0.35); } if (e.id === 'wind') burst(e.x, e.y, e.z, c, 24, 6); if (e.id === 'ice') { burst(e.x, e.y + 0.4, e.z, 0xd9f5ff, 26, 7, 0.6); } if (e.id === 'cat') { cat.meowing = 0.6; g.meow(); } }
      if (e.t === 'burst') { const c = FORMS[e.id].color; sfx.burst(e.id); if (e.r) ring(e.x, e.y, e.z, c, e.r, 0.7, 3); burst(e.x, e.y + 1, e.z, c, 40, 10, 0.9); if (e.path) for (let i = 1; i < e.path.length; i++) { bolt(e.path[i - 1], e.path[i], 0xe9d9ff, 0.14); bolt([e.path[i][0], e.path[i][1] + 14, e.path[i][2]], e.path[i], 0xc9a0ff, 0.1); } if (e.id === 'wind' || e.id === 'ice') aura(kit.auras.at(-1), c); }
    }
  }
  function aura(a, c) { if (!a) return; if (a.id === 'wind') { const m = new T.Mesh(new T.CylinderGeometry(3.4, 0.7, 7, 24, 1, true), K.windMat); m.renderOrder = 4; fx(m, a.life, (k) => { m.position.set(a.x, floor(a.x, a.z, a.y + 1) + 3.5, a.z); m.rotation.y += 0.25; const q = Math.min(1, k * 6); m.scale.set(q, 1, q); }); for (let i = 0; i < 3; i++) { const r = new T.Mesh(ringGeo, add(c, 0.5)); fx(r, a.life, () => { const h = (g.t * 1.4 + i / 3) % 1; r.position.set(a.x, floor(a.x, a.z, a.y + 1) + h * 6, a.z); r.scale.setScalar(0.8 + h * 2.8); }); } } else for (let i = 0; i < 46; i++) { const m = new T.Sprite(new T.SpriteMaterial({ map: glowDot, color: 0xe6f8ff, transparent: true, depthWrite: false })), q = Math.random() * 6.28, r = 1 + Math.random() * 5.6, s = Math.random(); fx(m, a.life, (k) => { const h = (s + g.t * 0.9) % 1, u = q + g.t * 1.6; m.position.set(a.x + Math.cos(u) * r, a.y + 5 * (1 - h), a.z + Math.sin(u) * r); m.scale.setScalar(0.32 * Math.min(1, k * 5)); }); } }
  // main 里走一步后的事件
  function moved(e) {
    const p = P(); if (e === 'open') { sfx.open(); if (!S().met.flown) { S().met.flown = true; g.hint(g.touch ? '摇杆控制方向，再按跳收起来' : 'WASD 控制方向，再按空格收起来', 4); } } if (e === 'close') sfx.close(); if (e === 'slide') { sfx.slide(); cat.squash = 0.2; } if (e === 'burn') { hurt(1, p.x - p.vx, p.z - p.vz); sfx.boom(); burst(p.x, p.y, p.z, 0xff7a2a, 16, 6); g.hint('岩浆烫屁股！炉火猫才踩得住', 3); } if (e === 'splash') { S().hp = Math.max(1, S().hp - 1); hud(); }
    if (e === 'slam') { const drop = kit.drop ?? 0; kit.drop = 0; const n = foes.area({ ...p, push: 1.4 }, 1.4 + p.weight * 0.9 + (drop ? 3 : 0), (1.5 + p.weight * 1.6) * (1 + (S().lv.cat ?? 0) * 0.35) + drop, null, out, 2.5); if (n) kit.gain(7); if (drop) { ring(p.x, p.y, p.z, 0xffc76a, 7, 0.7, 4); cam.shake = 0.6; belly = 3; } }
    if (e === 'bounce') { const i = F.SHROOMS.findIndex((s) => far(s, p) < s.r + 0.3 && Math.abs(s.y + s.h - p.y) < 0.6); if (i >= 0 && land.caps?.[i]) land.caps[i].kick = 1; }
  }
  const claw = () => { slash(); kit.claw(P(), foes, lv(), out); };
  const call = () => { items?.snails.forEach((q, i) => { if (!S().snails.includes(i) && !q.follow && far(P(), q) < 6) { q.follow = true; sfx.chick(); g.hint('小蜗牛跟上来了，带它回去找慢慢', 4); } }); };

  // ---- 画面 ----
  function draw(dt, t) {
    const p = P(), s = S(), yes = g.S.done && g.mode !== 'title', w = yes ? F.where(p)?.id : null; if (land.ready && !items) { yes ? sync() : stock(false); } if (items) items.root.visible = yes;
    const dull = yes && w && F.lamp[w] && !s.lamps.includes(w) ? 1 : 0; if (shot) { shot.t += dt; const k = Math.max(0, Math.min(1, (shot.t - 1.4) / 1.6)); land.lamps[shot.l.id].set(k); gray += ((k > 0 ? 0 : 1) - gray) * Math.min(1, dt * 1.4); if (k > 0 && !shot.boom) { shot.boom = true; ring(shot.l.x, shot.l.y + 5, shot.l.z, K.GLOW[shot.l.id], 30, 2.2, 5); burst(shot.l.x, shot.l.y + 6, shot.l.z, K.GLOW[shot.l.id], 60, 14, 1.2); sfx.win(); g.banner(shot.l.name, Q.LAMP_WORDS[shot.l.id]); } if (shot.t > shot.dur) endShot(); } else gray += (dull * 0.85 - gray) * Math.min(1, dt * 1.2); world.post.mix.uniforms.gray.value = gray;
    const m = world.motes.uniforms, look = LOOKS[w] ?? LOOKS.flute; m.fall.value += (look[0] - m.fall.value) * Math.min(1, dt * 2); if (Math.abs(look[0])) m.tint.value.setHex(look[1]);
    if (yes && !shot) { if (g.mode === 'play') s.sun = (s.sun + dt / 840) % 1; const c = 6 * (0.5 - 0.5 * Math.cos(s.sun * 6.2832)); world.setTime(w === 'glow' ? 4.7 : w === 'sky' ? 3.2 : w === 'stove' ? Math.max(2.6, c) : c); } mood(w && F.lamp[w] ? w : null, Boolean(boss) || foes.list.some((f) => f.st !== 'idle' && far(f, p) < 14 && yes));
    for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.life -= dt; if (f.life <= 0) { f.m.removeFromParent(); f.m.material?.dispose?.(); if (f.m.geometry && f.m.geometry !== ringGeo && !f.m.isSprite) f.m.geometry.dispose(); fxs.splice(i, 1); } else f.fn(f.life / f.max, dt); }
    if (!yes || !items) return; const seen = new Set(), show = (o, x, z, d) => { o.visible = far(p, { x, z }) < d; return o.visible; };
    for (const f of foes.list) { if (far(p, f) > 75) continue; seen.add(f.id); let b = bodies.get(f.id); if (!b) { b = K.foe(root, f.kind); bodies.set(f.id, b); b.scale.setScalar(0.01); b.grow = 0; } b.grow = Math.min(1, b.grow + dt * 3); const k = f.flash > 0 ? 1.18 : 1, wob = Math.sin(t * (f.walk ? 11 : 3) + f.id), low = f.st === 'wind' ? 0.72 : 1; b.position.set(f.x, f.y + (f.hop ?? 0) + (f.walk && !KIND[f.kind].fly ? Math.abs(wob) * 0.18 * b.r : 0), f.z); b.rotation.y = f.yaw + (f.stun > 0 ? Math.sin(t * 20) * 0.15 : 0); b.scale.setScalar(b.grow); const cold = f.frozen > 0; b.body.scale.set(k * (1 + (1 - low) * 0.6), k * low * (1 + (cold ? 0 : wob * 0.04)), k * (1 + (1 - low) * 0.6)); if (b.wings) { b.body.position.y = 1.7 + Math.sin(t * 3 + f.id) * 0.2; b.wings.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * Math.sin(t * 16) * 0.6; }); } b.ice.visible = cold; b.shell.visible = Boolean(f.shell); if (f.shell) { b.shell.material.color.setHex(ELEM[f.shell].color); b.shell.rotation.y = t; } if (f.waves) for (const q of f.waves) { q.m ??= fx(new T.Mesh(ringGeo, add(0xd8c0ff, 0.9)), 3, () => { q.m.position.set(q.x, F.ARENA.y + 0.25, q.z); q.m.scale.set(q.r, 1, q.r); q.m.visible = q.r < 16.5; }); } }
    for (const [id, b] of bodies) if (!seen.has(id)) { b.removeFromParent(); b.shell.material.dispose(); bodies.delete(id); }
    for (const q of foes.shots) { let b = balls.get(q); if (!b) { b = group(root); const c = q.mine ? 0xffa040 : 0x6a6084; if (q.mine) { const m = mesh(b, new T.SphereGeometry(0.28, 12, 10), new T.MeshBasicMaterial({ color: 0xffd070 })); m.castShadow = false; K.halo(b, 0xff7a20, 2.2); } else { ball(b, c, 0, 0, 0, 0.24); K.halo(b, 0xb090ff, 1).material.opacity = 0.35; } balls.set(q, b); } b.position.set(q.x, q.y, q.z); if (q.mine && Math.random() < 0.6) burst(q.x, q.y, q.z, 0xff8a30, 1, 1.2, 0.5); } for (const [q, b] of balls) if (!foes.shots.includes(q)) { b.removeFromParent(); balls.delete(q); }
    F.FOLK.forEach((n, i) => { const o = items.folk[n.id]; if (show(o, n.x, n.z, 62)) o.scale.y = 1 + Math.sin(t * 2.3 + i) * 0.025; }); items.feathers.forEach((o, i) => { if (s.feathers.includes(i)) return; const f = F.FEATHERS[i]; if (show(o, f.x, f.z, 70)) { o.rotation.y = t * 1.6 + i; o.position.y = f.y + Math.sin(t * 2 + i) * 0.14; } }); items.chests.forEach((o, i) => { if (show(o, F.CHESTS[i].x, F.CHESTS[i].z, 70) && o.opening) { o.lid.rotation.x += (-1.9 - o.lid.rotation.x) * Math.min(1, dt * 7); if (o.lid.rotation.x < -1.85) o.opening = 0; } }); items.letters.forEach((o, i) => { if (!s.letters.includes(i) && show(o, F.LETTERS[i].x, F.LETTERS[i].z, 60)) { o.rotation.y = t * 1.3 + i; o.position.y = F.LETTERS[i].y + 0.75 + Math.sin(t * 2.2 + i) * 0.1; } }); for (const q of items.snails) if (show(q.o, q.x, q.z, 60)) { q.o.position.set(q.x, q.y, q.z); q.o.rotation.y = q.yaw ?? 1; q.o.scale.z = 1 + Math.sin(t * 5 + q.i) * 0.07; } if (race) items.gates.forEach((o, i) => { o.mat.color.setHex(i === race.i ? 0xffdc77 : 0x9adfd0); o.mat.opacity = i === race.i ? 0.95 : 0.35; });
    if (whale) { const a = t * 0.045, r = 74; whale.position.set(Math.cos(a) * r, 47 + Math.sin(t * 0.3) * 4, Math.sin(a) * r); whale.rotation.set(Math.sin(t * 0.3 + 1.5) * 0.08, -a, 0.12); whale.fins.forEach((f, i) => { f.rotation.z = (i ? 1 : -1) * (0.15 + Math.sin(t * 0.9) * 0.28); }); }
    if (p.sliding && p.grounded && Math.random() < 0.5) world.puff(p.x, p.y, p.z, 1, w === 'snow' ? 0xffffff : 0xfff4dc, 2, 0.2); if (p.dashing && p.grounded && Math.random() < 0.12) world.puff(p.x, p.y, p.z, 1, 0xfff4dc, 1, 0.13); if (p.on?.ice && Math.hypot(p.vx, p.vz) > 1 && g.t > (cat.frost ?? 0)) { cat.frost = g.t + 0.09; const m = new T.Mesh(new T.CylinderGeometry(0.8, 0.7, 0.1, 7), frostM); m.position.set(p.x, -0.02, p.z); m.rotation.y = Math.random() * 3; fx(m, 2.2, (k) => { m.scale.setScalar(Math.min(1, k * 4) * Math.min(1, (1 - k) * 12 + 0.4)); }); }
    cat.root.visible &&= !(safe > 0.05 && safe < 1.1 && Math.sin(t * 40) > 0.3);
  }
  const frostM = paint({ color: 0xdaf4ff, emissive: 0x6fc4f0, emissiveIntensity: 0.2 }); frostM.dispose = () => {};

  // ---- 界面 ----
  const v3 = new T.Vector3(); let dom = null;
  function face(id) { return (icons[id] ??= g.portrait(id)); }
  function build() {
    dom = { hp: $('lives'), forms: $('forms'), skill: $('skill'), burst: $('burst'), stam: $('stamina'), boss: $('boss') }; dom.hp.replaceChildren(...Array.from({ length: 9 }, () => el('i')));
    dom.forms.replaceChildren(...ORDER.map((id, i) => { const b = el('button', { onclick: () => g.tapForm(i + 1) }, el('img', { src: face(id), alt: FORMS[id].name }), el('kbd', { textContent: String(i + 1) })); b.dataset.id = id; b.style.setProperty('--c', hex(FORMS[id].color)); return b; }));
  }
  function hud() {
    const yes = g.S.done; $('far').hidden = !yes; $('hud').classList.toggle('far', yes); if (!yes) return; if (!dom) build(); g.lampRow(); const s = S(), id = P().form ?? 'cat'; dom.hp.querySelectorAll('i').forEach((n, i) => { n.className = i < s.hp ? 'on' : ''; }); dom.hp.setAttribute('aria-label', `体力 ${s.hp}，共 9 格`); for (const b of dom.forms.children) { b.hidden = b.dataset.id !== 'cat' && !s.forms.includes(b.dataset.id); b.setAttribute('aria-pressed', b.dataset.id === id); } dom.forms.hidden = !s.forms.length; $('pearls').querySelector('b').textContent = s.pearls; for (const b of [dom.skill, dom.burst]) b.style.setProperty('--c', hex(FORMS[id].color)); dom.skill.querySelector('b').textContent = FORMS[id].skill.name; dom.burst.querySelector('b').textContent = FORMS[id].burst.name;
  }
  function overlay() { // 每帧都变的：冷却、力气、头顶血条、飘字
    if (!g.S.done || !dom) { return; } const p = P(), id = p.form ?? 'cat', cd = kit.cd[id] ?? 0, c = world.camera, set = (n, k, v) => { if (n.dataset[k] !== v) { n.dataset[k] = v; n.style.setProperty(`--${k}`, v); } }; set(dom.skill, 'cd', (cd / FORMS[id].skill.cd).toFixed(2)); const e = dom.skill.querySelector('em'), txt = cd > 0 ? cd.toFixed(cd < 1 ? 1 : 0) : ''; if (e.textContent !== txt) e.textContent = txt; set(dom.burst, 'cd', (1 - kit.energy / 100).toFixed(2)); dom.burst.classList.toggle('full', kit.energy >= 100);
    const tired = p.stam < p.stamMax - 0.5 && !p.free; dom.stam.hidden = !tired || g.mode !== 'play'; if (tired) { v3.set(p.x, p.y + 1, p.z).project(c); dom.stam.style.transform = `translate(${((v3.x + 1) / 2) * innerWidth + 62}px, ${((1 - v3.y) / 2) * innerHeight - 40}px)`; set(dom.stam, 'k', (p.stam / p.stamMax).toFixed(2)); dom.stam.classList.toggle('low', p.stam < 25 || p.spent); }
    dom.boss.hidden = !boss; if (boss) set(dom.boss, 'k', (Math.max(0, boss.hp) / boss.max).toFixed(3));
    for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.life -= 1 / 60; if (q.life <= 0) { q.n?.remove(); pops.splice(i, 1); continue; } if (!q.n) { q.n = el('div', { className: `pop ${q.cls}`, textContent: q.text }); $('pops').append(q.n); } v3.set(q.x, q.y + (0.9 - q.life) * 1.3, q.z).project(c); q.n.style.visibility = v3.z < 1 ? '' : 'hidden'; q.n.style.opacity = Math.min(1, q.life * 3); q.n.style.transform = `translate(${((v3.x + 1) / 2) * innerWidth}px, ${((1 - v3.y) / 2) * innerHeight}px) translate(-50%,-50%) scale(${1 + Math.max(0, q.life - 0.75) * 3})`; }
  }
  const names = () => { if (!g.S.done || !items) return []; const p = P(), list = F.FOLK.filter((q) => far(p, q) < 9 && Math.abs(p.y - q.y) < 6).map((q) => [q, 2.5, q.name]); for (const f of foes.list) if (f.kind !== 'king' && f.hp < f.max && far(p, f) < 18) list.push([f, KIND[f.kind].r * 2 + 0.6 + (KIND[f.kind].fly ?? 0), '', f.hp / f.max, f.mark]); return list; };

  return { apply, sync, play, draw, camera, usable, moved, claw, call, hud, overlay, names, turn, cycle, goWay, face, kit, foes, hurt, solve, light, hearts: heal, aim: () => (race ? [race.r.name, race.r.gates[race.i]] : Q.aim(S(), P())), get on() { return on(); }, get shot() { return shot; }, get boss() { return boss; }, get items() { return items; }, get race() { return race; }, startRace, price: (id) => PRICE[S().lv[id] ?? 0] ?? null, get belly() { return belly; } };
}
