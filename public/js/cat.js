import { T, C, group, ball, box, cyl, ring } from './build.js';

export function hat(p, id) {
  const g = group(p, 0, 0.36, -0.02);
  if (id === 'cap') { cyl(g, C.white, 0, 0.13, 0, 0.36, 0.3, 0.17); cyl(g, C.ink, 0, 0.03, 0.05, 0.32, 0.33, 0.07); ball(g, C.honey, 0, 0.12, 0.33, 0.055); }
  if (id === 'straw') { cyl(g, 0xf2cf7a, 0, 0.02, 0, 0.58, 0.62, 0.05, 14); cyl(g, 0xf2cf7a, 0, 0.14, 0, 0.27, 0.32, 0.22); cyl(g, C.red, 0, 0.07, 0, 0.325, 0.33, 0.07); }
  if (id === 'crown') { cyl(g, C.honey, 0, 0.08, 0, 0.3, 0.27, 0.16, 8); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; cyl(g, C.honey, Math.sin(a) * 0.27, 0.24, Math.cos(a) * 0.27, 0, 0.08, 0.2, 5); ball(g, i % 2 ? C.red : C.blue, Math.sin(a) * 0.27, 0.35, Math.cos(a) * 0.27, 0.035); } }
  return g;
}

// 奶油橘配白的英短：短腿、大脸、常年皱眉、尾巴一圈圈
export class Cat {
  constructor(scene, { ghost = false } = {}) {
    this.root = group(scene); this.tilt = group(this.root); this.body = group(this.tilt);
    const b = this.body;
    ball(b, C.fur, 0, 0.6, -0.1, 0.4, 0.38, 0.56, 2);
    ball(b, C.white, 0, 0.53, 0.06, 0.385, 0.37, 0.5, 2);
    ball(b, C.fur, 0, 0.72, -0.28, 0.33, 0.29, 0.38, 2);
    for (const z of [-0.42, -0.24, -0.06]) box(b, C.stripe, 0, 0.955 + (z + 0.24) * -0.08, z, 0.3, 0.05, 0.07);
    this.legs = [[-0.2, 0.26], [0.2, 0.26], [-0.21, -0.36], [0.21, -0.36]].map(([x, z]) => {
      const l = group(b, x, 0.36, z);
      cyl(l, z < 0 ? C.fur : C.white, 0, -0.14, 0, 0.115, 0.1, 0.3, 8); ball(l, C.white, 0, -0.28, 0.05, 0.12, 0.085, 0.15);
      return l;
    });
    const h = (this.head = group(this.tilt, 0, 1.02, 0.4));
    ball(h, C.fur, 0, 0, 0, 0.47, 0.4, 0.39, 2);
    ball(h, C.white, 0, -0.17, 0.12, 0.37, 0.24, 0.3, 2);
    ball(h, C.white, 0, 0.02, 0.31, 0.07, 0.2, 0.1);
    for (const s of [-1, 1]) {
      const ear = cyl(h, C.fur, 0.29 * s, 0.38, -0.02, 0, 0.17, 0.32, 5); ear.rotation.z = -0.28 * s;
      const inner = cyl(h, C.pink, 0.285 * s, 0.37, 0.05, 0, 0.1, 0.22, 5); inner.rotation.z = -0.28 * s;
      ball(h, C.white, 0.12 * s, -0.13, 0.35, 0.15, 0.115, 0.11, 2);
      ball(h, C.amber, 0.2 * s, 0.04, 0.335, 0.085, 0.075, 0.05, 2);
      ball(h, C.ink, 0.2 * s, 0.035, 0.375, 0.04, 0.06, 0.025);
      const brow = box(h, C.stripe, 0.2 * s, 0.135, 0.345, 0.21, 0.055, 0.08); brow.rotation.z = 0.36 * s;
      const w = box(h, C.stripe, 0.11 * s, 0.31, 0.22, 0.045, 0.16, 0.06); w.rotation.x = -0.7;
    }
    this.lids = [-1, 1].map((s) => { const l = ball(h, C.fur, 0.2 * s, 0.045, 0.345, 0.095, 0.085, 0.056, 1); l.visible = false; return l; });
    ball(h, C.pink, 0, -0.07, 0.455, 0.045, 0.032, 0.03);
    this.mouth = ball(h, 0x9c3b3b, 0, -0.2, 0.42, 0.07, 0.01, 0.05);
    const collar = ring(this.tilt, C.red, 0, 0.8, 0.26, 0.3, 0.05); collar.rotation.x = Math.PI / 2 - 0.5;
    this.bell = ball(this.tilt, C.honey, 0, 0.66, 0.53, 0.085);
    let t = group(b, 0, 0.72, -0.58); this.tail = [];
    for (let i = 0; i < 7; i++) { ball(t, i % 2 ? C.stripe : C.fur, 0, 0.07, 0, 0.115 - i * 0.004, 0.115, 0.115 - i * 0.004); this.tail.push(t); t = group(t, 0, 0.14, 0); }
    this.fat = 1; this.phase = 0; this.squash = 0; this.spring = 0; this.meowing = 0; this.swat = 0; this.eat = 0; this.hatId = '';
    if (ghost) this.root.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.38; o.material.depthWrite = false; o.castShadow = false; } });
  }
  wear(id) { if (id === this.hatId) return; this.hatId = id; this.hat?.removeFromParent(); this.hat = hat(this.head, id); }
  // s: { x,y,z,yaw,weight,speed,grounded,floating,slam,vy,sit,nap }
  update(dt, t, s) {
    this.root.position.set(s.x, s.y + (s.floating ? Math.sin(t * 2.4) * 0.06 : 0), s.z); this.root.rotation.y = s.yaw;
    const goal = [1, 1, 1.32, 1.82][s.weight]; this.fat += (goal - this.fat) * (1 - Math.exp(-dt * 7));
    this.spring += (-this.squash * 260 - this.spring * 16) * dt; this.squash += this.spring * dt;
    const q = Math.max(-0.4, Math.min(0.4, this.squash)), f = this.fat;
    this.tilt.scale.set(1 + (q > 0 ? q : q * 0.6), 1 - q, 1 + (q > 0 ? q : q * 0.6));
    this.body.scale.set(f, 0.82 + f * 0.18, 0.72 + f * 0.28);
    const big = 0.88 + f * 0.12; this.head.scale.setScalar(big);
    this.head.position.y = 0.97 + f * 0.07; this.head.position.z = 0.28 + f * 0.13;
    const run = Math.min(1, s.speed / 5); this.phase += dt * (4 + s.speed * 1.9);
    const sit = s.sit || s.nap || s.floating;
    this.legs.forEach((l, i) => {
      const w = Math.sin(this.phase + (i === 0 || i === 3 ? 0 : Math.PI));
      l.rotation.x = sit ? (i < 2 ? -0.5 : -1.35) : s.grounded ? w * 0.8 * run : (i < 2 ? -0.9 : 0.8);
      l.position.y = 0.36 + (s.grounded && !sit ? Math.max(0, w) * 0.06 * run : 0);
      l.scale.setScalar(1 / Math.sqrt(f));
      if (i === 1 && this.swat > 0) { l.rotation.x = -1.9 + Math.sin(this.swat * 18) * 0.7; l.position.y += 0.15; }
    });
    let pitch = s.slam ? 0 : s.grounded ? 0 : Math.max(-0.35, Math.min(0.35, -s.vy * 0.03));
    if (s.sit) pitch = -0.32;
    this.tilt.rotation.x += (pitch - this.tilt.rotation.x) * (1 - Math.exp(-dt * 12));
    this.tilt.rotation.y = s.slam ? Math.min(1, s.slam / 0.18) * Math.PI * 2 : 0;
    this.tilt.position.y = (s.grounded ? Math.abs(Math.sin(this.phase)) * 0.05 * run : 0) - (s.nap ? 0.14 : 0);
    this.tilt.rotation.z = s.grounded ? Math.sin(this.phase) * 0.05 * run * f : 0;
    this.tail.forEach((g, i) => { g.rotation.x = i === 0 ? -0.75 + run * 0.25 : i > 4 ? -0.32 : 0.16; g.rotation.z = Math.sin(t * 2.3 - i * 0.55) * (0.05 + i * 0.016); });
    this.meowing = Math.max(0, this.meowing - dt); this.swat = Math.max(0, this.swat - dt); this.eat = Math.max(0, this.eat - dt);
    const open = this.meowing > 0 ? 0.1 : this.eat > 0 ? 0.03 + 0.05 * Math.abs(Math.sin(t * 22)) : 0.012;
    this.mouth.scale.y = open;
    this.head.rotation.x = (this.meowing > 0 ? -0.35 : this.eat > 0 ? 0.3 : 0) + (s.nap ? 0.5 : 0) + Math.sin(t * 1.7) * 0.025;
    const blink = s.nap || t % 4.3 < 0.13; for (const l of this.lids) l.visible = blink;
  }
}
