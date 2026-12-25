import { describe, expect, it } from 'vitest';
import { dateClockText, engineTimeZone, weekdayDayMonth } from './format';

const at = new Date('2026-10-29T21:59:07Z');

describe('weekdayDayMonth', () => {
  it('joins weekday, day and month without a comma, in the zone given', () => {
    expect(weekdayDayMonth(at, { tz: 'Africa/Cairo', locale: 'ar' })).toBe('الخميس 29 أكتوبر');
    expect(weekdayDayMonth(at, { tz: 'Asia/Riyadh', locale: 'en' })).toBe('Friday 30 October');
  });
});

describe('dateClockText', () => {
  it('puts the clock after the date, both in the zone given', () => {
    const opts = { tz: 'Asia/Riyadh', locale: 'en', cycle: '24' } as const;
    expect(dateClockText(at, opts, { day: 'numeric', month: 'long' })).toBe('30 October 00:59');
  });
});

describe('engineTimeZone', () => {
  it('is a zone the clock can be shown in', () => {
    const shown = weekdayDayMonth(at, { tz: engineTimeZone() ?? '', locale: 'en' });
    expect(shown).toMatch(/^(Thursday 29|Friday 30) October$/);
  });
});
