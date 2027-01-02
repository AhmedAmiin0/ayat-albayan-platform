import { describe, expect, it } from 'vitest';
import {
  dayEnd,
  isDaytime,
  mayReply,
  waited,
} from '@/modules/finance/stripe/renewals/plan/renewal-times';

const at = (iso: string) => new Date(iso);
const MUSCAT = 'Asia/Muscat';
const NEW_YORK = 'America/New_York';

describe('isDaytime: renewal messages leave between 09:00 and 20:30 of the family', () => {
  it.each([
    ['08:59', MUSCAT, '2027-01-10T04:59:59Z'],
    ['20:30', MUSCAT, '2027-01-10T16:30:00Z'],
    ['08:59', NEW_YORK, '2027-01-10T13:59:00Z'],
    ['20:30', NEW_YORK, '2027-01-11T01:30:00Z'],
  ])('not at %s in %s', (_clock, tz, now) => {
    expect(isDaytime(tz, at(now))).toBe(false);
  });

  it.each([
    ['09:00', MUSCAT, '2027-01-10T05:00:00Z'],
    ['20:29', MUSCAT, '2027-01-10T16:29:59Z'],
    ['09:00', NEW_YORK, '2027-01-10T14:00:00Z'],
    ['20:29', NEW_YORK, '2027-01-11T01:29:00Z'],
  ])('at %s in %s', (_clock, tz, now) => {
    expect(isDaytime(tz, at(now))).toBe(true);
  });
});

describe('dayEnd: what is still queued expires at 21:00 of the family', () => {
  it.each([
    [MUSCAT, '2027-01-10T05:00:00Z', '2027-01-10T17:00:00.000Z'],
    // The next day in UTC, still the same one there.
    [NEW_YORK, '2027-01-11T01:00:00Z', '2027-01-11T02:00:00.000Z'],
    [NEW_YORK, '2027-07-10T15:00:00Z', '2027-07-11T01:00:00.000Z'],
  ])('%s at %s: %s', (tz, now, ends) => {
    expect(dayEnd(tz, at(now))).toBe(ends);
  });
});

describe('waited: the first message leaves 2 hours after the end was found', () => {
  it.each([
    ['1 h 59', '2027-01-10T11:59:59.999Z', false],
    ['2 h', '2027-01-10T12:00:00Z', true],
  ])('%s', (_name, now, done) => {
    expect(waited('2027-01-10T10:00:00Z', at(now))).toBe(done);
  });
});

describe('mayReply: at any hour within 1 hour of the family, later only by day', () => {
  const night = '2027-01-10T19:00:00Z';
  it.each([
    ['at night after 1 h', '2027-01-10T20:00:00Z', true],
    ['at night after more than 1 h', '2027-01-10T20:00:00.001Z', false],
    ['the next morning', '2027-01-11T05:00:00Z', true],
  ])('%s', (_name, now, may) => {
    expect(mayReply(night, MUSCAT, at(now))).toBe(may);
  });
});
