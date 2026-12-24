// 造型工具箱：手绘质感的材质、圆角积木、雕塑（把一堆软球揉成一个整体）、合批
import * as T from '../vendor/three-0.187.0/three.module.js';
export { T };
export const C = { ink: 0x2c2440, white: 0xfff8ec, cream: 0xffecc4, plaster: 0xfbe6c4, red: 0xf0532d, tile: 0xe2583a, tile2: 0xc9432f, blue: 0x2f6f9f, navy: 0x274067, teal: 0x2b9a8f, leaf: 0x5fae4e, wood: 0xa9673c, wood2: 0xc98a52, wood3: 0x7d4a30, honey: 0xffbf3f, rock: 0x8d93a3, rock2: 0xb3b6bd, sand: 0xffdfa6, stone: 0xe9cf9f, stone2: 0xd9b98a, fur: 0xf0a660, stripe: 0xcf7a3a, pink: 0xf6a596, amber: 0xf2a01e, moon: 0xffe27a };

// ---- 材质 ----
// 亮面和暗面之间有一道柔和的分界，边缘带一圈天光。所有材质共用这几个量，由 world 每帧更新
export const shared = { layers: { value: 12 }, rim: { value: new T.Color(0xbfe6ff) }, time: { value: 0 }, veil: { value: 0 }, cat: { value: new T.Vector3() } };
const RAMP = `uniform vec3 rim;
vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection){
  float d = dot(normal, lightDirection);
  return vec3(smoothstep(-.04, .22, d) * .84 + smoothstep(.5, .92, d) * .2);
}`;
const VEIL = `
  float gap = veil - 1.2 - vViewPosition.z, rr = length(vViewPosition.xy / vViewPosition.z), nn = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
  if (gap > 0. && nn < smoothstep(.46, .26, rr)) discard;
  if (vViewPosition.z < 2.8) discard;`;
export function paint(o = {}, { veil = false, rim = 1, tweak } = {}) {
  const m = new T.MeshToonMaterial(o);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.fragmentShader = s.fragmentShader.replace('#include <gradientmap_pars_fragment>', RAMP)
      .replace('#include <opaque_fragment>', `float edge = 1. - saturate(dot(normal, normalize(vViewPosition)));
      outgoingLight += (diffuseColor.rgb * .75 + .1) * rim * smoothstep(.55, 1., edge) * (.35 + .65 * saturate(normal.y * .7 + .5)) * ${(0.55 * rim).toFixed(2)};
      #include <opaque_fragment>`);
    if (veil) s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float veil;\nvoid main() {${VEIL}`);
    tweak?.(s);
  };
  m.customProgramCacheKey = () => `${veil}${rim}${tweak ?? ''}`;
  return m;
}
export const skin = paint({ vertexColors: true });              // 顶点色：合批后的布景和雕塑都用它
export const leafy = paint({ vertexColors: true }, { veil: true }); // 挡住镜头时会变成稀疏网点
const mats = new Map(), geos = new Map();
export function mat(c) { if (c.isMaterial) return c; if (!mats.has(c)) mats.set(c, paint({ color: c })); return mats.get(c); }
const geo = (k, fn) => { if (!geos.has(k)) geos.set(k, fn()); return geos.get(k); };

// 短毛：同一个表面往外叠十来层，越往外毛尖越细。每个顶点的 fur 决定毛长，眼鼻周围最短
const coats = new Map(), furs = [];
export function brush(n) { shared.layers.value = n; for (const k of furs) k.count = n; }
export function coat(m) {
  const layers = 22; if (!coats.has(layers)) coats.set(layers, paint({ vertexColors: true }, { rim: 0.8, tweak: (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float fur; uniform float layers; varying float vh; varying vec3 vp;\nvoid main() {').replace('#include <begin_vertex>', `vh = (float(gl_InstanceID) + 1.) / layers; vp = position; vec3 transformed = position + (normal + vec3(0., -.45, -.35) * vh) * fur * .036 * vh;`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vh; varying vec3 vp;
    vec3 h3(vec3 p){ return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5); }
    void main() { vec3 q = vp * 62., i = floor(q), r = h3(i); if (vh > .35 + r.x * .65 || length(fract(q) - .5 - (r - .5) * .3) > .66 - .42 * vh) discard;`).replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(.86, 1.07, vh) * (.95 + .1 * r.y);');
  } }));
  const k = new T.InstancedMesh(m.geometry, coats.get(layers), layers); k.userData.noInk = true; k.receiveShadow = true; k.castShadow = false; k.frustumCulled = false; k.count = shared.layers.value; furs.push(k); m.add(k); return k;
}

// 角色外面的一圈描线：把背面沿法线撑开
const inkOf = (c) => new T.ShaderMaterial({ side: T.BackSide, fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { color: { value: new T.Color(c) } }]),
  vertexShader: `attribute float fur;
  #include <fog_pars_vertex>
  void main(){ vec4 mvPosition = modelViewMatrix * vec4(position + normal * fur * .031, 1.); vec4 c = projectionMatrix * mvPosition; vec3 n = normalize(normalMatrix * normal);
    vec2 d = normalize((projectionMatrix * vec4(n, 0.)).xy + 1e-5); c.xy += d * .0042 * clamp(c.w, 1.5, 9.) * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.); c.z += .0006 * c.w; gl_Position = c;
    #include <fog_vertex>
  }`,
  fragmentShader: `uniform vec3 color;
  #include <fog_pars_fragment>
  void main(){ gl_FragColor = vec4(color, 1.);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }` });
const inkMat = inkOf(0x4a2436), inkFur = inkOf(0x7a4a3a);
export function outline(root) {
  const list = []; root.traverse((o) => { if (o.isMesh && !o.userData.noInk && !o.material.transparent) list.push(o); });
  for (const m of list) { const k = new T.Mesh(m.geometry, m.geometry.attributes.fur ? inkFur : inkMat); k.userData.ink = true; k.castShadow = k.receiveShadow = false; m.add(k); }
  return root;
}

// ---- 积木 ----
export function group(p, x = 0, y = 0, z = 0) { const g = new T.Group(); g.position.set(x, y, z); p?.add(g); return g; }
export function mesh(p, g, c, x = 0, y = 0, z = 0) { const m = new T.Mesh(g, mat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
const r3 = (v) => Math.round(v * 200) / 200;
function rounded(w, h, d) { // 四条棱都倒了圆角，法线平滑，受光时边上会亮一线
  const r = Math.min(0.09, Math.min(w, h, d) * 0.28), g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, S = [w / 2, h / 2, d / 2], v = [0, 0, 0], q = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)];
    for (let k = 0; k < 3; k++) v[k] = Math.sign(a[k]) * (Math.abs(a[k]) > 0.3 ? S[k] : S[k] - r);
    q.set(...v.map((x, k) => { const e = Math.abs(x) - (S[k] - r); return e > 1e-6 ? Math.sign(x) * e : 0; })).normalize();
    p.setXYZ(i, ...v.map((x, k) => Math.sign(x) * (S[k] - r) + q.getComponent(k) * r)); n.setXYZ(i, q.x, q.y, q.z);
  }
  return g;
}
export function box(p, c, x, y, z, w, h, d) { [w, h, d] = [w, h, d].map(r3); return mesh(p, geo(`x${w},${h},${d}`, () => rounded(w, h, d)), c, x, y, z); }
export function ball(p, c, x, y, z, w, h = w, d = w) { const s = Math.max(w, h, d), q = s > 0.9 ? 24 : s > 0.3 ? 16 : s > 0.1 ? 10 : 7; const m = mesh(p, geo(`b${q}`, () => new T.SphereGeometry(1, q, Math.ceil(q * 0.62))), c, x, y, z); m.scale.set(w, h, d); return m; }
const orb = new T.SphereGeometry(1, 28, 18);
export function bead(p, c, x, y, z, w, h = w, d = w) { const m = mesh(p, orb, c, x, y, z); m.scale.set(w, h, d); return m; }
export function cyl(p, c, x, y, z, top, bottom, h, n = 16) {
  n = n < 7 ? n : Math.max(top, bottom) > 0.9 ? Math.max(28, n) : Math.max(top, bottom) > 0.3 ? 18 : 8; top = r3(top); bottom = r3(bottom); h = r3(h);
  return mesh(p, geo(`c${top},${bottom},${h},${n}`, () => {
    const b = Math.min(0.07, h * 0.25, Math.max(top, bottom) * 0.3), pts = [];
    if (bottom > 0.02) pts.push([0, -h / 2], [Math.max(0.001, bottom - b * 1.6), -h / 2], [bottom - b, -h / 2], [bottom, -h / 2 + b]); else pts.push([0, -h / 2]);
    if (top > 0.02) pts.push([top, h / 2 - b], [Math.max(0, top - b), h / 2], [Math.max(0.001, top - b * 1.6), h / 2], [0, h / 2]); else pts.push([0, h / 2]);
    return new T.LatheGeometry(pts.map(([a, q]) => new T.Vector2(a, q)), n);
  }), c, x, y, z);
}
export function lathe(p, c, x, y, z, pts, n = 28) { if (pts[0][1] > pts.at(-1)[1] + 0.05) pts = [...pts].reverse(); return mesh(p, geo(`l${pts}`, () => new T.LatheGeometry(new T.SplineCurve(pts.map((q) => new T.Vector2(...q))).getPoints(pts.length * 3), n)), c, x, y, z); }
export function ring(p, c, x, y, z, r, tube) { return mesh(p, geo(`t${r}-${tube}`, () => new T.TorusGeometry(r, tube, tube > 0.1 ? 10 : 6, r > 1 ? 36 : r > 0.25 ? 22 : 12)), c, x, y, z); }
export function tube(p, c, pts, r = 0.03, closed = false) { return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q)), closed), pts.length * 3, r, 5, closed), c); }
export function rock(p, c, x, y, z, w, h = w, d = w) {
  const m = mesh(p, geo(`r${Math.abs(Math.round(x * 7 + z * 13)) % 5}`, () => {
    const g = new T.IcosahedronGeometry(1, 2), a = g.attributes.position, s = Math.abs(x * 7 + z * 13) % 5;
    for (let i = 0; i < a.count; i++) { const v = new T.Vector3().fromBufferAttribute(a, i), k = Math.round((Math.sin(v.x * 3 + s) + Math.cos(v.y * 4 - s) + Math.sin(v.z * 3.5 + s * 2)) * 2) * 0.05 + 0.92; v.multiplyScalar(k); v.y = Math.max(-0.5, v.y); a.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  }), c, x, y, z); m.scale.set(w, h, d); return m;
}

// ---- 合批：不会动的东西烤成几大块，每个岛一块，看不见的岛不画 ----
export function batch(root, material = skin, zones = [{ x: 0, z: 0 }]) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), mx = new T.Matrix4();
  const bins = zones.map(() => []), box3 = new T.Vector3();
  root.traverse((o) => {
    for (let q = o; q && q !== root; q = q.parent) if (q.userData.live) return;
    if (!o.isMesh || o.isInstancedMesh || !o.material.isMeshToonMaterial || o.material.emissive.getHex() || o.material.transparent || (o.material.map)) return;
    box3.setFromMatrixPosition(o.matrixWorld); let k = 0, best = 1e9; zones.forEach((z, i) => { const d = Math.hypot(box3.x - z.x, box3.z - z.z) - (z.r ?? 0); if (d < best) { best = d; k = i; } }); bins[k].push(o);
  });
  for (const list of bins) {
    if (!list.length) continue;
    let nv = 0, ni = 0; for (const o of list) { nv += o.geometry.attributes.position.count; ni += o.geometry.index?.count ?? o.geometry.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv * 3), I = new Uint32Array(ni), v = new T.Vector3(), nm = new T.Matrix3(); let a = 0, b = 0;
    for (const o of list) {
      const { position: p, normal: n, color: q } = o.geometry.attributes, c = o.material.color, ix = o.geometry.index; mx.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mx).toArray(P, (a + i) * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3); K[(a + i) * 3] = c.r * (q ? q.getX(i) : 1); K[(a + i) * 3 + 1] = c.g * (q ? q.getY(i) : 1); K[(a + i) * 3 + 2] = c.b * (q ? q.getZ(i) : 1); }
      const cnt = ix?.count ?? p.count; for (let i = 0; i < cnt; i++) I[b + i] = a + (ix ? ix.getX(i) : i);
      a += p.count; b += cnt;
    }
    for (const o of list) o.removeFromParent();
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(K, 3)); g.setIndex(new T.BufferAttribute(I, 1));
    const m = new T.Mesh(g, material); m.userData.trace = zones.length > 1; m.castShadow = m.receiveShadow = true; root.add(m);
  }
  return root;
}

// ---- 雕塑 ----
// 每个零件是椭球（r 为三轴半径）或两头粗细不同的胶囊（a→b）。相邻零件按 k 揉到一起，再用 surface nets 取出表面
export function sculpt(parts, { cell = 0.04, color, fur } = {}) {
  const S = parts.map((q) => ({ k: 0.08, ...q, col: new T.Color(q.c), inv: q.rot ? new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...q.rot))).transpose().elements : null }));
  const one = (q, x, y, z) => {
    if (q.a) { const [ax, ay, az] = q.a, bx = q.b[0] - ax, by = q.b[1] - ay, bz = q.b[2] - az, px = x - ax, py = y - ay, pz = z - az, t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (q.r[0] + (q.r[1] - q.r[0]) * t); }
    x -= q.p[0]; y -= q.p[1]; z -= q.p[2]; if (q.inv) { const m = q.inv; [x, y, z] = [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z]; }
    const [a, b, c] = q.r, k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
  };
  const field = (x, y, z) => { let d = 9; for (const q of S) { const e = one(q, x, y, z); if (q.cut) { const h = Math.max(q.k - Math.abs(d + e), 0) / q.k; d = Math.max(d, -e) + h * h * q.k * 0.25; } else { const h = Math.max(q.k - Math.abs(d - e), 0) / q.k; d = Math.min(d, e) - h * h * q.k * 0.25; } } return d; };
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const q of S) { if (q.cut) continue; const pts = q.a ? [[q.a, q.r[0]], [q.b, q.r[1]]] : [[q.p, q.inv ? Math.max(...q.r) : q.r]]; for (const [p, r] of pts) for (let k = 0; k < 3; k++) { const e = (r.length ? r[k] : r) + cell * 2 + 0.02; lo[k] = Math.min(lo[k], p[k] - e); hi[k] = Math.max(hi[k], p[k] + e); } }
  const n = lo.map((v, k) => Math.ceil((hi[k] - v) / cell) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k), F = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[at(i, j, k)] = field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const id = new Int32Array(F.length).fill(-1), P = [], N = [], K = [], I = [], W = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], col = new T.Color(), e = cell * 0.5;
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const v = []; let m = 0; for (let q = 0; q < 8; q++) { v[q] = F[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue; let x = 0, y = 0, z = 0, c = 0;
    for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; }
    x = lo[0] + (i + x / c) * cell; y = lo[1] + (j + y / c) * cell; z = lo[2] + (k + z / c) * cell; id[at(i, j, k)] = P.length / 3; P.push(x, y, z);
    const gx = field(x + e, y, z) - field(x - e, y, z), gy = field(x, y + e, z) - field(x, y - e, z), gz = field(x, y, z + e) - field(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; N.push(gx / l, gy / l, gz / l);
    if (fur) W.push(fur(x, y, z)); let near = 9, own = S[0]; for (const q of S) { if (q.cut) continue; const d = one(q, x, y, z); if (d < near) { near = d; own = q; } } col.copy(own.col); if (color) { let r = 0, g = 0, b = 0; for (const [ox, oy, oz] of [[1, 1, 0], [-1, 0, 1], [0, -1, -1], [1, 0, -1], [-1, 1, 0]]) { const w = color(x + ox * e * 0.8, y + oy * e * 0.8, z + oz * e * 0.8, own); w != null ? col.set(w) : col.copy(own.col); r += col.r; g += col.g; b += col.b; } K.push(r / 5, g / 5, b / 5); } else K.push(col.r, col.g, col.b);
  }
  const quad = (a, b, c, d, f) => (f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c));
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const v = F[at(i, j, k)] < 0;
    if (v !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], v);
    if (v !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], v);
    if (v !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], v);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I); if (fur) g.setAttribute('fur', new T.Float32BufferAttribute(W, 1)); return g;
}
export const clay = (p, key, parts, opt, x = 0, y = 0, z = 0) => mesh(p, geo(`s${key}`, () => sculpt(parts(), opt)), skin, x, y, z);

// 圆溜溜的黑眼睛，带高光
export function eye(p, x, y, z, r = 0.05, c = C.ink) { const g = group(p, x, y, z); ball(g, c, 0, 0, 0, r, r * 1.15, r * 0.7).userData.noInk = true; const h = ball(g, 0xffffff, r * 0.3, r * 0.45, r * 0.55, r * 0.3); h.castShadow = false; h.userData.noInk = true; return g; }
export const gleam = new T.MeshBasicMaterial({ color: 0xffffff });

export function label(text) {
  const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 384; c.height = 80;
  k.font = '48px Guan, "Microsoft YaHei", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
  k.lineWidth = 12; k.strokeStyle = '#123a4a'; k.lineJoin = 'round'; k.strokeText(text, 192, 42); k.fillStyle = '#ffe9a8'; k.fillText(text, 192, 42);
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthWrite: false, transparent: true }));
  s.material.map.colorSpace = T.SRGBColorSpace; s.scale.set(2.4, 0.5, 1); return s;
}
