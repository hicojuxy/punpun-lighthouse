// 胖胖的身体。体重三档：1 苗条，2 圆润，3 巨胖。
import { near, ground, slope, inside, local, WIND, sea } from './level.js';

export const GRAVITY = 28;
export const SPEED = [0, 7.2, 6.1, 5];
export const JUMP = [0, 2.95, 2.2, 1.45];    // 跳多高
export const BOUNCE = [0, 3.6, 6, 10.4];     // 弹多高：越重越高
export const RADIUS = [0, 0.42, 0.52, 0.66];
export const HEIGHT = 1.15;
export const STEP = 0.4;
const STEEP = 1.35;
export const lift = (h) => Math.sqrt(2 * GRAVITY * h);

export function spawn(p, weight = 1) {
  return { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, yaw: Math.PI, weight, grounded: true, floating: false, slam: 0, coyote: 0, want: 0, safe: { x: p.x, y: p.y, z: p.z }, safeFor: 0, on: null,
    able: null, form: null, stam: 100, stamMax: 100, rest: 0, spent: false, gliding: false, sliding: false, daze: 0, free: false }; // able 为空就是第一章：不能冲刺和滑翔
}

const ICE = { id: 'ice', ice: true }, EMBER = { id: 'ember' };
function floorAt(p, x, z, y) {
  let top = ground(x, z), on = null;
  if (p.form === 'ice' && top < 0 && y > -0.6) { top = 0; on = ICE; }
  if (p.form === 'fire') for (const q of sea.lava) if (top < q.y && y > q.y - 0.6 && Math.hypot(x - q.x, z - q.z) < q.r) { top = q.y; on = EMBER; }
  for (const s of near(x, z)) if (!s.off && s.y1 <= y + STEP && s.y1 > top && inside(s, x, z, RADIUS[p.weight] * 0.45)) { top = s.y1; on = s; }
  return [top, on];
}

// 把胖胖从墙里推出来
function pushOut(p) {
  const r = RADIUS[p.weight];
  for (const s of near(p.x, p.z)) {
    if (s.off || s.plank || p.y + STEP >= s.y1 || p.y + HEIGHT <= s.y0 || !inside(s, p.x, p.z, r)) continue;
    if (s.kind === 'cyl') {
      const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || 1e-3;
      p.x = s.x + (dx / d) * (s.r + r); p.z = s.z + (dz / d) * (s.r + r);
      continue;
    }
    const [a, b] = local(s, p.x, p.z);
    const cx = Math.max(-s.hx, Math.min(s.hx, a)), cz = Math.max(-s.hz, Math.min(s.hz, b));
    let na = a, nb = b;
    if (cx === a && cz === b) {
      if (s.hx - Math.abs(a) < s.hz - Math.abs(b)) na = Math.sign(a || 1) * (s.hx + r); else nb = Math.sign(b || 1) * (s.hz + r);
    } else {
      const d = Math.hypot(a - cx, b - cz);
      if (d >= r) continue;
      na = cx + ((a - cx) / d) * r; nb = cz + ((b - cz) / d) * r;
    }
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
    p.x = s.x + na * c + nb * n; p.z = s.z - na * n + nb * c;
  }
}

// 贴地猛冲一段（雷猫的闪身）：一小步一小步挪，撞墙就停
export function dash(p, dx, dz, dist) {
  let went = 0; for (; went < dist; went += 0.25) { const x = p.x + dx * 0.25, z = p.z + dz * 0.25; if (ground(x, z) - p.y > 0.5) break; p.x = Math.max(2 - sea.half, Math.min(sea.half - 2, x)); p.z = Math.max(2 - sea.half, Math.min(sea.half - 2, z)); const ox = p.x, oz = p.z; pushOut(p); p.y = Math.max(p.y, ground(p.x, p.z)); if (Math.hypot(p.x - ox, p.z - oz) > 0.2) break; }
  return went;
}

// input: { x, z } 是世界方向，长度不超过 1；jump、act 是“刚按下”，hold 是还按着跳
export function step(p, input, dt) {
  const events = [];
  const w = p.weight, able = p.able, push = Math.hypot(input.x, input.z);
  const tire = (n) => { p.rest = 0.7; if (p.free) return; p.stam = Math.max(0, p.stam - n * dt); if (!p.stam) p.spent = true; };
  if (able) {
    p.rest -= dt; p.daze = Math.max(0, p.daze - dt); if (p.rest <= 0 && (p.grounded || p.gliding)) p.stam = Math.min(p.stamMax, p.stam + (p.grounded ? 34 : 6) * dt); if (p.stam > 18) p.spent = false;
    p.draft = sea.drafts.find((d) => !d.off && p.y > d.y - 1 && p.y < d.up && Math.hypot(p.x - d.x, p.z - d.z) < d.r);
    if (able.glide && !p.grounded && !p.slam && p.coyote <= 0 && p.stam > 0) { // 空中按跳：张开桌布；风猫再按就扇一下
      if (input.jump) { if (!p.gliding) { p.gliding = true; events.push('open'); } else if (p.form !== 'wind') { p.gliding = false; events.push('close'); } input = { ...input, jump: false }; } else if (p.draft && !p.gliding && p.vy < 6) { p.gliding = true; events.push('open'); }
      if (p.gliding && input.act) { p.gliding = false; events.push('close'); if (p.form) input = { ...input, act: false }; }
    }
    if (p.grounded || p.floating) p.gliding = false;
    const [sx, sz, st] = p.grounded && !p.on ? slope(p.x, p.z) : [0, 0, 0], v = Math.hypot(p.vx, p.vz), down = st > 0.01 ? -(p.vx * sx + p.vz * sz) / st : 0;
    if (!p.sliding && able.glide !== undefined && input.run && p.grounded && !p.floating && st > 0.3 && down > 2.5) { p.sliding = true; events.push('slide'); } else if (p.sliding && (!input.run || p.floating || p.gliding || (p.grounded && v < 4.5 && st < 0.25))) p.sliding = false;
    if (p.sliding && p.grounded) { p.vx -= (sx * 17) * dt; p.vz -= (sz * 17) * dt; }
  }
  p.want = input.jump ? 0.13 : Math.max(0, p.want - dt);
  p.coyote = p.grounded ? 0.1 : Math.max(0, p.coyote - dt);

  if (p.slam > 0 && !p.grounded) { // 屁股墩：先顿一下，再砸下去
    p.slam += dt; p.vx = p.vz = 0; p.vy = p.slam < 0.18 ? 1 : -26;
  } else {
    let speed = p.floating ? 3 : SPEED[w], k = 1 - Math.exp(-dt * (p.grounded ? 14 : 5));
    if (able && p.gliding) { speed = p.form === 'wind' ? 12.5 : 9.8 - w * 0.4; k = 1 - Math.exp(-dt * 2.2); } else if (able) { p.dashing = Boolean(input.run && push > 0.1 && !p.spent && !p.floating && !p.windy); if (p.dashing) { speed *= p.on?.ice ? 1.8 : 1.6; if (p.grounded && !p.sliding) tire(able.glide === undefined ? 14 : 11); } if (!p.grounded) k = 1 - Math.exp(-dt * (able.glide === undefined ? 5 : 2.6)); else if (p.on?.ice) k = 1 - Math.exp(-dt * 4); }
    if (p.daze > 0) { p.vx *= Math.exp(-dt * 3); p.vz *= Math.exp(-dt * 3); }
    else if (p.sliding) { // 肚皮滑：坡给速度，摇杆只管拐弯
      const v = Math.hypot(p.vx, p.vz) || 1, tx = p.vx / v, tz = p.vz / v, side = input.x * -tz + input.z * tx, turn = side * 2.1 * dt, c = Math.cos(turn), n = Math.sin(turn), q = Math.min(19, v) * Math.exp(-dt * (p.on ? 0.9 : 0.35)); p.vx = (tx * c - tz * n) * q; p.vz = (tz * c + tx * n) * q; p.yaw = Math.atan2(p.vx, p.vz);
    } else { p.vx += (input.x * speed - p.vx) * k; p.vz += (input.z * speed - p.vz) * k; }
    if (push > 0.1 && !p.sliding && !(p.daze > 0)) {
      const turn = Math.atan2(input.x, input.z) - p.yaw;
      p.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 13));
    }
    if (p.want > 0 && p.coyote > 0) {
      p.vy = lift(p.floating ? 0.9 : JUMP[w]); p.grounded = p.floating = false; p.want = p.coyote = 0; p.rising = true; events.push('jump');
    } else if (input.act && !p.grounded && !p.floating) { p.slam = dt; events.push('tuck'); }
    if (p.rising && !input.hold && p.vy > 4) p.vy -= GRAVITY * 1.6 * dt; // 轻点跳得低
    if (p.vy <= 0) p.rising = false;
  }

  const windy = p.x > WIND.x0 && p.x < WIND.x1 && p.z > WIND.z0 && p.z < WIND.z1 && p.y > WIND.y0 && p.y < WIND.y1;
  p.windy = windy && !WIND.off;
  const mx = (p.vx - (p.windy ? WIND.push[w] : 0)) * dt, mz = p.vz * dt;
  const open = (x, z) => ground(x, z) - p.y <= (p.grounded ? Math.max(0.03, Math.hypot(x - p.x, z - p.z) * STEEP) : slope(x, z)[2] > STEEP ? 0 : 0.05);
  if (open(p.x + mx, p.z + mz)) { p.x += mx; p.z += mz; } else if (open(p.x + mx, p.z)) p.x += mx; else if (open(p.x, p.z + mz)) p.z += mz;
  p.x = Math.max(2 - sea.half, Math.min(sea.half - 2, p.x)); p.z = Math.max(2 - sea.half, Math.min(sea.half - 2, p.z));
  pushOut(p);

  const fell = p.y;
  if (p.gliding) { // 桌布兜住风；风猫按住跳就能一直往上飞
    const flap = p.form === 'wind' && input.hold && p.stam > 0, goal = p.draft ? 11 : flap ? 6 : [0, -1.6, -2.2, -3.6][w];
    p.vy += (goal - p.vy) * (1 - Math.exp(-dt * (p.draft || flap ? 3.2 : 5))); if (!p.draft) tire(flap ? 13 : 3.4); if (!p.stam) { p.gliding = false; events.push('close'); } p.flap = flap;
  } else p.vy = Math.max(-28, p.vy - GRAVITY * dt);
  if (p.vy > 0) for (const s of near(p.x, p.z)) if (!s.off && s.y0 >= p.y + HEIGHT - 0.1 && s.y0 < p.y + HEIGHT + p.vy * dt && inside(s, p.x, p.z, 0)) p.vy = 0;
  p.y += p.vy * dt;

  const [top, on] = floorAt(p, p.x, p.z, fell);
  const was = p.grounded;
  p.on = null;
  const [sx, sz, steep] = on ? [0, 0, 0] : slope(p.x, p.z);
  const sticky = was && p.vy <= 0 && p.y - top < (p.sliding || p.dashing ? 0.75 : 0.35);
  const hot = p.form !== 'fire' && sea.lava.some((q) => p.y < q.y && p.y > q.y - 3 && Math.hypot(p.x - q.x, p.z - q.z) < q.r && top < q.y - 0.3);
  if (!hot && p.vy <= 0 && (p.y <= top || sticky) && top > (w === 3 ? -0.45 : -0.75)) {
    p.y = top; p.on = on; p.floating = p.gliding = false;
    const slam = p.slam > 0;
    if (on?.bounce) {
      p.vy = lift(on.power ? on.power * (w === 3 ? 1.15 : 1) : BOUNCE[w]); p.gliding = false; p.grounded = false; p.slam = 0; p.coyote = 0; p.rising = false; events.push('bounce');
    } else if (steep > STEEP) { // 太陡，滑下去
      p.grounded = false; p.slam = 0; p.vy = -2; p.x -= (sx / steep) * 5 * dt; p.z -= (sz / steep) * 5 * dt;
    } else {
      if (!was) events.push(slam ? 'slam' : p.vy < -7 ? 'land' : 'step');
      p.vy = 0; p.grounded = true; p.slam = 0;
    }
  } else if (p.y < -0.3 && top <= -0.45 && w === 3) { // 胖猫浮在水上
    if (!p.floating) events.push('float');
    p.y = -0.3; p.vy = 0; p.grounded = p.floating = true; p.slam = 0;
  } else if (hot) { // 岩浆烫屁股，弹起来
    events.push('burn'); p.vy = 13; p.grounded = false; p.slam = 0; p.gliding = false;
  } else if (p.y < -0.75) {
    events.push('splash'); p.gliding = p.sliding = false;
    Object.assign(p, p.safe, { vx: 0, vy: 0, vz: 0, slam: 0, grounded: true });
  } else p.grounded = false;

  p.safeFor = p.grounded && !p.floating && !p.windy && p.y > 0.25 && !p.on?.id ? p.safeFor + dt : 0;
  if (p.safeFor > 0.25) { p.safe = { x: p.x, y: p.y, z: p.z }; p.safeFor = 0; }
  return events;
}
