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
  win: () => [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => tone(f(n), 1.6, { vol: 0.15, at: i * 0.14, type: 'triangle' })),
};
// 五声音阶慢慢走，和弦换得很懒
let bar = 0; const CH = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]], P = [72, 74, 76, 79, 81, 84];
function tune() { const c = CH[bar % 4]; c.forEach((n) => tone(f(n), 3.4, { vol: 0.1, attack: 0.5, bus: music })); let i = 2 + (bar % 3); for (let k = 0; k < 8; k++) if (Math.random() < 0.55) { i = Math.max(0, Math.min(5, i + Math.floor(Math.random() * 3) - 1)); tone(f(P[i]), 0.9, { vol: 0.13, at: k * 0.4, type: 'triangle', bus: music }); } bar++; timer = setTimeout(tune, 3200); }
