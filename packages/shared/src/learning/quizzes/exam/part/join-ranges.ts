import type { AyahRange } from './exam-part.schemas';

const touches = (range: AyahRange, next: AyahRange): boolean =>
  range.surah === next.surah && next.from <= range.to + 1;

const inOrder = (a: AyahRange, b: AyahRange): number => a.surah - b.surah || a.from - b.from;

/** In mushaf order, each ayah once: a part chosen twice is not drawn from twice as often. */
export const joinRanges = (ranges: readonly AyahRange[]): AyahRange[] =>
  [...ranges].sort(inOrder).reduce<AyahRange[]>((joined, next) => {
    const last = joined.at(-1);
    return last !== undefined && touches(last, next)
      ? [...joined.slice(0, -1), { ...last, to: Math.max(last.to, next.to) }]
      : [...joined, next];
  }, []);
