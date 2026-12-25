import { describe, expect, it } from 'vitest';
import {
  isCalendarDay,
  isDayAndMonth,
  isFileDay,
  isShortDay,
  isTime,
} from '@/common/rules/phone-mask/calendar-day';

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
    for (const fake of ['2026-12/16', '91-23-4567', '20261216', '+2026-12-16', '', '2026-12-161'])
      expect(isCalendarDay(fake)).toBe(false);
  });

  it('takes a year of two digits behind slashes only, from 2020 to 2049', () => {
    for (const day of ['16/12/26', '12/16/20', '1/1/49', '١٦/١٢/٢٦'])
      expect(isCalendarDay(day)).toBe(true);
    for (const fake of ['16-12-26', '16.12.26', '16/12/19', '16/12/50', '16/13/26', '16/12/266'])
      expect(isCalendarDay(fake)).toBe(false);
  });
});

it('a day never begins or ends inside a longer number', () => {
  for (const fake of ['116/12/2026', '16/12/20261', '2026-12-1612'])
    expect(isCalendarDay(fake)).toBe(false);
  expect(isShortDay('16-12-26')).toBe(true);
  for (const fake of ['116-12-26', '16-12-266', '16.12.26']) expect(isShortDay(fake)).toBe(false);
  expect(isFileDay('120261216')).toBe(false);
});

describe('the parts of a day', () => {
  it('a day and a month come in either order, and both are there', () => {
    for (const [a, b] of [
      ['16', '12'],
      ['12', '16'],
      ['01', '31'],
      ['31', '01'],
      ['1', '1'],
    ])
      expect(isDayAndMonth(a, b)).toBe(true);
    for (const [a, b] of [
      ['13', '13'],
      ['0', '12'],
      ['12', '0'],
      ['32', '1'],
      ['1', '32'],
    ])
      expect(isDayAndMonth(a, b)).toBe(false);
    expect(isDayAndMonth('16')).toBe(false);
  });

  it('a file name writes year, month, day without a sign', () => {
    for (const day of ['20261216', '19000101', '21001231']) expect(isFileDay(day)).toBe(true);
    for (const fake of ['20261612', '20261232', '20260012', '01001234', '2026121', '202612160'])
      expect(isFileDay(fake)).toBe(false);
  });

  it('and the time as hours, minutes and seconds', () => {
    for (const time of ['000000', '103045', '235959', '195959']) expect(isTime(time)).toBe(true);
    for (const fake of ['240000', '106000', '100060', '10304', '1030455', ''])
      expect(isTime(fake)).toBe(false);
  });
});
