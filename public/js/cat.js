import { T, C, group, ball, bead, box, cyl, ring, tube, lathe, clay, mesh, skin, outline, coat, gleam } from './build.js';

export function hat(p, id) {
  const g = group(p, 0, 0.3, -0.03);
  if (id === 'cap') { lathe(g, C.navy, 0, 0, 0, [[0, 0.3], [0.2, 0.3], [0.36, 0.25], [0.37, 0.19], [0.3, 0.12], [0.3, 0]]); cyl(g, C.honey, 0, 0.07, 0, 0.308, 0.308, 0.045, 24); const v = lathe(g, C.ink, 0, 0.01, 0.1, [[0, 0.03], [0.2, 0.02], [0.33, -0.02], [0.31, -0.035], [0, 0]]); v.scale.set(1, 1, 1.05); ball(g, C.honey, 0, 0.16, 0.33, 0.065, 0.065, 0.03); }
  if (id === 'straw') { lathe(g, 0xf6d27e, 0, 0, 0, [[0, 0.3], [0.17, 0.29], [0.27, 0.22], [0.31, 0.05], [0.5, 0.0], [0.66, 0.05], [0.65, 0.02], [0.5, -0.04], [0.28, 0]]); cyl(g, C.red, 0, 0.09, 0, 0.312, 0.322, 0.08, 24); for (const s of [-1, 1]) { const r = box(g, C.red, 0.3, 0.02 + s * 0.02, -0.12 + s * 0.05, 0.05, 0.2, 0.09); r.rotation.x = s * 0.5; } }
  if (id === 'crown') { cyl(g, C.honey, 0, 0.06, 0, 0.3, 0.28, 0.12, 24); cyl(g, C.red, 0, 0.1, 0, 0.25, 0.26, 0.14, 24); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, k = cyl(g, C.honey, Math.sin(a) * 0.275, 0.2, Math.cos(a) * 0.275, 0.01, 0.1, 0.2, 8); k.scale.z = 0.5; k.rotation.y = a; ball(g, C.moon, Math.sin(a) * 0.28, 0.32, Math.cos(a) * 0.28, 0.042); ball(g, i % 2 ? C.teal : C.red, Math.sin(a) * 0.3, 0.07, Math.cos(a) * 0.3, 0.035); } }
  return g;
}

// 照着真胖胖捏的：奶茶色和白色的英短，圆脸小耳朵，白口鼻往两眼中间收成一个尖，嘴角往下撇
const F = { base: 0xe0a978, light: 0xf2d2ab, dark: 0xbb8353, white: 0xfffaf1, rim: 0x5a3a30 };
const wave = (x, y, z) => Math.sin(x * 9 + z * 5) * 0.025 + Math.sin(y * 13 - z * 8) * 0.02;
const cA = new T.Color(), cB = new T.Color(), mixed = (a, b, t) => cA.set(a).lerp(cB.set(b), Math.max(0, Math.min(1, t))).getHex(), oval = (u, v) => u * u + v * v;
const bodyParts = () => [
  { p: [0, 0.6, 0.16], r: [0.33, 0.36, 0.32], c: F.white }, { p: [0, 0.59, -0.13], r: [0.385, 0.35, 0.46], c: F.base, k: 0.2 }, { p: [0, 0.45, -0.1], r: [0.34, 0.24, 0.42], c: F.white, k: 0.15 },
  { p: [0, 0.61, -0.41], r: [0.35, 0.35, 0.29], c: F.white, k: 0.2 }, { p: [0, 0.83, 0.28], r: [0.26, 0.22, 0.21], c: F.white, k: 0.2 },
  ...[-1, 1].flatMap((s) => [{ p: [0.2 * s, 0.43, -0.42], r: [0.18, 0.27, 0.25], c: F.white, k: 0.12 }, { p: [0.2 * s, 0.5, 0.2], r: [0.15, 0.25, 0.18], c: F.white, k: 0.12 }]),
];
// 花纹对着照片画：肩胛一小块、背上一大片鞍、尾巴根一块，中间都是白的，右后背还破开一块白
const bodyColor = (x, y, z) => {
  const w = wave(x, y, z), e = w * 1.3, saddle = oval((z + 0.18 + (y - 0.6) * 0.12) / (0.315 + e), (0.98 - y) / (0.65 + e)) < 1, nape = y > 0.72 && oval((z - 0.17) / (0.07 + e * 0.5), (x - 0.07) / 0.2) < 1, root = z < -0.55 + e && y > 0.56 && Math.abs(x) < 0.17 + e;
  if (saddle && oval((z + 0.1) / 0.12, (x + 0.2) / 0.13) < 1 + e * 6 && y > 0.68) return F.white; if (!saddle && !nape && !root) return F.white;
  const t = Math.sin(z * 36 + Math.sin(y * 10 + x * 3) * 1.1); return mixed(F.base, t > 0 ? F.dark : F.light, Math.abs(t) ** 2 * (t > 0 ? 0.5 : 0.28));
};
const headParts = () => [
  { p: [0, 0.015, 0], r: [0.42, 0.35, 0.345], c: F.base }, { p: [0, -0.17, 0.09], r: [0.31, 0.165, 0.24], c: F.white, k: 0.14 },
  ...[-1, 1].flatMap((s) => [
    { p: [0.21 * s, -0.09, 0.06], r: [0.245, 0.215, 0.24], c: F.base, k: 0.15 }, { p: [0.078 * s, -0.125, 0.318], r: [0.112, 0.082, 0.088], c: F.white, k: 0.06 },
    { a: [0.245 * s, 0.2, -0.03], b: [0.35 * s, 0.415, -0.05], r: [0.15, 0.034], c: F.base, k: 0.07 }, { cut: true, a: [0.27 * s, 0.235, 0.095], b: [0.35 * s, 0.37, 0.03], r: [0.073, 0.026], k: 0.035 },
    { p: [0.18 * s, 0.135, 0.275], r: [0.13, 0.04, 0.055], rot: [0, 0, 0.3 * s], c: F.base, k: 0.1 }, { cut: true, p: [0.178 * s, 0.018, 0.395], r: [0.088, 0.08, 0.07], k: 0.06 },
  ]),
  { p: [0, 0.0, 0.31], r: [0.062, 0.12, 0.066], c: F.base, k: 0.1 }, { p: [0, -0.212, 0.285], r: [0.078, 0.055, 0.07], c: F.white, k: 0.05 },
];
const pinna = (a, y, z) => a > 0.2 && y > 0.225 && y < 0.42 && z > -0.03 + (0.46 - y) * 0.26 && Math.abs(a - 0.262 - (y - 0.2) * 0.4) < 0.066;
const headColor = (x, y, z) => {
  const a = Math.abs(x), w = wave(x, y, z); if (z > 0 && pinna(a, y, z)) return C.pink;
  if (z > 0.1 && y < 0.115 && a < 0.012 + (0.115 - y) * 0.36 + Math.max(0, -0.015 - y) * 1.15 + w * 0.35) return F.white; if (y < -0.19 + w * 0.8 + Math.max(0, a - 0.2) * 0.25) return F.white;
  const crown = y > 0.1 && z > -0.22 ? Math.max(0, 1 - Math.min(...[0.036, 0.1, 0.17].map((q) => Math.abs(a - q * (0.55 + (y - 0.1) * 1.9)))) / 0.019) : 0;
  const cheek = a > 0.27 && z < 0.27 && z > -0.14 ? Math.max(0, 1 - Math.min(Math.abs(y + 0.015 - (0.27 - z) * 0.14), Math.abs(y + 0.115 - (0.27 - z) * 0.1)) / 0.017) : 0, k = Math.max(crown, cheek); if (k > 0) return mixed(F.base, F.dark, k * 1.2);
  return mixed(F.base, F.light, 1.25 - Math.hypot(a - 0.2, y + 0.075, z - 0.32) / 0.13);
};
const headFur = (x, y, z) => { const a = Math.abs(x), e = Math.hypot(a - 0.18, (y - 0.02) * 1.1, z - 0.33); if (z > 0 && pinna(a, y, z)) return 0.12; return Math.min(1.15, 0.1 + Math.max(0, e - 0.095) * 6, 0.12 + Math.max(0, Math.hypot(x, y + 0.075, z - 0.4) - 0.05) * 4.5) * (y > 0.3 ? 0.55 : 1); };
const foreleg = () => [{ a: [0, 0.08, 0], b: [0, -0.24, 0], r: [0.13, 0.088], c: F.white }, { p: [0, -0.275, 0.045], r: [0.112, 0.075, 0.135], c: F.white, k: 0.05 }, ...toes];
const hindleg = () => [{ a: [0, 0.08, 0.04], b: [0, -0.09, -0.06], r: [0.15, 0.09], c: F.white }, { a: [0, -0.09, -0.06], b: [0, -0.25, -0.02], r: [0.085, 0.072], c: F.white, k: 0.06 }, { p: [0, -0.278, 0.05], r: [0.108, 0.072, 0.15], c: F.white, k: 0.05 }, ...toes];
const toes = [-0.04, 0.04].map((x) => ({ cut: true, a: [x, -0.235, 0.205], b: [x, -0.33, 0.185], r: [0.011, 0.011], k: 0.02 }));
const hockColor = (x, y, z) => (z < -0.05 + wave(x, y, z) && y < 0.02 && y > -0.24 ? F.light : F.white), legFur = (x, y) => (y > -0.12 ? 0.75 : 0.35);
const rimMat = new T.MeshBasicMaterial({ color: F.rim }), iris = new T.MeshBasicMaterial({ color: 0xb9781a }), iris2 = new T.MeshBasicMaterial({ color: 0xf2b43c }), pupil = new T.MeshBasicMaterial({ color: 0x1d1418 });
let lidGeo;

export class Cat {
  constructor(scene, { ghost = false, layers = 7 } = {}) {
    this.root = group(scene); this.tilt = group(this.root); this.body = group(this.tilt);
    const b = this.body, fuzzy = []; fuzzy.push(clay(b, 'body', bodyParts, { cell: 0.031, color: bodyColor, fur: (x, y, z) => (z > 0.2 ? 1.25 : 1) }));
    this.legs = [[-0.18, 0.25], [0.18, 0.25], [-0.2, -0.4], [0.2, -0.4]].map(([x, z]) => { const l = group(b, x, 0.36, z); fuzzy.push(clay(l, z > 0 ? 'legF' : 'legB', z > 0 ? foreleg : hindleg, { cell: 0.026, color: z > 0 ? null : hockColor, fur: legFur })); return l; });
    const h = (this.head = group(this.tilt, 0, 1.02, 0.4)); fuzzy.push(clay(h, 'head', headParts, { cell: 0.0195, color: headColor, fur: headFur }));
    lidGeo ??= new T.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.27);
    const quiet = (m) => { m.castShadow = false; m.userData.noInk = true; return m; };
    // 眼睛：深色眼眶、琥珀色虹膜、又大又圆的瞳孔，上眼皮斜着压下来
    this.eyes = [-1, 1].map((s) => {
      const e = group(h, 0.178 * s, 0.018, 0.312); e.rotation.y = 0.36 * s;
      quiet(bead(e, rimMat, 0, 0, 0, 0.106, 0.1, 0.05)); quiet(bead(e, iris, 0, -0.002, 0.008, 0.094, 0.089, 0.05)); quiet(bead(e, iris2, 0, -0.016, 0.0125, 0.078, 0.068, 0.049)); const p = quiet(bead(e, pupil, -0.008 * s, 0.002, 0.022, 0.054, 0.06, 0.0425)); quiet(bead(e, gleam, 0.024, 0.028, 0.0585, 0.0165)); quiet(bead(e, gleam, -0.026, -0.026, 0.0565, 0.008));
      const lid = quiet(mesh(e, lidGeo, 0xc78d5c, 0, 0.002, 0)); lid.scale.set(0.108, 0.106, 0.066); lid.rotation.set(0.14, 0, 0.25 * s); const line = quiet(tube(e, F.rim, [[-0.106 * s, 0.014, 0.014], [-0.06 * s, 0.044, 0.05], [0.0, 0.06, 0.06], [0.06 * s, 0.073, 0.046], [0.108 * s, 0.07, 0.008]], 0.0085)); quiet(tube(e, F.rim, [[-0.086 * s, -0.012, 0.034], [-0.108 * s, -0.046, 0.026]], 0.0075)); return { p, lid, line };
    });
    this.lids = [-1, 1].map((s) => { const l = quiet(bead(h, F.base, 0.178 * s, 0.018, 0.314, 0.108, 0.1, 0.066)); l.rotation.y = 0.36 * s; l.visible = false; quiet(tube(l, F.rim, [[-0.8, -0.1, 0.72], [0, -0.42, 1], [0.8, -0.1, 0.72]], 0.09)); return l; });
    const nose = quiet(clay(h, 'nose', () => [{ a: [-0.019, -0.058, 0.402], b: [0.019, -0.058, 0.402], r: [0.0165, 0.0165], c: 0xe98a83 }, { p: [0, -0.074, 0.404], r: [0.015, 0.018, 0.013], c: 0xe98a83, k: 0.02 }], { cell: 0.009 })); nose.receiveShadow = false;
    quiet(tube(h, 0x9a5a52, [[0, -0.09, 0.409], [0, -0.112, 0.409], [0, -0.136, 0.402]], 0.0062));
    for (const s of [-1, 1]) { quiet(tube(h, 0x9a5a52, [[0, -0.136, 0.403], [0.022 * s, -0.139, 0.407], [0.048 * s, -0.149, 0.406], [0.074 * s, -0.167, 0.394], [0.093 * s, -0.191, 0.372]], 0.0072)); for (let i = -1; i <= 1; i++) { const w = quiet(tube(h, 0xfffdf6, [[0.13 * s, -0.115 + i * 0.026, 0.385], [0.32 * s, -0.115 + i * 0.06, 0.41], [0.56 * s, -0.175 + i * 0.1, 0.34]], 0.0045)); w.receiveShadow = false; } }
    this.mouth = quiet(ball(h, 0x9c3b45, 0, -0.178, 0.372, 0.05, 0.01, 0.04));
    // 尾巴：又粗又蓬，奶白和奶茶色一圈圈，尖上往前勾。每帧按骨节重排
    const R = (this.rings = 19), Q = 12, g = new T.BufferGeometry(), col = [], idx = [], c = new T.Color(); this.tailPos = new Float32Array((R * Q + 1) * 3); this.tailNor = new Float32Array((R * Q + 1) * 3);
    for (let i = 0; i < R; i++) for (let j = 0; j < Q; j++) { c.set(i < 5 ? F.base : [F.light, F.dark, F.base][i % 3]); if (i > 16) c.set(F.light); col.push(c.r, c.g, c.b); const a = i * Q + j, n = i * Q + ((j + 1) % Q); if (i < R - 1) idx.push(a, n, a + Q, n, n + Q, a + Q); else idx.push(a, n, R * Q); }
    c.set(F.light); col.push(c.r, c.g, c.b); g.setAttribute('position', new T.BufferAttribute(this.tailPos, 3)); g.setAttribute('normal', new T.BufferAttribute(this.tailNor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('fur', new T.Float32BufferAttribute(new Float32Array(R * Q + 1).fill(1.25), 1)); g.setIndex(idx); this.tail = mesh(b, g, skin, 0, 0.72, -0.62); this.tail.frustumCulled = false; fuzzy.push(this.tail);
    if (!ghost) for (const m of fuzzy) coat(m, layers); this.sitting = 0;
    this.fat = 1; this.phase = 0; this.squash = 0; this.spring = 0; this.meowing = 0; this.swat = 0; this.eat = 0; this.hatId = ''; this.ghost = ghost; this.wag(0, 0, 0);
    if (ghost) { const m = new T.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.34, depthWrite: false }); this.root.traverse((o) => { if (o.isMesh) { o.material = m; o.castShadow = o.receiveShadow = false; } }); } else outline(this.root);
  }
  wear(id) { if (id === this.hatId) return; this.hatId = id; this.hat?.removeFromParent(); this.hat = hat(this.head, id); if (this.ghost) this.hat.visible = false; else outline(this.hat); }
  wag(t, run, sit) {
    const R = this.rings, Q = 12, P = this.tailPos, N = this.tailNor; let x = 0, y = 0, z = 0, pitch = -0.78 + run * 0.35 - sit * 0.2, yaw = 0;
    for (let i = 0; i < R; i++) {
      const u = i / (R - 1), r = i === R - 1 ? 0.062 : i === R - 2 ? 0.088 : 0.118 - u * 0.02 + Math.sin(u * Math.PI) * 0.012, sy = Math.sin(pitch), cy = Math.cos(pitch), sr = Math.sin(yaw), cr = Math.cos(yaw), f = [-sr * cy, cr * cy, sy];
      const a = [cr, sr, 0], b = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]];
      for (let j = 0; j < Q; j++) { const w = (j / Q) * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), o = (i * Q + j) * 3; for (let k = 0; k < 3; k++) { const n = a[k] * c + b[k] * s; N[o + k] = n; P[o + k] = [x, y, z][k] + n * r; } }
      if (i === R - 1) { const o = R * Q * 3; for (let k = 0; k < 3; k++) { N[o + k] = f[k]; P[o + k] = [x, y, z][k] + f[k] * 0.045; } }
      x += f[0] * 0.062; y += f[1] * 0.062; z += f[2] * 0.062; pitch += (i < 5 ? 0.11 : i > 11 ? 0.34 : 0.03) * (1 - sit) + sit * 0.03; yaw += Math.sin(t * 2.3 - i * 0.26) * (0.024 + i * 0.008) * (1 - sit * 0.6) + sit * 0.05;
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
    this.head.scale.setScalar(0.9 + f * 0.09);
    this.head.position.y = 0.97 + f * 0.07; this.head.position.z = 0.28 + f * 0.13;
    const run = Math.min(1, s.speed / 5); this.phase += dt * (4 + s.speed * 1.9);
    const sit = s.floating, up = (this.sitting += ((s.sit ? 1 : 0) - this.sitting) * (1 - Math.exp(-dt * 9))), lean = up * 0.62;
    this.legs.forEach((l, i) => {
      const w = Math.sin(this.phase + (i === 0 || i === 3 ? 0 : Math.PI));
      l.rotation.x = sit ? (i < 2 ? -0.12 : -1.35) : s.grounded ? w * 0.85 * run : (i < 2 ? -0.9 : 0.8);
      l.position.y = 0.36 + (s.grounded && !sit ? Math.max(0, w) * 0.07 * run : sit && i < 2 ? -0.03 : 0); l.scale.set(1.14 / f, 1, 1.05 / (0.72 + f * 0.28));
      if (up > 0.01) { l.rotation.x = l.rotation.x * (1 - up) + (i < 2 ? lean + 0.04 : -0.75 * up); l.scale.y = 1 + (i < 2 ? 0.24 : -0.05) * up; l.position.z = (i < 2 ? 0.25 : -0.4) + (i < 2 ? 0.02 : 0.2) * up; l.position.y += (i < 2 ? -0.02 : 0.09) * up; }
      if (i === 1 && this.swat > 0) { l.rotation.x = -1.9 + Math.sin(this.swat * 18) * 0.7; l.position.y += 0.15; }
    });
    let pitch = s.slam ? 0 : s.grounded ? 0 : Math.max(-0.35, Math.min(0.35, -s.vy * 0.03)); pitch -= lean;
    this.tilt.rotation.x += (pitch - this.tilt.rotation.x) * (1 - Math.exp(-dt * 12));
    this.tilt.rotation.y = s.slam ? Math.min(1, s.slam / 0.18) * Math.PI * 2 : 0;
    this.tilt.position.y = (s.grounded ? Math.abs(Math.sin(this.phase)) * 0.06 * run : 0) - (s.nap ? 0.14 : 0) + up * 0.03; this.tilt.position.z = up * 0.3; this.head.position.y += up * 0.07; this.head.position.z += up * 0.05;
    this.tilt.rotation.z = s.grounded ? Math.sin(this.phase) * 0.05 * run * f : 0;
    this.wag(t, run, this.sitting);
    this.meowing = Math.max(0, this.meowing - dt); this.swat = Math.max(0, this.swat - dt); this.eat = Math.max(0, this.eat - dt);
    this.mouth.visible = this.meowing > 0 || this.eat > 0; this.mouth.scale.y = this.meowing > 0 ? 0.075 : this.eat > 0 ? 0.02 + 0.04 * Math.abs(Math.sin(t * 22)) : 0.004;
    this.head.rotation.x = (this.meowing > 0 ? -0.35 : this.eat > 0 ? 0.3 : 0) + (s.nap ? 0.5 : 0) + lean * 0.97 + Math.sin(t * 1.7) * 0.025; this.head.rotation.z = Math.sin(t * 0.9) * 0.03;
    const blink = s.nap || t % 4.3 < 0.13; this.lids.forEach((l, i) => { l.visible = blink; this.eyes[i].lid.visible = this.eyes[i].line.visible = !blink; });
  }
}
