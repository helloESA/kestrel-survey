// KESTREL SURVEY — world.js
// One job: the expedition itself. The ship Kestrel, her fuel and cargo, the
// worlds of the Veyra Reach, what a scan and a survey do, and the discovery
// log every finding is written into. No drawing lives here.

import {
  WORLD_W, WORLD_H, WORLDS, START_FUEL, START_CREDITS, SOL_SECONDS, SOL_LIMIT,
  THRUST_BURN, SCAN_COST, SCAN_RANGE, SURVEY_COST, SURVEY_RANGE,
  REFUEL_RANGE, REFUEL_PRICE,
} from './config.js';
import { mulberry32, between } from './random.js';
import { soundThrust, soundScan, soundDiscovery, soundRefuel, soundDeny } from './audio.js';

export class Expedition {
  constructor(seed) {
    this.rng = mulberry32(seed);
    this.phase = 'title'; // title -> flying -> complete | stranded | timeout
    this.solTime = 0;
    this.thrusting = false;
    this.thrustSoundAt = 0;
    this.ship = {
      x: WORLD_W / 2, y: WORLD_H / 2 + 40, vx: 0, vy: 0, angle: -Math.PI / 2,
      trail: [],
    };
    this.fuel = START_FUEL;
    this.credits = START_CREDITS;
    this.cargo = [];
    this.targetId = null;
    this.scanPulse = 0; // seconds left of the expanding scan ring
    this.banner = null; // { title, text, until } a discovery landing on screen
    this.clock = 0;
    this.log = [];
    this.worlds = WORLDS.map((w) => ({
      ...w,
      scanned: false,
      surveyed: false,
      wobble: between(this.rng, 0, Math.PI * 2),
    }));
    this.note('Mission control', 'Chart the Veyra Reach. Catalogue every world before Sol 12.');
    this.note('Kestrel', 'Drive lit. Fuel 100, credits 40. Pick a world and fly.');
  }

  get sol() {
    return Math.min(SOL_LIMIT, 1 + Math.floor(this.solTime / SOL_SECONDS));
  }

  get surveyedCount() {
    return this.worlds.filter((w) => w.surveyed).length;
  }

  get surveyableCount() {
    return this.worlds.filter((w) => !w.depot).length;
  }

  note(who, text) {
    this.log.unshift({ sol: this.sol, who, text });
    if (this.log.length > 40) this.log.pop();
  }

  worldById(id) {
    return this.worlds.find((w) => w.id === id) || null;
  }

  target() {
    return this.targetId ? this.worldById(this.targetId) : null;
  }

  distanceTo(world) {
    return Math.hypot(world.x - this.ship.x, world.y - this.ship.y);
  }

  nearestWorld() {
    let best = null;
    let bestD = Infinity;
    for (const w of this.worlds) {
      const d = this.distanceTo(w);
      if (d < bestD) { bestD = d; best = w; }
    }
    return { world: best, distance: bestD };
  }

  fuelQuote(world) {
    // a rough house rule the player can plan by: distance over 260, min 3
    return Math.max(3, Math.round(this.distanceTo(world) / 260));
  }

  start() {
    if (this.phase === 'title') this.phase = 'flying';
  }

  restart(seed) {
    const fresh = new Expedition(seed);
    Object.assign(this, fresh);
    this.phase = 'flying';
  }

  // ax, ay are the held thrust direction (-1..1 each), from input.js
  update(dt, ax, ay) {
    this.clock += dt;
    if (this.banner && this.clock > this.banner.until) this.banner = null;
    if (this.scanPulse > 0) this.scanPulse = Math.max(0, this.scanPulse - dt);
    if (this.phase !== 'flying') return;

    this.solTime += dt;
    const s = this.ship;
    const thrust = (ax !== 0 || ay !== 0) && this.fuel > 0;
    this.thrusting = thrust;
    if (thrust) {
      const len = Math.hypot(ax, ay);
      const ux = ax / len;
      const uy = ay / len;
      s.vx += ux * 300 * dt;
      s.vy += uy * 300 * dt;
      this.fuel = Math.max(0, this.fuel - THRUST_BURN * dt);
      s.angle = Math.atan2(uy, ux);
      if (this.clock - this.thrustSoundAt > 0.18) {
        this.thrustSoundAt = this.clock;
        soundThrust();
      }
    }
    // drift: space keeps most of your velocity, drag takes a little
    s.vx *= Math.pow(0.55, dt);
    s.vy *= Math.pow(0.55, dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.x = Math.max(30, Math.min(WORLD_W - 30, s.x));
    s.y = Math.max(30, Math.min(WORLD_H - 30, s.y));
    s.trail.unshift({ x: s.x, y: s.y });
    if (s.trail.length > 26) s.trail.pop();

    if (this.fuel <= 0 && Math.hypot(s.vx, s.vy) < 4) this.endRun('stranded');
    if (this.sol > SOL_LIMIT || this.solTime >= SOL_LIMIT * SOL_SECONDS) this.endRun('timeout');
  }

  tryScan() {
    if (this.phase !== 'flying') return;
    const { world, distance } = this.nearestWorld();
    if (!world || distance > SCAN_RANGE) {
      this.note('Scanner', 'No world in scan range. Close to within 300 of one.');
      soundDeny();
      return;
    }
    if (world.scanned) {
      this.note('Scanner', `${world.name} is already scanned. Fly closer and survey it.`);
      return;
    }
    if (this.fuel < SCAN_COST) {
      this.note('Scanner', `Scan needs ${SCAN_COST} fuel. The depot sells it.`);
      soundDeny();
      return;
    }
    this.fuel -= SCAN_COST;
    world.scanned = true;
    this.scanPulse = 1.1;
    this.targetId = world.id;
    soundScan();
    if (world.depot) {
      this.note('Scanner', 'TESSELL DEPOT scanned. Dock within 170 to buy fuel at 2 credits a unit.');
    } else {
      this.note('Scanner', `${world.name} scanned: ${world.discovery.title} lies here. Survey it up close.`);
    }
  }

  trySurvey() {
    if (this.phase !== 'flying') return;
    const { world, distance } = this.nearestWorld();
    if (!world || world.depot || distance > SURVEY_RANGE) {
      this.note('Survey', 'No unscouted world in survey range. Close to within 150 of one.');
      soundDeny();
      return;
    }
    if (world.surveyed) {
      this.note('Survey', `${world.name} is already in the catalogue.`);
      return;
    }
    if (!world.scanned) {
      this.note('Survey', 'Scan first (E). A blind survey wastes the one landing.');
      soundDeny();
      return;
    }
    if (this.fuel < SURVEY_COST) {
      this.note('Survey', `Survey needs ${SURVEY_COST} fuel. The depot sells it.`);
      soundDeny();
      return;
    }
    this.fuel -= SURVEY_COST;
    world.surveyed = true;
    const d = world.discovery;
    this.fuel = Math.min(140, this.fuel + d.fuel);
    this.credits += d.credits;
    if (d.cargo) this.cargo.push(d.cargo);
    this.note('DISCOVERY', `${world.name}: ${d.title}. ${d.text}`);
    this.banner = { title: `DISCOVERY — ${d.title}`, text: d.text, until: this.clock + 4.5 };
    soundDiscovery();
    if (this.surveyedCount >= this.surveyableCount) this.endRun('complete');
  }

  tryRefuel() {
    if (this.phase !== 'flying') return;
    const depot = this.worldById('tessell');
    if (this.distanceTo(depot) > REFUEL_RANGE) {
      this.note('Depot', 'Too far from TESSELL DEPOT to take on fuel.');
      soundDeny();
      return;
    }
    const want = Math.min(140 - Math.floor(this.fuel), Math.floor(this.credits / REFUEL_PRICE));
    if (want <= 0) {
      this.note('Depot', this.credits < REFUEL_PRICE ? 'No credits left to buy fuel with.' : 'Tanks already full.');
      soundDeny();
      return;
    }
    this.fuel += want;
    this.credits -= want * REFUEL_PRICE;
    this.note('Depot', `Took on ${want} fuel for ${want * REFUEL_PRICE} credits. Tanks at ${Math.floor(this.fuel)}.`);
    soundRefuel();
  }

  score() {
    const discoveryValue = this.worlds
      .filter((w) => w.surveyed)
      .reduce((sum, w) => sum + w.discovery.credits + w.discovery.fuel, 0);
    return Math.round(
      this.surveyedCount * 120 + discoveryValue * 4 + this.credits + this.fuel + this.cargo.length * 25,
    );
  }

  endRun(reason) {
    if (this.phase !== 'flying') return;
    this.phase = reason; // 'complete' | 'stranded' | 'timeout'
    const words = {
      complete: 'Every world in the Reach is catalogued. The chart is yours.',
      stranded: 'Out of fuel and drifting. The Reach keeps this chart.',
      timeout: 'Sol 12 closes the window. The Reach keeps the rest.',
    };
    this.note('Mission control', words[reason]);
  }
}
