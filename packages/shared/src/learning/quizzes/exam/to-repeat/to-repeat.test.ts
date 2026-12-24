import { describe, expect, it } from 'vitest';
import { toRepeat } from '.';
import { aTap } from '../../testing';

const RANGES = [
  { surah: 78, from: 1, to: 16 },
  { surah: 78, from: 17, to: 30 },
  { surah: 112, from: 1, to: 4 },
];
const PLACES = RANGES.map((range, i) => ({ no: i + 1, range, skipped: false }));

describe('toRepeat', () => {
  it('names the ayahs of the marked words, neighbours joined, in mushaf order', () => {
    const taps = [
      aTap({ place_no: 2, word: '78:20:1' }),
      aTap({ place_no: 1, word: '78:5:1' }),
      aTap({ place_no: 1, word: '78:4:2' }),
      aTap({ place_no: 1, word: '78:4:1' }),
    ];
    expect(toRepeat({ places: PLACES, taps, lost: [] })).toEqual([
      { surah: 78, from: 4, to: 5 },
      { surah: 78, from: 20, to: 20 },
    ]);
  });

  it('names the whole place when it was lost or only counted', () => {
    const taps = [aTap({ place_no: 3, word: null }), aTap({ place_no: 1, word: '78:4:1' })];
    expect(toRepeat({ places: PLACES, taps, lost: [2] })).toEqual([
      { surah: 78, from: 4, to: 4 },
      { surah: 78, from: 17, to: 30 },
      { surah: 112, from: 1, to: 4 },
    ]);
  });

  it('names no ayah for a press without a word beside marked words', () => {
    const taps = [aTap({ word: null }), aTap({ word: '78:4:1' })];
    expect(toRepeat({ places: PLACES, taps, lost: [] })).toEqual([{ surah: 78, from: 1, to: 16 }]);
  });

  it('leaves out what was taken back or skipped', () => {
    const taps = [aTap({ word: '78:4:1', removed_at: '2026-12-24T10:09:00.000Z' })];
    expect(toRepeat({ places: PLACES, taps, lost: [] })).toEqual([]);
    const skipped = PLACES.map((place) => ({ ...place, skipped: true }));
    const live = [aTap({ word: '78:4:1' })];
    expect(toRepeat({ places: skipped, taps: live, lost: [1] })).toEqual([]);
  });

  it('has nothing to name in an exam with numbers only', () => {
    const numbers = [{ no: 1, range: null, skipped: false }];
    expect(toRepeat({ places: numbers, taps: [aTap({ word: null })], lost: [1] })).toEqual([]);
  });
});
