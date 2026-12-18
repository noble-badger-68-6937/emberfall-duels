// Tiny synthesized sound effects — no audio files, lazy AudioContext.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.12, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator(), gain = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur = 0.15, vol = 0.1, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const gain = a.createGain(); gain.gain.value = vol;
  const filter = a.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(t0);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.08),
  play:   () => { tone(392, 0.1, 'triangle', 0.12); tone(587, 0.14, 'triangle', 0.1, 0, 0.05); noise(0.08, 0.05); },
  draw:   () => tone(880, 0.08, 'sine', 0.06, 220),
  clash:  () => { noise(0.22, 0.16); tone(140, 0.25, 'square', 0.07, -70); },
  hurt:   () => tone(220, 0.2, 'sawtooth', 0.08, -110),
  heal:   () => { tone(523, 0.12, 'sine', 0.09); tone(784, 0.18, 'sine', 0.09, 0, 0.09); },
  star:   () => { tone(1047, 0.1, 'triangle', 0.1); tone(1568, 0.16, 'triangle', 0.08, 0, 0.07); },
  error:  () => tone(160, 0.16, 'square', 0.07, -40),
  turn:   () => tone(440, 0.1, 'triangle', 0.09, 110),
  win:    () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, 0, i * 0.13)),
  loss:   () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, 0, i * 0.15)),
};
