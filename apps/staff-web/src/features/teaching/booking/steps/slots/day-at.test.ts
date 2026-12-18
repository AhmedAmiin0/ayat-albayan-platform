import { describe, expect, it } from 'vitest';
import { t, locale } from '@ab/web-kit';
import { dayAtText } from './day-at';

/** The cycle the suite reads times in (test-setup saves 24 h). */
const C24 = { cycle: '24', locale, tz: 'Asia/Riyadh' } as const;

const SUN = { weekday: 0, time: '17:00' };
const SUNDAY = t.booking.dayAt.replace('{day}', t.enums.weekday[0]);
const dayAt = (time: string) => SUNDAY.replace('{time}', time);
const CAIRO = t.tz['Africa/Cairo'];
const inCairo = t.schedule.inCity.replace('{time}', '17:00').replace('{city}', CAIRO);

describe('dayAtText: a day with its own time', () => {
  it('reads «الأحد الساعة 17:00», with the family city when not Riyadh', () => {
    expect(dayAtText(SUN, C24, 'Asia/Riyadh')).toBe(dayAt('17:00'));
    expect(dayAtText(SUN, C24, 'Africa/Cairo')).toBe(dayAt(inCairo));
  });

  it('drops the city when the viewer is in the family zone', () => {
    expect(dayAtText(SUN, { ...C24, tz: 'Africa/Cairo' }, 'Africa/Cairo')).toBe(dayAt('17:00'));
  });
});
