// 带路：地上一串会往前跑的爪印，和左上角的小地图
import { T } from './build.js';
import * as L from './level.js';
import { Nav, beads, length } from './nav.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), GAP = 1.7, MAX = 26;

export class Trail {
  constructor(scene) {
    this.nav = new Nav(); this.path = null; this.goal = null; this.wait = 0; this.key = ''; this.on = true; this.drift = 0;
    const paw = (fat) => new T.ShapeGeometry([[0, -0.13, 0.25, 0.2], [-0.3, 0.13, 0.085, 0.115], [-0.11, 0.32, 0.085, 0.115], [0.11, 0.32, 0.085, 0.115], [0.3, 0.13, 0.085, 0.115]].map(([x, y, u, v]) => { const q = new T.Shape(); q.absellipse(x, y, u + fat, v + fat, 0, Math.PI * 2); return q; }), 8).rotateX(-Math.PI / 2).rotateY(Math.PI); // 朝 +z；粗一圈的那份垫在底下当描边
    this.marks = [[paw(0.065), 0x143a45, 1, 0], [paw(0), 0xffdc77, 1, 0.014]].map(([g, c, k, up]) => { const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }), MAX); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.userData = { k, up }; if (up) m.material.color.multiplyScalar(1.25); m.count = 0; scene.add(m); return m; });
    this.ring = new T.Mesh(new T.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffdc77, side: T.DoubleSide })); this.ring.visible = false; scene.add(this.ring); this.o = new T.Object3D();
  }
  // 站着时脚下那层面的高度；水上就贴着水面
  lift(x, z, y) { let h = Math.max(0.05, L.ground(x, z)); for (const s of L.near(x, z)) if (!s.off && !s.rail && s.y1 > h && s.y1 < y + 1 && L.inside(s, x, z, 0)) h = s.y1; return h; }
  seek(P, goal, state) { // 隔一会儿重算；门开了或东西碎了就重新认地
    if (state !== this.key) { this.key = state; this.nav.forget(); this.wait = 0; } const moved = !this.goal || !goal || far(goal, this.goal) > 1.2; if (this.wait > 0 && !moved) return; this.goal = goal && { x: goal.x, y: goal.y ?? 2, z: goal.z }; this.wait = 0.45; this.straight = false; if (!goal || far(P, goal) < 2.2) { this.path = null; return; }
    if (!moved && this.path && !this.straight && this.keep(P)) return;
    const fly = P.gliding || P.y - this.lift(P.x, P.z, P.y) > 5; let p = fly ? null : this.nav.path(P, this.goal); if (!p) { this.straight = true; this.wait = 0.9; p = [[P.x, P.y, P.z], [goal.x, this.goal.y, goal.z]]; } else p[0] = [P.x, P.y, P.z]; this.path = p; // 隔着海没有路，就在水面上指个方向
  }
  keep(P) { // 还走在原来的路上，就只把走过的那段收掉，不用重算
    const p = this.path; let best = 1e9, at = 0; for (let i = 1; i < Math.min(p.length, 5); i++) { const a = i === 1 ? [P.x, 0, P.z] : p[i - 1], b = p[i], dx = b[0] - a[0], dz = b[2] - a[2], u = Math.max(0, Math.min(1, ((P.x - a[0]) * dx + (P.z - a[2]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a[0] + dx * u - P.x, a[2] + dz * u - P.z) + (i === 1 ? 0.01 : 0); if (d < best - 0.02 && (i > 1 || Math.hypot(dx, dz) > 1.2)) { best = d; at = i; } }
    if (!at || (at === 1 && ++this.drift > 5)) { this.drift = 0; return false; } if (at > 1) { if (best > 1.6) return false; this.drift = 0; p.splice(1, at - 1); } p[0] = [P.x, P.y, P.z]; return p.length > 1;
  }
  draw(dt, t, P, goal, show, state) {
    this.wait -= dt; if (show) this.seek(P, goal, state); const on = show && this.on && this.path; let list = []; if (on) { this.path[0][0] += (P.x - this.path[0][0]) * 0.3; this.path[0][2] += (P.z - this.path[0][2]) * 0.3; list = beads(this.path, GAP, MAX, 1.3 + ((t * 1.5) % GAP), (x, z, y) => this.lift(x, z, this.straight ? 99 : y + 0.6)); }
    this.size = list.length; const end = on && !this.straight ? length(this.path) : 1e9; this.marks.forEach((m) => { m.count = list.length; list.forEach(([x, y, z, a], i) => { const d = 1.3 + ((t * 1.5) % GAP) + i * GAP, k = Math.min(1, (d - 1) / 1.6) * Math.min(1, Math.max(0, (MAX * GAP - d) / 9)) * Math.min(1, Math.max(0, (end - d) / 1.2)) * (1 + 0.16 * Math.sin(t * 5 - i * 0.75)), side = Math.round(d / GAP - ((t * 1.5) % GAP) / GAP) % 2 ? 0.17 : -0.17; this.o.position.set(x + Math.cos(a) * side, y + 0.33 + m.userData.up, z - Math.sin(a) * side); this.o.rotation.set(0, a, 0); this.o.scale.setScalar(Math.max(0.001, k * m.userData.k * 1.12)); this.o.updateMatrix(); m.setMatrixAt(i, this.o.matrix); }); m.instanceMatrix.needsUpdate = true; });
    const r = this.ring; r.visible = Boolean(show && this.on && goal && far(P, goal) < 45 && far(P, goal) > 1.5); if (r.visible) { const k = (t * 0.7) % 1; r.position.set(goal.x, this.lift(goal.x, goal.z, (goal.y ?? 2) + 0.3) + 0.36, goal.z); r.scale.setScalar(0.7 + k * 1.1); r.material.color.setHex(0xffdc77).multiplyScalar(1 - k * 0.35); }
  }
}

// 小地图：上北下南，胖胖永远在正中间
export class Radar {
  constructor(canvas) { this.c = canvas; this.k = canvas.getContext('2d'); this.next = 0; this.zoom = 34; }
  draw(t, P, { base, half, yaw, goal, path, dots }) {
    if (t < this.next && t > this.next - 1) return; this.next = t + 0.05; const dpr = Math.min(2, devicePixelRatio || 1) * 1.25, w = Math.round(this.c.clientWidth * dpr) || 200, k = this.k; if (this.c.width !== w) this.c.width = this.c.height = w; const R = w / 2, s = R / this.zoom, X = (x) => R + (x - P.x) * s, Z = (z) => R + (z - P.z) * s;
    k.save(); k.clearRect(0, 0, w, w); k.beginPath(); k.arc(R, R, R - 1, 0, 7); k.clip(); k.fillStyle = '#1c6fae'; k.fillRect(0, 0, w, w); if (base) { const q = base.width / (half * 2), n = this.zoom * 2 * q; k.imageSmoothingEnabled = true; k.drawImage(base, (P.x - this.zoom + half) * q, (P.z - this.zoom + half) * q, n, n, 0, 0, w, w); }
    k.save(); k.translate(R, R); k.rotate(-yaw + Math.PI); const g = k.createRadialGradient(0, 0, 0, 0, 0, R * 0.75); g.addColorStop(0, 'rgba(255,243,212,.55)'); g.addColorStop(1, 'rgba(255,243,212,0)'); k.fillStyle = g; k.beginPath(); k.moveTo(0, 0); k.arc(0, 0, R * 0.75, Math.PI / 2 - 0.5, Math.PI / 2 + 0.5); k.fill(); k.restore();
    if (path) { k.lineCap = k.lineJoin = 'round'; for (const [c, l] of [['#143a45', 7], ['#ffdc77', 3.6]]) { k.strokeStyle = c; k.lineWidth = (l * w) / 200; k.setLineDash(c === '#143a45' ? [] : [w * 0.035, w * 0.045]); k.lineDashOffset = -t * w * 0.05; k.beginPath(); path.forEach(([x, , z], i) => (i ? k.lineTo(X(x), Z(z)) : k.moveTo(X(x), Z(z)))); k.stroke(); } k.setLineDash([]); }
    for (const d of dots) { const x = X(d.x), z = Z(d.z); if (Math.hypot(x - R, z - R) > R * 0.93) continue; const r = (d.r ?? 4) * (w / 200); k.fillStyle = d.c; k.strokeStyle = '#143a45'; k.lineWidth = w / 100; k.beginPath(); d.sq ? k.rect(x - r, z - r, r * 2, r * 2) : k.arc(x, z, r, 0, 7); k.stroke(); k.fill(); }
    if (goal) { let x = X(goal.x) - R, z = Z(goal.z) - R; const d = Math.hypot(x, z), lim = R * 0.84, out = d > lim; if (out) { x *= lim / d; z *= lim / d; } const q = (w / 200) * (out ? 1 : 1 + 0.15 * Math.sin(t * 5)); k.save(); k.translate(R + x, R + z); k.scale(q, q); k.fillStyle = '#e94b2b'; k.strokeStyle = '#fff3d4'; k.lineWidth = 3; k.beginPath(); if (out) { k.rotate(Math.atan2(z, x)); k.moveTo(13, 0); k.lineTo(-7, -10); k.lineTo(-3, 0); k.lineTo(-7, 10); } else { k.moveTo(0, -11); k.lineTo(8, 0); k.lineTo(0, 11); k.lineTo(-8, 0); } k.closePath(); k.stroke(); k.fill(); k.restore(); }
    k.save(); k.translate(R, R); k.rotate(-P.yaw); k.scale(w / 200, w / 200); k.fillStyle = '#ffdc77'; k.strokeStyle = '#143a45'; k.lineWidth = 4; k.lineJoin = 'round'; k.beginPath(); k.moveTo(0, 14); k.lineTo(-10, -9); k.lineTo(0, -4); k.lineTo(10, -9); k.closePath(); k.stroke(); k.fill(); k.restore(); k.restore();
  }
}
