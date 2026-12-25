import type { Change, Picked } from '../strength.types.ts';

/** Joins neighbouring line numbers: 3, 4, 5, 9 → 3-5 and 9-9. */
function ranges(lines: readonly number[]): [number, number][] {
  return lines.reduce<[number, number][]>((found, line) => {
    const last = found.at(-1);
    if (last?.[1] === line - 1) last[1] = line;
    else found.push([line, line]);
    return found;
  }, []);
}

/** Stryker's `--mutate` entries: a whole file, or only its changed lines (`file.ts:3-5`). */
export const mutateArgs = (changes: readonly Change[]): string[] =>
  changes.flatMap(({ file, whole, changed }) =>
    whole ? [file] : ranges(changed).map(([from, to]) => `${file}:${from}-${to}`),
  );

/** Takes up to `most` changed lines, the small changes first, so one big file stops no other. */
export function fit(
  changes: readonly Change[],
  linesOf: (file: string) => number,
  most: number,
): Picked {
  const sized = changes
    .map((change) => ({
      change,
      size: change.whole ? linesOf(change.file) : change.changed.length,
    }))
    .toSorted((a, b) => a.size - b.size);
  const upTo = (index: number): number =>
    sized.slice(0, index + 1).reduce((sum, { size }) => sum + size, 0);
  return {
    now: sized.filter((_, i) => upTo(i) <= most).map(({ change }) => change),
    later: sized.filter((_, i) => upTo(i) > most).map(({ change }) => change),
  };
}
