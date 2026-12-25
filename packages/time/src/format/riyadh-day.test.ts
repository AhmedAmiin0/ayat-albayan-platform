import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { riyadhToday, zonedWhenText } from './riyadh-day';

const WEEKDAYS = { '4': 'الخميس', '5': 'الجمعة' };
const AT = '2026-10-29T21:59:07Z';

describe('riyadhToday', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('turns to the next day at 21:00 UTC', () => {
    expect(riyadhToday(new Date('2026-10-29T20:59:59Z'))).toBe('2026-10-29');
    expect(riyadhToday(new Date('2026-10-29T21:00:00Z'))).toBe('2026-10-30');
  });

  it('without an instant it reads the clock', () => {
    vi.setSystemTime(new Date('2026-12-31T22:00:00Z'));
    expect(riyadhToday()).toBe('2027-01-01');
  });
});

describe('zonedWhenText', () => {
  it('names the day, date and 24 h clock in the zone of the person reading', () => {
    const words = { weekday: WEEKDAYS, locale: 'ar' } as const;
    expect(zonedWhenText(AT, { ...words, tz: 'Africa/Cairo' })).toBe('الخميس 29 أكتوبر 23:59');
    expect(zonedWhenText(AT, { ...words, tz: 'Asia/Riyadh' })).toBe('الجمعة 30 أكتوبر 00:59');
  });

  it('follows a 12 h clock when the person picked one', () => {
    const words = { weekday: { '4': 'Thursday' }, locale: 'en', tz: 'Africa/Cairo' } as const;
    expect(zonedWhenText(AT, { ...words, cycle: '12' })).toMatch(/^Thursday .*11:59/);
    expect(zonedWhenText(AT, words)).toMatch(/23:59$/);
  });

  it('a weekday without a word leaves its place empty', () => {
    const words = { weekday: {}, locale: 'ar', tz: 'Africa/Cairo' } as const;
    expect(zonedWhenText(AT, words)).toBe(' 29 أكتوبر 23:59');
  });
});
