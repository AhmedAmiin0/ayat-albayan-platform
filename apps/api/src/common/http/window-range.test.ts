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
});
