import { clamp } from './util.js';

/* Every sound is synthesised with the Web Audio API: there are no audio files. */
let ctx;
let master;
let noise;
let engine;
let music;
let on = true;

export function unlock() {
  if (ctx) return ctx.state === 'suspended' && on && ctx.resume();
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = on ? 0.5 : 0;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);

  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // Kart motor: two detuned saws through a low-pass, like a hand fan.
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  const a = ctx.createOscillator();
  const b = ctx.createOscillator();
  a.type = 'sawtooth';
  b.type = 'square';
  a.connect(lp);
  b.connect(lp);
  lp.connect(gain).connect(master);
  a.start();
  b.start();

  // Drift scrape: looped noise through a band-pass.
  const src = ctx.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 2;
  const scrape = ctx.createGain();
  scrape.gain.value = 0;
  src.connect(bp).connect(scrape).connect(master);
  src.start();
  engine = { a, b, lp, gain, bp, scrape };
}

export function setSound(v) {
  on = v;
  if (!ctx) return;
  if (v) ctx.resume();
  master.gain.setTargetAtTime(v ? 0.5 : 0, ctx.currentTime, 0.05);
}

/** Called every frame with the player's kart, or null to go quiet. */
export function motor(k, top) {
  if (!engine) return;
  const t = ctx.currentTime;
  if (!k) {
    engine.gain.gain.setTargetAtTime(0, t, 0.1);
    engine.scrape.gain.setTargetAtTime(0, t, 0.05);
    return;
  }
  const r = clamp(Math.abs(k.v) / top, 0, 1.4);
  const f = 46 + ((r * 3) % 1) * 34 + r * 62;
  engine.a.frequency.setTargetAtTime(f, t, 0.04);
  engine.b.frequency.setTargetAtTime(f * 0.502, t, 0.04);
  engine.lp.frequency.setTargetAtTime(260 + r * 900 + (k.boost > 0 ? 900 : 0), t, 0.05);
  engine.gain.gain.setTargetAtTime(0.06 + r * 0.05, t, 0.05);
  engine.bp.frequency.setTargetAtTime(900 + k.level * 420, t, 0.05);
  engine.scrape.gain.setTargetAtTime(k.drift ? 0.12 : 0, t, 0.04);
}

function tone(freq, to, len, type = 'triangle', vol = 0.25, delay = 0) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + len + 0.02);
}

function puff(freq, to, len, vol = 0.3, type = 'bandpass', delay = 0) {
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource();
  s.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(to, t + len);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.5, len + 0.02);
}

const SOUNDS = {
  tick: () => tone(740, 700, 0.05, 'square', 0.05),
  flap: () => (puff(500, 120, 0.4, 0.4), puff(900, 200, 0.25, 0.3, 'bandpass', 0.42)),
  count: () => (tone(392, 388, 0.22, 'square', 0.14), puff(1800, 700, 0.06, 0.2)),
  go: () => [523, 659, 784].forEach((f) => tone(f, f, 0.55, 'square', 0.1)),
  hop: () => tone(240, 480, 0.12, 'triangle', 0.18),
  level: (n) => tone(520 + n * 190, 900 + n * 260, 0.14, 'square', 0.09),
  boost: () => (puff(400, 3200, 0.5, 0.4), tone(180, 620, 0.4, 'sawtooth', 0.09)),
  wall: () => (puff(420, 90, 0.2, 0.6, 'lowpass'), tone(130, 60, 0.15, 'triangle', 0.3)),
  bump: () => puff(700, 200, 0.09, 0.25, 'lowpass'),
  button: () => (tone(1180, 1180, 0.07, 'triangle', 0.16), tone(1570, 1570, 0.12, 'triangle', 0.16, 0.06)),
  crate: () => (puff(2600, 500, 0.22, 0.4), tone(300, 900, 0.18, 'triangle', 0.14)),
  item: () => [660, 880, 1100].forEach((f, i) => tone(f, f, 0.09, 'triangle', 0.15, i * 0.06)),
  spin: () => (tone(700, 110, 0.7, 'sawtooth', 0.12), puff(1200, 200, 0.4, 0.3)),
  pop: () => (puff(3000, 900, 0.06, 0.6), puff(2200, 700, 0.06, 0.5, 'bandpass', 0.07)),
  tape: () => puff(3600, 1200, 0.28, 0.4),
  plane: () => puff(900, 3600, 0.55, 0.3),
  warn: () => [0, 0.14, 0.28].forEach((d) => tone(980, 960, 0.08, 'square', 0.09, d)),
  lap: () => [784, 988, 1175].forEach((f, i) => tone(f, f, 0.16, 'square', 0.08, i * 0.09)),
  finish: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.24, 'square', 0.1, i * 0.13)),
};

export function sfx(name, arg) {
  if (ctx && on) SOUNDS[name]?.(arg);
}

/* A small loop: plucked bass, shaker and a kalimba line, scheduled ahead of time. */
const BASS = [98, 0, 98, 147, 0, 98, 0, 147, 87.3, 0, 87.3, 131, 0, 87.3, 0, 131, 110, 0, 110, 165, 0, 110, 0, 165, 73.4, 0, 73.4, 110, 0, 73.4, 98, 110];
const LEAD = [784, 0, 587, 0, 659, 0, 0, 587, 698, 0, 523, 0, 587, 0, 0, 440, 659, 0, 880, 0, 784, 0, 659, 0, 587, 0, 0, 440, 494, 0, 587, 0];

export function startMusic() {
  if (!ctx || music) return;
  const len = 60 / 132 / 2;
  const state = { i: 0, at: ctx.currentTime + 0.1 };
  state.timer = setInterval(() => {
    if (!on || ctx.state !== 'running') return void (state.at = ctx.currentTime + 0.1);
    while (state.at < ctx.currentTime + 0.25) {
      const d = state.at - ctx.currentTime;
      const n = state.i % 32;
      if (BASS[n]) tone(BASS[n], BASS[n] * 0.99, 0.24, 'triangle', 0.13, d);
      if (LEAD[n] && state.i % 128 >= 32) tone(LEAD[n], LEAD[n], 0.3, 'sine', 0.06, d);
      if (n % 2) puff(6500, 5000, 0.035, 0.05, 'highpass', d);
      if (n % 8 === 4) puff(1700, 700, 0.1, 0.11, 'bandpass', d);
      state.at += len;
      state.i++;
    }
  }, 60);
  music = state;
}

export function stopMusic() {
  if (music) clearInterval(music.timer);
  music = null;
}
