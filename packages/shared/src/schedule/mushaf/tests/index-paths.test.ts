import { describe, expect, it } from 'vitest';
import {
  firstPageOfSurah,
  lastPageOfSurah,
  MUSHAF_FONT_PATH,
  MUSHAF_FONT_TTF_PATH,
  MUSHAF_SET,
  mushafPagePath,
  pagesAround,
} from '..';

describe('mushaf page index', () => {
  it('puts every file under the set hash', () => {
    expect(mushafPagePath(7)).toBe(`/mushaf/${MUSHAF_SET}/7.json`);
    expect(MUSHAF_FONT_PATH).toBe(`/mushaf/${MUSHAF_SET}/amiri-quran.woff2`);
    expect(MUSHAF_FONT_TTF_PATH).toBe(`/mushaf/${MUSHAF_SET}/amiri-quran.ttf`);
  });

  it('finds where surahs start and end', () => {
    expect(firstPageOfSurah(1)).toBe(1);
    expect(firstPageOfSurah(2)).toBe(2);
    expect(lastPageOfSurah(2)).toBe(49);
    expect(firstPageOfSurah(67)).toBe(562);
    expect(lastPageOfSurah(114)).toBe(604);
  });

  it('keeps the page, then next and previous, inside the book', () => {
    expect(pagesAround(10)).toEqual([10, 11, 9]);
    expect(pagesAround(1)).toEqual([1, 2]);
    expect(pagesAround(604)).toEqual([604, 603]);
  });
});
