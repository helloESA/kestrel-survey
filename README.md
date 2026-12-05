# KESTREL SURVEY

[![Bounty badge](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
![Rank badge](https://make.fun/badge/best-space-exploration-game-20261204-1200/helloESA/kestrel-survey/rank.svg)
![Reward badge](https://make.fun/badge/best-space-exploration-game-20261204-1200/helloESA/kestrel-survey/reward.svg)

KESTREL SURVEY is a space exploration game, entered in
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
on make.fun. You fly the survey ship **Kestrel** across the star chart of
the Veyra Reach: six worlds wait to be catalogued before Sol 12, and fuel,
credits and distance argue about the order you visit them in. Scan a world
to learn what lies there, survey it up close to log its discovery — a
subglacial sea that refines into fuel, a singing reef worth credits, a
keeper's cache hidden in a ringed giant — and buy fuel at Tessell Depot
when the tanks run low. Every finding goes into the discovery log, and
every discovery changes what the next move should be.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is plain
static files under `game/` — no build step and no network request.

## Controls

- **W A S D / arrows** — thrust (the ship drifts; space keeps your velocity)
- **Click a world** — set it as the target; the chart draws your route
- **E** — scan the nearest world within 300 (costs 4 fuel)
- **F** — survey a scanned world within 150 (costs 6 fuel, logs its discovery)
- **R** — refuel at Tessell Depot (2 credits a unit)
- **P / Esc** — pause · **Enter** — start, fly again after the summary

## How it is put together

- `game/src/config.js` — the chart: the worlds of the Veyra Reach, their
  discoveries, the costs, the palette
- `game/src/world.js` — the expedition: ship physics with drift, fuel,
  scanning, surveying, refuelling, the sol clock and the discovery log
- `game/src/render.js` — the star map, the worlds, the Kestrel, and the
  panel with the resource figures, the target and the log
- `game/src/input.js` — keys and clicks turned into the expedition's verbs
- `game/src/audio.js` — small oscillator sounds: a scan chirp, a discovery
  chord, the drive's hum; no audio files
- `game/src/shots.js` — the staged scenes the screenshots were taken from
- `game/src/main.js` — the fixed-step loop
- `main.ts` — the hand-in: copies `game/` and `screenshots/` to the output
  and writes `dossier.json` with the vendored make.fun library

## License

MIT — see `LICENSE`.
