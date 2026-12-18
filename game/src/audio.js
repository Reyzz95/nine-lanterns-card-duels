// Tiny WebAudio synth for Nine Lanterns: no audio files, every sound is a
// few oscillators. Starts muted until the first user gesture unlocks it.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

export function unlockAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain = 0.08, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const size = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export function playSound(name) {
  if (!ctx || muted) return;
  if (name === 'draw') tone(660, 0.09, 'triangle', 0.05, 880);
  else if (name === 'play') { tone(392, 0.14, 'triangle', 0.1); tone(587, 0.18, 'triangle', 0.08, null, 0.07); }
  else if (name === 'select') tone(880, 0.06, 'sine', 0.05);
  else if (name === 'attack') { noiseBurst(0.16, 0.12); tone(160, 0.18, 'sawtooth', 0.06, 70); }
  else if (name === 'hurt') tone(220, 0.2, 'square', 0.06, 110);
  else if (name === 'death') { tone(520, 0.3, 'triangle', 0.09, 130); noiseBurst(0.25, 0.05); }
  else if (name === 'heal') { tone(523, 0.16, 'sine', 0.07); tone(659, 0.16, 'sine', 0.07, null, 0.1); tone(784, 0.24, 'sine', 0.07, null, 0.2); }
  else if (name === 'turn') tone(440, 0.12, 'triangle', 0.06, 554);
  else if (name === 'win') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, null, i * 0.13));
  else if (name === 'lose') [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.09, null, i * 0.16));
  else if (name === 'error') tone(180, 0.12, 'square', 0.05, 140);
}
