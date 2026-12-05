// KESTREL SURVEY — render.js
// One job: paint the expedition. The star map with its worlds and the ship
// Kestrel on the left, and on the right the panel a player reads at a glance:
// resource figures, the targeted world, and the discovery log.

import { VIEW_W, VIEW_H, MAP_W, WORLD_W, WORLD_H, SOL_LIMIT, PALETTE, SCAN_RANGE } from './config.js';
import { mulberry32 } from './random.js';

const stars = [];
{
  const rng = mulberry32(20261204);
  for (let i = 0; i < 560; i++) {
    stars.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: rng() * 1.9 + 0.5, tw: rng() * 6.28 });
  }
}
const nebulas = [
  { x: 360, y: 300, r: 430, c: PALETTE.nebulaA },
  { x: 1420, y: 260, r: 400, c: PALETTE.nebulaC },
  { x: 920, y: 820, r: 470, c: PALETTE.nebulaB },
  { x: 1620, y: 1080, r: 340, c: PALETTE.nebulaA },
  { x: 200, y: 1060, r: 310, c: PALETTE.nebulaC },
];

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

export class Renderer {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
  }

  cameraFor(ship) {
    const cx = Math.max(0, Math.min(WORLD_W - MAP_W, ship.x - MAP_W / 2));
    const cy = Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2));
    return { x: cx, y: cy };
  }

  draw(exp) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const cam = this.cameraFor(exp.ship);
    this.drawSpace(exp, cam);
    this.drawPanel(exp);
    if (exp.phase === 'title') this.drawTitle(exp);
    if (exp.phase === 'complete' || exp.phase === 'stranded' || exp.phase === 'timeout') {
      this.drawSummary(exp);
    }
  }

  drawSpace(exp, cam) {
    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, MAP_W, VIEW_H);
    ctx.clip();
    ctx.translate(-cam.x, -cam.y);

    for (const n of nebulas) {
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.c);
      g.addColorStop(1, 'rgba(6,9,19,0)');
      ctx.fillStyle = g;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    for (const s of stars) {
      const a = 0.6 + 0.38 * Math.sin(exp.clock * 1.7 + s.tw);
      ctx.fillStyle = `rgba(210,230,255,${a.toFixed(2)})`;
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }

    // the chart grid, faint, so distances can be judged
    ctx.strokeStyle = 'rgba(70,110,160,0.16)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= WORLD_W; gx += 250) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, WORLD_H); ctx.stroke();
    }
    for (let gy = 0; gy <= WORLD_H; gy += 250) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(WORLD_W, gy); ctx.stroke();
    }

    const target = exp.target();
    if (target && exp.phase === 'flying') {
      ctx.strokeStyle = 'rgba(255,209,102,0.55)';
      ctx.setLineDash([8, 9]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(exp.ship.x, exp.ship.y);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const w of exp.worlds) this.drawWorld(exp, w, target && target.id === w.id);

    if (exp.scanPulse > 0) {
      const p = 1 - exp.scanPulse / 1.1;
      ctx.strokeStyle = `rgba(111,227,165,${(0.75 * (1 - p)).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(exp.ship.x, exp.ship.y, 30 + p * SCAN_RANGE, 0, Math.PI * 2);
      ctx.stroke();
    }
    this.drawShip(exp);
    ctx.restore();

    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, MAP_W - 2, VIEW_H - 2);

    this.drawMinimap(exp, cam);
    if (exp.banner) this.drawBanner(exp);
  }

  // the whole Reach on one inset: every world, the ship, and the viewport —
  // the route-planning picture the main view is too close to show
  drawMinimap(exp, cam) {
    const ctx = this.ctx;
    const mw = 252;
    const mh = 172;
    const mx = 14;
    const my = VIEW_H - mh - 14;
    const sx = mw / WORLD_W;
    const sy = mh / WORLD_H;
    ctx.fillStyle = 'rgba(5,10,22,0.88)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mx, my, mw, mh);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 10px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CHART — THE VEYRA REACH', mx + 8, my + 15);
    for (const w of exp.worlds) {
      const px = mx + w.x * sx;
      const py = my + w.y * sy;
      ctx.fillStyle = w.colours[1];
      ctx.beginPath();
      ctx.arc(px, py, Math.max(3, w.r * sx * 0.9), 0, Math.PI * 2);
      ctx.fill();
      if (w.surveyed) {
        ctx.strokeStyle = PALETTE.good;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(5, w.r * sx * 0.9 + 2), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = w.surveyed ? PALETTE.good : PALETTE.ink;
      ctx.font = '8.5px ui-monospace, Menlo, monospace';
      if (px > mx + mw - 78) {
        ctx.textAlign = 'right';
        ctx.fillText(w.name, px - 7, py + 3);
        ctx.textAlign = 'left';
      } else {
        ctx.fillText(w.name, px + 7, py + 3);
      }
    }
    ctx.strokeStyle = 'rgba(220,238,255,0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx + cam.x * sx, my + cam.y * sy, MAP_W * sx, VIEW_H * sy);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx + exp.ship.x * sx, my + exp.ship.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawWorld(exp, w, isTarget) {
    const ctx = this.ctx;
    const bob = Math.sin(exp.clock * 0.9 + w.wobble) * 2;
    const y = w.y + bob;
    if (w.ring) {
      ctx.strokeStyle = 'rgba(255,190,225,0.75)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(w.x, y, w.r * 1.85, w.r * 0.5, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(w.x - w.r * 0.35, y - w.r * 0.35, w.r * 0.15, w.x, y, w.r);
    g.addColorStop(0, w.colours[0]);
    g.addColorStop(0.55, w.colours[1]);
    g.addColorStop(1, w.colours[2]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w.x, y, w.r, 0, Math.PI * 2);
    ctx.fill();
    // terminator shade so the world reads as a ball, not a coin
    const shade = ctx.createRadialGradient(w.x + w.r * 0.5, y + w.r * 0.4, w.r * 0.2, w.x, y, w.r * 1.15);
    shade.addColorStop(0, 'rgba(0,0,10,0)');
    shade.addColorStop(1, 'rgba(0,0,16,0.5)');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(w.x, y, w.r, 0, Math.PI * 2);
    ctx.fill();
    if (w.depot) {
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(w.x - 5, y - 26, 10, 52);
      ctx.fillStyle = PALETTE.accent;
      ctx.fillRect(w.x - 16, y - 4, 32, 8);
    }
    if (isTarget) {
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(w.x, y, w.r + 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = w.surveyed ? PALETTE.good : PALETTE.ink;
    ctx.fillText(w.name, w.x, y + w.r + 24);
    ctx.font = '11px ui-monospace, Menlo, monospace';
    ctx.fillStyle = PALETTE.dim;
    const state = w.surveyed ? 'CATALOGUED ✓' : w.scanned ? 'SCANNED — survey close' : w.kind;
    ctx.fillText(state, w.x, y + w.r + 40);
  }

  drawShip(exp) {
    const ctx = this.ctx;
    const s = exp.ship;
    ctx.save();
    // drift trail
    for (let i = 0; i < s.trail.length; i += 2) {
      const t = s.trail[i];
      ctx.fillStyle = `rgba(140,200,255,${(0.20 * (1 - i / s.trail.length)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    if (exp.thrusting) {
      const flick = 14 + Math.sin(exp.clock * 41) * 4;
      const flame = ctx.createLinearGradient(-10, 0, -10 - flick, 0);
      flame.addColorStop(0, '#ffe9a8');
      flame.addColorStop(0.4, '#ff9d4f');
      flame.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-10, -5);
      ctx.lineTo(-10 - flick, 0);
      ctx.lineTo(-10, 5);
      ctx.closePath();
      ctx.fill();
    }
    // the Kestrel: a white dart with teal fins, recognisable at a glance
    ctx.fillStyle = '#f2f7ff';
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#37c8d9';
    ctx.beginPath();
    ctx.moveTo(-2, -8);
    ctx.lineTo(-11, -14);
    ctx.lineTo(-8, -3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, 8);
    ctx.lineTo(-11, 14);
    ctx.lineTo(-8, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(5, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBanner(exp) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8,20,16,0.92)';
    ctx.strokeStyle = PALETTE.good;
    ctx.lineWidth = 2;
    const w = 620;
    ctx.fillRect((MAP_W - w) / 2, 26, w, 74);
    ctx.strokeRect((MAP_W - w) / 2, 26, w, 74);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 19px ui-monospace, Menlo, monospace';
    ctx.fillText(exp.banner.title, MAP_W / 2, 56);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '13px ui-monospace, Menlo, monospace';
    const line = wrapText(ctx, exp.banner.text, w - 36)[0] || '';
    ctx.fillText(line, MAP_W / 2, 82);
  }

  drawPanel(exp) {
    const ctx = this.ctx;
    const x = MAP_W + 14;
    const w = VIEW_W - MAP_W - 28;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(MAP_W, 0, VIEW_W - MAP_W, VIEW_H);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(MAP_W + 7, 7, VIEW_W - MAP_W - 14, VIEW_H - 14);

    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 21px ui-monospace, Menlo, monospace';
    ctx.fillText('KESTREL SURVEY', x, 40);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '12px ui-monospace, Menlo, monospace';
    ctx.fillText('ship KESTREL · the Veyra Reach', x, 60);

    // resource figures — the numbers the whole run turns on
    ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
    ctx.fillStyle = PALETTE.fuel;
    ctx.fillText(`FUEL ${Math.floor(exp.fuel)}`, x, 92);
    ctx.fillStyle = '#22344f';
    ctx.fillRect(x, 100, w, 12);
    ctx.fillStyle = exp.fuel > 30 ? PALETTE.fuel : PALETTE.warn;
    ctx.fillRect(x, 100, (w * Math.max(0, Math.min(140, exp.fuel))) / 140, 12);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`CREDITS ${exp.credits}`, x, 140);
    ctx.fillText(`SOL ${exp.sol} / ${SOL_LIMIT}`, x + 190, 140);
    ctx.fillText(`WORLDS ${exp.surveyedCount} / ${exp.surveyableCount}`, x, 164);
    ctx.fillText(`CARGO ${exp.cargo.length}`, x + 190, 164);
    ctx.font = '11px ui-monospace, Menlo, monospace';
    ctx.fillStyle = PALETTE.dim;
    const cargoLine = exp.cargo.length ? exp.cargo.join(' · ') : 'cargo hold empty';
    for (const [i, line] of wrapText(ctx, cargoLine, w).slice(0, 2).entries()) {
      ctx.fillText(line, x, 182 + i * 14);
    }

    this.drawTargetPanel(exp, x, 208, w);
    this.drawLog(exp, x, 372, w);

    ctx.fillStyle = PALETTE.dim;
    ctx.font = '11px ui-monospace, Menlo, monospace';
    const help = [
      'FLY  WASD / arrows · CLICK a world to target it',
      'E scan (300) · F survey (150, after scan)',
      'R refuel at Tessell Depot · P pause · ENTER start',
    ];
    help.forEach((line, i) => ctx.fillText(line, x, VIEW_H - 52 + i * 16));
  }

  drawTargetPanel(exp, x, y, w) {
    const ctx = this.ctx;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(x, y, w, 148);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 13px ui-monospace, Menlo, monospace';
    ctx.fillText('TARGET', x + 10, y + 22);
    const t = exp.target();
    ctx.font = '12px ui-monospace, Menlo, monospace';
    if (!t) {
      ctx.fillStyle = PALETTE.dim;
      ctx.fillText('none — click a world on the chart', x + 10, y + 46);
      return;
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
    ctx.fillText(t.name, x + 10, y + 46);
    ctx.font = '12px ui-monospace, Menlo, monospace';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`${t.kind} · distance ${Math.round(exp.distanceTo(t))}`, x + 10, y + 66);
    ctx.fillText(`flight quote ≈ ${exp.fuelQuote(t)} fuel`, x + 10, y + 84);
    const state = t.depot ? 'fuel for sale: 2 credits a unit (R)' : t.surveyed
      ? 'catalogued ✓ — its discovery is in the log'
      : t.scanned ? `scanned: ${t.discovery.title} — survey it (F)` : 'unscanned — scope says:';
    ctx.fillStyle = t.scanned || t.surveyed ? PALETTE.good : PALETTE.ink;
    const lines = wrapText(ctx, t.scanned || t.surveyed || t.depot ? state : t.scope, w - 20);
    lines.slice(0, 3).forEach((line, i) => ctx.fillText(line, x + 10, y + 104 + i * 15));
  }

  drawLog(exp, x, y, w) {
    const ctx = this.ctx;
    const h = 252;
    ctx.fillStyle = PALETTE.logBg;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 13px ui-monospace, Menlo, monospace';
    ctx.fillText('DISCOVERY LOG', x + 10, y + 22);
    ctx.font = '11.5px ui-monospace, Menlo, monospace';
    let ly = y + 42;
    for (const entry of exp.log) {
      if (ly > y + h - 24) break;
      ctx.fillStyle = entry.who === 'DISCOVERY' ? PALETTE.good : PALETTE.dim;
      const head = `[Sol ${entry.sol}] ${entry.who}: `;
      const lines = wrapText(ctx, head + entry.text, w - 20);
      for (const line of lines.slice(0, 3)) {
        if (ly > y + h - 12) break;
        ctx.fillText(line, x + 10, ly);
        ly += 14;
      }
      ly += 4;
    }
  }

  drawTitle(exp) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4,8,18,0.72)';
    ctx.fillRect(0, 0, MAP_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 54px ui-monospace, Menlo, monospace';
    ctx.fillText('KESTREL', MAP_W / 2, 250);
    ctx.fillText('SURVEY', MAP_W / 2, 312);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '16px ui-monospace, Menlo, monospace';
    ctx.fillText('Chart the Veyra Reach. Six worlds wait to be catalogued —', MAP_W / 2, 356);
    ctx.fillText('and fuel, time and distance all argue about the order.', MAP_W / 2, 380);
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 18px ui-monospace, Menlo, monospace';
    ctx.fillText('PRESS ENTER OR CLICK TO FLY', MAP_W / 2, 440);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '13px ui-monospace, Menlo, monospace';
    ctx.fillText('scan a world (E), survey it up close (F), buy fuel at the depot (R)', MAP_W / 2, 472);
  }

  drawSummary(exp) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4,8,18,0.78)';
    ctx.fillRect(0, 0, MAP_W, VIEW_H);
    const heads = {
      complete: 'THE REACH IS CHARTED',
      stranded: 'ADRIFT — OUT OF FUEL',
      timeout: 'THE WINDOW CLOSES',
    };
    ctx.textAlign = 'center';
    ctx.fillStyle = exp.phase === 'complete' ? PALETTE.good : PALETTE.warn;
    ctx.font = 'bold 34px ui-monospace, Menlo, monospace';
    ctx.fillText(heads[exp.phase], MAP_W / 2, 218);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '16px ui-monospace, Menlo, monospace';
    ctx.fillText(`Worlds catalogued: ${exp.surveyedCount} of ${exp.surveyableCount}`, MAP_W / 2, 268);
    ctx.fillText(`Discoveries in the log: ${exp.worlds.filter((w) => w.surveyed).length}`, MAP_W / 2, 294);
    const cargoText = `Cargo: ${exp.cargo.length ? exp.cargo.join(' · ') : 'empty hold'}`;
    wrapText(ctx, cargoText, MAP_W - 160).slice(0, 2)
      .forEach((line, i) => ctx.fillText(line, MAP_W / 2, 320 + i * 24));
    ctx.fillText(`Credits ${exp.credits} · Fuel left ${Math.floor(exp.fuel)} · Sols flown ${exp.sol}`, MAP_W / 2, 380);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 26px ui-monospace, Menlo, monospace';
    ctx.fillText(`FINAL SCORE ${exp.score()}`, MAP_W / 2, 428);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '14px ui-monospace, Menlo, monospace';
    ctx.fillText('PRESS ENTER TO FLY THE REACH AGAIN', MAP_W / 2, 478);
  }
}
