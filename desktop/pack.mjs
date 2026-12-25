// 发布前给 public 里的文件列一张清单（指纹和大小），网页靠它把整包存到本机、只更新变了的部分
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const sha = (b) => createHash('sha256').update(b).digest('hex').slice(0, 20), skip = /^(download\/|sw\.js$|pack\.json$|icon\/512\.png$|.*\.txt$)/;
export function manifest(root = PUBLIC) {
  const files = {}; for (const f of fs.readdirSync(root, { recursive: true }).map((f) => f.split(path.sep).join('/')).sort()) { const full = path.join(root, f); if (skip.test(f) || !fs.statSync(full).isFile()) continue; const b = fs.readFileSync(full); files[f] = [sha(b), b.length]; }
  return { version: sha(JSON.stringify(files)), files };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const m = manifest(); fs.writeFileSync(path.join(PUBLIC, 'pack.json'), JSON.stringify(m)); console.log(m.version, Object.keys(m.files).length, '个文件', Object.values(m.files).reduce((n, f) => n + f[1], 0), '字节'); }
