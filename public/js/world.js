import { T, C, mat, group, ball, box, cyl, ring, batch, leafy, veil } from './build.js';
import * as L from './level.js';
import { hat } from './cat.js';

const TAU = Math.PI * 2;
const lamp = new T.MeshStandardMaterial({ color: 0xffda78, emissive: 0xff9e32, emissiveIntensity: 0.1 });
const glass = new T.MeshStandardMaterial({ color: 0x214558, emissive: 0xffbc51, emissiveIntensity: 0 });
const canGlow = new T.MeshStandardMaterial({ color: 0xfff3b8, emissive: 0xffd35a, emissiveIntensity: 0.9, roughness: 0.5 });

// 从正午到入夜：每找到一罐，天就晚一点
const SKIES = [
  { top: 0x3fa4dc, low: 0xc9f0ee, sun: 0xfff1cc, power: 2.5, amb: 2.0, sea: 0x18aebb, deep: 0x0b6ba6, h: 0.95 },
  { top: 0x4ba0d2, low: 0xf4ecc9, sun: 0xffe7b0, power: 2.5, amb: 1.9, sea: 0x20a9b4, deep: 0x0d659c, h: 0.75 },
  { top: 0x5a93c4, low: 0xffdcA0, sun: 0xffd28a, power: 2.5, amb: 1.7, sea: 0x2f9fae, deep: 0x125c90, h: 0.55 },
  { top: 0x5c78ac, low: 0xffb978, sun: 0xffb468, power: 2.4, amb: 1.5, sea: 0x3a8ca3, deep: 0x184f82, h: 0.4 },
  { top: 0x47588f, low: 0xf6906d, sun: 0xff9562, power: 2.0, amb: 1.25, sea: 0x3f7596, deep: 0x1c3f70, h: 0.3 },
  { top: 0x2b3a70, low: 0xb5698a, sun: 0xd58ba0, power: 1.4, amb: 1.1, sea: 0x35598a, deep: 0x182f5e, h: 0.34 },
  { top: 0x0d1740, low: 0x31508a, sun: 0x9dbcff, power: 1.1, amb: 0.95, sea: 0x1b4175, deep: 0x0a1c46, h: 0.7 },
];

export class World {
  constructor(canvas) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = T.PCFShadowMap;
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(50, 1, 0.1, 320);
    this.scene.fog = new T.Fog(0xffffff, 60, 190);
    this.sun = new T.DirectionalLight(0xffffff, 2); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); Object.assign(this.sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 130 });
    this.sun.shadow.normalBias = 0.05; this.sun.shadow.bias = -0.0004;
    this.amb = new T.HemisphereLight(0xffffff, 0xffe7d6, 2);
    this.scene.add(this.sun, this.sun.target, this.amb);
    this.live = []; this.parts = {}; this.puffs = [];
    this.sky(); this.terrain(); this.water();
    const still = group(this.scene);
    const wood = group(this.scene); this.scenery(still, wood); batch(wood, leafy);
    this.lighthouse(still); this.castle(still); this.mill(still); this.books(still); this.bay(still);
    this.items(still); batch(still);
    this.setTime(0, true);
  }
  moving(o, fn) { o.userData.live = true; this.live.push(fn); return o; }

  sky() {
    this.skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new T.Color() }, low: { value: new T.Color() }, night: { value: 0 } },
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 top,low;uniform float night;
        float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.5);}
        void main(){vec3 d=normalize(v);vec3 c=mix(low,top,smoothstep(-.02,.55,d.y));
        vec3 g=floor(d*70.);vec3 f=fract(d*70.)-.5;float s=step(.985,h(g))*smoothstep(.32,.0,length(f));
        c+=s*night*smoothstep(.05,.3,d.y);gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` });
    this.dome = new T.Mesh(new T.SphereGeometry(280, 24, 14), this.skyMat); this.scene.add(this.dome);
    this.clouds = group(this.scene);
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU, g = group(this.clouds, Math.cos(a) * (95 + (i % 3) * 18), 30 + (i % 4) * 7, Math.sin(a) * (95 + (i % 3) * 18));
      for (let j = 0; j < 5; j++) { const m = ball(g, 0xffffff, (j - 2) * 4.2, Math.sin(j * 2 + i) * 1.2, Math.cos(j * 3 + i) * 2, 4.5 - Math.abs(j - 2), 2.6 - Math.abs(j - 2) * 0.5, 3.4); m.castShadow = m.receiveShadow = false; }
    }
  }

  terrain() {
    const n = L.SIZE, pos = [], col = [], c = new T.Color();
    const H = (i, j) => L.HEIGHTS[j * (n + 1) + i], P = (i, j) => [i - L.HALF, H(i, j), j - L.HALF];
    const tri = (a, b, d) => {
      const y = (a[1] + b[1] + d[1]) / 3; if (y < -2.6) return;
      const steep = Math.max(a[1], b[1], d[1]) - Math.min(a[1], b[1], d[1]), jitter = Math.sin(a[0] * 12.9 + a[2] * 78.2 + b[0]) * 0.5 + 0.5;
      const x = a[0], z = a[2], castle = Math.hypot(x - 4, z + 36) < 24, books = Math.hypot(x + 42, z + 2) < 20;
      c.set(steep > 1.35 ? (jitter > 0.5 ? 0xb99b78 : 0xa98a69) : y < 0.15 ? 0xf3cf8e : y < 1.15 ? (jitter > 0.5 ? 0xffe0a0 : 0xfad794)
        : books ? (jitter > 0.55 ? 0xd6c553 : 0xc7bb4a) : castle ? (jitter > 0.55 ? 0x6fbb5a : 0x62ad55) : jitter > 0.55 ? 0x9bd25a : 0x8cc751);
      pos.push(...a, ...b, ...d); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1); tri(a, d, b); tri(b, d, e); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); m.receiveShadow = m.castShadow = true;
    this.scene.add(m);
  }

  water() {
    const n = L.SIZE + 1, tex = new T.DataTexture(L.HEIGHTS, n, n, T.RedFormat, T.FloatType); tex.magFilter = tex.minFilter = T.NearestFilter; tex.needsUpdate = true;
    this.sea = new T.ShaderMaterial({ transparent: true, uniforms: { map: { value: tex }, time: { value: 0 }, sea: { value: new T.Color() }, deep: { value: new T.Color() }, fogc: { value: new T.Color() } },
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform sampler2D map;uniform float time;uniform vec3 sea,deep,fogc;
        float hh(vec2 i){return texture2D(map,(clamp(i,0.,150.)+.5)/151.).r;}
        float height(vec2 p){p+=75.;vec2 i=floor(p),f=fract(p);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
        void main(){float h=height(w.xz);if(max(abs(w.x),abs(w.z))>74.)h=-3.;
        float wave=.5*sin(.35*w.x+.2*w.z+time*.5)+.3*cos(.5*w.z-.3*w.x-time*.7);
        vec3 c=mix(deep,sea,smoothstep(-3.,-.6,h+wave*.35));c=mix(c,vec3(.72,.98,.88)*(.35+.65*sea.g*1.4),smoothstep(-.9,-.05,h)*.6);
        float edge=h+.1*sin(time*1.3+w.x*.7+w.z*.5);float foam=1.-smoothstep(.03,.1,abs(edge+.16));foam+=.6*(1.-smoothstep(.02,.07,abs(edge+.55)));
        float st=abs(fract(w.z*.45+.12*sin(w.x*.8+time)+time*.05)-.5);float cu=(1.-smoothstep(.01,.05,st))*smoothstep(.9,1.35,sin(w.x*1.3+w.z*.4+time*.6)+.6*sin(w.z*2.1-time));
        c=mix(c,vec3(1.),min(1.,foam*.85+cu*.4)*(.35+.65*sea.g*1.3));
        float d=length(w-cameraPosition);c=mix(c,fogc,smoothstep(60.,190.,d));
        gl_FragColor=vec4(c,mix(.82,.97,smoothstep(-.3,-2.,h)));
        #include <colorspace_fragment>
        }` });
    const m = new T.Mesh(new T.PlaneGeometry(560, 560), this.sea); m.rotation.x = -Math.PI / 2; m.position.y = -0.02; this.scene.add(m);
  }

  scenery(p, wood) {
    for (const t of L.TREES) {
      const g = group(wood, t.x, t.y - 0.1, t.z); g.scale.setScalar(t.size); g.rotation.y = t.yaw;
      if (t.kind === 1) { cyl(g, C.wood, 0, 0.5, 0, 0.1, 0.16, 1.1, 7); for (let i = 0; i < 3; i++) cyl(g, [0x277a56, C.leaf, 0x76bf54][i], 0, 1.2 + i * 0.5, 0, 0.03, 0.75 - 0.12 * i, 1.2, 8); }
      else if (t.kind === 2) {
        for (let i = 0; i < 4; i++) cyl(g, C.wood, 0.05 * i * i * 0.6, 0.3 + i * 0.5, 0, 0.1, 0.14, 0.55, 7);
        for (let i = 0; i < 7; i++) { const r = group(g, 0.28, 2.2, 0); r.rotation.y = (i * TAU) / 7; ball(r, i % 2 ? 0x549e42 : 0x84c638, 0.62, 0, 0, 0.8, 0.1, 0.24).rotation.z = -0.3; }
        ball(g, C.wood, 0.35, 2, 0.16, 0.14); ball(g, C.wood, 0.14, 2, -0.1, 0.13);
      } else { cyl(g, C.wood, 0, 0.6, 0, 0.11, 0.17, 1.3, 7); ball(g, t.kind === 3 ? 0xe0702c : 0x398d4f, 0.1, 1.5, 0, 0.75, 0.68, 0.72); ball(g, t.kind === 3 ? 0xff9a36 : 0x7ec136, -0.12, 2, 0.05, 0.64, 0.6, 0.62); }
    }
    let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 900; k++) {
      const x = (r() - 0.5) * 140, z = (r() - 0.5) * 140, y = L.ground(x, z); if (y < -1.2 || L.slope(x, z)[2] > 1 || L.solids.some((o) => L.inside(o, x, z, 0.4))) continue;
      if (y < 0) { if (k % 3 === 0) { const q = 0.25 + r() * 0.5; ball(p, k % 2 ? C.rock : C.rock2, x, y + 0.2, z, q, q * 0.8, q, 0); } continue; }
      if (y < 1.3) { if (k % 4 === 0) ball(p, k % 8 ? 0xffefcc : C.pink, x, y + 0.03, z, 0.09, 0.05, 0.08, 0); continue; }
      if (k % 3) for (let i = 0; i < 3; i++) cyl(p, i ? 0x5fb946 : 0x3e9551, x + (i - 1) * 0.12, y + 0.14, z + Math.sin(i * 4) * 0.1, 0, 0.055, 0.32, 4).rotation.z = (1 - i) * 0.3;
      else { cyl(p, C.leaf, x, y + 0.13, z, 0.02, 0.02, 0.26, 4); ball(p, [0xff8738, C.sky, 0xf7a6c0, C.honey][k % 4], x, y + 0.3, z, 0.1, 0.07, 0.1, 0); }
    }
    for (const b of L.PLANKS) {
      const g = group(p, b.x, b.y1, b.z); g.rotation.y = b.yaw;
      box(g, b.end ? 0xe6aa64 : 0xd89050, 0, -0.08, 0, 2.6, 0.15, 0.86);
      if (b.end) for (const q of [-1.22, 1.22]) { cyl(g, C.wood, q, -0.7, 0, 0.1, 0.12, 2.6, 7); cyl(g, C.cream, q, 0.6, 0, 0.12, 0.12, 0.14, 8); }
    }
    for (const o of L.solids) if (o.crate) { const h = o.y1 - o.y0, g = group(p, o.x, o.y1 - h / 2, o.z); box(g, 0xd58b43, 0, 0, 0, o.hx * 2, h, o.hz * 2); box(g, C.cream, 0, 0.01, 0, 0.3, h + 0.01, o.hz * 2 + 0.02); for (const q of [-1, 1]) box(g, C.wood, 0, q * (h / 2 - 0.08), 0, o.hx * 2 + 0.06, 0.14, o.hz * 2 + 0.06); }
    // 码头和邮船
    const d = group(p, 0, 0.55, 40.5); for (let i = 0; i < 12; i++) box(d, i % 2 ? 0xd89050 : 0xe6aa64, 0, 0, -2 + i * 0.42, 2, 0.14, 0.38);
    const boat = this.moving(group(p, 3.2, 0, 43), (t) => { boat.position.y = Math.sin(t * 1.6) * 0.07; boat.rotation.z = Math.sin(t * 1.3) * 0.04; }); boat.rotation.y = 0.5;
    for (const [c, y, x, l] of [[C.red, 0.3, 1.05, 1.9], [C.sky, 0.6, 1.1, 1.95], [0xe8af6b, 0.78, 1.02, 1.8]]) { const m = cyl(boat, c, 0, y, 0, 1, 0.93, 0.4, 12); m.scale.x = x; m.scale.z = l; }
    box(boat, C.sky, 0, 1.4, -0.5, 1.3, 0.95, 1.2); box(boat, C.blue, 0, 1.45, -0.5, 1.36, 0.4, 1.26); box(boat, C.red, 0, 1.95, -0.5, 1.55, 0.18, 1.5); cyl(boat, C.ink, -0.3, 2.3, -0.7, 0.16, 0.2, 0.7);
  }

  house(p, x, y, z, w, h, d, roof, wall) {
    const g = group(p, x, y, z); box(g, wall, 0, h / 2, 0, w, h, d);
    for (let i = 0; i < 8; i++) box(g, wall, 0, h + i * 0.19, 0, w * (1 - i / 8), 0.2, d - 0.04);
    const a = Math.atan2(1.55, w / 2), len = Math.hypot(1.55, w / 2) + 0.35;
    for (const s of [-1, 1]) { const r = group(g, s * (w / 4 + 0.05), h + 0.8, 0); r.rotation.z = -s * a; box(r, roof, 0, 0, 0, len, 0.2, d + 0.5); for (let j = 0; j < 7; j++) box(r, C.tile, 0, 0.11, (j / 6 - 0.5) * d, len, 0.06, 0.07); }
    box(g, C.wood, 0, 0.75, d / 2 + 0.03, 0.9, 1.5, 0.1); ball(g, C.honey, 0.3, 0.75, d / 2 + 0.12, 0.06);
    for (const s of [-1, 1]) { box(g, C.blue, s * w * 0.32, 1.7, d / 2 + 0.03, 0.85, 1, 0.08); box(g, glass, s * w * 0.32, 1.7, d / 2 + 0.06, 0.66, 0.8, 0.08); box(g, C.sky, s * w * 0.32, 1.7, d / 2 + 0.11, 0.07, 0.8, 0.04); }
    return g;
  }

  lighthouse(p) {
    const h = L.HOME; this.house(p, h.x, h.y - 0.1, h.z, 5.4, 3.3, 4.6, C.red, C.cream);
    const g = group(p, L.LIGHT.x, L.LIGHT.y - 0.2, L.LIGHT.z);
    for (let j = 0; j < 6; j++) cyl(g, j % 2 ? C.sky : C.tile, 0, 1 + j * 2, 0, 2.2 - j * 0.15, 2.32 - j * 0.15, 2, 16);
    box(g, C.wood, 0, 1.1, 2.24, 1.2, 2, 0.2); ball(g, C.honey, 0.4, 1.1, 2.38, 0.08);
    for (let j = 1; j < 5; j++) box(g, glass, 0, 1.2 + j * 2, 2.16 - j * 0.15, 0.5, 0.8, 0.2);
    cyl(g, C.ink, 0, 12.1, 0, 2, 1.9, 0.3, 16);
    this.lamp = cyl(g, lamp, 0, 13.2, 0, 0.95, 0.95, 1.9, 12);
    for (let j = 0; j < 8; j++) cyl(g, C.ink, 1.15 * Math.sin((j * TAU) / 8), 13.2, 1.15 * Math.cos((j * TAU) / 8), 0.06, 0.06, 2, 6);
    cyl(g, C.red, 0, 14.9, 0, 0.1, 1.7, 1.5, 16); ball(g, C.honey, 0, 15.8, 0, 0.22);
    const beam = this.moving(group(this.scene, L.LIGHT.x, L.LIGHT.y + 13, L.LIGHT.z), (t) => { beam.rotation.y = t * 0.5; });
    this.beamMat = new T.MeshBasicMaterial({ color: 0xffefb4, transparent: true, opacity: 0, depthWrite: false, fog: false, side: T.DoubleSide });
    for (const s of [-1, 1]) { const c = cyl(beam, this.beamMat, 0, -1.5, s * 30, 6, 0.8, 58, 16); c.rotation.x = (s * Math.PI) / 2 + s * 0.05; c.castShadow = c.receiveShadow = false; }
    this.beam = beam; this.glow = new T.PointLight(0xffc766, 0, 60, 1.2); this.glow.position.set(L.LIGHT.x, L.LIGHT.y + 13, L.LIGHT.z + 2); this.scene.add(this.glow);
  }

  castle(p) {
    const { x, z, y, half: h, wall } = L.CASTLE, w0 = 0xffd99a, top = y + wall;
    const wallAt = (cx, cz, lx, lz) => { box(p, w0, cx, top / 2, cz, lx, top, lz); const n = Math.floor(Math.max(lx, lz) / 1.1); for (let i = 0; i < n; i++) { const k = ((i + 0.5) / n - 0.5) * Math.max(lx, lz); if (i % 2) box(p, C.cream, cx + (lx > lz ? k : 0), top + 0.3, cz + (lx > lz ? 0 : k), lx > lz ? 0.7 : lx, 0.7, lx > lz ? lz : 0.7); } };
    wallAt(x, z - h, h * 2 + 1.2, 1.2); wallAt(x - h, z, 1.2, h * 2); wallAt(x + h, z, 1.2, h * 2); wallAt(x - 5.6, z + h, 7.8, 1.2); wallAt(x + 5.6, z + h, 7.8, 1.2);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cyl(p, 0xffcd83, x + a * h, (top + 1.8) / 2, z + b * h, 1.45, 1.6, top + 1.8, 10); cyl(p, C.blue, x + a * h, top + 3, z + b * h, 0.05, 2, 2.6, 10); }
    box(p, w0, x, y + 6.9, z + h, 4, 1.3, 1.25);
    box(p, C.cream, x, (y + 9) / 2, z - 3, 5.6, y + 9, 5.6);
    for (const s of [-1, 1]) for (const q of [-1, 1]) cyl(p, C.blue, x + s * 2.5, y + 9.6, z - 3 + q * 2.5, 0.02, 0.5, 1.2, 6);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) box(p, glass, x + s * 1.2, y + 2.5 + i * 2.3, z - 0.17, 0.5, 1, 0.1);
    for (const s of L.LEDGES) { box(p, 0xd89050, s.x, s.y1 - 0.12, s.z, 1.9, 0.24, 1.9); box(p, C.wood, s.x, s.y1 - 0.4, s.z, 1.3, 0.3, 1.3); cyl(p, C.wood, s.x, s.y1 / 2 + 0.6, s.z, 0.14, 0.16, s.y1 - 1.4, 6); }
    const g = this.moving(group(this.scene, L.GATE.x, y, L.GATE.z), (t, dt) => { const goal = L.GATE.off ? 4.3 : 0; g.position.y += (y + goal - g.position.y) * Math.min(1, dt * 1.6); });
    for (let i = -3; i <= 3; i++) box(g, C.wood, i * 0.52, 2.2, 0, 0.2, 4.5, 0.24); for (let i = 0; i < 4; i++) box(g, C.ink, 0, 0.7 + i * 1.1, 0, 3.6, 0.18, 0.3);
    const b = L.PLATE, pl = this.moving(group(this.scene, b.x, b.y, b.z), (t, dt) => { const goal = L.GATE.off ? -0.12 : 0.06; pl.position.y += (b.y + goal - pl.position.y) * Math.min(1, dt * 8); });
    cyl(pl, C.rock2, 0, 0, 0, b.r, b.r + 0.1, 0.2, 14); cyl(pl, C.red, 0, 0.1, 0, b.r * 0.7, b.r * 0.72, 0.06, 14); cyl(p, C.rock, b.x, b.y - 0.05, b.z, b.r + 0.35, b.r + 0.45, 0.2, 14);
    for (const [a, c, e] of [[0, -0.08, 0.32], [-0.36, 0.28, 0.14], [0, 0.4, 0.14], [0.36, 0.28, 0.14]]) cyl(pl, C.cream, a, 0.15, -c, e, e, 0.05, 10);
  }

  mill(p) {
    const g = group(p, L.MILL.x, L.MILL.y - 0.2, L.MILL.z); cyl(g, 0xffefd1, 0, 3.6, 0, 1.3, 2.15, 7.4, 12); cyl(g, C.red, 0, 8.2, 0, 0.04, 1.9, 2, 12);
    box(g, C.wood, -1.95, 1, 0.9, 0.3, 1.9, 1); for (let i = 0; i < 2; i++) box(g, glass, 0, 2.6 + i * 2.2, 1.9 - i * 0.28, 0.6, 0.8, 0.2);
    const rotor = this.moving(group(this.scene, L.MILL.x - 2, L.MILL.y + 6.4, L.MILL.z), (t) => { rotor.rotation.x = t * 2.4; });
    for (let a = 0; a < 4; a++) { const arm = group(rotor); arm.rotation.x = (a * Math.PI) / 2; box(arm, C.wood, 0, 2.3, 0, 0.18, 4.6, 0.2); box(arm, C.sky, 0, 3, 0.45, 0.1, 2.9, 0.9); box(arm, C.red, 0, 4.25, 0.45, 0.12, 0.4, 0.9); }
    ball(rotor, C.honey, -0.15, 0, 0, 0.42);
    const gm = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 26; i++) { const m = box(this.scene, gm, 0, 0, 0, 1, 0.04, 0.05); m.castShadow = false; const sp = 0.8 + (i % 5) * 0.18; this.live.push((t) => { const k = (t * sp + i * 0.37) % 1, x = L.WIND.x1 + 1 - k * 11; m.position.set(x, L.ground(x, -2) + 0.5 + (i % 6) * 0.55, -2 + Math.sin(i * 7) * 2); m.scale.x = 0.6 + Math.sin(k * Math.PI) * 1.8; }); }
    for (const q of [-1.6, 1.6]) { const f = group(p, 33.8, L.ground(33.8, -2 + q * 1.4), -2 + q * 1.4); cyl(f, C.ink, 0, 1.2, 0, 0.06, 0.08, 2.4, 6); const s = this.moving(group(this.scene, 33.8, f.position.y + 2.2, -2 + q * 1.4), (t) => { s.rotation.y = Math.PI / 2 + Math.sin(t * 9 + q) * 0.2; }); for (let i = 0; i < 4; i++) cyl(s, i % 2 ? C.sky : C.red, 0, 0, -0.2 - i * 0.35, 0.2 - i * 0.03, 0.23 - i * 0.03, 0.36, 8).rotation.x = -Math.PI / 2; }
  }

  books(p) {
    const b = L.BOOKS, H = b.h / 4;
    for (let j = 0; j < 4; j++) {
      const g = group(p, b.x, b.y + H * (j + 0.5), b.z), c = [0xc85a37, 0x268573, 0x477ca9, 0xe0a030][j]; g.rotation.y = [0.02, -0.03, 0.025, 0][j];
      box(g, C.cream, 0, 0, 0, b.hx * 2 - 0.3, H * 0.8, b.hz * 2 - 0.3); for (const k of [-1, 1]) box(g, c, 0, (k * H * 0.88) / 2, 0, b.hx * 2, H * 0.12, b.hz * 2); box(g, c, -b.hx + 0.1, 0, 0, 0.24, H, b.hz * 2);
      box(g, C.honey, -b.hx - 0.03, 0, 0.8, 0.06, H * 0.55, 0.5); box(g, C.red, 1.6, -0.3, b.hz + 0.05, 0.6, 0.05, 1);
    }
    const pen = group(p, b.x + 5.4, b.y, b.z + 1.2); pen.rotation.z = 0.32; cyl(pen, C.honey, 0, 4, 0, 0.42, 0.42, 7, 6); cyl(pen, C.cream, 0, 0.2, 0, 0.42, 0.04, 0.9, 6); cyl(pen, C.ink, 0, 7.6, 0, 0.45, 0.45, 0.4, 6); cyl(pen, C.pink, 0, 8.1, 0, 0.42, 0.42, 0.7, 6);
    this.bouncers = L.PADS_BOUNCE.map((s) => { const g = group(this.scene, s.x, s.y1, s.z); g.userData.live = true; box(g, C.pink, 0, -0.25, 0, s.hx * 2, 0.5, s.hz * 2); box(g, C.blue, 0, -0.26, 0, s.hx * 1.1, 0.52, s.hz * 2 + 0.03); g.kick = 0; this.live.push((t, dt) => { g.kick *= Math.exp(-dt * 6); g.scale.y = 1 + Math.sin(t * 34) * 0.5 * g.kick; }); return g; });
  }

  bay(p) {
    const s = L.STATUE, g = group(p, s.x, s.y, s.z), fur = 0xf0a55c; g.rotation.y = 2.6;
    cyl(g, 0xe09646, 0, 0.2, 0, 3.2, 3.4, 0.8, 18); cyl(g, C.sky, 0, 0.7, 0, 3, 3.1, 0.25, 18); const c = group(g, 0, 0.75, 0); c.scale.setScalar(2.2);
    ball(c, fur, 0, 0.75, 0, 0.79, 0.85, 0.67, 2); ball(c, C.sky, 0, 0.74, 0.27, 0.71, 0.76, 0.54, 2); const h = group(c, 0, 1.7, 0); ball(h, fur, 0, 0, 0, 0.99, 0.85, 0.79, 2);
    for (const q of [-1, 1]) { cyl(h, fur, 0.61 * q, 0.666, 0, 0, 0.38, 0.87, 5).rotation.z = -0.27 * q; cyl(h, C.pink, 0.62 * q, 0.67, 0.158, 0, 0.22, 0.54, 5).rotation.z = -0.27 * q; ball(h, C.sky, 0.22 * q, -0.252, 0.543, 0.5, 0.38, 0.323, 2); ball(h, C.ink, 0.407 * q, 0.026, 0.72, 0.083, 0.105, 0.058); ball(c, C.sky, 0.49 * q, 0.18, 0.4, 0.31, 0.214, 0.38); }
    for (let i = -1; i <= 1; i++) ball(h, C.stripe, i * 0.196, 0.56, 0.54, 0.057, 0.198, 0.047).rotation.x = -0.76; ball(h, 0xc55742, 0, -0.17, 0.877, 0.106, 0.069, 0.065); cyl(c, C.red, 0, 1.06, 0, 0.71, 0.75, 0.182, 18); ball(c, C.honey, 0, 1.01, 0.8, 0.162);
    for (const q of L.PERCHES) { cyl(p, C.wood, q.x, q.y + 0.1, q.z, 0.5, 0.6, 0.35, 9); cyl(p, 0xe6aa64, q.x, q.y + 0.28, q.z, 0.46, 0.46, 0.05, 9); }
    for (let i = 0; i < 5; i++) ball(p, i % 2 ? C.rock : C.rock2, -20.5 + Math.cos(i) * 1.7, 1.4, 53.4 + Math.sin(i * 1.7) * 1, 0.7, 0.9, 0.8, 0);
  }

  items(still) {
    this.fish = L.FISH.map((f) => { const g = group(this.scene, f.x, f.y + 0.75, f.z); ball(g, 0xffc35c, 0, 0, 0, 0.13, 0.2, 0.3); cyl(g, 0xf08c2e, 0, 0, -0.36, 0.2, 0.03, 0.24, 4).rotation.x = -Math.PI / 2; ball(g, C.ink, 0.1, 0.06, 0.16, 0.035); ball(g, C.ink, -0.1, 0.06, 0.16, 0.035); return g; });
    this.treats = L.TREATS.map((f) => { const g = group(this.scene, f.x, f.y, f.z); cyl(g, 0xf6efe2, 0, 0.14, 0, 0.62, 0.46, 0.28, 14); const m = group(g, 0, 0.42, 0); for (let i = 0; i < 5; i++) { const q = box(m, i % 2 ? 0x9a5a45 : 0xb87058, Math.sin(i * 2.5) * 0.22, i * 0.07 - 0.06, Math.cos(i * 2.5) * 0.22, 0.27, 0.27, 0.27); q.rotation.set(i, i * 2, 0); } g.food = m; return g; });
    this.cans = Object.fromEntries(L.CANS.map((c) => { const g = this.can(this.scene); g.position.set(c.x, c.y, c.z); return [c.id, g]; }));
    for (const l of L.LITTERS) { const g = group(still, l.x, l.y, l.z); box(g, 0xd8d2c8, 0, 0.12, 0, 1.7, 0.24, 1.3); box(g, 0xf4ead2, 0, 0.25, 0, 1.5, 0.06, 1.1); for (const [a, b, c, d, h] of [[-0.8, 0, 0.12, 1.3, 0.5], [0.8, 0, 0.12, 1.3, 0.5], [0, -0.6, 1.7, 0.12, 0.62], [0, 0.6, 1.7, 0.12, 0.34]]) box(g, 0xe8e3da, a, h / 2, b, c, h, d); const s = group(g, 1.15, 0, -0.4); cyl(s, C.wood, 0, 0.7, 0, 0.06, 0.07, 1.4, 6); box(s, C.blue, 0, 1.45, 0, 0.8, 0.55, 0.08); ball(s, C.white, 0, 1.4, 0.05, 0.13, 0.11, 0.04); for (let i = -1; i <= 1; i++) ball(s, C.white, i * 0.14, 1.56, 0.05, 0.055, 0.06, 0.04); }
    this.breakables = Object.fromEntries(L.BREAKABLES.map((b) => { const g = group(this.scene, b.x, b.y, b.z); if (b.rock) { ball(g, C.rock, 0, 1, 0, b.r, 1.5, b.r, 0); ball(g, C.rock2, 0.7, 0.5, 0.6, 0.9, 0.8, 0.8, 0); for (let i = 0; i < 4; i++) box(g, C.ink, 0.1 * i - 0.2, 0.6 + i * 0.4, -1.35 + i * 0.06, 0.09, 0.5, 0.2).rotation.z = i % 2 ? 0.7 : -0.6; } else { cyl(g, 0xc97f3e, 0, 0.4, 0, 0.8, 0.62, 0.8, 11); cyl(g, 0xc97f3e, 0, 1.1, 0, 0.62, 0.8, 0.8, 11); for (const y of [0.3, 1.2]) cyl(g, C.ink, 0, y, 0, 0.76, 0.76, 0.1, 11); cyl(g, C.wood, 0, 1.51, 0, 0.52, 0.52, 0.04, 11); } return [b.id, g]; }));
    this.vases = Object.fromEntries(L.VASES.map((v, i) => { const g = group(this.scene, v.x, v.y, v.z), c = [C.blue, 0x269680, C.tile][i % 3]; cyl(g, c, 0, 0.18, 0, 0.36, 0.22, 0.36, 10); cyl(g, C.sky, 0, 0.42, 0, 0.36, 0.36, 0.14, 10); cyl(g, c, 0, 0.62, 0, 0.17, 0.35, 0.28, 10); cyl(g, C.sky, 0, 0.8, 0, 0.25, 0.17, 0.1, 10); return [v.id, g]; }));
    this.npcs = Object.fromEntries(L.NPCS.map((n) => [n.id, this.npc(n)]));
    this.chicks = L.CHICKS.map((c) => { const g = group(this.scene, c.x, c.y, c.z); ball(g, 0xffd84d, 0, 0.25, 0, 0.24, 0.23, 0.26); ball(g, 0xffd84d, 0, 0.52, 0.1, 0.17); cyl(g, C.red, 0, 0.5, 0.3, 0, 0.06, 0.13, 4).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { ball(g, C.ink, s * 0.08, 0.57, 0.24, 0.028); ball(g, 0xf5bf35, s * 0.23, 0.27, 0, 0.06, 0.12, 0.16); } return g; });
    const g = (this.gull = group(this.scene)); ball(g, C.white, 0, 0.55, 0, 0.32, 0.3, 0.5, 2); ball(g, C.white, 0, 0.95, 0.35, 0.22, 0.22, 0.22, 2); cyl(g, C.honey, 0, 0.92, 0.66, 0, 0.09, 0.34, 6).rotation.x = Math.PI / 2; cyl(g, C.ink, 0, 0.55, -0.55, 0.12, 0.2, 0.3, 5).rotation.x = -Math.PI / 2; for (const s of [-1, 1]) { ball(g, C.ink, s * 0.15, 1.02, 0.5, 0.04); box(g, C.ink, s * 0.14, 1.12, 0.49, 0.14, 0.03, 0.05).rotation.z = s * 0.4; cyl(g, C.honey, s * 0.12, 0.14, 0, 0.03, 0.03, 0.3, 5); }
    g.wings = [-1, 1].map((s) => { const w = group(g, s * 0.26, 0.65, 0); ball(w, 0xc9d5dc, s * 0.32, 0, -0.05, 0.42, 0.06, 0.26); ball(w, C.ink, s * 0.72, 0, -0.08, 0.16, 0.05, 0.17); return w; }); g.hold = group(g, 0, 0.55, 0.85); g.hold.scale.setScalar(0.8);
  }
  can(p) { const g = group(p), m = group(g, 0, 0.55, 0); cyl(m, canGlow, 0, 0, 0, 0.4, 0.4, 0.34, 16); for (const y of [-0.19, 0.19]) cyl(m, 0xd7dee2, 0, y, 0, 0.42, 0.42, 0.06, 16); ball(m, C.blue, 0, 0, 0.36, 0.2, 0.1, 0.06); cyl(m, C.blue, 0.22, 0, 0.34, 0.1, 0.02, 0.12, 4).rotation.z = Math.PI / 2; const ray = cyl(g, new T.MeshBasicMaterial({ color: 0xffeeaa, transparent: true, opacity: 0.22, depthWrite: false, fog: false }), 0, 9, 0, 0.32, 0.32, 18, 10); ray.castShadow = ray.receiveShadow = false; g.spin = m; g.ray = ray; return g; }

  npc(n) {
    const g = group(this.scene, n.x, n.y, n.z); g.rotation.y = n.yaw; const eyes = (p, y, z, w, r = 0.05) => { for (const s of [-1, 1]) ball(p, C.ink, s * w, y, z, r); };
    if (n.id === 'otter') { ball(g, 0x8a5a3c, 0, 0.75, 0, 0.48, 0.75, 0.42, 2); ball(g, 0xdcb68c, 0, 0.7, 0.16, 0.36, 0.58, 0.32, 2); const h = group(g, 0, 1.6, 0.05); ball(h, 0x8a5a3c, 0, 0, 0, 0.42, 0.36, 0.38, 2); ball(h, 0xdcb68c, 0, -0.1, 0.25, 0.26, 0.17, 0.18, 2); ball(h, C.ink, 0, -0.01, 0.42, 0.075, 0.05, 0.05); eyes(h, 0.08, 0.34, 0.17); for (const s of [-1, 1]) ball(h, 0x8a5a3c, s * 0.34, 0.24, 0, 0.1); const c = hat(h, 'cap'); c.position.y = 0.3; for (const s of [-1, 1]) ball(g, 0x8a5a3c, s * 0.45, 0.85, 0.15, 0.13, 0.34, 0.14).rotation.z = s * 0.4; }
    if (n.id === 'crab') { ball(g, C.tile, 0, 0.45, 0, 0.62, 0.36, 0.46, 2); for (const s of [-1, 1]) { cyl(g, C.tile, s * 0.2, 0.88, 0.2, 0.04, 0.05, 0.3, 6); ball(g, C.white, s * 0.2, 1.05, 0.2, 0.11); ball(g, C.ink, s * 0.2, 1.06, 0.29, 0.05); ball(g, C.red, s * 0.78, 0.75, 0.25, 0.26, 0.2, 0.16); cyl(g, C.red, s * 0.88, 0.98, 0.25, 0, 0.1, 0.24, 5); for (let i = 0; i < 3; i++) cyl(g, C.tile, s * 0.58, 0.2, -0.2 + i * 0.2, 0.04, 0.04, 0.45, 5).rotation.z = s * 0.7; } const t = group(g, 1.7, 0, 0); box(t, C.wood, 0, 0.45, 0, 1.2, 0.1, 0.7); for (const s of [-1, 1]) box(t, C.wood, s * 0.5, 0.2, 0, 0.1, 0.45, 0.6); ['cap', 'straw', 'crown'].forEach((id, i) => { const q = hat(t, id); q.scale.setScalar(0.6); q.position.set((i - 1) * 0.42, 0.52, 0); }); }
    if (n.id === 'hen') { ball(g, 0xf4e9d8, 0, 0.55, 0, 0.45, 0.42, 0.52, 2); ball(g, 0x6b5648, 0, 0.62, -0.2, 0.42, 0.35, 0.42, 1); ball(g, 0xf4e9d8, 0, 1.05, 0.32, 0.24, 0.27, 0.24, 2); for (let i = 0; i < 3; i++) ball(g, C.red, 0, 1.36 - i * 0.03, 0.4 - i * 0.12, 0.05, 0.1, 0.08); cyl(g, C.honey, 0, 1.03, 0.62, 0, 0.08, 0.2, 4).rotation.x = Math.PI / 2; ball(g, C.red, 0, 0.88, 0.54, 0.06, 0.1, 0.05); eyes(g, 1.12, 0.5, 0.13, 0.04); for (const s of [-1, 1]) { ball(g, 0x6b5648, s * 0.42, 0.55, -0.05, 0.1, 0.25, 0.35); cyl(g, C.honey, s * 0.15, 0.1, 0, 0.04, 0.04, 0.25, 5); } }
    if (n.id === 'frog') { ball(g, 0x5cab4a, 0, 0.55, 0, 0.5, 0.5, 0.45, 2); ball(g, 0xe3efb0, 0, 0.5, 0.15, 0.38, 0.4, 0.34, 2); ball(g, 0x5cab4a, 0, 1.08, 0.08, 0.5, 0.3, 0.38, 2); for (const s of [-1, 1]) { ball(g, 0x5cab4a, s * 0.28, 1.32, 0.12, 0.16); ball(g, C.white, s * 0.28, 1.35, 0.22, 0.1); ball(g, C.ink, s * 0.28, 1.36, 0.3, 0.05); ball(g, 0x4b963c, s * 0.5, 0.15, 0.15, 0.2, 0.14, 0.34); } box(g, 0x9c3b3b, 0, 1.03, 0.43, 0.4, 0.03, 0.05); cyl(g, 0xb9c4c9, 0, 1.52, -0.05, 0.12, 0.34, 0.3, 10); cyl(g, C.red, 0, 1.8, -0.05, 0, 0.08, 0.4, 5); cyl(g, C.wood, 0.7, 1.1, 0.2, 0.04, 0.04, 2.2, 6); cyl(g, 0xb9c4c9, 0.7, 2.35, 0.2, 0, 0.12, 0.4, 4); }
    if (n.id === 'worm') { for (let i = 0; i < 4; i++) ball(g, i % 2 ? 0x9ccf5a : 0x7fb944, 0, 0.28 + (i === 3 ? 0.55 : i === 2 ? 0.2 : 0), 0.35 - (3 - i) * 0.42 + 0.2, 0.3, 0.29, 0.3, 2); const h = group(g, 0, 1.25, 0.6); ball(h, 0x9ccf5a, 0, 0, 0, 0.38, 0.36, 0.36, 2); eyes(h, 0.05, 0.33, 0.15, 0.055); for (const s of [-1, 1]) { ring(h, C.ink, s * 0.16, 0.05, 0.35, 0.13, 0.022); cyl(h, C.ink, s * 0.15, 0.45, 0, 0.02, 0.02, 0.3, 4); ball(h, C.honey, s * 0.15, 0.62, 0, 0.06); } box(h, 0x9c3b3b, 0, -0.14, 0.33, 0.16, 0.03, 0.05); }
    return g;
  }

  setTime(p, now = false) { this.goal = p; if (now) this.clock = p; }
  puff(x, y, z, n = 6, c = 0xfff4dc, power = 2, size = 0.22) {
    for (let i = 0; i < n; i++) { const m = ball(this.scene, c, x, y + 0.1, z, size, size, size, 0), a = (i / n) * TAU + Math.random(); m.castShadow = false; this.puffs.push({ m, life: 1, size, v: [Math.cos(a) * power * (0.6 + Math.random() * 0.5), power * (0.4 + Math.random() * 0.7), Math.sin(a) * power * (0.6 + Math.random() * 0.5)] }); }
  }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = w < h ? 62 : 50; this.camera.updateProjectionMatrix(); }
  render(t, dt, focus, peek) {
    veil.value = peek ? this.camera.position.distanceTo(focus) : 0;
    this.clock += (this.goal - this.clock) * Math.min(1, dt * 0.6);
    const k = Math.min(5, Math.floor(this.clock)), u = Math.min(1, this.clock - k), a = SKIES[k], b = SKIES[k + 1], col = (x, y) => new T.Color(x).lerp(new T.Color(y), u), num = (q) => a[q] + (b[q] - a[q]) * u, night = Math.max(0, this.clock - 4) / 2;
    const low = col(a.low, b.low); this.skyMat.uniforms.top.value.copy(col(a.top, b.top)); this.skyMat.uniforms.low.value.copy(low); this.skyMat.uniforms.night.value = night;
    this.scene.fog.color.copy(low); this.sun.color.copy(col(a.sun, b.sun)).lerp(new T.Color(0xffffff), 0.25); this.sun.intensity = num('power'); this.amb.intensity = num('amb'); this.amb.color.copy(col(a.top, b.top)).lerp(new T.Color(0xffffff), 0.65); this.amb.groundColor.copy(low);
    this.sea.uniforms.sea.value.copy(col(a.sea, b.sea)); this.sea.uniforms.deep.value.copy(col(a.deep, b.deep)); this.sea.uniforms.fogc.value.copy(low); this.sea.uniforms.time.value = t;
    glass.emissiveIntensity = Math.max(0, this.clock - 2.5) * 0.35;
    const el = num('h'); this.sun.target.position.set(focus.x, focus.y, focus.z); this.sun.position.set(focus.x - 34, focus.y + 62 * el + 8, focus.z + 26);
    this.dome.position.copy(this.camera.position); this.clouds.rotation.y = t * 0.004;
    for (const f of this.live) f(t, dt);
    for (const p of this.puffs) { p.life -= dt * 1.9; p.v[1] -= 5 * dt; p.m.position.x += p.v[0] * dt; p.m.position.y += p.v[1] * dt; p.m.position.z += p.v[2] * dt; p.m.scale.setScalar(Math.max(0.001, p.size * p.life)); if (p.life <= 0) p.m.removeFromParent(); }
    this.puffs = this.puffs.filter((p) => p.life > 0);
    this.renderer.render(this.scene, this.camera);
  }
  light(k) { lamp.emissiveIntensity = 0.1 + k * 2.4; this.beamMat.opacity = k * 0.2; this.glow.intensity = k * 260; }
}
