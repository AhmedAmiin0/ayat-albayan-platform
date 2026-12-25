import { posix } from 'node:path';
import type { Entry, Hunk } from '../strength.types.ts';

const NAMES: Readonly<Record<string, (old: string, file: string) => Entry>> = {
  A: (_, file) => ({ old: null, file }),
  D: (old) => ({ old, file: null }),
};

/** Reads `git diff --name-status -M`. */
export function parseEntries(text: string): Entry[] {
  return text
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => {
      const [status = '', old = '', file = old] = line.split('\t');
      return NAMES[status]?.(old, file) ?? { old, file };
    });
}

/** Git calls a small file that moved and got other import paths deleted and added: join the two. */
export function pairMoves(entries: readonly Entry[]): Entry[] {
  const gone = entries.filter(({ file }) => file === null).map(({ old }) => old);
  const joined = entries
    .filter(({ file }) => file !== null)
    .map((entry) => {
      const at = gone.findIndex((old) => isSameName(old, entry));
      return at < 0 ? entry : { ...entry, old: gone.splice(at, 1)[0] ?? null };
    });
  return [...joined, ...gone.map((old) => ({ old, file: null }))];
}

function isSameName(old: string | null, { old: known, file }: Entry): boolean {
  if (known !== null || old === null || file === null) return false;
  return posix.basename(old) === posix.basename(file);
}

const HUNK = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm;
const range = (from: string, count = '1'): number[] =>
  Array.from({ length: Number(count) }, (_, i) => Number(from) + i);

/** Reads `git diff -U0` of one file: the old lines taken out, the new ones put in, and where. */
export function parseHunks(text: string): Hunk[] {
  return [...text.matchAll(HUNK)].map(([, old = '', oldCount, at = '', count]) => ({
    removed: range(old, oldCount),
    added: range(at, count),
    at: Number(at),
  }));
}
