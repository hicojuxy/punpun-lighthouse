import { TICK } from './shared.js';
// GitHub Pages 和 Windows 本地版用 meta 里的后端；自己运行时用页面所在的服务器
export const local = location.hostname === '127.0.0.1' && location.port === '47615';
const base = local || location.hostname.endsWith('.github.io') ? document.querySelector('meta[name=api]').content.replace(/\/$/, '') : '';
export async function api(path, method = 'GET', body) {
  const r = await fetch(`${base}/api/${path}`, { method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(12000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? '连不上邮局');
  return d;
}
// 静态托管时没有后端：单机照常玩，联网的部分收起来
export const online = api('hello').then((d) => d.ok === true, () => false);

export class Sea {
  constructor(on) { this.on = on; this.wait = 1000; this.last = ''; this.open(); }
  open() {
    const url = new URL(`${base}/api/sea`, location.href); url.protocol = url.protocol.replace('http', 'ws');
    const s = (this.socket = new WebSocket(url));
    s.onopen = () => { this.wait = 1000; if (this.hello) s.send(this.hello); };
    s.onmessage = (e) => this.on(JSON.parse(e.data));
    s.onclose = () => { this.on({ t: 'lost' }); setTimeout(() => this.open(), this.wait); this.wait = Math.min(30000, this.wait * 2); };
  }
  send(m) { if (this.socket.readyState === 1) this.socket.send(typeof m === 'string' ? m : JSON.stringify(m)); }
  hi(name, hat) { this.hello = JSON.stringify({ t: 'hi', name, hat }); this.send(this.hello); }
  at(d) { const s = JSON.stringify({ t: 'p', d }); if (s !== this.last) { this.last = s; this.send(s); } }
}

// 按时间在路线上取一点，用来放赛跑的影子猫
export function along(path, time) {
  const n = path.length / 5, k = Math.min(n - 1, time / TICK), i = Math.floor(k), j = Math.min(n - 1, i + 1), u = k - i, g = (a, o) => path[a * 5 + o] / 10;
  const m = (o) => g(i, o) + (g(j, o) - g(i, o)) * u, far = Math.hypot(g(j, 0) - g(i, 0), g(j, 2) - g(i, 2));
  return { x: m(0), y: m(1), z: m(2), yaw: Math.atan2(Math.sin(g(i, 3)), Math.cos(g(i, 3))), weight: path[i * 5 + 4], speed: far / TICK, done: k >= n - 1 };
}
