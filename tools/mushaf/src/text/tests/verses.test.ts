import { ayahCount } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { toVerses, VERSE_COUNT } from '../index.ts';

const lines = (n: number): string[] => Array.from({ length: n }, (_, i) => `w${i} x${i}`);

describe('toVerses', () => {
  it('numbers the lines by the shared ayah counts', () => {
    const verses = toVerses(lines(VERSE_COUNT));
    expect(verses[0]).toEqual({ s: 1, a: 1, tokens: ['w0', 'x0'] });
    expect(verses[7]).toMatchObject({ s: 2, a: 1 });
    expect(verses.at(-1)).toMatchObject({ s: 114, a: ayahCount(114) });
  });

  it('refuses a file with a missing or extra line', () => {
    expect(() => toVerses(lines(VERSE_COUNT - 1))).toThrow(/6236/);
    expect(() => toVerses(lines(VERSE_COUNT + 1))).toThrow(/6236/);
  });

  it('refuses an empty ayah line', () => {
    const blank = lines(VERSE_COUNT).map((l, i) => (i === 10 ? ' ' : l));
    expect(() => toVerses(blank)).toThrow(/2:4/);
  });
});
