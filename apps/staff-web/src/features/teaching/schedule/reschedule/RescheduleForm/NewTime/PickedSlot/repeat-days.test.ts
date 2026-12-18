import { describe, expect, it } from 'vitest';
import { repeatDays, toggleRepeat } from './repeat-days';

describe('a moved series’ repeat days', () => {
  it('always holds the moved lesson’s own day, once', () => {
    expect(repeatDays(0, [])).toEqual([0]);
    expect(repeatDays(0, [0, 3])).toEqual([0, 3]);
  });

  it('a tap adds a day in week order or drops it', () => {
    expect(toggleRepeat(0, [0], 3)).toEqual([0, 3]);
    expect(toggleRepeat(3, [3], 1)).toEqual([1, 3]);
    expect(toggleRepeat(0, [0, 3], 3)).toEqual([0]);
  });
});
