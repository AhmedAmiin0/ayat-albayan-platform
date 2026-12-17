import type { MushafPage } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { ayahWords, pageSections } from '../page-sections';

const PAGE_ONE: MushafPage = {
  v: 1,
  p: 1,
  b: [
    { t: 'surah', s: 1 },
    { t: 'ayah', s: 1, a: 1, w: ['بِسْمِ', 'ٱللَّهِ', 'ٱلرَّحْمَٰنِ', 'ٱلرَّحِيمِ'] },
  ],
};

const PAGE_TWO: MushafPage = {
  v: 1,
  p: 2,
  b: [
    { t: 'surah', s: 2 },
    { t: 'basmala', text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ' },
    { t: 'ayah', s: 2, a: 1, w: ['الٓمٓ'] },
    { t: 'ayah', s: 2, a: 2, w: ['ذَٰلِكَ', 'ٱلْكِتَٰبُ'] },
  ],
};

describe('pageSections', () => {
  it('opens a section at each surah heading, with its basmala line', () => {
    const [first, ...rest] = pageSections(PAGE_TWO);
    expect(rest).toEqual([]);
    expect(first).toMatchObject({ key: '2:1', surah: 2, basmala: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ' });
    expect(first?.ayat.map((a) => a.a)).toEqual([1, 2]);
  });

  it('a surah whose first verse is its basmala has no separate line', () => {
    expect(pageSections(PAGE_ONE)).toMatchObject([{ surah: 1, basmala: null }]);
  });

  it('a page that starts inside a surah starts with an untitled run', () => {
    const page = {
      v: 1 as const,
      p: 50,
      b: [
        { t: 'ayah' as const, s: 2, a: 286, w: ['رَبَّنَا'] },
        { t: 'surah' as const, s: 3 },
        { t: 'basmala' as const, text: 'بِسْمِ' },
        { t: 'ayah' as const, s: 3, a: 1, w: ['الٓمٓ'] },
      ],
    };
    expect(pageSections(page).map((x) => [x.key, x.surah, x.ayat.length])).toEqual([
      ['2:286', null, 1],
      ['3:1', 3, 1],
    ]);
  });
});

describe('ayahWords', () => {
  it('keys each word of a verse by surah, ayah and its 1-based place', () => {
    const ayah = { t: 'ayah' as const, s: 2, a: 2, w: ['ذَٰلِكَ', 'ٱلْكِتَٰبُ'] };
    expect(ayahWords(ayah)).toEqual([
      { key: '2:2:1', text: 'ذَٰلِكَ' },
      { key: '2:2:2', text: 'ٱلْكِتَٰبُ' },
    ]);
  });
});
