// 地面、草、树、海、天
import { T, C, group, ball, cyl, tube, mesh, lathe, paint, shared, sculpt, skin, box, rock } from './build.js';
import { dot } from './cast.js';
import { TRACE, light } from './trace.js';
import * as L from './level.js';
import { HEIGHTS as WIDE, FAR } from './far.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
export const low = matchMedia('(pointer: coarse)').matches;

// ---- 踩出来的小路 ----
const ends = (a, b) => { const A = L.at[a], B = L.at[b], n = L.PLANKS.filter((p) => { const t = ((p.x - A.x) * (B.x - A.x) + (p.z - A.z) * (B.z - A.z)) / ((B.x - A.x) ** 2 + (B.z - A.z) ** 2); return t > 0 && t < 1 && Math.abs((p.x - A.x) * (B.z - A.z) - (p.z - A.z) * (B.x - A.x)) / Math.hypot(B.x - A.x, B.z - A.z) < 0.5; }); return [[n[0].x, n[0].z], [n.at(-1).x, n.at(-1).z]]; };
const [m1, m2] = ends('light', 'mill'), [c1, c2] = ends('light', 'castle'), [b1, b2] = ends('light', 'books'), [y1, y2] = ends('light', 'bay');
const PATHS = [[[0, 39], [0.6, 33], [-0.5, 27], [1.5, 22.5], [8, 19.4]], [[1.5, 22.5], [-3, 22], [-7, 21]], [[1.5, 22.5], [1.4, 12], c1], [[8, 19.4], [12, 17], m1], [[-7, 21.4], [-12, 21], b1], [[-0.5, 27], [-7, 27.5], y1],
  [m2, [30, 6], [34, 3], [33.6, -1.5], [38, -2], [44, -2]], [[34, 3], [39, 6], [45, 10]], [c2, [4, -24], [4, -29], [4, -34]], [[4, -24], [11, -24.5]], [b2, [-34, 0], [-39, 2.6], [-43, 2.8]], [[-39, 2.6], [-37, -5]], [y2, [-26, 37.5], [-27.5, 39]], [[-26, 37.5], [-34, 39]]].flatMap((l) => l.slice(1).map((p, i) => [...l[i], ...p]));
const pathAt = (x, z) => { let d = 9; for (const [a, b, c, e] of PATHS) { const u = c - a, v = e - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v)); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } return d; };

// ---- 地面底色：一次画成一张大图，草也从这张图上取色 ----
const M = 768, S = L.SIZE;
export function* bake() {
  const img = new Uint8Array(M * M * 4), meadow = new Float32Array(M * M), c = new T.Color(), d = new T.Color(), H = (a) => a.map((x) => new T.Color(x));
  const grass = { light: H([0x74b75a, 0x97c965, 0x53a25e]), mill: H([0x8bbb58, 0xb9cd6a, 0x69a65a]), castle: H([0x4a9a68, 0x6bb274, 0x378464]), books: H([0xcfa748, 0xe3bd62, 0xb98a3f]), bay: H([0x67b97c, 0x92cd88, 0x48a279]) }; grass.isletA = grass.bay; grass.isletB = grass.castle;
  const [sand, sand2, wet, path, path2, cliff, cliff2, cobble, cobble2] = H([0xffe2ad, 0xf8d295, 0xe0b67e, 0xe9c48a, 0xd9ad72, 0xc99a78, 0xa87a68, 0xe3cfa8, 0xc9b28c]), K = L.CASTLE;
  for (let j = 0; j < M; j++) { if (j % 110 === 109) yield '捏出几座小岛'; for (let i = 0; i < M; i++) {
    const x = ((i + 0.5) / M - 0.5) * S, z = ((j + 0.5) / M - 0.5) * S, y = L.ground(x, z), o = j * M + i; if (y < -2) { img[o * 4 + 3] = 255; continue; }
    const n1 = noise(x * 0.16 + 9, z * 0.16), n2 = noise(x * 0.9, z * 0.9 + 40), n3 = noise(x * 3.1 + 7, z * 3.1);
    let isle = 'light', best = 1e9; for (const s of L.ISLANDS) { const q = Math.hypot(x - s.x, z - s.z) - s.r; if (q < best) { best = q; isle = s.id; } }
    const [g0, g1, g2] = grass[isle]; c.copy(g0).lerp(g1, step(0.5, 0.62, n1 * 0.75 + n2 * 0.25)).lerp(g2, step(0.62, 0.68, noise(x * 0.22 + 60, z * 0.22) * 0.8 + n2 * 0.2) * 0.75);
    let field = 1; const wob = (n2 - 0.5) * 0.7 + (n3 - 0.5) * 0.3;
    const pd = pathAt(x, z) + wob * 0.7, pw = 1 - step(0.75, 1.0, pd); if (pw > 0) { d.copy(path).lerp(path2, step(0.45, 0.6, n2 * 0.6 + n3 * 0.4)); c.lerp(d, pw); } if (pd < 1.25) field = 0; if (pd < 1.3 && pd > 1) c.multiplyScalar(0.93);
    if (Math.abs(x - K.x) < K.half - 0.4 && Math.abs(z - K.z) < K.half - 0.4) { const u = x * 1.15 + (Math.floor(z * 1.15) % 2) * 0.5, v = z * 1.15, e = Math.min(u - Math.floor(u), 1 - u + Math.floor(u), v - Math.floor(v), 1 - v + Math.floor(v)); d.copy(cobble).lerp(cobble2, hash(Math.floor(u), Math.floor(v)) * 0.7); if (e < 0.07) d.copy(cobble2).multiplyScalar(0.85); c.copy(d); field = 0; }
    const sy = y + wob * 0.55, sw = 1 - step(1.18, 1.28, sy); if (sw > 0) { d.copy(sand).lerp(sand2, step(0.5, 0.62, n2 * 0.7 + n3 * 0.3)); d.lerp(wet, 1 - step(0.12, 0.42, y + (n2 - 0.5) * 0.2)); c.lerp(d, sw); } if (sy < 1.45) field = 0;
    const sl = L.slope(x, z)[2]; const cw = step(0.95, 1.2, sl + (n3 - 0.5) * 0.2); if (cw > 0) { d.copy(cliff).lerp(cliff2, step(0.45, 0.55, Math.sin(y * 5.2 + n1 * 5) * 0.5 + 0.5)); c.lerp(d, cw); } if (sl > 0.75) field = 0;
    if (field && clear.some(([a, b, q]) => Math.hypot(x - a, z - b) < q)) field = 0; let ao = 1; for (const s of near(x, z)) { if (s.plank || s.y0 > y + 1) continue; let q; if (s.kind === 'cyl') q = Math.hypot(x - s.x, z - s.z) - s.r; else { const [a, b] = L.local(s, x, z); q = Math.hypot(Math.max(0, Math.abs(a) - s.hx), Math.max(0, Math.abs(b) - s.hz)); } if (q < 0.25) field = 0; ao = Math.min(ao, 0.68 + 0.32 * step(-0.1, 0.9, q)); } c.multiplyScalar(ao);
    d.copy(c).convertLinearToSRGB(); img[o * 4] = clamp(d.r) * 255; img[o * 4 + 1] = clamp(d.g) * 255; img[o * 4 + 2] = clamp(d.b) * 255; img[o * 4 + 3] = 255; meadow[o] = field;
  } }
  const tex = new T.DataTexture(img, M, M); tex.colorSpace = T.SRGBColorSpace; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return { tex, color: (x, z, c) => { const o = (Math.min(M - 1, Math.max(0, Math.floor((z / S + 0.5) * M))) * M + Math.min(M - 1, Math.max(0, Math.floor((x / S + 0.5) * M)))) * 4; return c.setRGB(img[o] / 255, img[o + 1] / 255, img[o + 2] / 255, T.SRGBColorSpace); }, meadow: (x, z) => meadow[Math.floor((z / S + 0.5) * M) * M + Math.floor((x / S + 0.5) * M)] ?? 0 };
}
const clear = [...L.LITTERS.map((o) => [o.x, o.z, 1.35]), ...L.TREATS.map((o) => [o.x, o.z, 0.8]), ...L.NPCS.map((o) => [o.x, o.z, 0.8]), [L.NPCS[1].x + 1.2, L.NPCS[1].z + 1.5, 1.3], [L.PLATE.x, L.PLATE.z, 1.9], ...L.BREAKABLES.map((o) => [o.x, o.z, o.r + 0.2])];
const cells = new Map(); for (const s of L.solids) { if (s.plank || s.rail) continue; const r = (s.r ?? Math.hypot(s.hx, s.hz)) + 1.2; for (let i = Math.floor((s.x - r) / 4); i <= Math.floor((s.x + r) / 4); i++) for (let j = Math.floor((s.z - r) / 4); j <= Math.floor((s.z + r) / 4); j++) { const k = i * 99 + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); } }
const near = (x, z) => cells.get(Math.floor(x / 4) * 99 + Math.floor(z / 4)) ?? [];

export function terrain(scene, tex) {
  const n = S, N = n + 1, pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2), idx = [], v = new T.Vector3();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i, h = (a, b) => L.HEIGHTS[clamp(b, 0, n) * N + clamp(a, 0, n)]; pos.set([i - L.HALF, h(i, j), j - L.HALF], o * 3); v.set(h(i - 1, j) - h(i + 1, j), 2, h(i, j - 1) - h(i, j + 1)).normalize().toArray(nor, o * 3); uv.set([i / n, j / n], o * 2); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * N + i; if (Math.max(L.HEIGHTS[a], L.HEIGHTS[a + 1], L.HEIGHTS[a + N], L.HEIGHTS[a + N + 1]) < -2.7) continue; idx.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new T.Mesh(g, paint({ map: tex }, { rim: 0.35 })); m.receiveShadow = m.castShadow = true; m.userData.trace = 'land'; scene.add(m);
}

// ---- 草 ----
const BEND = `
  vec3 wp = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float tip = position.y;
  float gust = sin(time * 1.6 + wp.x * .35 + wp.z * .22) + .5 * sin(time * 3.1 + wp.x * .9 - wp.z * .6);
  vec2 away = wp.xz - cat.xz; float push = smoothstep(1.3, .2, length(away)) * smoothstep(1.6, .6, abs(wp.y - cat.y));
  vec3 transformed = position * smoothstep(REACH, REACH * .72, distance(wp, cameraPosition)) * smoothstep(1., 3.2, distance(wp, cameraPosition)); transformed.y *= 1. - push * .55;`;
export function grass(scene, { tex, meadow, area = [0, 0, S] }, want, reach, pick) {
  let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, P = [], N = [], I = [];
  for (let b = 0; b < 6; b++) { const a = rnd() * TAU, r = 0.05 + rnd() * 0.17, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.7 + rnd() * 0.55, w = 0.032, f = rnd() * TAU, dx = Math.cos(f), dz = Math.sin(f), lean = 0.16 + rnd() * 0.18, k = P.length / 3; for (const [t, q] of [[0, 1], [0, -1], [0.5, 0.8], [0.5, -0.8], [1, 0]]) { P.push(x + dx * w * q - dz * lean * t * t, h * t, z + dz * w * q + dx * lean * t * t); N.push(0, 1, 0); } I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const all = group(scene), gm = paint({ color: 0xffffff, side: T.DoubleSide }, { rim: 0, tweak: (q) => {
    q.uniforms.ground = { value: tex }; q.uniforms.area = { value: new T.Vector3(...area) };
    q.vertexShader = q.vertexShader.replace('void main() {', 'uniform float time; uniform vec3 cat, area; varying vec2 gp; varying float up;\nvoid main() {').replace('#include <begin_vertex>', BEND.replaceAll('REACH', `${reach}.`) + `
      gp = (wp.xz - area.xy) / area.z + .5; up = tip;`).replace('#include <project_vertex>', `vec4 mvPosition = modelMatrix * instanceMatrix * vec4(transformed, 1.); mvPosition.xz += (vec2(.05, .035) * gust + normalize(away + 1e-4) * push * .38) * tip * tip; vec4 wpos = mvPosition; mvPosition = viewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`).replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(wp + vec3(0., .12, 0.), 1.);');
    q.fragmentShader = q.fragmentShader.replace('uniform vec3 diffuse;', 'uniform vec3 diffuse; uniform sampler2D ground; varying vec2 gp; varying float up;').replace('#include <color_fragment>', 'vec3 gc = texture2D(ground, gp).rgb; diffuseColor.rgb = gc * mix(.74, 1.22, up) + vec3(.035, .04, .012) * up;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  } });
  const spots = pick ? pick(want, rnd) : []; if (!pick) for (let k = 0; k < want * 7 && spots.length < want; k++) { const isle = L.ISLANDS[Math.floor(rnd() * 7)], a = rnd() * TAU, d = Math.sqrt(rnd()) * isle.r, x = isle.x + Math.cos(a) * d, z = isle.z + Math.sin(a) * d; if (rnd() > (isle.r / 21) ** 2 || !meadow(x, z)) continue; if (noise(x * 0.35 + 3, z * 0.35) < 0.36 && rnd() < 0.75) continue; spots.push([x, z, L.ground(x, z)]); }
  const o = new T.Object3D(), cellsOf = new Map(); for (const p of spots) { const k = `${Math.floor(p[0] / 14)},${Math.floor(p[1] / 14)}`; if (!cellsOf.has(k)) cellsOf.set(k, []); cellsOf.get(k).push(p); }
  for (const list of cellsOf.values()) { const m = new T.InstancedMesh(g, gm, list.length); list.forEach(([x, z, y], i) => { o.position.set(x, y - 0.02, z); o.rotation.y = rnd() * TAU; const h = 0.2 + noise(x * 0.4, z * 0.4) * 0.27; o.scale.set(0.95, h, 0.95); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.receiveShadow = true; m.computeBoundingSphere(); all.add(m); } all.reach = reach; return all;
}
export function flowers(scene, { meadow }, given) {
  let s = 401; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, shape = (() => { const P = [], K = [], I = []; const stem = new T.Color(0x4f9a4e), white = new T.Color(1, 1, 1), eye = new T.Color(0xffc83a); const v = (x, y, z, c) => { P.push(x, y, z); K.push(c.r, c.g, c.b); return P.length / 3 - 1; };
    const a = v(-0.012, 0, 0, stem), b = v(0.012, 0, 0, stem), c = v(0, 0.36, 0, stem); I.push(a, b, c); for (let i = 0; i < 5; i++) { const q = (i * TAU) / 5, d = 0.42, m = v(0, 0.355, 0, white), l = v(Math.cos(q - d) * 0.085, 0.38, Math.sin(q - d) * 0.085, white), t = v(Math.cos(q) * 0.13, 0.372, Math.sin(q) * 0.13, white), r = v(Math.cos(q + d) * 0.085, 0.38, Math.sin(q + d) * 0.085, white); I.push(m, t, l, m, r, t); } const e = []; for (let i = 0; i < 6; i++) e.push(v(Math.cos((i * TAU) / 6) * 0.038, 0.385, Math.sin((i * TAU) / 6) * 0.038, eye)); for (let i = 1; i < 5; i++) I.push(e[0], e[i + 1], e[i]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; })();
  const fm = paint({ vertexColors: true, side: T.DoubleSide }, { rim: 0, tweak: (q) => { q.vertexShader = q.vertexShader.replace('void main() {', 'uniform float time; uniform vec3 cat;\nvoid main() {').replace('#include <begin_vertex>', BEND.replaceAll('REACH', '70.') + 'transformed.xz += (vec2(.12, .08) * gust + normalize(away + 1e-4) * push) * position.y * .35;'); } });
  const tint = { light: [0xffffff, 0xffa0b8, 0xffd75a], mill: [0xff8a5c, 0xffffff, 0xffd75a], castle: [0xb7a0ff, 0xffffff, 0x8fc8ff], books: [0xffffff, 0xff7a55, 0xfff0a0], bay: [0xff9fc0, 0xffffff, 0xffc75a], isletA: [0xff9fc0], isletB: [0xff6a55, 0xffffff] }, list = given ?? [];
  if (!given) for (let k = 0; k < 4000 && list.length < 210; k++) { const isle = L.ISLANDS[Math.floor(rnd() * 7)], a = rnd() * TAU, d = Math.sqrt(rnd()) * isle.r, x = isle.x + Math.cos(a) * d, z = isle.z + Math.sin(a) * d; if (!meadow(x, z)) continue; const c = tint[isle.id][Math.floor(rnd() * tint[isle.id].length)]; for (let i = 0; i < 4 + rnd() * 6; i++) { const p = x + (rnd() - 0.5) * 2, q = z + (rnd() - 0.5) * 2; if (meadow(p, q)) list.push([p, q, c, 0.85 + rnd() * 0.7]); } }
  const m = new T.InstancedMesh(shape, fm, list.length), o = new T.Object3D(), c = new T.Color(); list.forEach(([x, z, k, q, y], i) => { o.position.set(x, y ?? L.ground(x, z), z); o.rotation.set((i % 5) * 0.05, i, 0); o.scale.setScalar(q); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(k)); }); m.receiveShadow = true; given ? m.computeBoundingSphere() : (m.frustumCulled = false); scene.add(m); return m;
}

// ---- 树：树冠由许多朝向镜头的叶簇拼成，法线取自整团树冠，所以受光是圆的 ----
function leafTex() {
  const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = c.height = 256; let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 74; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 92, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, q = 19 + rnd() * 9, v = Math.round(206 + (i / 74) * 49); k.save(); k.translate(x, y); k.rotate(a + (rnd() - 0.5) * 1.6); k.fillStyle = `rgb(${v},${v},${v})`; k.beginPath(); k.moveTo(-q, 0); k.quadraticCurveTo(-q * 0.1, -q * 1.05, q, 0); k.quadraticCurveTo(-q * 0.1, q * 1.05, -q, 0); k.fill(); k.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
// 叶簇收集器：puff 往里加一团树冠，done 把所有叶簇做成一批
const bm = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export function canopy(scene, seed = 31) {
  const cards = [], blobs = group(scene); let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, c = new T.Color(), c2 = new T.Color();
  const puff = (x, y, z, r, n, dark, light, ry = r * 0.9, size = 0.95) => { for (let i = 0; i < n; i++) { const u = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, q = Math.sqrt(1 - u * u), d = [Math.cos(a) * q, u, Math.sin(a) * q], k = 0.8 + rnd() * 0.22; cards.push([x + d[0] * r * k, y + d[1] * ry * k, z + d[2] * r * k, size * r * (0.62 + rnd() * 0.3), d, c.set(dark).lerp(c2.set(light), clamp(0.25 + d[1] * 0.45 + rnd() * 0.4)).getHex()]); } const b = mesh(blobs, new T.SphereGeometry(1, 10, 8), bm, x, y, z); b.scale.set(r * 1.05, ry * 1.05, r * 1.05); b.receiveShadow = false; b.userData.trace = c.set(dark).lerp(c2.set(light), 0.45).getHex(); };
  const card = (x, y, z, r, d, h) => cards.push([x, y, z, r, d, h]);
  return { puff, card, cards, rnd, done: (cull) => foliage(scene, cards, cull) };
}
export function trees(scene, still, wood) {
  const { puff, cards, rnd, done } = canopy(scene), c = new T.Color(), c2 = new T.Color();
  for (const t of L.TREES) {
    const g = group(wood, t.x, t.y - 0.1, t.z), k = t.size; g.rotation.y = t.yaw; const at = (x, y, z) => { const a = Math.cos(t.yaw), b = Math.sin(t.yaw); return [t.x + (x * a + z * b) * k, t.y - 0.1 + y * k, t.z + (-x * b + z * a) * k]; };
    if (t.kind === 1) { lathe(g, C.wood3, 0, 0, 0, [[0.2 * k, 0], [0.12 * k, 0.4 * k], [0.08 * k, 2 * k], [0.01, 2.4 * k]], 10); for (let i = 0; i < 4; i++) { const r = (0.82 - i * 0.18) * k; puff(...at(0, 0.85 + i * 0.5, 0), r, 20 - i * 3, 0x1f6f5c, i > 1 ? 0x6fc07a : 0x4aa56c, r * 0.5, 0.95); } }
    else if (t.kind === 2) {
      const pts = [0, 0.6, 1.2, 1.8, 2.25].map((y) => [0.09 * y * y * k, y * k, 0]); for (let i = 0; i < 9; i++) { const y = i * 0.27, x = 0.09 * y * y; cyl(g, i % 2 ? 0xb07a4a : 0x946038, x * k, y * k, 0, 0.13 * k, 0.1 * k, 0.29 * k, 10).rotation.z = -0.18 * y; }
      const top = pts.at(-1); for (let i = 0; i < 9; i++) { const f = mesh(g, frond, skin, top[0], top[1] + 0.05, 0); f.scale.setScalar(k * (i % 3 === 2 ? 0.82 : 1)); f.rotation.set(0, (i * TAU) / 9 + t.yaw, i % 3 === 2 ? 0.42 : 0.05); } for (let i = 0; i < 3; i++) ball(g, C.wood3, top[0] + Math.cos(i * 2.1) * 0.17 * k, top[1] - 0.08 * k, Math.sin(i * 2.1) * 0.17 * k, 0.095 * k);
    } else {
      lathe(g, C.wood3, 0, 0, 0, [[0.26 * k, 0], [0.15 * k, 0.3 * k], [0.12 * k, 0.8 * k], [0.1 * k, 1.5 * k]], 10); tube(g, C.wood3, [[0, 0.85 * k, 0], [0.3 * k, 1.2 * k, 0.05], [0.45 * k, 1.5 * k, 0.1]], 0.06 * k); const [d, l] = t.kind === 3 ? [0xd9683a, 0xffc25a] : [[0x2f8a55, 0x9ed65c], [0x3a9a52, 0xb9df62], [0x2a7f5a, 0x7fcb66]][Math.floor(t.x * 7 + 700) % 3];
      puff(...at(0, 1.72, 0), 0.74 * k, 34, d, l); puff(...at(0.42, 1.42, 0.16), 0.48 * k, 20, d, l); puff(...at(-0.38, 1.4, -0.2), 0.5 * k, 20, d, l); puff(...at(0.05, 2.18, -0.05), 0.5 * k, 20, d, l);
    }
  }
  // 爬墙的藤
  const ivy = (x, y, z, nx, nz, w, h, n, dk, lt) => { for (let i = 0; i < n; i++) { const v = Math.pow(rnd(), 1.3), u = (rnd() - 0.5) * w * (1.15 - v); cards.push([x + nz * u + nx * 0.06, y + v * h, z + nx * u + nz * 0.06, 0.3 + rnd() * 0.16, [nx * 0.8 + (rnd() - 0.5) * 0.5, 0.45, nz * 0.8 + (rnd() - 0.5) * 0.5], c.set(dk).lerp(c2.set(lt), clamp(v * 0.5 + rnd() * 0.5)).getHex()]); } }, Q = L.CASTLE, W = L.HOME;
  ivy(Q.x - 7.2, Q.y, Q.z + Q.half + 0.62, 0, 1, 2.6, 4.6, 46, 0x2f7d58, 0x7fc66e); ivy(Q.x + 7.6, Q.y, Q.z + Q.half + 0.62, 0, 1, 1.8, 2.6, 22, 0x2f7d58, 0x7fc66e); ivy(Q.x + Q.half + 0.62, Q.y, Q.z + 3, 1, 0, 4, 4.8, 50, 0x2f7d58, 0x7fc66e); ivy(Q.x - Q.half - 0.62, Q.y, Q.z - 2, -1, 0, 4, 4, 46, 0x2f7d58, 0x7fc66e); ivy(W.x - 2.55, W.y, W.z + 2.34, 0, 1, 0.9, 3.4, 26, 0x357f4e, 0x8fcf62); ivy(W.x - 2.74, W.y, W.z + 1, -1, 0, 3, 2.8, 34, 0x357f4e, 0x8fcf62); ivy(L.STATUE.x + 2.1, L.STATUE.y + 0.2, L.STATUE.z + 2.6, 0.6, 0.8, 1.2, 0.8, 9, 0x357f4e, 0x8fcf62);
  // 灌木和蘑菇，纯装饰
  for (let k = 0, n = 0; k < 900 && n < 46; k++) { const i = L.ISLANDS[Math.floor(rnd() * 7)], a = rnd() * TAU, d = i.r * (0.5 + rnd() * 0.42), x = i.x + Math.cos(a) * d, z = i.z + Math.sin(a) * d, y = L.ground(x, z); if (y < 1.35 || L.slope(x, z)[2] > 0.5 || pathAt(x, z) < 2.2 || near(x, z).some((o) => !o.plank && L.inside(o, x, z, 1.1)) || [...L.FISH, ...L.TREATS, ...L.LITTERS, ...L.CHICKS, ...L.NPCS, ...L.PERCHES].some((o) => Math.hypot(o.x - x, o.z - z) < 2.2)) continue; n++;
    if (n % 3 === 0 || i.id === 'isletB') { for (let q = 0; q < 3; q++) { const u = x + (rnd() - 0.5) * 0.8, v = z + (rnd() - 0.5) * 0.8, h = 0.22 + rnd() * 0.3, w = L.ground(u, v); lathe(still, C.white, u, w - 0.03, v, [[h * 0.26, 0], [h * 0.18, h * 0.6], [h * 0.2, h]], 10); lathe(still, i.id === 'castle' ? 0x8a6fc9 : C.red, u, w + h * 0.8, v, [[h * 0.2, 0], [h * 0.85, -0.02], [h * 0.8, h * 0.3], [h * 0.4, h * 0.62], [0, h * 0.7]], 16); for (let e = 0; e < 4; e++) ball(still, C.white, u + Math.cos(e * 1.9) * h * 0.5, w + h * 1.3, v + Math.sin(e * 1.9) * h * 0.5, h * 0.1, h * 0.06, h * 0.1); } }
    else { const r = 0.5 + rnd() * 0.35, [dk, lt] = i.id === 'books' ? [0xb56a30, 0xf2c452] : i.id === 'castle' ? [0x2c7d62, 0x77c483] : [0x3a965a, 0xaadb66]; puff(x, y + r * 0.5, z, r, 18, dk, lt, r * 0.75, 0.9); if (n % 2) for (let q = 0; q < 6; q++) ball(still, i.id === 'bay' ? 0xff8fb0 : C.white, x + Math.cos(q * 1.05) * r * 0.85, y + r * (0.55 + (q % 3) * 0.25), z + Math.sin(q * 1.05) * r * 0.85, 0.06); } }
  done();
}
let leaves;
function foliage(scene, cards, cull = false) {
  const c = new T.Color(), g = new T.PlaneGeometry(1, 1), n = new Float32Array(cards.length * 3); const m = new T.InstancedMesh(g, (leaves ??= paint({ map: leafTex(), alphaTest: 0.5, side: T.DoubleSide }, { veil: true, rim: 0.4, tweak: (q) => {
    q.vertexShader = q.vertexShader.replace('void main() {', 'attribute vec3 dir; uniform float time;\nvoid main() {').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = dir;').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * normalize(dir + vec3(0., .25, 0.));')
      .replace('#include <project_vertex>', `vec4 ip = instanceMatrix * vec4(0., 0., 0., 1.); float sz = length(instanceMatrix[0].xyz), ph = ip.x * 3.1 + ip.y * 2.3 + ip.z * 1.7, ro = ph + sin(time * 1.4 + ip.x * .4 + ip.z * .3) * .14;
      ip.xz += vec2(.05, .03) * sin(time * 1.3 + ip.x * .35 + ip.z * .22) * ip.y * .3; vec4 mvPosition = modelViewMatrix * ip; vec2 qv = position.xy * sz * 1.5; mvPosition.xy += mat2(cos(ro), -sin(ro), sin(ro), cos(ro)) * qv; mvPosition.z += sz * .12; gl_Position = projectionMatrix * mvPosition;`);
    q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  } })), cards.length), o = new T.Object3D();
  cards.forEach(([x, y, z, r, d, h], i) => { o.position.set(x, y, z); o.scale.setScalar(r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(h)); n.set(d, i * 3); }); g.setAttribute('dir', new T.InstancedBufferAttribute(n, 3)); if (cull) { m.computeBoundingSphere(); m.boundingSphere.radius += 2; } else m.frustumCulled = false; scene.add(m); return m;
}
export const frond = (() => { // 棕榈叶：一根弯下来的叶柄，两边是一片片小叶
  const P = [], N = [], K = [], I = [], c = new T.Color(), a = new T.Color(0x3f9b52), b = new T.Color(0xa4d95e); for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 11; i++) { const t = i / 11, w = 0.44 * Math.sin(Math.min(1, t * 1.05 + 0.2) * Math.PI) + 0.07, at = (u, v) => [u * 1.35 * (1 - u * 0.12), 0.34 * Math.sin(u * 2.1) - 0.62 * u * u - v * v * 0.55, v]; const p = [at(t, 0), at(Math.min(1.06, t + 0.2), 0), at(t + 0.17, s * w)], k = P.length / 3; for (const [j, q] of p.entries()) { P.push(...q); N.push(-0.15 + t * 0.3, 0.95, s * 0.3); c.copy(a).lerp(b, j === 2 ? 0.95 : 0.2 + t * 0.4); K.push(c.r, c.g, c.b); } I.push(k, k + 1, k + 2, k, k + 2, k + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
})();

// ---- 海 ----
export function water(scene) {
  const n = FAR * 2 + 1, all = new Float32Array(WIDE), k = L.SIZE + 1; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) all[(j + FAR - L.HALF) * n + i + FAR - L.HALF] = L.HEIGHTS[j * k + i]; const tex = new T.DataTexture(all, n, n, T.RedFormat, T.FloatType); tex.magFilter = tex.minFilter = T.NearestFilter; tex.needsUpdate = true;
  const m = new T.ShaderMaterial({ transparent: true, uniforms: { map: { value: tex }, time: shared.time, sea: { value: new T.Color() }, deep: { value: new T.Color() }, fogc: { value: new T.Color() }, sunc: { value: new T.Color() }, sund: { value: new T.Vector3() }, far: { value: 1 }, adv: { value: 0 }, scol: { value: null }, sdep: { value: null }, ivp: { value: new T.Matrix4() }, vp: { value: new T.Matrix4() }, res: { value: new T.Vector2(1, 1) }, top: { value: new T.Color() }, mid: { value: new T.Color() }, frame: { value: 0 }, ...light },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform sampler2D map;uniform float time,far;uniform vec3 sea,deep,fogc,sunc,sund,top,mid;uniform int adv;uniform sampler2D scol;uniform highp sampler2D sdep;uniform mat4 ivp,vp;uniform vec2 res;uniform float frame;
    #ifdef RAY
    ${TRACE}
    #endif
    vec3 wat(vec2 q){vec4 p=ivp*vec4(vec3(q,textureLod(sdep,q,0.).r)*2.-1.,1.);return p.xyz/p.w;}
    vec3 heaven(vec3 d){vec3 c=mix(fogc,mid,smoothstep(-.02,.22,d.y));c=mix(c,top,smoothstep(.16,.75,d.y));float s=max(dot(d,sund),0.);return c+sunc*(pow(s,7.)*.16+pow(s,60.)*.3+smoothstep(.9985,.9992,s)*4.);}
    // 反射：先在画面里沿光线找，找不到再去真场景里追，都没有就是天
    vec3 mirror(vec3 o,vec3 d,float j){float t=.12+j*.2,st=.22;vec2 end=vec2(-1.);for(int i=0;i<44;i++){vec4 q=vp*vec4(o+d*t,1.);if(q.w<=0.)break;vec2 h=q.xy/q.w*.5+.5;if(h.x<0.||h.y<0.||h.x>1.||h.y>1.){end=vec2(-1.);break;}end=h;vec3 s=wat(h);float a=distance(s,cameraPosition),b=distance(o+d*t,cameraPosition);if(a<b&&s.y>-.05){if(b-a<st*1.6+.3){float lo=t-st,hi=t;for(int k=0;k<5;k++){float m=(lo+hi)*.5;vec4 e=vp*vec4(o+d*m,1.);vec2 g=e.xy/e.w*.5+.5;if(distance(wat(g),cameraPosition)<distance(o+d*m,cameraPosition)){hi=m;h=g;}else lo=m;}vec2 f=smoothstep(vec2(0.),vec2(.06),h)*smoothstep(vec2(0.),vec2(.06),1.-h);return mix(heaven(d),textureLod(scol,h,0.).rgb,f.x*f.y);}end=vec2(-1.);break;}st*=1.13;t+=st;}
    #ifdef RAY
    float ht;vec3 hn,hc;if(trace(o,d,150.,false,ht,hn,hc))return mix(lit(o+d*ht,hn,hc),fogc,smoothstep(70.,230.,ht));
    #endif
    if(end.x>0.&&textureLod(sdep,end,0.).r>=1.)return textureLod(scol,end,0.).rgb;return heaven(d);}
    float hh(vec2 i){return texture2D(map,(clamp(i,0.,360.)+.5)/361.).r;}
    float height(vec2 p){p+=180.;vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
    vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,f.x),mix(h2(i+vec2(0,1)).x,h2(i+vec2(1,1)).x,f.x),f.y);}
    float cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h2(i+g);o=.5+.42*sin(time*.7+6.28*o);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
    void main(){float inb=step(max(abs(w.x),abs(w.z)),179.);float h=mix(-3.,height(w.xz),inb);float dist=length(w-cameraPosition),nearK=1.-smoothstep(35.,95.,dist);vec3 view=normalize(cameraPosition-w);
    float big=vn(w.xz*.05+time*.03);float swell=vn(w.xz*.22+vec2(time*.16,-time*.1));
    vec3 c=mix(deep,sea,smoothstep(-3.1,-.9,h+big*.7-.35));c=mix(c,sea*1.12+.03,step(.56,big*.55+swell*.45)*.16);
    vec3 shoal=mix(sea,vec3(.78,1.,.86)*(.25+.75*max(sea.g*1.5,sea.b)),.62);c=mix(c,shoal,smoothstep(-1.25,-.1,h));
    float ca=cell(w.xz*.55+vec2(swell*.5));float web=(1.-smoothstep(.02,.1,ca));c+=web*mix(.05,.17,smoothstep(-2.4,-.3,h))*nearK*(.3+sea.g);
    float lap=sin(time*.9+vn(w.xz*.3)*5.);float e=h+.07*lap+(vn(w.xz*1.4+time*.15)-.5)*.16;
    float foam=smoothstep(-.17,-.13,e)+.75*(smoothstep(-.52,-.49,e)-smoothstep(-.44,-.41,e))*step(.42,vn(w.xz*.8-time*.2));
    vec3 white=mix(vec3(1.),sunc,.25)*(.35+.75*clamp(sea.g*1.35,0.,1.));c=mix(c,white,clamp(foam,0.,1.)*.92);
    if(adv<1){float fres=pow(1.-max(view.y,0.),4.);c=mix(c,mix(fogc,sea,.25),fres*.55);}
    vec3 n=normalize(vec3((vn(w.xz*1.7+time*.5)-.5)*.5+(vn(w.xz*.5-time*.3)-.5)*.35,1.,(vn(w.zx*1.7-time*.45)-.5)*.5+(vn(w.zx*.5+time*.25)-.5)*.35));
    if(adv>0){vec2 s0=gl_FragCoord.xy/res;float calm=1.-smoothstep(20.,120.,dist);vec3 m=normalize(vec3(n.x*(.05+.13*calm)+(vn(w.xz*vec2(4.,2.6)+time*.8)-.5)*.05*calm,1.,n.z*(.05+.13*calm)+(vn(w.zx*vec2(4.6,3.)-time*.7)-.5)*.05*calm));vec2 s1=s0+m.xz*.05*calm;vec3 b=wat(s1);if(b.y>-.02||distance(b,cameraPosition)<dist){s1=s0;b=wat(s0);}float thick=min(distance(b,w),40.);vec3 tr=exp(-thick*vec3(.62,.2,.16));c=mix(c,textureLod(scol,s1,0.).rgb*mix(vec3(1.),sea*1.7+.15,.45)+web*.12*nearK*sunc,tr*.8*(1.-clamp(foam,0.,1.)*.9));
    vec3 R=reflect(-view,m);R.y=abs(R.y)+.01;float F=.03+.97*pow(1.-max(dot(m,view),0.),4.5);vec3 rf=mirror(w+vec3(0.,.03,0.),normalize(R),fract(52.98*fract(dot(gl_FragCoord.xy+frame*5.58,vec2(.0671,.00584)))));c=mix(c,rf,clamp(F*1.05+.05,0.,.9)*(1.-clamp(foam,0.,1.)*.85)*far);}
    float gl=pow(max(dot(n,normalize(view+sund)),0.),220.);c+=sunc*smoothstep(.35,.6,gl)*1.1*(1.-smoothstep(-.3,.1,h))*far;
    c=mix(c,fogc,smoothstep(70.,230.,dist)*far);
    gl_FragColor=vec4(c,adv>0?smoothstep(.03,-.03,h-.0):mix(.8,1.,smoothstep(-.15,-1.6,h)));
    #include <colorspace_fragment>
    }` });
  const o = new T.Mesh(new T.PlaneGeometry(1000, 1000), m); o.rotation.x = -Math.PI / 2; o.position.y = -0.02; o.renderOrder = 1; o.layers.set(1); scene.add(o); return m;
}

// ---- 天：渐变、太阳月亮、星星，和一圈画出来的积云 ----
function cloudTex(seed) {
  const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 512; c.height = 256; let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, P = [];
  for (let i = 0; i < 34; i++) { const u = rnd() * 2 - 1, top = Math.pow(1 - Math.abs(u), 0.8); P.push([256 + u * 190, 200 - rnd() * top * 112, 24 + top * 30 * (0.6 + rnd() * 0.6)]); }
  P.sort((a, b) => a[1] - b[1]); const put = (dx, dy, dr, f) => { k.fillStyle = f; for (const [x, y, r] of P) { k.beginPath(); k.arc(x + dx, y + dy, Math.max(2, r + dr), 0, 7); k.fill(); } };
  put(0, 0, 0, 'rgb(205,0,0)'); k.globalCompositeOperation = 'source-atop'; for (const [x, y, r] of P) { const g = k.createRadialGradient(x - r * 0.3, y - r * 0.45, r * 0.1, x, y, r); g.addColorStop(0, 'rgba(255,0,0,1)'); g.addColorStop(0.62, 'rgba(238,0,0,.95)'); g.addColorStop(0.8, 'rgba(205,0,0,.5)'); g.addColorStop(1, 'rgba(190,0,0,0)'); k.fillStyle = g; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); } k.globalCompositeOperation = 'destination-out'; const g = k.createLinearGradient(0, 178, 0, 236); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); k.fillStyle = g; k.fillRect(0, 170, 512, 86); return new T.CanvasTexture(c);
}
export function sky(scene) {
  const u = { top: { value: new T.Color() }, low: { value: new T.Color() }, mid: { value: new T.Color() }, sunc: { value: new T.Color() }, sund: { value: new T.Vector3(0, 1, 0) }, night: { value: 0 }, time: shared.time };
  const dome = new T.Mesh(new T.SphereGeometry(300, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 top,low,mid,sunc,sund;uniform float night,time;
    float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h(vec3(i,1.)),b=h(vec3(i+vec2(1,0),1.)),c=h(vec3(i+vec2(0,1),1.)),d=h(vec3(i+1.,1.));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
    void main(){vec3 d=normalize(v);vec3 c=mix(low,mid,smoothstep(-.02,.22,d.y));c=mix(c,top,smoothstep(.16,.75,d.y));float s=max(dot(d,sund),0.);
    c+=sunc*(pow(s,7.)*.16+pow(s,60.)*.22);float disc=smoothstep(.99885,.9991,s);if(night>.5){float bite=smoothstep(.99885,.9991,dot(d,normalize(sund+vec3(.016,.012,0.))));disc*=1.-bite;}c=mix(c,mix(vec3(1.,.98,.88),vec3(1.,.95,.72),night)*1.35,disc);
    vec2 q=d.xz/(d.y+.12);float wisp=smoothstep(.52,.9,n2(q*vec2(1.1,3.4)+time*.006)*.65+n2(q*vec2(3.,8.)+4.)*.35);c=mix(c,mix(c,vec3(1.),.5),wisp*smoothstep(.1,.4,d.y)*(1.-night*.8)*.6);
    vec3 g=floor(d*85.),f=fract(d*85.)-.5;float r=h(g),tw=.65+.35*sin(time*2.+r*90.);c+=step(.982,r)*smoothstep(.3,.02,length(f))*night*tw*smoothstep(.02,.25,d.y)*(.5+r)*vec3(1.,.96,.85);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })); dome.renderOrder = -3; dome.frustumCulled = false; scene.add(dome);
  const clouds = group(scene), tex = [3, 17, 58, 91].map(cloudTex), cu = { lit: { value: new T.Color() }, dim: { value: new T.Color() }, haze: { value: new T.Color() } };
  for (let i = 0; i < 26; i++) { const deck = i < 17, a = (i / (deck ? 17 : 9)) * TAU + (i % 3) * 0.13, d = 215 + (i % 4) * 12, w = deck ? 62 + ((i * 37) % 44) : 34 + ((i * 23) % 20); const m = new T.Mesh(new T.PlaneGeometry(w, w * 0.5), new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { map: { value: tex[i % 4] }, ...cu, fade: { value: deck ? 0.42 : 0.12 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D map;uniform vec3 lit,dim,haze;uniform float fade;void main(){vec4 t=texture2D(map,u);vec3 c=mix(dim,lit,smoothstep(.5,.97,t.r));c=mix(c,haze,fade*(1.-u.y));gl_FragColor=vec4(c,t.a*.96);\n#include <colorspace_fragment>\n}' })); m.position.set(Math.cos(a) * d, deck ? w * 0.2 : 58 + ((i * 31) % 40), Math.sin(a) * d); m.lookAt(0, m.position.y * 0.6, 0); if (i % 2) m.scale.x = -1, m.material.side = T.DoubleSide; m.renderOrder = -2; clouds.add(m); }
  return { u, dome, clouds, cu };
}
// 远处的小岛剪影，给海平线一点纵深
export function horizon(scene) { const g = group(scene); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.35 + (i % 2) * 0.2, d = 150 + (i % 3) * 22, x = Math.cos(a) * d, z = Math.sin(a) * d; for (let j = 0; j < 3; j++) { const m = mesh(g, new T.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), j % 2 ? 0x4f9a70 : 0x6aae74, x + (j - 1) * 11 * Math.sin(a), -0.6, z - (j - 1) * 11 * Math.cos(a)); m.scale.set(9 + ((i * 5 + j * 3) % 7), 2.5 + ((i * 7 + j * 5) % 7), 9 + ((i + j) % 5)); m.castShadow = m.receiveShadow = false; } } return g; }
// 空气里的东西：白天是花粉，天黑了是萤火虫
export function motes(scene) {
  const n = low ? 90 : 200, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { time: shared.time, map: { value: dot }, night: { value: 0 }, cat: shared.cat, fall: { value: 0 }, tint: { value: new T.Color(1, 1, 1) } }, vertexShader: 'uniform float time,night,fall;uniform vec3 cat;varying float a;void main(){vec3 s=vec3(34.,9.,34.);vec3 q=position*s+vec3(sin(time*.4+position.y*40.)*1.2+time*.35*(1.-night),sin(time*.6+position.x*50.)*.6,cos(time*.35+position.x*30.)*1.2);q.y-=time*fall*(.7+position.x*.6);q=mod(q-cat,s)-s*.5+cat;q.y+=3.;vec4 p=viewMatrix*vec4(q,1.);a=mix(.5+abs(fall)*.25,smoothstep(.1,.9,sin(time*1.7+position.z*60.)),night*step(abs(fall),.01))*smoothstep(0.,3.,-p.z);gl_PointSize=mix(46.+20.*min(abs(fall),1.),120.,night*step(abs(fall),.01))*(.4+position.z*.7)/-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D map;uniform float night,fall;uniform vec3 tint;varying float a;void main(){float t=texture2D(map,gl_PointCoord).a*a;vec3 c=abs(fall)>.01?tint:mix(vec3(1.,.95,.75)*.6,vec3(.95,1.,.35)*1.6,night);gl_FragColor=vec4(c*t,t);}' });
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 3; scene.add(o); return m;
}
