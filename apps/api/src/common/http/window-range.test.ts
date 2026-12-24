import { periodWindow } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { boundedWindow, MAX_RANGE_DAYS, MONTH_MAX_RANGE_DAYS } from './window-range';

const FROM = '2026-04-24T21:00:00Z';

describe('boundedWindow', () => {
  it('keeps a window up to the cap, teacher included', () => {
    const w = boundedWindow({ from: FROM, to: '2026-06-05T21:00:00Z', teacherId: 't' }, 42);
    expect(w).toEqual({
      from: new Date(FROM),
      to: new Date('2026-06-05T21:00:00Z'),
      teacherId: 't',
    });
  });

  it('refuses one day more than the cap', () => {
    expect(() =>
      boundedWindow({ from: FROM, to: '2026-06-06T21:00:00Z' }, MONTH_MAX_RANGE_DAYS),
    ).toThrow('range_too_large');
    expect(() => boundedWindow({ from: FROM, to: '2026-05-26T21:00:00Z' }, MAX_RANGE_DAYS)).toThrow(
      'range_too_large',
    );
  });

  it('keeps a six-week month grid that spans a clock change (42 x 24 h + 1 h)', () => {
    const cairoOctober = periodWindow('month', '2026-10-15', 'Africa/Cairo');
    expect(cairoOctober).toEqual({
      from: '2026-09-25T21:00:00.000Z',
      to: '2026-11-06T22:00:00.000Z',
    });
    expect(() => boundedWindow(cairoOctober, MONTH_MAX_RANGE_DAYS)).not.toThrow();
  });

  it('keeps every month and week the clients ask for, in zones with clock changes', () => {
    const zones = ['Africa/Cairo', 'Europe/London', 'America/New_York', 'Australia/Sydney'];
    const months = Array.from({ length: 36 }, (_, i) => {
      const d = new Date(Date.UTC(2026, i, 15));
      return d.toISOString().slice(0, 10);
    });
    for (const zone of zones) {
      for (const date of months) {
        expect(() => boundedWindow(periodWindow('month', date, zone), 42)).not.toThrow();
        expect(() => boundedWindow(periodWindow('week', date, zone), 7)).not.toThrow();
      }
    }
  });

  it('refuses two hours past the cap: the slack is one clock change, not more', () => {
    expect(() =>
      boundedWindow({ from: FROM, to: '2026-06-05T23:00:00Z' }, MONTH_MAX_RANGE_DAYS),
    ).toThrow('range_too_large');
  });
});
