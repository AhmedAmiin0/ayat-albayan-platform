import { describe, expect, it } from 'vitest';
import {
  addDaysIn,
  addWeeksIn,
  dayRangeIn,
  endOfDayIn,
  monthRangeIn,
  startOfDayIn,
  startOfWeekIn,
} from '../calendar';

const utc = (s: string): Date => new Date(s);

// Cairo 2026: summer time (+3) from 24 April to 29 October, winter time (+2) otherwise.
describe('windows of local days', () => {
  it('a day runs from its midnight to the next one, 23 hours long when the clocks go forward', () => {
    const noon = utc('2026-03-29T12:00:00Z');
    expect(startOfDayIn(noon, 'Europe/London')).toEqual(utc('2026-03-29T00:00:00Z'));
    expect(endOfDayIn(noon, 'Europe/London')).toEqual(utc('2026-03-29T23:00:00Z'));
  });

  it('a range includes its last day', () => {
    expect(dayRangeIn({ from: '2026-10-28', to: '2026-10-30' }, 'Africa/Cairo')).toEqual({
      from: utc('2026-10-27T21:00:00Z'),
      to: utc('2026-10-30T22:00:00Z'),
    });
  });

  it('a payroll month runs from one first to the next, over the year end too', () => {
    expect(monthRangeIn('2026-10', 'Africa/Cairo')).toEqual({
      from: utc('2026-09-30T21:00:00Z'),
      to: utc('2026-10-31T22:00:00Z'),
    });
    expect(monthRangeIn('2026-12', 'Asia/Riyadh')).toEqual({
      from: utc('2026-11-30T21:00:00Z'),
      to: utc('2026-12-31T21:00:00Z'),
    });
  });

  it('a month given as a date is read as its month', () => {
    expect(monthRangeIn('2026-12-17', 'Asia/Riyadh')).toEqual(
      monthRangeIn('2026-12', 'Asia/Riyadh'),
    );
  });

  it('the academy week starts on Saturday, another start is taken when given', () => {
    const thursday = utc('2026-12-24T12:00:00Z');
    expect(startOfWeekIn(thursday, 'Asia/Riyadh')).toEqual(utc('2026-12-18T21:00:00Z'));
    expect(startOfWeekIn(thursday, 'Asia/Riyadh', 0)).toEqual(utc('2026-12-19T21:00:00Z'));
  });
});

describe('moving an instant by local days', () => {
  it('keeps the wall clock across a change, forward and back', () => {
    const before = utc('2026-10-28T15:00:00Z');
    expect(addDaysIn(before, 3, 'Africa/Cairo')).toEqual(utc('2026-10-31T16:00:00Z'));
    expect(addDaysIn(utc('2026-10-31T16:00:00Z'), -3, 'Africa/Cairo')).toEqual(before);
  });

  it('is exactly 24 hours a day where the clocks never change', () => {
    const at = utc('2026-10-28T15:00:00Z');
    expect(addDaysIn(at, 3, 'Asia/Riyadh')).toEqual(utc('2026-10-31T15:00:00Z'));
  });

  it('a week is seven of those days', () => {
    const at = utc('2026-10-28T15:00:00Z');
    expect(addWeeksIn(at, 1, 'Africa/Cairo')).toEqual(utc('2026-11-04T16:00:00Z'));
    expect(addWeeksIn(at, -2, 'Africa/Cairo')).toEqual(utc('2026-10-14T15:00:00Z'));
  });
});
