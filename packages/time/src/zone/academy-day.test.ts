import { describe, expect, it } from 'vitest';
import { academyDay, academyDayStart } from '.';

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;
const YEAR_2027 = Date.parse('2027-01-01T00:00:00Z');

const every = (step: number, from: number, length: number): number[] =>
  Array.from({ length: Math.ceil(length / step) }, (_, i) => from + i * step);

describe('the academy day turns at 03:00 on the wall clock (R-GND-02)', () => {
  it.each([
    {
      name: 'Riyadh 03:00',
      now: '2027-01-15T00:00:00Z',
      zone: 'Asia/Riyadh',
      day: '2027-01-15',
      start: '2027-01-15T00:00:00.000Z',
    },
    {
      name: 'Riyadh, one millisecond before',
      now: '2027-01-14T23:59:59.999Z',
      zone: 'Asia/Riyadh',
      day: '2027-01-14',
      start: '2027-01-14T00:00:00.000Z',
    },
    {
      name: 'Riyadh midnight',
      now: '2027-01-14T21:00:00Z',
      zone: 'Asia/Riyadh',
      day: '2027-01-14',
      start: '2027-01-14T00:00:00.000Z',
    },
    {
      name: 'Riyadh evening',
      now: '2027-01-15T18:00:00Z',
      zone: 'Asia/Riyadh',
      day: '2027-01-15',
      start: '2027-01-15T00:00:00.000Z',
    },
    {
      name: 'the new year',
      now: '2027-01-01T00:30:00Z',
      zone: 'Africa/Cairo',
      day: '2026-12-31',
      start: '2026-12-31T01:00:00.000Z',
    },
    {
      name: 'Cairo 03:00, clock went on at midnight',
      now: '2027-04-30T00:00:00Z',
      zone: 'Africa/Cairo',
      day: '2027-04-30',
      start: '2027-04-30T00:00:00.000Z',
    },
    {
      name: 'Cairo 03:30 that night',
      now: '2027-04-30T00:30:00Z',
      zone: 'Africa/Cairo',
      day: '2027-04-30',
      start: '2027-04-30T00:00:00.000Z',
    },
    {
      name: 'Cairo 02:59 that night',
      now: '2027-04-29T23:59:00Z',
      zone: 'Africa/Cairo',
      day: '2027-04-29',
      start: '2027-04-29T01:00:00.000Z',
    },
    {
      name: 'New York 01:59, before the skipped hour',
      now: '2027-03-14T06:59:00Z',
      zone: 'America/New_York',
      day: '2027-03-13',
      start: '2027-03-13T08:00:00.000Z',
    },
    {
      name: 'New York 03:00, right after it',
      now: '2027-03-14T07:00:00Z',
      zone: 'America/New_York',
      day: '2027-03-14',
      start: '2027-03-14T07:00:00.000Z',
    },
    {
      name: 'New York 02:59 after the repeated hour',
      now: '2027-11-07T07:59:00Z',
      zone: 'America/New_York',
      day: '2027-11-06',
      start: '2027-11-06T07:00:00.000Z',
    },
    {
      name: 'New York 03:00 after it',
      now: '2027-11-07T08:00:00Z',
      zone: 'America/New_York',
      day: '2027-11-07',
      start: '2027-11-07T08:00:00.000Z',
    },
    {
      name: 'Athens 02:59, before 03:00 is skipped',
      now: '2027-03-28T00:59:00Z',
      zone: 'Europe/Athens',
      day: '2027-03-27',
      start: '2027-03-27T01:00:00.000Z',
    },
    {
      name: 'Athens 04:00, right after it',
      now: '2027-03-28T01:00:00Z',
      zone: 'Europe/Athens',
      day: '2027-03-28',
      start: '2027-03-28T01:00:00.000Z',
    },
    {
      name: 'Athens, the first 03:00 of two',
      now: '2027-10-31T00:00:00Z',
      zone: 'Europe/Athens',
      day: '2027-10-30',
      start: '2027-10-30T00:00:00.000Z',
    },
    {
      name: 'Athens, the second 03:00',
      now: '2027-10-31T01:00:00Z',
      zone: 'Europe/Athens',
      day: '2027-10-31',
      start: '2027-10-31T01:00:00.000Z',
    },
  ])('$name', ({ now, zone, day, start }) => {
    expect(academyDay(Date.parse(now), zone)).toBe(day);
    expect(academyDayStart(Date.parse(now), zone).toISOString()).toBe(start);
  });

  it('takes a Date as well as epoch ms', () => {
    const now = new Date('2027-01-15T00:00:00Z');
    expect(academyDay(now, 'Asia/Riyadh')).toBe('2027-01-15');
    expect(academyDayStart(now, 'Asia/Riyadh')).toEqual(now);
  });

  it.each([
    { zone: 'Asia/Riyadh', changes: [] },
    { zone: 'Africa/Cairo', changes: ['2027-04-30', '2027-10-29'] },
    { zone: 'America/New_York', changes: ['2027-03-14', '2027-11-07'] },
    { zone: 'Europe/Athens', changes: ['2027-03-28', '2027-10-31'] },
    { zone: 'Australia/Lord_Howe', changes: ['2027-04-04', '2027-10-03'] },
    { zone: 'Pacific/Chatham', changes: ['2027-04-04', '2027-09-26'] },
  ])('through 2027 in $zone: never starts later than now, never goes back', ({ zone, changes }) => {
    const nights = changes.flatMap((day) => every(HOUR / 2, Date.parse(day) - DAY, 3 * DAY));
    const steps = [...every(7 * HOUR, YEAR_2027, 365 * DAY), ...nights].toSorted((a, b) => a - b);
    const days = steps.map((now) => academyDay(now, zone));
    expect(steps.filter((now) => academyDayStart(now, zone).getTime() > now)).toEqual([]);
    expect(days).toEqual(days.toSorted());
  });
});
