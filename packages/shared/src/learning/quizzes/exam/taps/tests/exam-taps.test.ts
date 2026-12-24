import { describe, expect, it } from 'vitest';
import { examTap, joinTaps, liveTaps, tapWord, undoTap } from '..';
import { aTap } from '../../../testing';

const LATER = '2026-12-24T10:05:00.000Z';

describe('examTap', () => {
  it('names a word of the mushaf or none, inside one of five places', () => {
    expect(examTap.safeParse(aTap()).success).toBe(true);
    expect(examTap.safeParse(aTap({ word: null })).success).toBe(true);
    expect(examTap.safeParse(aTap({ word: '1:2:5' })).success).toBe(false);
    expect(examTap.safeParse(aTap({ place_no: 6 })).success).toBe(false);
  });
});

describe('tapWord', () => {
  it('marks a word, and takes the mark back at the second tap', () => {
    const tap = aTap();
    const once = tapWord([], tap);
    expect(once).toEqual([tap]);
    const twice = tapWord(once, aTap({ made_at: LATER }));
    expect(twice).toEqual([{ ...tap, removed_at: LATER }]);
  });

  it('marks again after an undo, as a new tap', () => {
    const undone = tapWord([aTap()], aTap({ made_at: LATER }));
    expect(tapWord(undone, aTap())).toHaveLength(2);
  });

  it('keeps another kind or another place of the same word apart', () => {
    const taps = [aTap()];
    expect(tapWord(taps, aTap({ kind: 'tajweed' }))).toHaveLength(2);
    expect(tapWord(taps, aTap({ place_no: 2 }))).toHaveLength(2);
    expect(tapWord(taps, aTap({ word: '1:2:2' }))).toHaveLength(2);
  });

  it('counts up without a word: each press is one more', () => {
    const one = tapWord([], aTap({ word: null }));
    expect(tapWord(one, aTap({ word: null }))).toHaveLength(2);
  });
});

describe('undoTap', () => {
  it('takes back the last live tap of that kind and place', () => {
    const [first, second] = [aTap({ word: null }), aTap({ word: null })];
    const undone = undoTap([first, second], { place_no: 1, kind: first.kind, at: LATER });
    expect(undone).toEqual([first, { ...second, removed_at: LATER }]);
    const none = undoTap(undone, { place_no: 1, kind: first.kind, at: LATER });
    expect(undoTap(none, { place_no: 1, kind: first.kind, at: LATER })).toEqual(none);
  });

  it('passes over a later tap of another kind or another place', () => {
    const wanted = aTap();
    const taps = [wanted, aTap({ place_no: 2 }), aTap({ kind: 'tajweed' })];
    const undone = undoTap(taps, { place_no: 1, kind: wanted.kind, at: LATER });
    expect(undone).toEqual([{ ...wanted, removed_at: LATER }, ...taps.slice(1)]);
  });
});

describe('liveTaps', () => {
  it('leaves out what was taken back', () => {
    const live = aTap();
    expect(liveTaps([live, aTap({ removed_at: LATER })])).toEqual([live]);
  });
});

describe('joinTaps', () => {
  it('joins two devices by id, a removed one stays removed', () => {
    const [mine, both] = [aTap(), aTap()];
    const removed = { ...both, removed_at: LATER };
    expect(joinTaps([both, mine], [removed])).toEqual([removed, mine]);
    expect(joinTaps([removed], [both, mine])).toEqual([removed, mine]);
  });
});
