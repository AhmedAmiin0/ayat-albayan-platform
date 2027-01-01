import { codeLines, newBindings, withoutPaths } from './source-lines.ts';
import type { Compared, Hunk } from '../strength.types.ts';

const pick = (lines: readonly string[], numbers: readonly number[]): string =>
  numbers.map((line) => withoutPaths(lines[line - 1] ?? '')).join('\n');

/** The lines of code that changed: put in, next to lines taken out, or using a new import. */
export function changedLines({ before, now, hunks }: Compared): number[] {
  const [code, codeBefore] = [codeLines(now), codeLines(before)];
  const [linesBefore, lines] = [before.split('\n'), now.split('\n')];
  const isOtherPath = ({ removed, added }: Hunk): boolean =>
    pick(linesBefore, removed) === pick(lines, added);
  const touched = hunks
    .filter((hunk) => !isOtherPath(hunk))
    .flatMap(({ removed, added, at }) =>
      added.length === 0 && removed.some((line) => codeBefore.has(line)) ? [at, at + 1] : added,
    );
  const names = newBindings(before, now).map((name) => new RegExp(`\\b${name}\\b`));
  const using = lines.flatMap((line, i) => (names.some((name) => name.test(line)) ? [i + 1] : []));
  const changed = new Set([...touched, ...using]);
  return [...code].filter((line) => changed.has(line));
}

const CHECK = /\b(?:it|test|expect|assert)\b\s*[.(]/g;

/** Whether a test holds fewer cases or checks than before; a reworded one does not. */
export const isCut = ({ before, now }: Compared): boolean =>
  (now.match(CHECK) ?? []).length < (before.match(CHECK) ?? []).length;
