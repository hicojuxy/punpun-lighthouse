import { T, C, group, ball, box, cyl, ring, tube, lathe, clay, mesh, skin, outline, gleam, paint } from './build.js';

export function hat(p, id) {
  const g = group(p, 0, 0.3, -0.03);
  if (id === 'cap') { lathe(g, C.navy, 0, 0, 0, [[0, 0.3], [0.2, 0.3], [0.36, 0.25], [0.37, 0.19], [0.3, 0.12], [0.3, 0]]); cyl(g, C.honey, 0, 0.07, 0, 0.308, 0.308, 0.045, 24); const v = lathe(g, C.ink, 0, 0.01, 0.1, [[0, 0.03], [0.2, 0.02], [0.33, -0.02], [0.31, -0.035], [0, 0]]); v.scale.set(1, 1, 1.05); ball(g, C.honey, 0, 0.16, 0.33, 0.065, 0.065, 0.03); }
  if (id === 'straw') { lathe(g, 0xf6d27e, 0, 0, 0, [[0, 0.3], [0.17, 0.29], [0.27, 0.22], [0.31, 0.05], [0.5, 0.0], [0.66, 0.05], [0.65, 0.02], [0.5, -0.04], [0.28, 0]]); cyl(g, C.red, 0, 0.09, 0, 0.312, 0.322, 0.08, 24); for (const s of [-1, 1]) { const r = box(g, C.red, 0.3, 0.02 + s * 0.02, -0.12 + s * 0.05, 0.05, 0.2, 0.09); r.rotation.x = s * 0.5; } }
  if (id === 'crown') { cyl(g, C.honey, 0, 0.06, 0, 0.3, 0.28, 0.12, 24); cyl(g, C.red, 0, 0.1, 0, 0.25, 0.26, 0.14, 24); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, k = cyl(g, C.honey, Math.sin(a) * 0.275, 0.2, Math.cos(a) * 0.275, 0.01, 0.1, 0.2, 8); k.scale.z = 0.5; k.rotation.y = a; ball(g, C.moon, Math.sin(a) * 0.28, 0.32, Math.cos(a) * 0.28, 0.042); ball(g, i % 2 ? C.teal : C.red, Math.sin(a) * 0.3, 0.07, Math.cos(a) * 0.3, 0.035); } }
  return g;
}

// 照着真胖胖捏的：橘白短毛、圆脸、白口鼻、粉鼻头、一双不高兴的琥珀色眼睛
const wave = (x, y, z) => Math.sin(x * 9 + z * 5) * 0.025 + Math.sin(y * 13 - z * 8) * 0.02;
const bodyParts = () => [
  { p: [0, 0.62, 0.12], r: [0.36, 0.37, 0.36], c: C.white }, { p: [0, 0.56, -0.14], r: [0.4, 0.34, 0.46], c: C.fur, k: 0.2 },
  { p: [0, 0.6, -0.36], r: [0.39, 0.38, 0.33], c: C.fur, k: 0.2 }, { p: [-0.2, 0.42, -0.38], r: [0.2, 0.26, 0.26], c: C.fur, k: 0.12 }, { p: [0.2, 0.42, -0.38], r: [0.2, 0.26, 0.26], c: C.fur, k: 0.12 },
  { p: [0, 0.8, 0.26], r: [0.27, 0.22, 0.22], c: C.white, k: 0.2 }, { p: [0, 0.42, 0.02], r: [0.33, 0.22, 0.4], c: C.white, k: 0.15 },
];
const bodyColor = (x, y, z) => { const w = wave(x, y, z); if (z > 0.0 + w * 2 + (y - 0.6) * 0.25) return C.white; if (y < 0.4 + w * 1.5 - z * 0.12) return C.white; return y > 0.5 && Math.sin(z * 26 + Math.abs(x) * 5) > 0.55 ? C.stripe : C.fur; };
const headParts = () => [
  { p: [0, 0, 0], r: [0.45, 0.37, 0.37], c: C.fur }, { p: [-0.23, -0.12, 0.08], r: [0.25, 0.22, 0.25], c: C.fur, k: 0.14 }, { p: [0.23, -0.12, 0.08], r: [0.25, 0.22, 0.25], c: C.fur, k: 0.14 },
  { p: [-0.085, -0.13, 0.33], r: [0.125, 0.095, 0.1], c: C.white, k: 0.07 }, { p: [0.085, -0.13, 0.33], r: [0.125, 0.095, 0.1], c: C.white, k: 0.07 }, { p: [0, -0.2, 0.28], r: [0.1, 0.08, 0.1], c: C.white, k: 0.06 },
  { p: [0, 0.0, 0.33], r: [0.07, 0.13, 0.07], c: C.white, k: 0.1 },
  ...[-1, 1].flatMap((s) => [{ a: [0.25 * s, 0.2, -0.03], b: [0.355 * s, 0.5, -0.05], r: [0.17, 0.035], c: C.fur, k: 0.07 }, { cut: true, a: [0.275 * s, 0.24, 0.12], b: [0.36 * s, 0.44, 0.045], r: [0.085, 0.03], k: 0.04 }, { p: [0.2 * s, 0.15, 0.285], r: [0.13, 0.045, 0.06], rot: [0, 0, 0.3 * s], c: C.fur, k: 0.09 }]),
];
const headColor = (x, y, z, o) => {
  const a = Math.abs(x), w = wave(x, y, z);
  if (z > 0.02 && a > 0.2 && y > 0.23 && y < 0.47 && z > -0.03 + (0.5 - y) * 0.25 && Math.abs(a - 0.25 - (y - 0.2) * 0.35) < 0.075) return C.pink;
  if (z > 0.12 && a < 0.035 + Math.max(0, 0.12 - y) * 0.5 + w * 0.5 && y < 0.24) return C.white;
  if (y < -0.1 + w - a * 0.12 && z > -0.12) return C.white; if (o.c === C.white) return C.white;
  if (y > 0.17 && z > -0.1 && z < 0.34 && (Math.abs(a - 0.09) < 0.026 || a < 0.018 || Math.abs(a - 0.175) < 0.02)) return C.stripe;
  if (a > 0.36 && z < 0.24 && z > -0.05 && Math.abs(Math.sin(y * 21 + 1)) > 0.86) return C.stripe; return C.fur;
};
const legParts = (front) => () => [{ a: [0, 0.06, 0], b: [0, -0.24, 0], r: [front ? 0.135 : 0.15, 0.105], c: front ? C.white : C.fur }, { p: [0, -0.275, 0.05], r: [0.135, 0.085, 0.16], c: C.white, k: 0.06 }, ...[-0.045, 0.045].map((x) => ({ cut: true, a: [x, -0.24, 0.23], b: [x, -0.33, 0.2], r: [0.012, 0.012], k: 0.02 }))];
const legColor = (x, y, z, o) => (o.c === C.fur && y < -0.13 + wave(x, y, z) ? C.white : null);
const iris = new T.MeshBasicMaterial({ color: 0xf0a024 }), iris2 = new T.MeshBasicMaterial({ color: 0xffc94d }), pupil = new T.MeshBasicMaterial({ color: 0x2a1a24 });
let lidGeo;

export class Cat {
  constructor(scene, { ghost = false } = {}) {
    this.root = group(scene); this.tilt = group(this.root); this.body = group(this.tilt);
    const b = this.body; clay(b, 'body', bodyParts, { cell: 0.036, color: bodyColor });
    this.legs = [[-0.19, 0.27], [0.19, 0.27], [-0.21, -0.38], [0.21, -0.38]].map(([x, z]) => { const l = group(b, x, 0.36, z); clay(l, z > 0 ? 'legF' : 'legB', legParts(z > 0), { cell: 0.028, color: legColor }); return l; });
    const h = (this.head = group(this.tilt, 0, 1.02, 0.4)); clay(h, 'head', headParts, { cell: 0.022, color: headColor });
    lidGeo ??= new T.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.36);
    const quiet = (m) => { m.castShadow = false; m.userData.noInk = true; return m; };
    this.eyes = [-1, 1].map((s) => {
      const e = group(h, 0.187 * s, 0.02, 0.345); e.rotation.y = 0.36 * s; e.scale.setScalar(1.12);
      quiet(ball(e, pupil, 0, 0, -0.004, 0.112, 0.1, 0.05)); quiet(ball(e, iris, 0, -0.002, 0.004, 0.1, 0.089, 0.05)); quiet(ball(e, iris2, 0, -0.03, 0.013, 0.074, 0.05, 0.044)); const p = quiet(ball(e, pupil, -0.012 * s, 0, 0.024, 0.047, 0.066, 0.034)); quiet(ball(e, gleam, 0.03, 0.032, 0.052, 0.018)); quiet(ball(e, gleam, -0.028, -0.03, 0.05, 0.009));
      const lid = quiet(mesh(e, lidGeo, C.fur, 0, 0.004, 0.0)); lid.scale.set(0.12, 0.112, 0.075); lid.rotation.set(0.16, 0, 0.26 * s); const line = quiet(tube(e, 0x6b3524, [[-0.112 * s, 0.012, 0.028], [-0.05 * s, 0.04, 0.066], [0.02 * s, 0.058, 0.07], [0.112 * s, 0.07, 0.024]], 0.0105)); return { p, lid, line };
    });
    this.lids = [-1, 1].map((s) => { const l = quiet(ball(h, C.fur, 0.187 * s, 0.02, 0.345, 0.134, 0.122, 0.074)); l.rotation.y = 0.36 * s; l.visible = false; const u = quiet(tube(l, 0x6b3524, [[-0.8, -0.1, 0.72], [0, -0.42, 1], [0.8, -0.1, 0.72]], 0.09)); u.scale.y = 1; return l; });
    const nose = quiet(ball(h, 0xf07f7a, 0, -0.065, 0.432, 0.043, 0.028, 0.026)); nose.receiveShadow = false;
    for (const s of [-1, 1]) { quiet(tube(h, 0x8a4a40, [[0, -0.095, 0.44], [0.012 * s, -0.14, 0.438], [0.055 * s, -0.162, 0.432], [0.1 * s, -0.146, 0.412]], 0.0085)); for (let i = -1; i <= 1; i++) { const w = quiet(tube(h, 0xfffaf0, [[0.15 * s, -0.12 + i * 0.03, 0.4], [0.34 * s, -0.11 + i * 0.065, 0.42], [0.55 * s, -0.14 + i * 0.1, 0.36]], 0.0055)); w.receiveShadow = false; } }
    this.mouth = quiet(ball(h, 0x9c3b45, 0, -0.18, 0.4, 0.06, 0.01, 0.04));
    const collar = ring(this.tilt, C.red, 0, 0.82, 0.27, 0.285, 0.045); collar.rotation.x = Math.PI / 2 - 0.5; this.collar = collar;
    this.bell = group(this.tilt, 0, 0.68, 0.56); ball(this.bell, C.honey, 0, 0, 0, 0.088); quiet(ball(this.bell, C.ink, 0, -0.045, 0.06, 0.022)); quiet(ball(this.bell, gleam, -0.03, 0.035, 0.07, 0.016));
    // 尾巴：一根会甩的软管，每帧按骨节重排
    const R = (this.rings = 15), Q = 10, g = new T.BufferGeometry(), col = [], idx = [], c = new T.Color(); this.tailPos = new Float32Array((R * Q + 1) * 3); this.tailNor = new Float32Array((R * Q + 1) * 3);
    for (let i = 0; i < R; i++) for (let j = 0; j < Q; j++) { c.set(i > 12 ? C.white : i % 3 === 2 ? C.stripe : C.fur); col.push(c.r, c.g, c.b); const a = i * Q + j, n = i * Q + ((j + 1) % Q); if (i < R - 1) idx.push(a, n, a + Q, n, n + Q, a + Q); else idx.push(a, n, R * Q); }
    c.set(C.white); col.push(c.r, c.g, c.b); g.setAttribute('position', new T.BufferAttribute(this.tailPos, 3)); g.setAttribute('normal', new T.BufferAttribute(this.tailNor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); this.tail = mesh(b, g, skin, 0, 0.7, -0.6); this.tail.frustumCulled = false;
    this.fat = 1; this.phase = 0; this.squash = 0; this.spring = 0; this.meowing = 0; this.swat = 0; this.eat = 0; this.hatId = ''; this.ghost = ghost; this.wag(0, 0, false);
    if (ghost) { const m = new T.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.34, depthWrite: false }); this.root.traverse((o) => { if (o.isMesh) { o.material = m; o.castShadow = o.receiveShadow = false; } }); } else outline(this.root);
  }
  wear(id) { if (id === this.hatId) return; this.hatId = id; this.hat?.removeFromParent(); this.hat = hat(this.head, id); if (this.ghost) this.hat.visible = false; else outline(this.hat); }
  wag(t, run, sit) {
    const R = this.rings, Q = 10, P = this.tailPos, N = this.tailNor; let x = 0, y = 0, z = 0, pitch = sit ? -1.5 : -0.72 + run * 0.35, yaw = 0;
    for (let i = 0; i < R; i++) {
      const u = i / (R - 1), r = i === R - 1 ? 0.07 : 0.105 + Math.sin(u * Math.PI) * 0.022, sy = Math.sin(pitch), cy = Math.cos(pitch), sr = Math.sin(yaw), cr = Math.cos(yaw), f = [-sr * cy, cr * cy, sy];
      const a = [cr, sr, 0], b = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]];
      for (let j = 0; j < Q; j++) { const w = (j / Q) * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), o = (i * Q + j) * 3; for (let k = 0; k < 3; k++) { const n = a[k] * c + b[k] * s; N[o + k] = n; P[o + k] = [x, y, z][k] + n * r; } }
      if (i === R - 1) { const o = R * Q * 3; for (let k = 0; k < 3; k++) { N[o + k] = f[k]; P[o + k] = [x, y, z][k] + f[k] * 0.06; } }
      x += f[0] * 0.068; y += f[1] * 0.068; z += f[2] * 0.068; pitch += sit ? (i < 7 ? 0.05 : 0.14) : i < 4 ? 0.13 : i > 9 ? -0.2 : 0.03; yaw += Math.sin(t * 2.3 - i * 0.32) * (0.03 + i * 0.011) + (sit ? 0.11 : 0);
    }
    this.tail.geometry.attributes.position.needsUpdate = this.tail.geometry.attributes.normal.needsUpdate = true;
  }
  // s: { x,y,z,yaw,weight,speed,grounded,floating,slam,vy,sit,nap }
  update(dt, t, s) {
    this.root.position.set(s.x, s.y + (s.floating ? Math.sin(t * 2.4) * 0.06 : 0), s.z); this.root.rotation.y = s.yaw;
    const goal = [1, 1, 1.32, 1.82][s.weight]; this.fat += (goal - this.fat) * (1 - Math.exp(-dt * 7));
    this.spring += (-this.squash * 260 - this.spring * 16) * dt; this.squash += this.spring * dt;
    const q = Math.max(-0.4, Math.min(0.4, this.squash)), f = this.fat, breath = Math.sin(t * 2.1) * 0.012;
    this.tilt.scale.set(1 + (q > 0 ? q : q * 0.6), 1 - q, 1 + (q > 0 ? q : q * 0.6));
    this.body.scale.set(f * (1 + breath), 0.82 + f * 0.18 + breath, 0.72 + f * 0.28);
    const big = 0.94 + f * 0.1; this.head.scale.setScalar(big);
    this.head.position.y = 0.97 + f * 0.07; this.head.position.z = 0.28 + f * 0.13;
    this.collar.scale.setScalar(0.84 + f * 0.2); this.collar.position.z = 0.15 + f * 0.12; this.bell.position.z = 0.33 + f * 0.25; this.bell.position.y = 0.71 - f * 0.03;
    const run = Math.min(1, s.speed / 5); this.phase += dt * (4 + s.speed * 1.9);
    const sit = s.sit || s.nap || s.floating; this.bell.rotation.x = Math.sin(this.phase) * 0.5 * run;
    this.legs.forEach((l, i) => {
      const w = Math.sin(this.phase + (i === 0 || i === 3 ? 0 : Math.PI));
      l.rotation.x = sit ? (i < 2 ? -0.12 : -1.35) : s.grounded ? w * 0.85 * run : (i < 2 ? -0.9 : 0.8);
      l.position.y = 0.36 + (s.grounded && !sit ? Math.max(0, w) * 0.07 * run : sit && i < 2 ? -0.03 : 0); l.scale.set(1.14 / f, 1, 1.05 / (0.72 + f * 0.28));
      if (i === 1 && this.swat > 0) { l.rotation.x = -1.9 + Math.sin(this.swat * 18) * 0.7; l.position.y += 0.15; }
    });
    let pitch = s.slam ? 0 : s.grounded ? 0 : Math.max(-0.35, Math.min(0.35, -s.vy * 0.03)); if (s.sit) pitch = -0.13;
    this.tilt.rotation.x += (pitch - this.tilt.rotation.x) * (1 - Math.exp(-dt * 12));
    this.tilt.rotation.y = s.slam ? Math.min(1, s.slam / 0.18) * Math.PI * 2 : 0;
    this.tilt.position.y = (s.grounded ? Math.abs(Math.sin(this.phase)) * 0.06 * run : 0) - (s.nap ? 0.14 : 0);
    this.tilt.rotation.z = s.grounded ? Math.sin(this.phase) * 0.05 * run * f : 0;
    this.wag(t, run, sit);
    this.meowing = Math.max(0, this.meowing - dt); this.swat = Math.max(0, this.swat - dt); this.eat = Math.max(0, this.eat - dt);
    this.mouth.scale.y = this.meowing > 0 ? 0.075 : this.eat > 0 ? 0.02 + 0.04 * Math.abs(Math.sin(t * 22)) : 0.004;
    this.head.rotation.x = (this.meowing > 0 ? -0.35 : this.eat > 0 ? 0.3 : 0) + (s.nap ? 0.5 : 0) + (s.sit ? 0.2 : 0) + Math.sin(t * 1.7) * 0.025; this.head.rotation.z = Math.sin(t * 0.9) * 0.03;
    const blink = s.nap || t % 4.3 < 0.13; this.lids.forEach((l, i) => { l.visible = blink; this.eyes[i].lid.visible = this.eyes[i].line.visible = !blink; });
  }
}
