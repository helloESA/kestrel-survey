// KESTREL SURVEY — audio.js
// One job: tiny sounds made from oscillators, no audio files. A scan answers
// with a rising chirp, a discovery lands with a soft chord, the drive hums
// while it burns. Everything is guarded: silence is always acceptable.

let ctx = null;

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function blip(freqA, freqB, seconds, type, gainValue) {
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const now = ac.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds);
  } catch {
    // a quiet ship is still a ship
  }
}

export function soundThrust() {
  blip(70, 52, 0.16, 'sawtooth', 0.015);
}

export function soundScan() {
  blip(520, 1180, 0.28, 'sine', 0.05);
}

export function soundDiscovery() {
  blip(392, 392, 0.16, 'triangle', 0.06);
  setTimeout(() => blip(523, 523, 0.2, 'triangle', 0.06), 110);
  setTimeout(() => blip(659, 659, 0.3, 'triangle', 0.06), 220);
}

export function soundRefuel() {
  blip(240, 480, 0.22, 'square', 0.03);
}

export function soundDeny() {
  blip(160, 110, 0.18, 'square', 0.04);
}
