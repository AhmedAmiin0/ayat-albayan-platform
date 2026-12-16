import { ayahCount, SURAH_COUNT } from '@ab/shared';
import type { Verse } from './text.types.ts';

export const VERSE_COUNT = 6236;

const REFS = Array.from({ length: SURAH_COUNT }, (_, i) => i + 1).flatMap((s) =>
  Array.from({ length: ayahCount(s) }, (_, j) => ({ s, a: j + 1 })),
);

const tokensOf = (line: string): string[] => line.split(' ').filter((t) => t !== '');

/** Source lines in mushaf order → verses numbered by the shared ayah counts. */
export function toVerses(lines: readonly string[]): Verse[] {
  if (lines.length !== VERSE_COUNT || REFS.length !== VERSE_COUNT) {
    throw new Error(`expected ${VERSE_COUNT} ayah lines, got ${lines.length}`);
  }
  return REFS.map((ref, i) => {
    const tokens = tokensOf(lines[i] ?? '');
    if (tokens.length === 0) throw new Error(`${ref.s}:${ref.a} is empty`);
    return { ...ref, tokens };
  });
}
