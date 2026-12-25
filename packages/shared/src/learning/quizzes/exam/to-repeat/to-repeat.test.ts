import { describe, expect, it } from 'vitest';
import { toRepeat } from '.';
import { aScheme, aTap } from '../../testing';
import type { ExamSession } from '../exam-sum';

const RANGES = [
  { surah: 78, from: 1, to: 16 },
  { surah: 78, from: 17, to: 30 },
  { surah: 112, from: 1, to: 4 },
];
const PLACES = RANGES.map((range, i) => ({ no: i + 1, range, state: 'heard' as const }));
const repeat = (taps: ExamSession['taps'], over: Partial<ExamSession> = {}) =>
  toRepeat({ scheme: aScheme().build(), places: PLACES, taps, given: {}, ...over });

describe('toRepeat', () => {
  it('names the ayahs of the marked words, neighbours joined, in mushaf order', () => {
    const taps = [
      aTap({ place_no: 2, word: '78:20:1' }),
      aTap({ place_no: 1, word: '78:5:1' }),
      aTap({ place_no: 1, word: '78:4:2' }),
      aTap({ place_no: 1, word: '78:4:1' }),
    ];
    expect(repeat(taps)).toEqual([
      { surah: 78, from: 4, to: 5 },
      { surah: 78, from: 20, to: 20 },
    ]);
  });

  it('names the whole place when it was lost or only counted', () => {
    const taps = [
      aTap({ place_no: 1, word: '78:4:1' }),
      aTap({ place_no: 2, word: '78:20:1' }),
      aTap({ place_no: 2, word: '78:21:1' }),
      aTap({ place_no: 3, word: null }),
    ];
    expect(repeat(taps, { scheme: aScheme().loseAfter('mistake', 1).build() })).toEqual([
      { surah: 78, from: 4, to: 4 },
      { surah: 78, from: 17, to: 30 },
      { surah: 112, from: 1, to: 4 },
    ]);
  });

  it('names the whole place for a press without a word beside marked words', () => {
    expect(repeat([aTap({ word: null }), aTap({ word: '78:4:1' })])).toEqual([
      { surah: 78, from: 1, to: 16 },
    ]);
  });

  it('leaves out what was taken back or skipped', () => {
    expect(repeat([aTap({ word: '78:4:1', removed_at: '2026-12-24T10:09:00.000Z' })])).toEqual([]);
    const skipped = PLACES.map((place) => ({ ...place, state: 'skipped' as const }));
    expect(repeat([aTap({ word: '78:4:1' })], { places: skipped })).toEqual([]);
  });

  it('never sends a child to ayahs that were not heard, or for a mark that does not count', () => {
    const outside = ['78:20:1', '77:4:1', '112:1:1'].map((word) => aTap({ word }));
    expect(repeat(outside)).toEqual([]);
    expect(repeat([aTap({ place_no: 2, word: '78:16:1' })])).toEqual([]);
    const edges = ['78:1:1', '78:16:1'].map((word) => aTap({ word }));
    expect(repeat(edges)).toEqual([
      { surah: 78, from: 1, to: 1 },
      { surah: 78, from: 16, to: 16 },
    ]);
    expect(repeat([aTap({ word: '78:4:1', kind: 'gone' })])).toEqual([]);
    expect(repeat([aTap({ word: null, kind: 'gone' })])).toEqual([]);
  });

  it('has nothing to name in an exam with numbers only', () => {
    const numbers = [{ no: 1, range: null, state: 'heard' as const }];
    expect(repeat([aTap({ word: null })], { places: numbers })).toEqual([]);
  });
});
