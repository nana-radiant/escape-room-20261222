// audio.js — every sound is synthesized with WebAudio: no audio files.
// Short envelopes give clicks and locks their weight; a low rain wash and a
// mains hum run underneath once the player first interacts.

let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
  return muted;
}
export function isMuted() { return muted; }

// One pitched blip with an exponential decay.
function tone(freq, { type = 'sine', dur = 0.15, gain = 0.18, slide = 0, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Filtered noise burst: wood, paper, rain, the door's weight.
function noise({ dur = 0.2, gain = 0.15, freq = 800, q = 0.8, delay = 0, type = 'bandpass' } = {}) {
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  click() { tone(1400, { type: 'triangle', dur: 0.05, gain: 0.08 }); noise({ dur: 0.04, gain: 0.05, freq: 3200 }); },
  hover() { tone(2100, { type: 'sine', dur: 0.04, gain: 0.02 }); },
  pickup() { tone(660, { type: 'triangle', dur: 0.12, gain: 0.14 }); tone(990, { type: 'triangle', dur: 0.18, gain: 0.12, delay: 0.07 }); },
  paper() { noise({ dur: 0.35, gain: 0.1, freq: 2400, q: 0.4 }); },
  keyTurn() {
    noise({ dur: 0.08, gain: 0.16, freq: 2600 });
    tone(320, { type: 'square', dur: 0.07, gain: 0.05, delay: 0.09 });
    noise({ dur: 0.12, gain: 0.2, freq: 900, delay: 0.18 });
    tone(180, { type: 'triangle', dur: 0.2, gain: 0.16, slide: -60, delay: 0.18 });
  },
  locked() {
    noise({ dur: 0.07, gain: 0.18, freq: 500 });
    noise({ dur: 0.07, gain: 0.14, freq: 420, delay: 0.11 });
    tone(140, { type: 'triangle', dur: 0.16, gain: 0.12, slide: -40 });
  },
  drawer() { noise({ dur: 0.55, gain: 0.13, freq: 380, q: 0.5 }); tone(95, { dur: 0.4, gain: 0.1, slide: -25 }); },
  cabinet() { noise({ dur: 0.4, gain: 0.1, freq: 700, q: 1.4 }); tone(240, { type: 'sawtooth', dur: 0.35, gain: 0.03, slide: 160 }); },
  beep(digit) { tone(880 + Number(digit || 0) * 40, { type: 'square', dur: 0.09, gain: 0.055 }); },
  clear() { tone(520, { type: 'square', dur: 0.09, gain: 0.05 }); },
  wrong() { tone(196, { type: 'square', dur: 0.22, gain: 0.09 }); tone(185, { type: 'square', dur: 0.3, gain: 0.09, delay: 0.16 }); },
  unlock() {
    tone(523, { type: 'triangle', dur: 0.16, gain: 0.14 });
    tone(784, { type: 'triangle', dur: 0.16, gain: 0.14, delay: 0.12 });
    tone(1046, { type: 'triangle', dur: 0.3, gain: 0.15, delay: 0.24 });
    noise({ dur: 0.15, gain: 0.16, freq: 1100, delay: 0.3 });
  },
  fuse() {
    noise({ dur: 0.06, gain: 0.2, freq: 3800 });
    tone(120, { type: 'sawtooth', dur: 0.5, gain: 0.05, slide: 40, delay: 0.05 });
    tone(1568, { type: 'sine', dur: 0.4, gain: 0.06, delay: 0.12 });
  },
  door() {
    noise({ dur: 1.1, gain: 0.16, freq: 300, q: 0.6 });
    tone(82, { dur: 1.0, gain: 0.16, slide: -18 });
    tone(392, { type: 'triangle', dur: 0.5, gain: 0.08, delay: 0.55 });
    tone(587, { type: 'triangle', dur: 0.7, gain: 0.08, delay: 0.72 });
  },
  thunder() { noise({ dur: 1.6, gain: 0.12, freq: 120, q: 0.4, type: 'lowpass' }); },
};

// Rain on the window plus a faint electrical hum, started on first input.
export function startAmbience() {
  const ac = ensure();
  if (!ac || ambienceStarted) return;
  ambienceStarted = true;
  const len = ac.sampleRate * 2;
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04; // brown-ish
    data[i] = last * 3.2;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const g = ac.createGain();
  g.gain.value = 0.055;
  src.connect(filter).connect(g).connect(master);
  src.start();
}
