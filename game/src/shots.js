// KESTREL SURVEY — shots.js
// One job: stage the screenshot scenes. Each scene puts a real expedition
// into a truthful mid-run state — the same world, ship and log the player
// would see — so a screenshot is a render of play, never a composition.

function placeShip(exp, x, y, angle) {
  exp.ship.x = x;
  exp.ship.y = y;
  exp.ship.vx = 0;
  exp.ship.vy = 0;
  exp.ship.angle = angle;
  exp.ship.trail = [];
  for (let i = 1; i < 22; i++) {
    exp.ship.trail.push({ x: x - Math.cos(angle) * i * 7, y: y - Math.sin(angle) * i * 7 });
  }
}

function surveyed(exp, id) {
  const w = exp.worldById(id);
  w.scanned = true;
  w.surveyed = true;
  exp.cargo.push(w.discovery.cargo);
  return w;
}

export function stageScene(exp, name) {
  exp.phase = 'flying';
  if (name === 'cover') {
    // mid-chart: Ostara ahead, the depot above, Ruun below — a route to plan
    placeShip(exp, 700, 430, Math.atan2(250 - 430, 360 - 700));
    exp.targetId = 'ostara';
    exp.fuel = 96;
    exp.solTime = 8;
    exp.note('Chart', 'Target set: OSTARA VEIL, 385 off, ≈3 fuel to fly.');
  } else if (name === 'scan') {
    const ostara = surveyed(exp, 'ostara');
    exp.credits += ostara.discovery.credits;
    exp.fuel = 82;
    exp.solTime = 56;
    placeShip(exp, 1290, 430, Math.atan2(330 - 430, 1480 - 1290));
    const yara = exp.worldById('yara');
    yara.scanned = true;
    exp.targetId = 'yara';
    exp.scanPulse = 1.0;
    exp.note('DISCOVERY', `OSTARA VEIL: ${ostara.discovery.title}. ${ostara.discovery.text}`);
    exp.note('Scanner', 'YARA MINOR scanned: Singing Reef lies here. Survey it up close.');
  } else if (name === 'discovery') {
    const ostara = surveyed(exp, 'ostara');
    const yara = surveyed(exp, 'yara');
    const ruun = surveyed(exp, 'ruun');
    exp.credits = 40 + yara.discovery.credits + ruun.discovery.credits;
    exp.fuel = 64;
    exp.solTime = 108;
    placeShip(exp, 940, 690, Math.atan2(760 - 690, 1050 - 940));
    exp.targetId = 'cobaltine';
    exp.note('DISCOVERY', `OSTARA VEIL: ${ostara.discovery.title}. ${ostara.discovery.text}`);
    exp.note('DISCOVERY', `YARA MINOR: ${yara.discovery.title}. ${yara.discovery.text}`);
    exp.note('DISCOVERY', `RUUN: ${ruun.discovery.title}. ${ruun.discovery.text}`);
    exp.banner = { title: `DISCOVERY — ${ruun.discovery.title}`, text: ruun.discovery.text, until: exp.clock + 999 };
  } else if (name === 'end') {
    exp.fuel = 38;
    exp.solTime = 232;
    for (const id of ['ostara', 'yara', 'cobaltine', 'ruun', 'selvane', 'odo']) {
      const w = surveyed(exp, id);
      exp.credits += w.discovery.credits;
      exp.note('DISCOVERY', `${w.name}: ${w.discovery.title}. ${w.discovery.text}`);
    }
    placeShip(exp, 1440, 940, -0.6);
    exp.phase = 'complete';
    exp.note('Mission control', 'Every world in the Reach is catalogued. The chart is yours.');
  }
}
