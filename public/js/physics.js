// 胖胖的身体。体重三档：1 苗条，2 圆润，3 巨胖。
import { solids, ground, slope, inside, local, WIND, HALF } from './level.js';

export const GRAVITY = 28;
export const SPEED = [0, 7.2, 6.1, 5];
export const JUMP = [0, 2.95, 2.2, 1.45];    // 跳多高
export const BOUNCE = [0, 3.6, 6, 10.4];     // 弹多高：越重越高
export const RADIUS = [0, 0.42, 0.52, 0.66];
export const HEIGHT = 1.15;
export const STEP = 0.4;
const STEEP = 1.35;
const lift = (h) => Math.sqrt(2 * GRAVITY * h);

export function spawn(p, weight = 1) {
  return { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, yaw: Math.PI, weight, grounded: true, floating: false, slam: 0, coyote: 0, want: 0, safe: { x: p.x, y: p.y, z: p.z }, safeFor: 0, on: null };
}

function floorAt(p, x, z, y) {
  let top = ground(x, z), on = null;
  for (const s of solids) if (!s.off && s.y1 <= y + STEP && s.y1 > top && inside(s, x, z, RADIUS[p.weight] * 0.45)) { top = s.y1; on = s; }
  return [top, on];
}

// 把胖胖从墙里推出来
function pushOut(p) {
  const r = RADIUS[p.weight];
  for (const s of solids) {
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

// input: { x, z } 是世界方向，长度不超过 1；jump、act 是“刚按下”，hold 是还按着跳
export function step(p, input, dt) {
  const events = [];
  const w = p.weight;
  p.want = input.jump ? 0.13 : Math.max(0, p.want - dt);
  p.coyote = p.grounded ? 0.1 : Math.max(0, p.coyote - dt);

  if (p.slam > 0 && !p.grounded) { // 屁股墩：先顿一下，再砸下去
    p.slam += dt; p.vx = p.vz = 0; p.vy = p.slam < 0.18 ? 1 : -26;
  } else {
    const speed = p.floating ? 3 : SPEED[w], k = 1 - Math.exp(-dt * (p.grounded ? 14 : 5));
    p.vx += (input.x * speed - p.vx) * k; p.vz += (input.z * speed - p.vz) * k;
    if (Math.hypot(input.x, input.z) > 0.1) {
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
  p.x = Math.max(2 - HALF, Math.min(HALF - 2, p.x)); p.z = Math.max(2 - HALF, Math.min(HALF - 2, p.z));
  pushOut(p);

  const fell = p.y;
  p.vy = Math.max(-28, p.vy - GRAVITY * dt);
  if (p.vy > 0) for (const s of solids) if (!s.off && s.y0 >= p.y + HEIGHT - 0.1 && s.y0 < p.y + HEIGHT + p.vy * dt && inside(s, p.x, p.z, 0)) p.vy = 0;
  p.y += p.vy * dt;

  const [top, on] = floorAt(p, p.x, p.z, fell);
  const was = p.grounded;
  p.on = null;
  const [sx, sz, steep] = on ? [0, 0, 0] : slope(p.x, p.z);
  const sticky = was && p.vy <= 0 && p.y - top < 0.35;
  if (p.vy <= 0 && (p.y <= top || sticky) && top > (w === 3 ? -0.45 : -0.75)) {
    p.y = top; p.on = on; p.floating = false;
    const slam = p.slam > 0;
    if (on?.bounce) {
      p.vy = lift(BOUNCE[w]); p.grounded = false; p.slam = 0; p.coyote = 0; p.rising = false; events.push('bounce');
    } else if (steep > STEEP) { // 太陡，滑下去
      p.grounded = false; p.slam = 0; p.vy = -2; p.x -= (sx / steep) * 5 * dt; p.z -= (sz / steep) * 5 * dt;
    } else {
      if (!was) events.push(slam ? 'slam' : p.vy < -7 ? 'land' : 'step');
      p.vy = 0; p.grounded = true; p.slam = 0;
    }
  } else if (p.y < -0.3 && top <= -0.45 && w === 3) { // 胖猫浮在水上
    if (!p.floating) events.push('float');
    p.y = -0.3; p.vy = 0; p.grounded = p.floating = true; p.slam = 0;
  } else if (p.y < -0.75) {
    events.push('splash');
    Object.assign(p, p.safe, { vx: 0, vy: 0, vz: 0, slam: 0, grounded: true });
  } else p.grounded = false;

  p.safeFor = p.grounded && !p.floating && !p.windy && p.y > 0.25 && !p.on?.id ? p.safeFor + dt : 0;
  if (p.safeFor > 0.25) { p.safe = { x: p.x, y: p.y, z: p.z }; p.safeFor = 0; }
  return events;
}
