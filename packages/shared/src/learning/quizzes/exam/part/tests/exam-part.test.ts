import { describe, expect, it } from 'vitest';
import { ayahRange, joinRanges, placesOf, wordsIn } from '..';
import { juzRanges } from '../../../../../reports';

const range = (surah: number, from: number, to: number) => ({ surah, from, to });

describe('ayahRange', () => {
  it('stays inside its surah, forwards', () => {
    expect(ayahRange.safeParse(range(1, 1, 7)).success).toBe(true);
    expect(ayahRange.safeParse(range(1, 3, 3)).success).toBe(true);
    expect(ayahRange.safeParse(range(1, 1, 8)).success).toBe(false);
    expect(ayahRange.safeParse(range(1, 5, 4)).success).toBe(false);
    expect(ayahRange.safeParse(range(115, 1, 1)).success).toBe(false);
  });
});

describe('joinRanges', () => {
  it('puts ranges in mushaf order and joins what overlaps or touches', () => {
    const given = [
      range(3, 1, 9),
      range(2, 20, 30),
      range(2, 1, 10),
      range(2, 11, 12),
      range(2, 5, 11),
    ];
    expect(joinRanges(given)).toEqual([range(2, 1, 12), range(2, 20, 30), range(3, 1, 9)]);
  });

  it('keeps the longer end when one range holds another', () => {
    expect(joinRanges([range(2, 1, 50), range(2, 5, 9)])).toEqual([range(2, 1, 50)]);
  });

  it('never joins two surahs', () => {
    expect(joinRanges([range(113, 1, 5), range(114, 1, 6)])).toHaveLength(2);
  });

  it('leaves what it was given as it is', () => {
    const given = [range(3, 1, 9), range(2, 1, 2)];
    joinRanges(given);
    expect(given).toEqual([range(3, 1, 9), range(2, 1, 2)]);
  });
});

describe('placesOf', () => {
  it('cuts a part into places of about half a page, without a hole or an overlap', () => {
    for (const juz of [1, 15, 29, 30]) {
      const ranges = juzRanges(juz);
      const places = placesOf(ranges);
      expect(joinRanges(places)).toEqual(ranges);
      expect(places.reduce((sum, place) => sum + wordsIn(place), 0)).toBe(
        ranges.reduce((sum, one) => sum + wordsIn(one), 0),
      );
    }
  });

  it('makes no place of a few words out of a long surah: the rest joins the last place', () => {
    const places = placesOf([range(2, 1, 286)]);
    expect(places.length).toBeGreaterThan(70);
    expect(Math.min(...places.map(wordsIn))).toBeGreaterThanOrEqual(32);
  });

  it('keeps a short surah as one place', () => {
    expect(placesOf([range(112, 1, 4), range(114, 1, 6)])).toEqual([
      range(112, 1, 4),
      range(114, 1, 6),
    ]);
  });

  it('keeps a long ayah whole', () => {
    expect(placesOf([range(2, 282, 282)])).toEqual([range(2, 282, 282)]);
  });
});
