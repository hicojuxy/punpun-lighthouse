// 邮局后台：排行榜、爪印留言、云存档、同岛的其他猫。
// 只用标准的 Request/Response、同步 SQL 和“能 send 的连接”，Node 和 Cloudflare 共用。
import { checkRun, PHRASES, WORDS, NAME } from '../public/js/shared.js';
import { surface } from '../public/js/level.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS runs (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, time REAL NOT NULL, fish INTEGER NOT NULL, hat TEXT NOT NULL, splits TEXT NOT NULL, path TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS runs_time ON runs (time)`,
  `CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, x REAL NOT NULL, y REAL NOT NULL, z REAL NOT NULL, phrase INTEGER NOT NULL, word INTEGER NOT NULL, likes INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS saves (code TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL)`,
];
const KEEP = { runs: 200, notes: 300, saves: 5000 };
const HATS = ['none', 'cap', 'straw', 'crown'];
const DAY = 86400000;

class Refusal extends Error { constructor(status, message) { super(message); this.status = status; } }
const HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: HEAD });

export class Harbor {
  constructor({ sql, now = Date.now, writes = 40 }) {
    Object.assign(this, { sql, now, writes }); this.quota = new Map(); this.cats = new Map(); this.next = 1; this.timer = null;
    for (const s of SCHEMA) sql(s);
  }

  // ---- 同岛的猫 ----

  join(socket) {
    if (this.cats.size >= 40) { socket.close(); return null; }
    const cat = { id: this.next++, socket, name: '', hat: 'none', at: null, budget: 30, fresh: this.now() };
    this.cats.set(cat.id, cat);
    this.timer ??= setInterval(() => this.beat(), 125);
    return cat;
  }
  hear(cat, text) {
    const t = this.now(); cat.budget = Math.min(30, cat.budget + ((t - cat.fresh) / 1000) * 20); cat.fresh = t;
    if (--cat.budget < 0 || typeof text !== 'string' || text.length > 300) return;
    let m; try { m = JSON.parse(text); } catch { return; }
    if (m?.t === 'hi') {
      cat.name = NAME.test(m.name) ? m.name : '路过的胖胖'; cat.hat = HATS.includes(m.hat) ? m.hat : 'none';
      if (!cat.known) { cat.known = true; cat.socket.send(JSON.stringify({ t: 'all', me: cat.id, cats: [...this.cats.values()].filter((c) => c !== cat && c.known).map(({ id, name, hat }) => ({ id, name, hat })) })); }
      this.tell({ t: 'in', id: cat.id, name: cat.name, hat: cat.hat }, cat);
    } else if (m?.t === 'p' && cat.known && Array.isArray(m.d) && m.d.length === 6 && m.d.every((v) => Number.isInteger(v) && Math.abs(v) < 2000)) { cat.at = m.d; cat.moved = true; } else if (m?.t === 'meow' && cat.known) this.tell({ t: 'meow', id: cat.id }, cat);
  }
  leave(cat) {
    if (!cat || !this.cats.delete(cat.id)) return;
    this.tell({ t: 'out', id: cat.id });
    if (!this.cats.size) { clearInterval(this.timer); this.timer = null; }
  }
  tell(m, except) { const s = JSON.stringify(m); for (const c of this.cats.values()) if (c !== except && c.known) try { c.socket.send(s); } catch { /* 正在断开 */ } }
  beat() {
    const moved = [...this.cats.values()].filter((c) => c.moved);
    if (moved.length) this.tell({ t: 's', c: moved.map((c) => [c.id, ...c.at]) });
    for (const c of moved) c.moved = false;
  }

  // ---- 接口 ----

  spend(ip) {
    const t = this.now(); if (this.quota.size > 5000) this.quota.clear();
    const recent = (this.quota.get(ip) ?? []).filter((x) => t - x < 600000);
    if (recent.length >= this.writes) throw new Refusal(429, '寄得太勤了，歇几分钟再来');
    this.quota.set(ip, [...recent, t]);
  }
  async body(request, limit) {
    const reader = request.body?.getReader(), chunks = []; let size = 0;
    while (reader) { const { done, value } = await reader.read(); if (done) break; if ((size += value.length) > limit) { reader.cancel().catch(() => {}); throw new Refusal(413, '内容太大了'); } chunks.push(value); }
    try { const d = JSON.parse(await new Blob(chunks).text()); if (d && typeof d === 'object') return d; } catch { /* 下面统一报错 */ }
    throw new Refusal(400, '请求不是合法的 JSON');
  }
  trim(table, order) { this.sql(`DELETE FROM ${table} WHERE rowid NOT IN (SELECT rowid FROM ${table} ORDER BY ${order} LIMIT ${KEEP[table]})`); }

  async route(request, ip) {
    const { pathname } = new URL(request.url), [, , kind, id, act] = pathname.split('/'), key = `${request.method} ${kind ?? ''}${id ? '/:id' : ''}${act ? `/${act}` : ''}`;
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...HEAD, 'access-control-allow-methods': 'GET,POST,PUT', 'access-control-allow-headers': 'content-type' } });
    if (request.method !== 'GET') this.spend(ip);
    switch (key) {
      case 'GET hello': return json({ ok: true, online: this.cats.size });
      case 'GET runs': return json({ total: this.sql(`SELECT COUNT(*) AS n FROM runs`)[0].n, runs: this.sql(`SELECT id, name, time, fish, hat, created FROM runs ORDER BY time, id LIMIT 20`) });
      case 'GET runs/:id': { const r = this.sql(`SELECT id, name, time, hat, path, splits FROM runs WHERE id = ?`, Number(id) || 0)[0]; if (!r) throw new Refusal(404, '没有这条航线'); return json({ ...r, path: JSON.parse(r.path), splits: JSON.parse(r.splits) }); }
      case 'POST runs': {
        const d = await this.body(request, 300000), name = String(d.name ?? '').trim();
        if (!NAME.test(name)) throw new Refusal(400, '名字要 1 到 8 个字，只用文字和数字');
        const wrong = checkRun(d); if (wrong) throw new Refusal(422, `成绩没通过核验：${wrong}`);
        const time = Math.round(d.time * 100) / 100, path = JSON.stringify(d.path);
        const same = this.sql(`SELECT id FROM runs WHERE time = ? AND path = ?`, time, path)[0];
        const rid = same?.id ?? this.sql(`INSERT INTO runs (name, time, fish, hat, splits, path, created) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`, name, time, d.fish, HATS.includes(d.hat) ? d.hat : 'none', JSON.stringify(d.splits), path, this.now())[0].id;
        const rank = this.sql(`SELECT COUNT(*) AS n FROM runs WHERE time < ? OR (time = ? AND id < ?)`, time, time, rid)[0].n + 1;
        this.trim('runs', 'time, id');
        return json({ id: rid, rank }, 201);
      }
      case 'GET notes': return json({ notes: this.sql(`SELECT id, x, y, z, phrase, word, likes FROM notes ORDER BY id DESC LIMIT ${KEEP.notes}`) });
      case 'POST notes': {
        const { x, y, z, phrase, word } = await this.body(request, 2000);
        if (![x, y, z].every(Number.isFinite) || Math.max(Math.abs(x), Math.abs(z)) > 74 || surface(x, z) < 0 || y < -1 || y > surface(x, z) + 0.6) throw new Refusal(400, '这里留不了爪印');
        if (!Number.isInteger(phrase) || !Number.isInteger(word) || !PHRASES[phrase] || !WORDS[word]) throw new Refusal(400, '没有这句话');
        const note = this.sql(`INSERT INTO notes (x, y, z, phrase, word, created) VALUES (?, ?, ?, ?, ?, ?) RETURNING id, x, y, z, phrase, word, likes`, x, y, z, phrase, word, this.now())[0];
        this.trim('notes', 'likes * 20 + id DESC'); this.tell({ t: 'note', note });
        return json(note, 201);
      }
      case 'POST notes/:id/like': { const r = this.sql(`UPDATE notes SET likes = likes + 1 WHERE id = ? RETURNING likes`, Number(id) || 0)[0]; if (!r) throw new Refusal(404, '这枚爪印被海浪冲走了'); return json(r); }
      case 'GET saves/:id': { const r = this.sql(`SELECT data FROM saves WHERE code = ?`, id)[0]; if (!r) throw new Refusal(404, '没有这本护照，检查一下号码'); return json(JSON.parse(r.data)); }
      case 'PUT saves/:id': {
        if (!/^[A-HJ-NP-Z2-9]{12}$/.test(id)) throw new Refusal(400, '护照号码不对');
        const d = await this.body(request, 300000);
        this.sql(`INSERT INTO saves VALUES (?, ?, ?) ON CONFLICT (code) DO UPDATE SET data = excluded.data, updated = excluded.updated`, id, JSON.stringify(d), this.now());
        this.sql(`DELETE FROM saves WHERE updated < ?`, this.now() - 180 * DAY); this.trim('saves', 'updated DESC');
        return json({ ok: true });
      }
      default: throw new Refusal(404, '没有这个接口');
    }
  }
  async handle(request, ip = '') {
    try { return await this.route(request, ip); } catch (e) {
      if (e instanceof Refusal) return json({ error: e.message }, e.status);
      console.error(e); return json({ error: '邮局出了点乱子，稍后再试' }, 500);
    }
  }
}
