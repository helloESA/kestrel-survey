// KESTREL SURVEY — config.js
// The chart of the Veyra Reach: the worlds worth reaching, what a survey
// costs, and the colours every other file paints with. One job: the data.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const MAP_W = 884; // the star map takes the left of the screen
export const WORLD_W = 1760;
export const WORLD_H = 1200;

export const START_FUEL = 100;
export const START_CREDITS = 40;
export const SOL_SECONDS = 25; // one sol of expedition time
export const SOL_LIMIT = 12;
export const THRUST_BURN = 2.4; // fuel per second while the drive burns
export const SCAN_COST = 4;
export const SCAN_RANGE = 300;
export const SURVEY_COST = 6;
export const SURVEY_RANGE = 150;
export const REFUEL_RANGE = 170;
export const REFUEL_PRICE = 2; // credits per unit of fuel at the depot

// Each world: where it sits on the chart, how it looks, what the long-range
// scope says before a scan, and the discovery a close survey can make.
// A discovery may hand back fuel, credits or cargo — it changes the next move.
export const WORLDS = [
  {
    id: 'ostara', name: 'OSTARA VEIL', kind: 'ice world', x: 360, y: 250, r: 44,
    colours: ['#dff6ff', '#7fc7e8', '#2c6d99'], ring: false,
    scope: 'Pale marble, storm bands at the poles. Water ice almost certain.',
    discovery: { title: 'Subglacial Sea', fuel: 14, credits: 0, cargo: 'veil kelp sample',
      text: 'Warm sea under the ice. Scooped meltwater refines into +14 fuel.' },
  },
  {
    id: 'tessell', name: 'TESSELL DEPOT', kind: 'fuel depot', x: 880, y: 180, r: 30,
    colours: ['#ffe9b0', '#e8a94f', '#8a5a1d'], ring: false, depot: true,
    scope: 'An old co-op fuel depot. Still broadcasting, still selling.',
    discovery: null,
  },
  {
    id: 'yara', name: 'YARA MINOR', kind: 'ocean world', x: 1480, y: 330, r: 50,
    colours: ['#b8ffe3', '#3fd68f', '#14684a'], ring: false,
    scope: 'One endless shallow sea, reefs showing as green lace.',
    discovery: { title: 'Singing Reef', fuel: 0, credits: 22, cargo: 'reef chorus shell',
      text: 'The reef hums in chord clusters. Recordings sell for 22 credits.' },
  },
  {
    id: 'cobaltine', name: 'COBALTINE', kind: 'crystal desert', x: 430, y: 860, r: 46,
    colours: ['#e3dcff', '#8f7fe8', '#463a8a'], ring: false,
    scope: 'Violet dunes, crystal spires tall as towers on the terminator.',
    discovery: { title: 'Resonant Spire Field', fuel: 0, credits: 30, cargo: 'cobaltine shard',
      text: 'Spires ring when the wind turns. A cut shard is worth 30 credits.' },
  },
  {
    id: 'ruun', name: 'RUUN', kind: 'ember world', x: 1050, y: 760, r: 42,
    colours: ['#ffd9b0', '#e8734f', '#7a2413'], ring: false,
    scope: 'Cracked basalt, lava lakes, an ash sky that never settles.',
    discovery: { title: 'Emberglass Bloom', fuel: 8, credits: 12, cargo: 'emberglass petal',
      text: 'Glass flowers grow at the lava edge. Their sap burns clean: +8 fuel.' },
  },
  {
    id: 'selvane', name: 'SELVANE', kind: 'jungle moon', x: 240, y: 1080, r: 38,
    colours: ['#e6ffb8', '#a4d63f', '#4a7a14'], ring: false,
    scope: 'A moon drowned in canopy. Something down there is lit at night.',
    discovery: { title: 'Lantern Canopy', fuel: 0, credits: 18, cargo: 'glowmoth chrysalis',
      text: 'Glowmoths weave light-nets in the canopy. Collectors pay 18 credits.' },
  },
  {
    id: 'odo', name: 'ODO’S LANTERN', kind: 'ringed giant', x: 1560, y: 1020, r: 58,
    colours: ['#ffe3f2', '#e87fc0', '#7a2c5f'], ring: true,
    scope: 'A ringed giant named for the keeper who first charted it.',
    discovery: { title: 'Keeper’s Cache', fuel: 20, credits: 26, cargo: 'lantern ring ice',
      text: 'A survey cache left in the rings: +20 fuel and charts worth 26 credits.' },
  },
];

export const PALETTE = {
  space: '#060913',
  nebulaA: '#16264d',
  nebulaB: '#3d1d4d',
  nebulaC: '#0d3a44',
  panel: '#0b1220',
  panelEdge: '#2b4a73',
  ink: '#dceeff',
  dim: '#7d9bbd',
  accent: '#ffd166',
  good: '#6fe3a5',
  warn: '#ff9d6f',
  fuel: '#ffb347',
  logBg: '#081020',
};
