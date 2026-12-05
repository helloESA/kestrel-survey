// KESTREL SURVEY — input.js
// One job: turn keys and clicks into the expedition's verbs. Held keys give
// the thrust vector; single presses scan, survey, refuel, pause and start;
// a click on the chart picks the target world (or starts the run).

import { MAP_W } from './config.js';

export class Controls {
  constructor(canvas, exp, renderer) {
    this.exp = exp;
    this.keys = new Set();
    this.paused = false;

    window.addEventListener('keydown', (ev) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) {
        ev.preventDefault();
      }
      if (ev.repeat) return;
      this.keys.add(ev.code);
      if (ev.code === 'Enter') {
        if (exp.phase === 'title') exp.start();
        else if (exp.phase !== 'flying') exp.restart((Math.random() * 1e9) | 0);
      }
      if (exp.phase !== 'flying') return;
      if (ev.code === 'KeyE') exp.tryScan();
      if (ev.code === 'KeyF') exp.trySurvey();
      if (ev.code === 'KeyR') exp.tryRefuel();
      if (ev.code === 'KeyP' || ev.code === 'Escape') this.paused = !this.paused;
    });
    window.addEventListener('keyup', (ev) => this.keys.delete(ev.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousedown', (ev) => {
      const rect = canvas.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / rect.width) * canvas.width;
      const py = ((ev.clientY - rect.top) / rect.height) * canvas.height;
      if (exp.phase === 'title') { exp.start(); return; }
      if (exp.phase !== 'flying') return;
      if (px > MAP_W) return;
      const cam = renderer.cameraFor(exp.ship);
      const wx = px + cam.x;
      const wy = py + cam.y;
      let best = null;
      let bestD = Infinity;
      for (const w of exp.worlds) {
        const d = Math.hypot(w.x - wx, w.y - wy);
        if (d < bestD) { bestD = d; best = w; }
      }
      if (best && bestD < Math.max(90, best.r + 40)) {
        exp.targetId = best.id;
        exp.note('Chart', `Target set: ${best.name}, ${Math.round(exp.distanceTo(best))} off, ≈${exp.fuelQuote(best)} fuel to fly.`);
      }
    });
  }

  thrustVector() {
    const k = this.keys;
    const ax = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const ay = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
    return { ax, ay };
  }
}
