// Runebound Arena — procedural WebAudio sound: card snaps, strikes,
// spells, resonance chimes, victory and defeat flourishes. No assets.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.max(1, ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  draw() { noise(0.08, 0.05); },
  play() { tone(320, 0.12, 'triangle', 0.14, 520); noise(0.05, 0.06); },
  spell() { tone(660, 0.25, 'sine', 0.12, 1180); tone(990, 0.3, 'sine', 0.07, 1560, 0.06); },
  relic() { tone(440, 0.3, 'triangle', 0.12); tone(660, 0.35, 'triangle', 0.1, null, 0.08); },
  attack() { noise(0.12, 0.12); tone(180, 0.14, 'square', 0.06, 70); },
  hurt() { tone(140, 0.18, 'sawtooth', 0.08, 60); },
  death() { tone(300, 0.35, 'triangle', 0.1, 55); noise(0.2, 0.05); },
  heal() { tone(523, 0.22, 'sine', 0.1); tone(784, 0.3, 'sine', 0.09, null, 0.09); },
  shield() { tone(880, 0.15, 'triangle', 0.1, 1320); },
  freeze() { tone(1560, 0.3, 'sine', 0.08, 880); },
  resonance() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'sine', 0.09, null, i * 0.06)); },
  power() { tone(392, 0.2, 'triangle', 0.12, 587); },
  turn() { tone(262, 0.15, 'triangle', 0.08); tone(392, 0.18, 'triangle', 0.08, null, 0.08); },
  click() { tone(700, 0.05, 'triangle', 0.05); },
  victory() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.45, 'triangle', 0.13, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.11, null, i * 0.17)); },
  unlock() { [784, 988, 1175].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, null, i * 0.09)); },
};
