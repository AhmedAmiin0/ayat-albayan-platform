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

/**
 * Git calls a small file that moved and got other import paths deleted and added: joins the two if
 * they have one name and `isSame` finds the same code in them.
 */
export function pairMoves(
  entries: readonly Entry[],
  isSame: (old: string, file: string) => boolean,
): Entry[] {
  const gone = entries.flatMap(({ old, file }) => (file === null && old !== null ? [old] : []));
  const isMove = (old: string, file: string): boolean =>
    posix.basename(old) === posix.basename(file) && isSame(old, file);
  const joined = entries.flatMap(({ old, file }) => {
    if (file === null) return [];
    const at = old === null ? gone.findIndex((path) => isMove(path, file)) : -1;
    return [{ old: at < 0 ? old : (gone.splice(at, 1)[0] ?? null), file }];
  });
  return [...joined, ...gone.map((old) => ({ old, file: null }))];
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

/** Reads `git diff -U0` of many files: the hunks of each, under its new name. */
export function parsePatch(text: string): Map<string, Hunk[]> {
  const parts = text.split(/^diff --git /m).map((part) => ({
    file: /^\+\+\+ b\/(.+)$/m.exec(part)?.[1],
    hunks: parseHunks(part),
  }));
  return new Map(parts.flatMap(({ file, hunks }) => (file === undefined ? [] : [[file, hunks]])));
}
