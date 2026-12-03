// Tiny WebAudio synth: short blips for accept, reject, level-up and game over.
let context = null;

function audioContext() {
  if (context === null) {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function blip(frequency, seconds, type, gainValue, delay = 0) {
  const ctx = audioContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds);
}

export function soundAccept() {
  blip(660, 0.09, 'sine', 0.12);
  blip(880, 0.12, 'sine', 0.1, 0.06);
}

export function soundReject() {
  blip(180, 0.16, 'square', 0.06);
}

export function soundLevelUp() {
  blip(523, 0.1, 'triangle', 0.12);
  blip(659, 0.1, 'triangle', 0.12, 0.08);
  blip(784, 0.16, 'triangle', 0.12, 0.16);
}

export function soundGameOver() {
  blip(392, 0.18, 'sawtooth', 0.07);
  blip(262, 0.3, 'sawtooth', 0.07, 0.14);
}

export function soundKey() {
  blip(440, 0.04, 'sine', 0.05);
}
