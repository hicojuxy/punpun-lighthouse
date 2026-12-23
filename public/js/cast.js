// 岛上的居民、海鸥、小鸡，还有各种道具的造型
import { T, C, batch, skin, group, ball, box, cyl, ring, tube, lathe, clay, eye, mesh, outline, paint, gleam, rock } from './build.js';
import { hat } from './cat.js';

const L2 = [-1, 1];
const PEOPLE = {
  otter(g) {
    const fur = 0x8d5c40, pale = 0xe8c8a0;
    clay(g, 'otter', () => [{ p: [0, 0.62, 0], r: [0.46, 0.6, 0.4], c: fur }, { p: [0, 1.02, 0.02], r: [0.34, 0.4, 0.32], c: fur, k: 0.2 }, { p: [0, 0.58, 0.16], r: [0.36, 0.5, 0.3], c: pale, k: 0.06 }, ...L2.flatMap((s) => [{ a: [0.38 * s, 1.02, 0.08], b: [0.5 * s, 0.68, 0.32], r: [0.13, 0.1], c: fur }, { p: [0.24 * s, 0.09, 0.2], r: [0.2, 0.1, 0.27], c: fur, k: 0.1 }]), { a: [0, 0.3, -0.3], b: [0.1, 0.1, -0.95], r: [0.2, 0.07], c: fur, k: 0.15 }], { cell: 0.045 });
    const h = group(g, 0, 1.62, 0.05); clay(h, 'otterH', () => [{ p: [0, 0, 0], r: [0.4, 0.34, 0.36], c: fur }, ...L2.flatMap((s) => [{ p: [0.13 * s, -0.11, 0.28], r: [0.17, 0.13, 0.14], c: pale, k: 0.06 }, { p: [0.33 * s, 0.22, -0.02], r: [0.1, 0.1, 0.07], c: fur, k: 0.04 }]), { p: [0, -0.19, 0.22], r: [0.16, 0.1, 0.14], c: pale, k: 0.06 }], { cell: 0.034 });
    ball(h, C.ink, 0, -0.01, 0.41, 0.085, 0.058, 0.05); ball(h, 0xffffff, 0.02, 0.02, 0.455, 0.016); for (const s of L2) { eye(h, 0.18 * s, 0.09, 0.325, 0.05); tube(h, 0x5d3a28, [[0, -0.08, 0.43], [0.06 * s, -0.16, 0.42], [0.15 * s, -0.13, 0.4]], 0.011); for (let i = 0; i < 2; i++) tube(h, C.white, [[0.2 * s, -0.1 - i * 0.05, 0.36], [0.44 * s, -0.08 - i * 0.09, 0.32]], 0.007); const b = box(h, 0x5d3a28, 0.18 * s, 0.19, 0.31, 0.14, 0.035, 0.04); b.rotation.z = -0.15 * s; }
    hat(h, 'cap').position.y = 0.25; const sc = ring(g, C.red, 0, 1.33, 0.03, 0.3, 0.075); sc.rotation.x = Math.PI / 2; box(g, C.red, 0.16, 1.1, 0.36, 0.13, 0.4, 0.06).rotation.set(-0.15, 0, 0.12);
    const lan = group(g, 0.56, 0.42, 0.42); cyl(lan, C.ink, 0, 0.2, 0, 0.05, 0.1, 0.07, 8); cyl(lan, paint({ color: 0xffd36a, emissive: 0xffa030, emissiveIntensity: 0.7 }), 0, 0.06, 0, 0.08, 0.08, 0.2, 8); cyl(lan, C.ink, 0, -0.06, 0, 0.1, 0.1, 0.05, 8); ring(lan, C.ink, 0, 0.27, 0, 0.05, 0.012); return 2.45;
  },
  crab(g) {
    const r = 0xea5538, d = 0xc83f2c;
    clay(g, 'crab', () => [{ p: [0, 0.5, 0], r: [0.66, 0.36, 0.46], c: r }, { p: [0, 0.38, 0.12], r: [0.5, 0.24, 0.4], c: 0xffb98a, k: 0.05 }, ...[-0.3, 0, 0.3].map((x) => ({ p: [x, 0.8, -0.05], r: [0.09, 0.06, 0.09], c: d, k: 0.1 })), ...L2.flatMap((s) => [{ a: [0.55 * s, 0.55, 0.15], b: [0.82 * s, 0.75, 0.3], r: [0.09, 0.08], c: r }, { p: [0.92 * s, 0.98, 0.32], r: [0.24, 0.3, 0.15], c: r, k: 0.05 }, { cut: true, a: [0.92 * s, 1.05, 0.32], b: [0.98 * s, 1.5, 0.32], r: [0.03, 0.11], k: 0.03 }, ...[0, 1, 2].flatMap((i) => [{ a: [0.5 * s, 0.4, -0.22 + i * 0.2], b: [0.82 * s, 0.3, -0.32 + i * 0.27], r: [0.065, 0.05], c: d, k: 0.05 }, { a: [0.82 * s, 0.3, -0.32 + i * 0.27], b: [0.92 * s, 0.03, -0.34 + i * 0.29], r: [0.05, 0.03], c: d, k: 0.03 }])])], { cell: 0.042 });
    for (const s of L2) { cyl(g, r, 0.2 * s, 0.95, 0.22, 0.04, 0.055, 0.3, 8); ball(g, C.white, 0.2 * s, 1.14, 0.23, 0.13); eye(g, 0.18 * s, 1.15, 0.33, 0.055); } tube(g, 0x7a2520, [[-0.16, 0.62, 0.43], [0, 0.55, 0.46], [0.16, 0.62, 0.43]], 0.014);
    tube(g, 0xffd35a, [[-0.5, 0.72, 0.22], [-0.2, 0.62, 0.47], [0.2, 0.62, 0.47], [0.5, 0.72, 0.22]], 0.018);
    const t = group(g, 1.95, 0, 0); box(t, C.wood2, 0, 0.62, 0, 1.75, 0.1, 0.85); box(t, C.teal, 0, 0.42, 0.36, 1.66, 0.36, 0.05); for (let i = 0; i < 6; i++) cyl(t, i % 2 ? C.white : C.red, -0.7 + i * 0.28, 0.62, 0.41, 0.13, 0.13, 0.05, 12).rotation.x = Math.PI / 2; for (const x of L2) for (const z of L2) cyl(t, C.wood, x * 0.75, 0.3, z * 0.3, 0.05, 0.06, 0.62, 8);
    for (const x of L2) cyl(t, C.wood3, x * 0.8, 1.2, -0.35, 0.045, 0.05, 2.3, 8); for (let i = 0; i < 7; i++) { const a = box(t, i % 2 ? C.white : C.red, -0.84 + i * 0.28, 2.22, 0.02, 0.28, 0.05, 1); a.rotation.x = 0.32; ball(t, i % 2 ? C.white : C.red, -0.84 + i * 0.28, 2.06, 0.5, 0.14, 0.11, 0.05); }
    ['cap', 'straw', 'crown'].forEach((id, i) => { cyl(t, C.wood3, (i - 1) * 0.55, 0.78, 0, 0.05, 0.08, 0.22, 8); const q = hat(t, id); q.scale.setScalar(0.62); q.position.set((i - 1) * 0.55, 0.88, 0); }); return 2.0;
  },
  hen(g) {
    const w = 0xfdf0dc, d = 0x6d4c48;
    clay(g, 'hen', () => [{ p: [0, 0.56, -0.02], r: [0.42, 0.38, 0.5], c: w }, { a: [0, 0.75, 0.2], b: [0, 1.1, 0.3], r: [0.25, 0.2], c: w, k: 0.2 }, { a: [0, 0.75, -0.35], b: [0, 1.12, -0.66], r: [0.22, 0.09], c: d, k: 0.16 }, ...L2.map((s) => ({ p: [0.37 * s, 0.58, -0.08], r: [0.13, 0.24, 0.36], rot: [0.25, 0, 0], c: d, k: 0.04 }))], { cell: 0.04, color: (x, y, z, o) => (o.c === w ? (z < 0.18 && Math.sin(x * 31) * Math.sin(y * 29) * Math.sin(z * 27 + 1) > 0.42 ? d : w) : Math.sin(x * 40) * Math.sin(y * 33) * Math.sin(z * 30) > 0.3 ? w : d) });
    for (let i = 0; i < 3; i++) ball(g, C.red, 0, 1.36 - Math.abs(i - 0.6) * 0.05, 0.4 - i * 0.12, 0.045, 0.11 - i * 0.012, 0.08); lathe(g, C.honey, 0, 1.1, 0.56, [[0, 0.13], [0.05, 0.05], [0.09, -0.06]], 10).rotation.x = Math.PI / 2; for (const s of L2) { ball(g, C.red, 0.035 * s, 0.95, 0.51, 0.045, 0.085, 0.04); eye(g, 0.12 * s, 1.17, 0.46, 0.036); cyl(g, C.honey, 0.15 * s, 0.13, 0, 0.032, 0.032, 0.26, 6); for (let i = -1; i <= 1; i++) tube(g, C.honey, [[0.15 * s, 0.03, 0], [0.15 * s + i * 0.09, 0.025, 0.17]], 0.022); }
    const n = group(g, 1.05, 0, -0.5); lathe(n, 0xd9a553, 0, 0.1, 0, [[0, 0], [0.4, 0], [0.55, 0.16], [0.42, 0.2], [0.3, 0.06], [0, 0.04]]); for (let i = 0; i < 3; i++) ball(n, C.white, Math.sin(i * 2.1) * 0.17, 0.24, Math.cos(i * 2.1) * 0.17, 0.12, 0.155, 0.12); return 1.85;
  },
  frog(g) {
    const f = 0x67b653, p = 0xeaf0b4, d = 0x4a9a45;
    clay(g, 'frog', () => [{ p: [0, 0.52, 0], r: [0.46, 0.46, 0.4], c: f }, { p: [0, 1.05, 0.06], r: [0.52, 0.32, 0.4], c: f, k: 0.12 }, { p: [0, 0.48, 0.14], r: [0.37, 0.38, 0.33], c: p, k: 0.04 }, { p: [0, 0.93, 0.15], r: [0.46, 0.18, 0.34], c: p, k: 0.04 }, ...L2.flatMap((s) => [{ p: [0.28 * s, 1.32, 0.12], r: [0.17, 0.17, 0.16], c: f, k: 0.06 }, { p: [0.42 * s, 0.24, 0.05], r: [0.2, 0.24, 0.3], c: d, k: 0.08 }, { p: [0.46 * s, 0.06, 0.32], r: [0.19, 0.07, 0.24], c: d, k: 0.06 }, { a: [0.4 * s, 0.75, 0.1], b: [0.56 * s, 0.62, 0.36], r: [0.09, 0.075], c: f, k: 0.08 }])], { cell: 0.042 });
    for (const s of L2) { ball(g, C.white, 0.28 * s, 1.34, 0.22, 0.115); eye(g, 0.27 * s, 1.34, 0.315, 0.06); ball(g, 0xf4a08c, 0.38 * s, 1.0, 0.34, 0.07, 0.045, 0.03); } tube(g, 0x33643a, [[-0.33, 1.05, 0.33], [-0.15, 0.98, 0.46], [0.15, 0.98, 0.46], [0.33, 1.05, 0.33]], 0.015);
    lathe(g, 0xc9d3dd, 0, 1.42, -0.06, [[0, 0.32], [0.18, 0.28], [0.29, 0.12], [0.31, 0], [0.4, -0.03], [0.4, -0.06], [0.28, -0.03]]); ball(g, C.red, 0, 1.84, -0.06, 0.1, 0.15, 0.1); lathe(g, C.navy, 0, 0.5, 0, [[0.36, 0.36], [0.47, 0.1], [0.52, -0.2], [0.5, -0.2], [0.45, 0.1]]).scale.z = 0.9; box(g, C.honey, 0, 0.56, 0.44, 0.16, 0.16, 0.05);
    cyl(g, C.wood3, 0.72, 1.15, 0.38, 0.035, 0.035, 2.3, 8); const tip = cyl(g, 0xdfe6ec, 0.72, 2.48, 0.38, 0.01, 0.13, 0.42, 4); tip.scale.z = 0.4; box(g, C.red, 0.92, 2.08, 0.38, 0.4, 0.3, 0.03); return 2.4;
  },
  worm(g) {
    const a = 0xa9d65f, b = 0x83bd4a;
    clay(g, 'worm', () => [[0, 0.24, -0.95, 0.2], [0, 0.32, -0.62, 0.27], [0, 0.3, -0.25, 0.3], [0, 0.42, 0.1, 0.31], [0, 0.78, 0.3, 0.29]].map(([x, y, z, r], i) => ({ p: [x, y, z], r: [r, r, r], c: i % 2 ? a : b, k: 0.05 })), { cell: 0.042 });
    const h = group(g, 0, 1.25, 0.42); clay(h, 'wormH', () => [{ p: [0, 0, 0], r: [0.4, 0.37, 0.36], c: a }, { p: [0, -0.1, 0.2], r: [0.24, 0.17, 0.2], c: 0xc9ea8a, k: 0.1 }], { cell: 0.036 });
    for (const s of L2) { ball(h, C.white, 0.16 * s, 0.05, 0.31, 0.13, 0.13, 0.06); eye(h, 0.15 * s, 0.045, 0.365, 0.055); ring(h, 0x7d3a30, 0.165 * s, 0.05, 0.375, 0.15, 0.02); tube(h, b, [[0.13 * s, 0.33, 0], [0.18 * s, 0.52, 0.02], [0.28 * s, 0.6, 0.06]], 0.022); ball(h, C.honey, 0.29 * s, 0.61, 0.07, 0.075); ball(h, 0xf4a08c, 0.27 * s, -0.09, 0.28, 0.06, 0.035, 0.03); } tube(h, 0x7d3a30, [[-0.03, 0.05, 0.4], [0.03, 0.05, 0.4]], 0.018); tube(h, 0x4a7030, [[-0.1, -0.13, 0.385], [0, -0.17, 0.395], [0.1, -0.13, 0.385]], 0.012);
    const k = group(g, 0, 0.62, 0.78); k.rotation.x = 0.55; for (const s of L2) { const q = box(k, C.red, 0.22 * s, 0, 0, 0.44, 0.04, 0.56); q.rotation.z = 0.22 * s; const w = box(k, C.white, 0.2 * s, 0.045, 0, 0.4, 0.06, 0.5); w.rotation.z = 0.22 * s; } return 2.15;
  },
};
export function person(p, n) { const g = group(p, n.x, n.y, n.z); g.rotation.y = n.yaw; g.tall = PEOPLE[n.id](g); return outline(batch(g)); }

export function chick(p) {
  const g = group(p); clay(g, 'chick', () => [{ p: [0, 0.24, 0], r: [0.23, 0.22, 0.25], c: 0xffd84d }, { p: [0, 0.49, 0.08], r: [0.18, 0.175, 0.175], c: 0xffe272, k: 0.05 }, ...L2.map((s) => ({ p: [0.21 * s, 0.26, -0.02], r: [0.06, 0.11, 0.15], c: 0xf8c235, k: 0.03 })), { a: [0, 0.64, 0.05], b: [0, 0.74, 0.0], r: [0.035, 0.015], c: 0xf8c235, k: 0.03 }], { cell: 0.034 });
  cyl(g, 0xf58a2e, 0, 0.47, 0.28, 0.01, 0.055, 0.11, 8).rotation.x = Math.PI / 2; for (const s of L2) { eye(g, 0.085 * s, 0.53, 0.225, 0.028); ball(g, 0xff9f7a, 0.13 * s, 0.46, 0.2, 0.03, 0.018, 0.014); cyl(g, 0xf58a2e, 0.08 * s, 0.03, 0.04, 0.02, 0.045, 0.07, 6); } return outline(batch(g));
}
export function gull(p) {
  const g = group(p); clay(g, 'gull', () => [{ p: [0, 0.56, -0.02], r: [0.31, 0.28, 0.48], c: C.white }, { a: [0, 0.7, 0.25], b: [0, 0.98, 0.34], r: [0.2, 0.21], c: C.white, k: 0.16 }, { a: [0, 0.6, -0.4], b: [0, 0.62, -0.78], r: [0.15, 0.08], c: 0x3c4456, k: 0.1 }], { cell: 0.038 });
  clay(g, 'beak', () => [{ a: [0, 0.96, 0.5], b: [0, 0.93, 0.78], r: [0.075, 0.045], c: C.honey }, { p: [0, 0.885, 0.79], r: [0.04, 0.06, 0.04], c: C.red, k: 0.04 }], { cell: 0.022 });
  for (const s of L2) { eye(g, 0.14 * s, 1.05, 0.5, 0.036); box(g, C.ink, 0.135 * s, 1.125, 0.5, 0.15, 0.03, 0.05).rotation.z = 0.4 * s; cyl(g, C.honey, 0.12 * s, 0.14, 0, 0.026, 0.026, 0.3, 6); }
  g.wings = L2.map((s) => { const w = group(g, s * 0.24, 0.66, 0); clay(w, `wing${s}`, () => [{ p: [0.34 * s, 0, -0.04], r: [0.42, 0.05, 0.25], c: 0xc3d0dc }, { p: [0.78 * s, 0, -0.1], r: [0.2, 0.035, 0.15], c: 0x3c4456, k: 0.06 }], { cell: 0.034 }); return w; });
  outline(g); g.hold = group(g, 0, 0.55, 0.85); g.hold.scale.setScalar(0.8); return g;
}

// ---- 道具 ----
const tin = paint({ color: 0xe4ebf0 }, { rim: 2 }), glow = paint({ color: 0xffd450, emissive: 0xffa928, emissiveIntensity: 0.42 });
let labelTex;
function canLabel() { // 罐头贴纸：月亮和一条鱼
  if (labelTex) return labelTex; const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 512; c.height = 128; k.fillStyle = '#ffd24a'; k.fillRect(0, 0, 512, 128); k.fillStyle = '#e8492c'; k.fillRect(0, 0, 512, 14); k.fillRect(0, 114, 512, 14);
  for (let i = 0; i < 2; i++) { const x = 128 + i * 256; k.fillStyle = '#134b5c'; k.beginPath(); k.ellipse(x, 64, 78, 40, 0, 0, 7); k.fill(); k.fillStyle = '#fff3c4'; k.beginPath(); k.arc(x - 34, 62, 20, 0, 7); k.fill(); k.fillStyle = '#134b5c'; k.beginPath(); k.arc(x - 25, 56, 17, 0, 7); k.fill(); k.fillStyle = '#ff9d4a'; k.beginPath(); k.ellipse(x + 18, 66, 28, 14, 0, 0, 7); k.fill(); k.beginPath(); k.moveTo(x + 40, 66); k.lineTo(x + 60, 52); k.lineTo(x + 60, 80); k.fill(); }
  labelTex = new T.CanvasTexture(c); labelTex.colorSpace = T.SRGBColorSpace; labelTex.wrapS = T.RepeatWrapping; return labelTex;
}
let wrap;
export function can(p, ray = true) {
  const g = group(p), m = (g.spin = group(g, 0, 0.55, 0)); wrap ??= paint({ color: 0xffffff, map: canLabel(), emissive: 0xffc060, emissiveMap: canLabel(), emissiveIntensity: 0.32 });
  mesh(m, new T.CylinderGeometry(0.4, 0.4, 0.36, 32, 1, true), wrap); for (const s of L2) { cyl(m, tin, 0, s * 0.2, 0, 0.425, 0.425, 0.055, 32); cyl(m, tin, 0, s * 0.225, 0, 0.34, 0.36, 0.03, 32); } const r = ring(m, tin, 0.12, 0.27, 0, 0.09, 0.02); r.rotation.x = Math.PI / 2 - 0.25; outline(m);
  if (ray) { g.ray = mesh(g, new T.CylinderGeometry(0.75, 0.42, 16, 24, 1, true), rayMat, 0, 8, 0); g.ray.castShadow = g.ray.receiveShadow = false; g.halo = new T.Sprite(haloMat); g.halo.scale.setScalar(2.6); g.halo.position.y = 0.6; g.add(g.halo); } return g;
}
export const rayMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { time: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float time;void main(){float a=pow(max(1.-u.y,0.),1.8)*(.55+.45*sin(u.x*31.4+time*1.2))*.5;gl_FragColor=vec4(vec3(1.,.78,.36)*a,a);}' });
export const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const haloMat = new T.SpriteMaterial({ map: dot, color: 0xffb84a, transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending });

let fishGeo;
export function fish(p) {
  const g = group(p); if (fishGeo) { mesh(g, fishGeo, skin); return outline(g); } clay(g, 'fish', () => [{ p: [0, 0, 0.02], r: [0.1, 0.17, 0.29], c: 0xffb84a }, ...L2.map((s) => ({ a: [0, 0, -0.24], b: [0, 0.16 * s, -0.42], r: [0.045, 0.05], c: 0xf0813a, k: 0.05 })), { p: [0, 0.16, -0.02], r: [0.03, 0.08, 0.13], c: 0xf0813a, k: 0.05 }], { cell: 0.03, color: (x, y, z, o) => (o.c !== 0xffb84a ? null : y < -0.05 ? 0xffe6a8 : z < 0.12 && z > -0.2 && Math.sin(z * 42) > 0.6 ? 0xf0813a : null) });
  for (const s of L2) eye(g, 0.085 * s, 0.05, 0.17, 0.032); batch(g); fishGeo = g.children.find((o) => o.isMesh).geometry; return outline(g);
}
export function treat(p) {
  const g = group(p); lathe(g, C.teal, 0, 0, 0, [[0, 0.02], [0.46, 0.02], [0.5, 0.1], [0.64, 0.28], [0.58, 0.29], [0.44, 0.14], [0, 0.12]]); ring(g, C.white, 0, 0.19, 0, 0.575, 0.022).rotation.x = Math.PI / 2;
  const m = (g.food = group(g, 0, 0.2, 0)); m.userData.live = true; for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.36 * Math.sqrt(i / 11), q = box(m, [0xc97a5e, 0xa85a48, 0xdd9270][i % 3], Math.sin(a) * r, 0.13 + (0.36 - r) * 0.5, Math.cos(a) * r, 0.21, 0.2, 0.21); q.rotation.set(i, i * 2, i * 0.7); } batch(m); return outline(batch(g));
}
export function vase(p, i) {
  const c = [C.blue, C.teal, C.tile][i % 3], g = group(p); lathe(g, c, 0, 0, 0, [[0, 0], [0.2, 0], [0.36, 0.22], [0.37, 0.42], [0.2, 0.64], [0.15, 0.72], [0.24, 0.84], [0.2, 0.85], [0.1, 0.72]]); for (const [y, r] of [[0.3, 0.375], [0.44, 0.367]]) ring(g, C.white, 0, y, 0, r, 0.016).rotation.x = Math.PI / 2; for (let k = 0; k < 8; k++) ball(g, C.white, Math.sin((k * Math.PI) / 4) * 0.375, 0.37, Math.cos((k * Math.PI) / 4) * 0.375, 0.035); return outline(batch(g));
}
export function barrel(p) {
  const g = group(p); lathe(g, 0xc78345, 0, 0, 0, [[0, 0], [0.62, 0], [0.76, 0.4], [0.8, 0.75], [0.76, 1.1], [0.64, 1.5], [0.57, 1.5], [0.56, 1.42], [0, 1.42]], 14); for (const [y, r] of [[0.22, 0.715], [1.24, 0.735], [0.75, 0.8]]) { const h = ring(g, 0x525a70, 0, y, 0, r, 0.045); h.rotation.x = Math.PI / 2; h.scale.z = 1.6; } for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * Math.PI * 2; tube(g, 0x8f5630, [[Math.sin(a) * 0.63, 0.05, Math.cos(a) * 0.63], [Math.sin(a) * 0.79, 0.75, Math.cos(a) * 0.79], [Math.sin(a) * 0.65, 1.46, Math.cos(a) * 0.65]], 0.014); } return outline(batch(g));
}
export function boulder(p, b) { const g = group(p); rock(g, C.rock2, 0, 0.95, 0, b.r, 1.5, b.r); rock(g, C.rock, 0.9, 0.35, 0.8, 0.7, 0.6, 0.7); for (const k of [0, 1, 2]) tube(g, 0x3b3350, [[-0.6 + k * 0.5, 2.1 - k * 0.1, 0.95], [-0.35 + k * 0.4, 1.5, 1.42], [-0.65 + k * 0.6, 1.1, 1.5], [-0.3 + k * 0.4, 0.6, 1.5]], 0.035); return batch(g); }
