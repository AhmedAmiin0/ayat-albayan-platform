import { describe, expect, it } from 'vitest';
import { setDayTime, toggleDay, type DayPick } from '..';

const SAT = 6;
const SUN = 0;
const MON = 1;
const TUE = 2;
const FRI = 5;
const day = (weekday: number, time: string | null = '17:00'): DayPick => ({ weekday, time });

describe('toggleDay: days of the week, Saturday first, capped by the plan', () => {
  it('adds a day without a time in the academy week order', () => {
    expect(toggleDay([day(SUN), day(TUE)], SAT, 3)).toStrictEqual({
      days: [day(SAT, null), day(SUN), day(TUE)],
    });
    expect(toggleDay([day(SAT), day(SUN)], FRI, 3)).toStrictEqual({
      days: [day(SAT), day(SUN), day(FRI, null)],
    });
    expect(toggleDay([], MON, 2)).toStrictEqual({ days: [day(MON, null)] });
  });

  it('removes a picked day and keeps the others with their times', () => {
    const days = [day(SAT, '09:00'), day(SUN, '13:30'), day(TUE, '20:00')];
    expect(toggleDay(days, SUN, 3)).toStrictEqual({ days: [day(SAT, '09:00'), day(TUE, '20:00')] });
  });

  it('sorts the days it keeps', () => {
    expect(toggleDay([day(TUE), day(SAT), day(SUN)], SUN, 3)).toStrictEqual({
      days: [day(SAT), day(TUE)],
    });
  });

  it('adds while fewer than the plan count are picked (most - 1 → most)', () => {
    const result = toggleDay([day(SUN), day(TUE)], MON, 3);
    expect(result.refused).toBeUndefined();
    expect(result.days.map((d) => d.weekday)).toStrictEqual([SUN, MON, TUE]);
  });

  it('refuses a day past the plan count and replaces nothing (most + 1)', () => {
    const days = [day(SAT, '09:00'), day(SUN, '10:00'), day(TUE, '11:00')];
    const result = toggleDay(days, MON, 3);
    expect(result).toStrictEqual({ days, refused: 'most' });
    expect(result.days).not.toBe(days);
    expect(days).toStrictEqual([day(SAT, '09:00'), day(SUN, '10:00'), day(TUE, '11:00')]);
  });

  it('the count lowered to 1: one day only, still free to remove and pick again', () => {
    expect(toggleDay([day(SUN)], TUE, 1)).toStrictEqual({ days: [day(SUN)], refused: 'most' });
    expect(toggleDay([day(SUN)], SUN, 1)).toStrictEqual({ days: [] });
    expect(toggleDay([], TUE, 1)).toStrictEqual({ days: [day(TUE, null)] });
  });

  it('the count lowered below the picks: removing works, adding is refused', () => {
    const days = [day(SAT), day(SUN), day(TUE)];
    expect(toggleDay(days, SAT, 1)).toStrictEqual({ days: [day(SUN), day(TUE)] });
    expect(toggleDay(days, MON, 1)).toStrictEqual({ days, refused: 'most' });
  });
});

describe('setDayTime: one day changes, the others keep their times', () => {
  it('sets the time of a picked day only', () => {
    const days = [day(SAT, '09:00'), day(SUN, null), day(TUE, '20:00')];
    expect(setDayTime(days, SUN, '13:30')).toStrictEqual([
      day(SAT, '09:00'),
      day(SUN, '13:30'),
      day(TUE, '20:00'),
    ]);
  });

  it('replaces a time already set', () => {
    expect(setDayTime([day(SUN, '09:00')], SUN, '21:30')).toStrictEqual([day(SUN, '21:30')]);
  });

  it('changes nothing for a day not picked', () => {
    const days = [day(SAT, '09:00'), day(TUE, '20:00')];
    expect(setDayTime(days, MON, '13:30')).toStrictEqual(days);
  });
});
