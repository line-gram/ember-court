// Ember Court hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with the kit library, exactly as the grader rebuilds it.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const here = import.meta.dirname;
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(name: string): number {
  const from = join(here, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) throw new Error('missing ' + name + '/ beside main.ts');
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
  return readdirSync(to).length;
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  const gameEntries = copyTree('game');
  const shotEntries = copyTree('screenshots');
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(
    'ember-court: game entries=' + gameEntries +
    ' screenshots=' + shotEntries +
    ' dossier bytes=' + dossier.length
  );
}

main();
