import { describe, expect, it } from 'vitest';
import { isCalendarDay } from '@/common/rules/phone-mask/calendar-day';

describe('a real calendar day, never a number cut like one', () => {
  it('takes a day and month in either order, the year first or last, in any digits', () => {
    for (const day of ['2026-12-16', '2026/16/12', '16.12.2026', '12/16/2026', '٢٠٢٦/١٢/١٦'])
      expect(isCalendarDay(day)).toBe(true);
  });

  it('takes a Hijri day, years 1400-1500', () => {
    for (const day of ['1400-1-1', '15/6/1448', '1500-12-29', '١٤٤٨/٦/١٥'])
      expect(isCalendarDay(day)).toBe(true);
    for (const fake of ['1399-12-29', '1501-1-1', '1448-13-13'])
      expect(isCalendarDay(fake)).toBe(false);
  });

  it('keeps the bounds: years 1900-2100, months 1-12, days 1-31', () => {
    for (const day of ['1900-1-1', '2100-12-31', '31/12/1900'])
      expect(isCalendarDay(day)).toBe(true);
    for (const fake of ['1899-01-01', '2101-01-01', '2026-13-13', '2026-00-10', '32/12/2026'])
      expect(isCalendarDay(fake)).toBe(false);
  });

  it('refuses mixed separators and any other shape', () => {
    for (const fake of ['2026-12/16', '91-23-4567', '20261216', '+2026-12-16', ''])
      expect(isCalendarDay(fake)).toBe(false);
  });
});
