// 低多边形积木。造型方法和配色沿用“胖胖群岛”。
import * as T from '../vendor/three.module.js';
export { T };
export const C = { sky: 0xfff9ed, red: 0xf45939, tile: 0xe84e32, blue: 0x3076aa, leaf: 0x42a95f, wood: 0xbb6936, honey: 0xffb635, cream: 0xffedbd, ink: 0x24394c, rock: 0x7e9394, rock2: 0xa9b5a5, fur: 0xe0a064, stripe: 0xb8733c, white: 0xfffaf0, pink: 0xf39a8b, amber: 0xf0a020 };
const mats = new Map(), geos = new Map();
export function mat(c) {
  if (c.isMaterial) return c;
  if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true }));
  return mats.get(c);
}
const geo = (k, fn) => { if (!geos.has(k)) geos.set(k, fn()); return geos.get(k); };
export function group(p, x = 0, y = 0, z = 0) { const g = new T.Group(); g.position.set(x, y, z); p?.add(g); return g; }
function mesh(p, g, c, x, y, z) { const m = new T.Mesh(g, mat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
export function box(p, c, x, y, z, w, h, d) { const m = mesh(p, geo('box', () => new T.BoxGeometry()), c, x, y, z); m.scale.set(w, h, d); return m; }
export function ball(p, c, x, y, z, w, h = w, d = w, lod = 1) { const m = mesh(p, geo(`b${lod}`, () => new T.IcosahedronGeometry(1, lod)), c, x, y, z); m.scale.set(w, h, d); return m; }
export function cyl(p, c, x, y, z, top, bottom, h, n = 12) {
  const flip = bottom === 0, r = flip ? top : bottom, k = flip ? 0 : top / bottom;
  const m = mesh(p, geo(`c${n}-${k.toFixed(3)}-${flip}`, () => (flip ? new T.CylinderGeometry(1, 0, 1, n) : new T.CylinderGeometry(k, 1, 1, n))), c, x, y, z);
  m.scale.set(r, h, r); return m;
}
export function ring(p, c, x, y, z, r, tube) { return mesh(p, geo(`t${r}-${tube}`, () => new T.TorusGeometry(r, tube, 6, 18)), c, x, y, z); }

// 不会动的东西按几何体合批，上千个零件只剩几十次绘制
// 挡在镜头和胖胖之间的树叶会变成稀疏的网点
export const leafy = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
export const veil = { value: 0 };
leafy.onBeforeCompile = (s) => {
  s.uniforms.veil = veil;
  s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float veil;
    void main() {
      float gap = veil - 1.2 - vViewPosition.z;
      float r = length(vViewPosition.xy / vViewPosition.z), n = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
      if (gap > 0. && n < smoothstep(.46, .26, r)) discard;
      if (vViewPosition.z < 1.5) discard;`);
};
export function batch(root, material = mat(0xffffff)) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), bins = new Map();
  root.traverse((o) => {
    for (let q = o; q && q !== root; q = q.parent) if (q.userData.live) return;
    if (!o.isMesh || o.isInstancedMesh || !o.material.isMeshStandardMaterial || o.userData.keep || o.material.emissive.getHex() || o.material.transparent) return;
    if (!bins.has(o.geometry)) bins.set(o.geometry, []);
    bins.get(o.geometry).push(o);
  });
  for (const [g, list] of bins) {
    const all = new T.InstancedMesh(g, material, list.length);
    list.forEach((m, i) => { all.setMatrixAt(i, inv.clone().multiply(m.matrixWorld)); all.setColorAt(i, m.material.color); m.removeFromParent(); });
    all.castShadow = all.receiveShadow = true; all.frustumCulled = false;
    root.add(all);
  }
}
export function label(text) {
  const c = document.createElement('canvas'), k = c.getContext('2d');
  c.width = 256; c.height = 64;
  k.font = '700 34px "Yuanti SC", YouYuan, "Microsoft YaHei", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
  k.lineWidth = 8; k.strokeStyle = '#24394c'; k.lineJoin = 'round'; k.strokeText(text, 128, 32); k.fillStyle = '#fff'; k.fillText(text, 128, 32);
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthWrite: false, transparent: true }));
  s.material.map.colorSpace = T.SRGBColorSpace; s.scale.set(3, 0.75, 1);
  return s;
}
