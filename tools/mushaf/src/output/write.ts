import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { MushafBundle } from '../bundle/index.ts';
import { PUBLIC_DIRS, SET_MODULE, setModule } from './paths.ts';
import { WORD_COUNTS_MODULE, wordCountsModule } from './word-counts.ts';

/** Replaces whatever a public folder held (older sets included) with this set. */
function writeSetDir(dir: string, bundle: MushafBundle): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) rmSync(join(dir, entry), { recursive: true, force: true });
  const out = join(dir, bundle.set);
  mkdirSync(out);
  for (const [name, bytes] of bundle.files) writeFileSync(join(out, name), bytes);
}

export function writeBundle(bundle: MushafBundle, root: string): void {
  for (const dir of PUBLIC_DIRS) writeSetDir(join(root, dir), bundle);
  writeFileSync(join(root, SET_MODULE), setModule(bundle.set));
  writeFileSync(join(root, WORD_COUNTS_MODULE), wordCountsModule(bundle.pages));
}
