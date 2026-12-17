import { describe, expect, it } from 'vitest';
import type { MushafPage } from '@ab/shared/mushaf';
import { juzOfPage, surahOnPage, wordTextOf } from '../page-numbers';

describe('the surah and juz of a page', () => {
  it('names the surah that starts on a page, else the one running on', () => {
    expect(surahOnPage(1)).toBe(1);
    expect(surahOnPage(2)).toBe(2);
    expect(surahOnPage(3)).toBe(2);
    expect(surahOnPage(604)).toBe(112);
  });

  it('gives the juz a page belongs to', () => {
    expect(juzOfPage(1)).toBe(1);
    expect(juzOfPage(22)).toBe(2);
    expect(juzOfPage(604)).toBe(30);
  });
});

describe('wordTextOf', () => {
  const page: MushafPage = {
    v: 1,
    p: 1,
    b: [
      { t: 'surah', s: 1 },
      { t: 'ayah', s: 1, a: 2, w: ['الحمد', 'لله'] },
    ],
  };

  it('finds a word of the page by its key', () => {
    expect(wordTextOf(page, '1:2:2')).toBe('لله');
  });

  it('is null for a word of another page or without a page', () => {
    expect(wordTextOf(page, '1:3:1')).toBeNull();
    expect(wordTextOf(page, '1:2:9')).toBeNull();
    expect(wordTextOf(undefined, '1:2:1')).toBeNull();
  });
});
