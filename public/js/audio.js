// 声音全部现场合成，没有音频文件
let ctx, out, music, on = true, timer;
const f = (n) => 440 * 2 ** ((n - 69) / 12);
export function start() {
  if (ctx) return void ctx.resume();
  try { ctx = new AudioContext(); } catch { return; }
  out = ctx.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ctx.destination);
  music = ctx.createGain(); music.gain.value = 0.32; const d = ctx.createDelay(1), g = ctx.createGain(); d.delayTime.value = 0.36; g.gain.value = 0.35; music.connect(out); music.connect(d); d.connect(g); g.connect(d); g.connect(out);
  tune();
}
export function mute(m) { on = !m; if (out) out.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.05); }
export function hush(h) { if (ctx) h ? ctx.suspend() : ctx.resume(); }
function tone(freq, dur, { type = 'sine', vol = 0.3, to, at = 0, bus = out, attack = 0.005 } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf;
function noise(dur, vol, freq, at = 0, type = 'lowpass') {
  if (!ctx) return; if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5, dur);
}
export function meow(weight = 1, vol = 0.3) {
  if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain(), k = [0, 1.15, 0.95, 0.68][weight] * (0.94 + Math.random() * 0.12); o.type = 'sawtooth';
  o.frequency.setValueAtTime(420 * k, t); o.frequency.linearRampToValueAtTime(720 * k, t + 0.14); o.frequency.linearRampToValueAtTime(430 * k, t + 0.5); b.type = 'bandpass'; b.Q.value = 3.2; b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(1900, t + 0.16); b.frequency.linearRampToValueAtTime(800, t + 0.5);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 2, t + 0.06); g.gain.setValueAtTime(vol * 2, t + 0.26); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); o.connect(b).connect(g).connect(out); o.start(t); o.stop(t + 0.6);
}
export const sfx = {
  step: (w) => noise(0.06, 0.05 * w, 500 - w * 90), jump: (w) => tone(330 - w * 50, 0.18, { to: 620 - w * 90, vol: 0.12, type: 'triangle' }), land: (w) => noise(0.14, 0.14 * w, 420),
  slam: (w) => { tone(120, 0.4, { to: 34, vol: 0.5 }); noise(0.3, 0.25 * w, 700); }, bounce: () => tone(160, 0.35, { to: 760, vol: 0.25, type: 'triangle' }), splash: () => { noise(0.5, 0.35, 1800); tone(500, 0.3, { to: 120, vol: 0.1 }); }, float: () => noise(0.4, 0.2, 900),
  fish: (n) => { const s = [72, 74, 76, 79, 81][n % 5]; tone(f(s), 0.16, { vol: 0.16, type: 'triangle' }); tone(f(s + 7), 0.22, { vol: 0.12, at: 0.07, type: 'triangle' }); }, eat: () => { for (let i = 0; i < 4; i++) noise(0.05, 0.22, 2600, i * 0.09, 'bandpass'); tone(200, 0.4, { to: 120, vol: 0.12, at: 0.35 }); },
  can: () => [67, 72, 76, 79, 84].forEach((n, i) => tone(f(n), 0.7, { vol: 0.17, at: i * 0.09, type: 'triangle' })), crash: () => { for (let i = 0; i < 5; i++) tone(1500 + Math.random() * 2200, 0.12, { vol: 0.07, at: i * 0.03, type: 'square' }); noise(0.2, 0.2, 4000, 0, 'highpass'); }, break: () => { noise(0.35, 0.4, 1300); tone(90, 0.25, { to: 50, vol: 0.3 }); },
  swat: () => noise(0.09, 0.14, 2400, 0, 'bandpass'), litter: () => { for (let i = 0; i < 7; i++) noise(0.07, 0.15, 3200, i * 0.12, 'bandpass'); [72, 76, 79].forEach((n, i) => tone(f(n), 0.3, { vol: 0.12, at: 0.95 + i * 0.08 })); }, gull: () => { for (let i = 0; i < 3; i++) tone(1300, 0.16, { to: 800, vol: 0.1, type: 'sawtooth', at: i * 0.17 }); }, gate: () => { for (let i = 0; i < 8; i++) noise(0.08, 0.2, 300, i * 0.12); }, talk: () => tone(300 + Math.random() * 160, 0.05, { vol: 0.05, type: 'triangle' }), chick: () => tone(2300, 0.09, { to: 2900, vol: 0.06 }),
  form: (i) => [60, 64, 67, 72].forEach((n, k) => tone(f(n + i * 2), 0.35, { vol: 0.15, at: k * 0.05, type: 'triangle' })), open: () => { noise(0.25, 0.25, 900); tone(260, 0.3, { to: 520, vol: 0.12 }); }, close: () => noise(0.14, 0.16, 600), slide: () => noise(0.5, 0.18, 1400, 0, 'bandpass'),
  hurt: () => { tone(520, 0.22, { to: 180, vol: 0.2, type: 'square' }); noise(0.12, 0.2, 900); }, hit: () => { noise(0.07, 0.24, 1500, 0, 'bandpass'); tone(210, 0.09, { to: 110, vol: 0.18 }); }, die: () => { noise(0.3, 0.2, 700); tone(300, 0.3, { to: 90, vol: 0.14, type: 'triangle' }); }, no: () => tone(170, 0.14, { to: 130, vol: 0.12, type: 'square' }), spot: () => { tone(880, 0.08, { vol: 0.1, type: 'square' }); tone(1180, 0.12, { vol: 0.1, at: 0.09, type: 'square' }); },
  boom: () => { noise(0.4, 0.4, 900); tone(130, 0.35, { to: 45, vol: 0.32 }); }, roar: () => { tone(95, 0.9, { to: 48, vol: 0.4, type: 'sawtooth' }); noise(0.8, 0.25, 400); }, squeak: () => { tone(1900, 0.07, { to: 2600, vol: 0.08 }); tone(2300, 0.09, { to: 1700, vol: 0.08, at: 0.08 }); }, chime: (i) => [[79, 86, 91], [81, 88, 93], [84, 91, 96]][i].forEach((n, k) => tone(f(n), 2, { vol: 0.14, at: k * 0.12 })), solve: () => [72, 79, 84].forEach((n, i) => tone(f(n), 0.5, { vol: 0.15, at: i * 0.08, type: 'triangle' })), chest: () => [67, 71, 74, 79, 83].forEach((n, i) => tone(f(n), 0.45, { vol: 0.14, at: i * 0.06, type: 'triangle' })), lamp: () => [48, 55, 60, 64, 67].forEach((n, i) => tone(f(n), 2.6, { vol: 0.13, at: i * 0.22, attack: 0.2 })),
  cast: (id) => ({ cat: () => tone(180, 0.4, { to: 90, vol: 0.25 }), wind: () => { noise(0.6, 0.35, 1100, 0, 'bandpass'); tone(300, 0.5, { to: 900, vol: 0.1 }); }, fire: () => { noise(0.25, 0.3, 700); tone(240, 0.2, { to: 420, vol: 0.12, type: 'sawtooth' }); }, ice: () => { for (let i = 0; i < 6; i++) tone(1800 + i * 260, 0.3, { vol: 0.06, at: i * 0.03 }); noise(0.3, 0.15, 5000, 0, 'highpass'); }, bolt: () => { noise(0.16, 0.35, 4200, 0, 'highpass'); tone(900, 0.14, { to: 160, vol: 0.18, type: 'sawtooth' }); } })[id](),
  burst: (id) => { sfx.boom(); sfx.cast(id); [60, 67, 72, 79].forEach((n, i) => tone(f(n), 0.9, { vol: 0.12, at: i * 0.05, type: 'triangle' })); },
  win: () => [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => tone(f(n), 1.6, { vol: 0.15, at: i * 0.14, type: 'triangle' })),
};
// 五声音阶慢慢走，和弦换得很懒
let bar = 0; const HOME = [[[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]], [72, 74, 76, 79, 81, 84]], AREA = { // 每座远岛有自己的和弦和音阶
  flute: [[[45, 52, 59], [43, 50, 59], [48, 55, 62], [40, 47, 55]], [69, 71, 74, 76, 79, 81]], stove: [[[40, 47, 56], [41, 48, 57], [45, 52, 60], [40, 47, 52]], [64, 65, 68, 71, 72, 76]], snow: [[[53, 60, 69], [48, 55, 67], [50, 57, 65], [46, 53, 62]], [77, 79, 81, 84, 86, 89]], glow: [[[42, 49, 57], [38, 45, 54], [40, 47, 56], [37, 44, 52]], [66, 69, 71, 73, 76, 78]], sky: [[[41, 48, 57], [43, 50, 59], [45, 52, 60], [48, 55, 64]], [77, 79, 81, 84, 88, 91]] };
let area = null, fight = false; export function mood(a, hot) { area = a; fight = hot; }
function tune() { const [CH, P] = AREA[area] ?? HOME, c = CH[bar % 4]; if (fight) for (let k = 0; k < 8; k++) { tone(f(c[0] - 12 + (k % 4 === 3 ? 7 : 0)), 0.24, { vol: 0.2, at: k * 0.4, type: 'triangle', bus: music }); if (k % 2) noise(0.05, 0.05, 5000, k * 0.4, 'highpass'); } c.forEach((n) => tone(f(n), 3.4, { vol: 0.1, attack: 0.5, bus: music })); let i = 2 + (bar % 3); for (let k = 0; k < 8; k++) if (Math.random() < 0.55) { i = Math.max(0, Math.min(5, i + Math.floor(Math.random() * 3) - 1)); tone(f(P[i]), 0.9, { vol: 0.13, at: k * 0.4, type: 'triangle', bus: music }); } bar++; timer = setTimeout(tune, 3200); }
