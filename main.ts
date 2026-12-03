// Echo Chain hand-in (Node 22, standard library only).
// Stages game/ and screenshots/ beside this file into the output folder,
// then asks the vendored make.fun library to write dossier.json from them.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate scorer's caps: dossier text, screenshot count and size, and the
// game/ tree limits the scorer enforces on the handed-in files.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageTree(name: string): void {
  const from = join(rootDir, name);
  if (!existsSync(from)) return;
  const entries = readdirSync(from).sort();
  mkdirSync(join(outDir, name), { recursive: true });
  for (const entry of entries) {
    cpSync(join(from, entry), join(outDir, name, entry), { recursive: true });
  }
}

mkdirSync(outDir, { recursive: true });
stageTree('game');
stageTree('screenshots');

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`echo-chain hand-in refused: ${err.message}`);
  process.exitCode = 1;
}
