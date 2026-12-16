import { describe, expect, it } from 'vitest';
import { PAGE_ONE, PAGE_TWO } from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-pages.fixture';
import { pageSections } from '@ab/web-kit/classroom/room/mushaf/stage/page-sections';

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
