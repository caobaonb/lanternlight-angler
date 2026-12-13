// audio.js — tiny WebAudio synth: no audio files, everything is generated.
// Sounds start after the first user gesture (browser autoplay rules).

let ctx = null;
let master = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export const isMuted = () => muted;

function ensureContext() {
  if (typeof window === 'undefined') return null; // headless logic tests
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

// One oscillator note with a soft envelope.
function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const env = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Filtered noise burst: splashes, casts, rain ticks.
function noise(dur, { gain = 0.2, from = 1200, to = 300, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, to), t0 + dur);
  const env = ac.createGain();
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, { gain: 0.12, from: 600, to: 2400 }); },
  splash(big = false) { noise(big ? 0.5 : 0.28, { gain: big ? 0.3 : 0.16, from: 900, to: 220 }); },
  nibble() { tone(520, 0.09, { type: 'sine', gain: 0.08, slideTo: 380 }); },
  bite() {
    tone(880, 0.14, { type: 'triangle', gain: 0.22 });
    tone(1318, 0.22, { type: 'triangle', gain: 0.2, delay: 0.09 });
    noise(0.3, { gain: 0.18, from: 1100, to: 300 });
  },
  hook() { tone(340, 0.16, { type: 'square', gain: 0.07, slideTo: 620 }); },
  reelTick() { tone(1500 + Math.random() * 500, 0.03, { type: 'square', gain: 0.025 }); },
  surge() { tone(196, 0.35, { type: 'sawtooth', gain: 0.08, slideTo: 147 }); },
  snap() {
    noise(0.12, { gain: 0.25, from: 3000, to: 800 });
    tone(220, 0.4, { type: 'triangle', gain: 0.12, slideTo: 110 });
  },
  escape() { tone(392, 0.3, { type: 'sine', gain: 0.12, slideTo: 262 }); },
  caught(rarity = 0) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.28, { type: 'triangle', gain: 0.16, delay: i * 0.09 }));
    if (rarity >= 2) [1319, 1568, 2093].forEach((f, i) => tone(f, 0.4, { type: 'sine', gain: 0.14, delay: 0.36 + i * 0.1 }));
    noise(0.45, { gain: 0.2, from: 1000, to: 250 });
  },
  coin() {
    tone(1568, 0.1, { type: 'square', gain: 0.06 });
    tone(2093, 0.24, { type: 'square', gain: 0.06, delay: 0.07 });
  },
  buy() { sfx.coin(); tone(784, 0.2, { type: 'triangle', gain: 0.12, delay: 0.12 }); },
  denied() { tone(185, 0.22, { type: 'square', gain: 0.07 }); },
  levelUp() { [659, 880, 1109, 1319].forEach((f, i) => tone(f, 0.32, { type: 'triangle', gain: 0.15, delay: i * 0.1 })); },
  click() { tone(740, 0.05, { type: 'sine', gain: 0.06 }); },
};
