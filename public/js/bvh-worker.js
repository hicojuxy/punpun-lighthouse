import { build } from './bvh.js';
onmessage = (e) => { const r = build(e.data.P, e.data.K); postMessage(r, [r.nodes.buffer, r.tris.buffer]); };
