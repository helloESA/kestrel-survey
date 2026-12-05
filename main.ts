// KESTREL SURVEY — main.ts, the hand-in.
// The game is this repository's game/ folder: plain static files a desktop
// browser loads offline. This program copies game/ and screenshots/ to the
// output directory and writes dossier.json there with the vendored make.fun
// library, exactly as the kit's starter does. In the grader the output is
// /output; anywhere else MAKEFUN_OUTPUT_DIR names it:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this bounty, from the kit: dossier text is
// capped at 160 KiB, screenshots at 4 files of 256 KiB, game/ at 993
// entries, 48 MiB in all, and no path under game/ over 1,000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
// The hand-in is pure copying plus the dossier: no timestamps, no randomness,
// so the grader's two runs write byte-identical output.
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from the entrant, so this local run is
  // where a refusal has to be read: name it plainly and fail the run.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
