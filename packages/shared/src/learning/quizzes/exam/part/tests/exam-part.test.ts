import { describe, expect, it } from 'vitest';
import { ayahRange, examPart, examPlace, joinRanges, placesOf, wordsIn } from '..';
import { juzRanges } from '../../../../../reports';

const range = (surah: number, from: number, to: number) => ({ surah, from, to });

describe('ayahRange', () => {
  it('stays inside its surah, forwards', () => {
    expect(ayahRange.safeParse(range(1, 1, 7)).success).toBe(true);
    expect(ayahRange.safeParse(range(1, 3, 3)).success).toBe(true);
    expect(ayahRange.safeParse(range(1, 1, 8)).success).toBe(false);
    expect(ayahRange.safeParse(range(1, 5, 4)).success).toBe(false);
    expect(ayahRange.safeParse(range(115, 1, 1)).success).toBe(false);
    expect(ayahRange.safeParse(range(0, 1, 1)).success).toBe(false);
    expect(ayahRange.safeParse(range(114, 1, 6)).success).toBe(true);
    const [issue] = ayahRange.safeParse(range(1, 1, 8)).error?.issues ?? [];
    expect(issue?.message).toBe('ayahs_outside');
  });
});

describe('examPart', () => {
  const holds = (part: unknown): boolean => examPart.safeParse(part).success;

  it('names ayahs, at least one run of them', () => {
    expect(holds({ by: 'ayahs', ranges: [range(1, 1, 7), range(2, 1, 5)] })).toBe(true);
    expect(holds({ by: 'ayahs', ranges: [] })).toBe(false);
  });

  it('holds a part made of many pieces, as a child who learned here and there has', () => {
    const pieces = (count: number) => Array.from({ length: count }, () => range(2, 1, 5));
    expect([300, 301].map((n) => holds({ by: 'ayahs', ranges: pieces(n) }))).toEqual([true, false]);
  });

  it('or says in words what is heard, for any other subject', () => {
    expect(examPart.parse({ by: 'words', text: ' الدرس الأول ' })).toEqual({
      by: 'words',
      text: 'الدرس الأول',
    });
    expect(holds({ by: 'words', text: ' ' })).toBe(false);
    expect(holds({ by: 'words', text: 'ا'.repeat(200) })).toBe(true);
    expect(holds({ by: 'words', text: 'ا'.repeat(201) })).toBe(false);
    expect(holds({ by: 'words', text: '﴿الحمد لله﴾' })).toBe(false);
  });
});

describe('examPlace', () => {
  it('is one of five, with or without ayahs', () => {
    const place = { no: 1, range: range(1, 1, 7), state: 'heard' };
    expect(examPlace.parse(place)).toEqual(place);
    const holds = [0, 1, 5, 6].map((no) => examPlace.safeParse({ ...place, no }).success);
    expect(holds).toEqual([false, true, true, false]);
    expect(examPlace.safeParse({ ...place, range: null }).success).toBe(true);
    expect(examPlace.safeParse({ no: 1 }).success).toBe(false);
  });

  it('still waits, was heard or was skipped: an exam may go on another day', () => {
    const states = ['waiting', 'heard', 'skipped', 'lost', undefined];
    const holds = states.map((state) => examPlace.safeParse({ no: 1, range: null, state }).success);
    expect(holds).toEqual([true, true, true, false, false]);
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

  it('ends a place at 64 words, and lets a rest of 32 words stand by itself', () => {
    expect(placesOf([range(23, 1, 15)])).toEqual([range(23, 1, 12), range(23, 13, 15)]);
    expect([range(23, 1, 12), range(23, 13, 15)].map(wordsIn)).toEqual([64, 32]);
  });

  it('joins a rest of 31 words to the place before it, however many stand before', () => {
    expect(wordsIn(range(38, 9, 12))).toBe(31);
    expect(placesOf([range(38, 1, 12)])).toEqual([range(38, 1, 12)]);
    expect(placesOf([range(2, 1, 15)])).toEqual([range(2, 1, 8), range(2, 9, 15)]);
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
