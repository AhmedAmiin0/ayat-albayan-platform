import { ayahCount, PAGE_COUNT, SURAH_COUNT } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import type { Ayah } from '../../text/index.ts';
import { blocksOf, toPages } from '../index.ts';

const all: Ayah[] = Array.from({ length: SURAH_COUNT }, (_, i) => i + 1).flatMap((s) =>
  Array.from({ length: ayahCount(s) }, (_, j) => ({ s, a: j + 1, w: [`w${s}:${j + 1}`] })),
);

describe('blocksOf', () => {
  it('opens a surah with its title, then the basmala heading, then the ayah', () => {
    expect(blocksOf({ s: 2, a: 1, basmala: 'b', w: ['الٓمٓ'] })).toEqual([
      { t: 'surah', s: 2 },
      { t: 'basmala', text: 'b' },
      { t: 'ayah', s: 2, a: 1, w: ['الٓمٓ'] },
    ]);
  });

  it('gives surahs 1 and 9 a title and no heading, and later ayahs neither', () => {
    expect(blocksOf({ s: 9, a: 1, w: ['x'] })[0]).toEqual({ t: 'surah', s: 9 });
    expect(blocksOf({ s: 9, a: 1, w: ['x'] })).toHaveLength(2);
    expect(blocksOf({ s: 9, a: 2, w: ['x'] })).toEqual([{ t: 'ayah', s: 9, a: 2, w: ['x'] }]);
  });
});

describe('toPages', () => {
  const pages = toPages(all, 'credit');

  it('puts every ayah on its mushaf page with the credit', () => {
    expect(pages).toHaveLength(PAGE_COUNT);
    expect(pages[0]?.b.map((b) => b.t)).toEqual([
      'surah',
      ...Array.from({ length: 7 }, () => 'ayah'),
    ]);
    expect(pages[1]?.b[0]).toEqual({ t: 'surah', s: 2 });
    expect(pages.at(-1)).toMatchObject({ v: 1, p: PAGE_COUNT, c: 'credit' });
  });

  it('fails when a page would be empty', () => {
    expect(() =>
      toPages(
        all.filter((a) => a.s < 112),
        'credit',
      ),
    ).toThrow();
  });
});
