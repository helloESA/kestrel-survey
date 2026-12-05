// KESTREL SURVEY — main.js
// One job: run the loop. A fixed 1/60 step feeds the expedition, the
// renderer paints it, and a ?shot=<scene> address stages a screenshot scene
// and raises window.__shotReady once it is on screen.

import { Expedition } from './world.js';
import { Renderer } from './render.js';
import { Controls } from './input.js';
import { stageScene } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7) | 0;

const exp = new Expedition(seed);
const renderer = new Renderer(canvas);
const controls = new Controls(canvas, exp, renderer);

const shot = params.get('shot');
if (shot) stageScene(exp, shot);

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
let frames = 0;

function frame(now) {
  acc += Math.min(0.25, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    if (!controls.paused) {
      const { ax, ay } = controls.thrustVector();
      exp.update(STEP, ax, ay);
    }
    acc -= STEP;
  }
  renderer.draw(exp);
  frames += 1;
  if (shot && frames > 4) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
