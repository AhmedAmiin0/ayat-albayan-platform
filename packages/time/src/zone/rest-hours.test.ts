import { describe, expect, it } from 'vitest';
import { nextRestStart, restEndsAt } from '.';

const at = (iso: string) => new Date(iso);

describe('rest hours: 23:00–08:00 on the person’s wall clock (campaigns plan rule 8)', () => {
  it.each([
    {
      name: 'Riyadh 22:59, before rest',
      now: '2027-01-14T19:59:00Z',
      zone: 'Asia/Riyadh',
      ends: null,
    },
    {
      name: 'Riyadh 23:00, rest begins',
      now: '2027-01-14T20:00:00Z',
      zone: 'Asia/Riyadh',
      ends: '2027-01-15T05:00:00.000Z',
    },
    {
      name: 'Riyadh 02:00, rest',
      now: '2027-01-14T23:00:00Z',
      zone: 'Asia/Riyadh',
      ends: '2027-01-15T05:00:00.000Z',
    },
    {
      name: 'Riyadh 07:59, rest',
      now: '2027-01-15T04:59:00Z',
      zone: 'Asia/Riyadh',
      ends: '2027-01-15T05:00:00.000Z',
    },
    {
      name: 'Riyadh 08:00, rest over',
      now: '2027-01-15T05:00:00Z',
      zone: 'Asia/Riyadh',
      ends: null,
    },
  ])('$name', ({ now, zone, ends }) => {
    expect(restEndsAt(at(now), zone)?.toISOString() ?? null).toBe(ends);
  });

  it('wakes at 08:00 on the morning clocks go forward (London, 2027-03-28)', () => {
    expect(restEndsAt(at('2027-03-28T00:30:00Z'), 'Europe/London')?.toISOString()).toBe(
      '2027-03-28T07:00:00.000Z',
    );
  });

  it('wakes at 08:00 on the morning clocks go back (London, 2027-10-31)', () => {
    expect(restEndsAt(at('2027-10-31T00:30:00Z'), 'Europe/London')?.toISOString()).toBe(
      '2027-10-31T08:00:00.000Z',
    );
  });

  it('gives the next 23:00, strictly after now', () => {
    expect(nextRestStart(at('2027-01-14T10:00:00Z'), 'Asia/Riyadh').toISOString()).toBe(
      '2027-01-14T20:00:00.000Z',
    );
    expect(nextRestStart(at('2027-01-14T20:00:00Z'), 'Asia/Riyadh').toISOString()).toBe(
      '2027-01-15T20:00:00.000Z',
    );
    expect(nextRestStart(at('2027-03-27T12:00:00Z'), 'Europe/London').toISOString()).toBe(
      '2027-03-27T23:00:00.000Z',
    );
    expect(nextRestStart(at('2027-03-28T12:00:00Z'), 'Europe/London').toISOString()).toBe(
      '2027-03-28T22:00:00.000Z',
    );
  });
});
