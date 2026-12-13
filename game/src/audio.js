// audio.js — tiny synthesized lake sounds; no files, no network.
let ctx = null;
function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo) {
  const ac = ensure(); if (!ac) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(); osc.stop(ac.currentTime + dur);
}
function noise(dur, gain, filterFreq) {
  const ac = ensure(); if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(ac.destination);
  src.start();
}
export const sfx = {
  cast() { noise(0.35, 0.10, 1800); },
  splash() { noise(0.30, 0.16, 900); },
  nibble() { tone(660, 0.08, 'sine', 0.05); },
  bite() { tone(880, 0.12, 'sine', 0.09); setTimeout(() => tone(1174, 0.16, 'sine', 0.09), 90); },
  reel() { tone(220, 0.05, 'square', 0.015); },
  caught() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.08), i * 110)); },
  snap() { noise(0.12, 0.2, 3000); tone(180, 0.3, 'sawtooth', 0.06, 60); },
  coin() { tone(1318, 0.1, 'sine', 0.07); setTimeout(() => tone(1760, 0.18, 'sine', 0.07), 80); },
  buy() { tone(784, 0.12, 'triangle', 0.08); },
  denied() { tone(196, 0.18, 'square', 0.05); },
};
