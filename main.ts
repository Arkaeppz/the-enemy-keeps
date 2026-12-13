// main.ts — Make.fun entrypoint for EVERY CARD YOU PLAY, THE ENEMY KEEPS.
//
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json there via the vendored buildDossier. Node 22, stdlib only;
// run directly with `node main.ts` (native type stripping).

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');
const indexHtml = join(gameDir, 'index.html');

const MAX_SCREENSHOT_BYTES = 262144;
const MIN_SCREENSHOTS = 3;
const MAX_SCREENSHOTS = 4;

const JPEG_MAGIC = [0xff, 0xd8, 0xff];
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function hasMagic(bytes: Buffer, magic: number[]): boolean {
  if (bytes.length < magic.length) return false;
  return magic.every((byte, i) => bytes[i] === byte);
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(join(dir, entry.name));
    else if (entry.isFile()) total += 1;
  }
  return total;
}

// --- Validation: fail loudly before copying anything half-valid. ---

if (!existsSync(indexHtml) || !statSync(indexHtml).isFile()) {
  throw new Error(`main.ts: game/index.html is missing (expected at ${indexHtml})`);
}

if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
  throw new Error(`main.ts: screenshots/ directory is missing (expected at ${shotsDir})`);
}

const screenshotNames = readdirSync(shotsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name)
  .sort();

if (screenshotNames.length < MIN_SCREENSHOTS || screenshotNames.length > MAX_SCREENSHOTS) {
  throw new Error(
    `main.ts: screenshots/ must hold ${MIN_SCREENSHOTS}-${MAX_SCREENSHOTS} images, found ${screenshotNames.length}` +
      (screenshotNames.length > 0 ? ` (${screenshotNames.join(', ')})` : ''),
  );
}

for (const name of screenshotNames) {
  const path = join(shotsDir, name);
  const { size } = statSync(path);
  if (size > MAX_SCREENSHOT_BYTES) {
    throw new Error(`main.ts: screenshots/${name} is ${size} bytes, over the ${MAX_SCREENSHOT_BYTES}-byte limit`);
  }
  const head = readFileSync(path).subarray(0, PNG_MAGIC.length);
  if (!hasMagic(head, JPEG_MAGIC) && !hasMagic(head, PNG_MAGIC)) {
    throw new Error(`main.ts: screenshots/${name} is not a JPEG or PNG (bad magic bytes)`);
  }
}

// --- Copy the entry into the output directory. ---

mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });

// --- Dossier: canonical JSON bytes from the vendored builder. ---

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: MAX_SCREENSHOTS, max_bytes: MAX_SCREENSHOT_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

const gameFileCount = countFiles(gameDir);
console.log(
  `main.ts: copied ${gameFileCount} game file(s) and ${screenshotNames.length} screenshot(s) ` +
    `to ${outputDir}; wrote dossier.json (${dossier.length} bytes)`,
);
