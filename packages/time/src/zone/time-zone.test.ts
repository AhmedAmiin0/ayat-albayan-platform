import { describe, expect, it } from 'vitest';
import {
  nextDstTransition,
  TZ_OPTIONS,
  tzChoices,
  tzOptionLabel,
  utcOffsetMinutes,
} from './time-zone';

describe('tzChoices', () => {
  it('offers the short list for a zone that is on it, and when none is stored', () => {
    expect(tzChoices('Africa/Cairo')).toEqual(TZ_OPTIONS);
    expect(tzChoices('')).toEqual(TZ_OPTIONS);
  });

  it('puts a stored zone that is not on the list first', () => {
    expect(tzChoices('Asia/Kolkata')).toEqual(['Asia/Kolkata', ...TZ_OPTIONS]);
  });

  it('every zone offered is one the engine knows', () => {
    const resolved = (timeZone: string): string =>
      new Intl.DateTimeFormat('en', { timeZone }).resolvedOptions().timeZone;
    expect(TZ_OPTIONS.map(resolved)).toHaveLength(14);
  });
});

describe('tzOptionLabel', () => {
  it('names the city, the zone kept left to right inside it', () => {
    expect(tzOptionLabel('Africa/Cairo', 'القاهرة')).toBe('القاهرة (\u2066Africa/Cairo\u2069)');
  });

  it('shows the zone alone when the city has no name', () => {
    expect(tzOptionLabel('Asia/Kolkata', undefined)).toBe('\u2066Asia/Kolkata\u2069');
  });
});

describe('utcOffsetMinutes', () => {
  it('is the offset at that moment, summer time included', () => {
    expect(utcOffsetMinutes('Asia/Riyadh', new Date('2026-07-01T00:00:00Z'))).toBe(180);
    expect(utcOffsetMinutes('Africa/Cairo', new Date('2026-01-01T00:00:00Z'))).toBe(120);
    expect(utcOffsetMinutes('Africa/Cairo', new Date('2026-07-01T00:00:00Z'))).toBe(180);
  });
});

// London 2026: the clocks go forward on 29 March and back on 25 October, both at 01:00 UTC.
describe('nextDstTransition', () => {
  it('finds the change ahead: 12 hours into the new offset, and its direction', () => {
    expect(nextDstTransition('Europe/London', new Date('2026-03-20T00:00:00Z'))).toEqual({
      day: new Date('2026-03-29T13:00:00Z'),
      dir: 'forward',
    });
    expect(nextDstTransition('Europe/London', new Date('2026-10-20T00:00:00Z'))).toEqual({
      day: new Date('2026-10-25T13:00:00Z'),
      dir: 'back',
    });
  });

  it('looks 30 days ahead unless told otherwise, the last hour included', () => {
    const before = new Date('2026-02-27T01:00:00Z');
    expect(nextDstTransition('Europe/London', before)?.dir).toBe('forward');
    expect(nextDstTransition('Europe/London', new Date('2026-02-27T00:00:00Z'))).toBeNull();
    expect(nextDstTransition('Europe/London', before, 29)).toBeNull();
  });

  it('a change that has happened is behind, and a zone without summer time has none', () => {
    expect(nextDstTransition('Europe/London', new Date('2026-03-29T01:00:00Z'))).toBeNull();
    expect(nextDstTransition('Asia/Riyadh', new Date('2026-03-20T00:00:00Z'), 60)).toBeNull();
  });
});
