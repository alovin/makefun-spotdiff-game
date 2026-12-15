// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
// A warm pluck for a find, a dull thud for a mistake, a chime for hints.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, length, type, gainPeak, slideTo) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + length);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

export function soundFind(streak) {
  const base = 523.25 * Math.pow(1.0594631, Math.min(streak, 8));
  tone(base, 0, 0.22, "sine", 0.16);
  tone(base * 1.5, 0.05, 0.26, "sine", 0.12);
  tone(base * 2, 0.1, 0.3, "triangle", 0.08);
}

export function soundMistake() {
  tone(160, 0, 0.18, "triangle", 0.14, 110);
}

export function soundHint() {
  tone(880, 0, 0.3, "sine", 0.07, 1320);
}

export function soundWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.42, "triangle", 0.13));
}

export function soundLose() {
  [392, 329.63, 261.63].forEach((f, i) => tone(f, i * 0.16, 0.4, "sine", 0.11));
}

export function soundTick() {
  tone(1180, 0, 0.05, "square", 0.025);
}
