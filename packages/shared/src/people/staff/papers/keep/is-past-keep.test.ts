import { describe, expect, it } from 'vitest';
import { isPastKeep } from './is-past-keep';

/** Noon in Riyadh of this day. */
const on = (day: string) => ({ now: new Date(`${day}T09:00:00Z`), tz: 'Asia/Riyadh' });
const past = (keep_months: number | null, ended_on: string | null, today: string) =>
  isPastKeep({ keep_months }, { ended_on }, on(today));

describe('isPastKeep: the months a paper is kept after the last day of work', () => {
  it.each<[string, Parameters<typeof past>, boolean]>([
    ['on the last day it is kept', [12, '2025-12-22', '2026-12-22'], false],
    ['from the day after it', [12, '2025-12-21', '2026-12-22'], true],
    ['kept no month, on the last day of work', [0, '2026-12-22', '2026-12-22'], false],
    ['kept no month, from the day after it', [0, '2026-12-21', '2026-12-22'], true],
    ['kept for good, however long ago', [null, '2000-01-01', '2026-12-22'], false],
    ['of somebody without a last day', [0, null, '2026-12-22'], false],
    ['of somebody whose last day is still to come', [0, '2027-01-31', '2026-12-22'], false],
  ])('%s', (_label, given, expected) => {
    expect(past(...given)).toBe(expected);
  });

  it('ends with the month where that has no such day', () => {
    expect([past(1, '2027-01-31', '2027-02-28'), past(1, '2027-01-31', '2027-03-01')]).toEqual([
      false,
      true,
    ]);
    expect(past(1, '2028-01-31', '2028-02-29')).toBe(false);
  });

  it("counts the academy's day, not UTC's", () => {
    const night = { now: new Date('2026-12-22T21:30:00Z'), tz: 'Asia/Riyadh' };
    const kept = [{ keep_months: 0 }, { ended_on: '2026-12-22' }] as const;
    expect(isPastKeep(...kept, night)).toBe(true);
    expect(isPastKeep(...kept, { ...night, tz: 'UTC' })).toBe(false);
  });
});
