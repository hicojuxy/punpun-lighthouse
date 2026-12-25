import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { manifest } from '../desktop/pack.mjs';

test('整包清单盖住开局要的每个文件，不带下载包和它自己', () => {
  const m = manifest(), html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'), want = [...html.matchAll(/<(?:link|script)[^>]+(?:href|src)="([^":]+)"/g)].map((x) => x[1]);
  assert.ok(want.length > 30); for (const f of [...want, 'index.html', 'js/bvh-worker.js']) assert.ok(m.files[f], f);
  assert.ok(!Object.keys(m.files).some((f) => /^download|^sw\.js|^pack\.json/.test(f))); assert.equal(manifest().version, m.version);
});
