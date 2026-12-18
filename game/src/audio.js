// Tiny WebAudio synth: no assets, lazy context (created on first user
// gesture so autoplay policies never block), M toggles mute.

let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function ensure() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  play() { tone(330, 0.12, 'triangle', 0.1, 520); noise(0.08, 0.04); },
  draw() { tone(880, 0.06, 'sine', 0.05, 1180); },
  clash() { noise(0.22, 0.14); tone(140, 0.25, 'square', 0.06, 70); },
  hurt() { tone(220, 0.18, 'sawtooth', 0.07, 110); },
  heal() { tone(523, 0.14, 'sine', 0.07); tone(784, 0.18, 'sine', 0.07, null, 0.09); },
  star() { tone(1046, 0.12, 'triangle', 0.08); tone(1568, 0.16, 'triangle', 0.06, null, 0.07); },
  error() { tone(160, 0.16, 'square', 0.06, 120); },
  turn() { tone(440, 0.1, 'triangle', 0.07); tone(587, 0.12, 'triangle', 0.07, null, 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.1, null, i * 0.13)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.32, 'sine', 0.1, null, i * 0.16)); },
};
