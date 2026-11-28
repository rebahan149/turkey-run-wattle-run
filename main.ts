// Wattle Run — The Great Thanksgiving Escape: the hand-in program for turkey-run-game-01
// (Node 22, standard library only).
//
// The game itself is this directory's game/ folder: plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library, no network request). This
// program hands it in. It copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json — the summary the judge reads — with the vendored make.fun
// library (vendor/makefun-game.ts, the kit's copy, unchanged).
//
// Before copying anything it runs a small pre-flight check of the things the gate scorer
// refuses (too many or too heavy screenshots, an oversized game/, a missing index.html), so
// a broken hand-in fails here, loudly, instead of being graded as a zero. The check reads
// only files inside this repository and writes nothing, so the program's output is the same
// bytes on every run.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

/** The entry this program hands in, for the log line and nothing else. */
const ENTRY = { competition: 'turkey-run-game-01', game: 'Wattle Run — The Great Thanksgiving Escape' };

/** The gate's caps, mirrored from the kit so the pre-flight check refuses what it would. */
const CAPS = {
  screenshotsMax: 4,
  screenshotMaxBytes: 262144,
  gameMaxFiles: 993,
  gameMaxBytes: 50331648,
  gamePathMaxBytes: 1000,
  dossierTextMaxBytes: 163840,
};

function* walk(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}

function preflight(root: string): string[] {
  const problems: string[] = [];
  const gameDir = join(root, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  let gameFiles = 0;
  let gameBytes = 0;
  for (const file of walk(gameDir)) {
    gameFiles += 1;
    gameBytes += statSync(file).size;
    const relative = file.slice(gameDir.length + 1);
    if (Buffer.byteLength(relative, 'utf8') > CAPS.gamePathMaxBytes) {
      problems.push(`game/${relative} has a path over ${CAPS.gamePathMaxBytes} bytes`);
    }
  }
  if (gameFiles > CAPS.gameMaxFiles) problems.push(`game/ holds ${gameFiles} files, over the ${CAPS.gameMaxFiles} cap`);
  if (gameBytes > CAPS.gameMaxBytes) problems.push(`game/ is ${gameBytes} bytes, over the ${CAPS.gameMaxBytes} cap`);
  const shotsDir = join(root, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')) : [];
  if (shots.length < 3 || shots.length > CAPS.screenshotsMax) {
    problems.push(`screenshots/ holds ${shots.length} images; the gate wants 3 or 4`);
  }
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > CAPS.screenshotMaxBytes) problems.push(`screenshots/${name} is ${size} bytes, over the ${CAPS.screenshotMaxBytes} cap`);
  }
  return problems;
}

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const problems = preflight(here);
if (problems.length > 0) {
  for (const problem of problems) console.error(`hand-in refused: ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: CAPS.dossierTextMaxBytes,
    screenshots: { max: CAPS.screenshotsMax, max_bytes: CAPS.screenshotMaxBytes },
    game_max_files: CAPS.gameMaxFiles,
    game_max_bytes: CAPS.gameMaxBytes,
    game_path_max_bytes: CAPS.gamePathMaxBytes,
  }),
);

console.log(`handed in ${ENTRY.game} for ${ENTRY.competition}`);
