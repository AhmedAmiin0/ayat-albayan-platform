import { describe, expect, it } from 'vitest';
import {
  isCurrentPeriod,
  periodDays,
  periodSpan,
  periodWindow,
  stepPeriod,
} from '../calendar-period';

describe('periodSpan', () => {
  it('a day is one local day', () => {
    expect(periodSpan('day', '2026-12-24')).toEqual({ first: '2026-12-24', end: '2026-12-25' });
  });

  it('a week runs Saturday to Friday around the date', () => {
    expect(periodSpan('week', '2026-12-24')).toEqual({ first: '2026-12-19', end: '2026-12-26' });
  });

  it('a month is drawn in whole academy weeks', () => {
    expect(periodSpan('month', '2026-12-24')).toEqual({ first: '2026-11-28', end: '2027-01-02' });
  });

  it('a month never needs more than 42 days', () => {
    // May 2026 starts on a Friday, the last day of an academy week: six weeks.
    const { first, end } = periodSpan('month', '2026-05-15');
    expect([first, end]).toEqual(['2026-04-25', '2026-06-06']);
    expect((Date.parse(end) - Date.parse(first)) / 86_400_000).toBe(42);
  });

  it('a February that starts on Saturday is four weeks', () => {
    expect(periodDays('month', '2025-02-10')).toHaveLength(28);
  });
});

describe('periodDays', () => {
  it('lists the day, the seven days or the grid', () => {
    expect(periodDays('day', '2026-12-24')).toEqual(['2026-12-24']);
    expect(periodDays('week', '2026-12-24')).toEqual([
      '2026-12-19',
      '2026-12-20',
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
    ]);
    expect(periodDays('month', '2026-12-24')).toHaveLength(35);
  });
});

describe('stepPeriod', () => {
  it.each([
    ['day', 1, '2026-12-25'],
    ['day', -1, '2026-12-23'],
    ['week', 1, '2026-12-31'],
    ['week', -2, '2026-12-10'],
    ['month', 1, '2027-01-24'],
    ['month', -1, '2026-11-24'],
  ] as const)('%s by %i from 2026-12-24 is %s', (period, by, want) => {
    expect(stepPeriod(period, '2026-12-24', by)).toBe(want);
  });

  it('a month step clamps to a shorter month', () => {
    expect(stepPeriod('month', '2027-01-31', 1)).toBe('2027-02-28');
  });
});

describe('isCurrentPeriod', () => {
  it('compares the day, the academy week or the month', () => {
    expect(isCurrentPeriod('day', '2026-12-24', '2026-12-24')).toBe(true);
    expect(isCurrentPeriod('day', '2026-12-23', '2026-12-24')).toBe(false);
    expect(isCurrentPeriod('week', '2026-12-19', '2026-12-25')).toBe(true);
    expect(isCurrentPeriod('week', '2026-12-26', '2026-12-25')).toBe(false);
    expect(isCurrentPeriod('month', '2026-12-01', '2026-12-31')).toBe(true);
    expect(isCurrentPeriod('month', '2027-01-01', '2026-12-31')).toBe(false);
  });
});

describe('periodWindow', () => {
  it('bounds the week by midnight in the zone', () => {
    expect(periodWindow('week', '2026-12-24', 'Asia/Riyadh')).toEqual({
      from: '2026-12-18T21:00:00.000Z',
      to: '2026-12-25T21:00:00.000Z',
    });
  });

  it('a Cairo week across the clock change is one hour shorter at its end', () => {
    // Egypt leaves summer time on the last Friday of October (2026-10-30).
    const w = periodWindow('week', '2026-10-28', 'Africa/Cairo');
    expect(w).toEqual({ from: '2026-10-23T21:00:00.000Z', to: '2026-10-30T22:00:00.000Z' });
  });

  it('a month window is at most 42 days', () => {
    const w = periodWindow('month', '2026-05-15', 'Asia/Riyadh');
    expect((Date.parse(w.to) - Date.parse(w.from)) / 86_400_000).toBe(42);
  });
});
