import { describe, expect, it } from 'vitest';
import { isStaleCache } from '@/modules/finance/pricing/list-pdf/cache';

const NOW = new Date('2026-12-31T12:00:00.000Z');

describe('isStaleCache: a cached price list older than 30 days goes', () => {
  it.each([
    ['2026-12-01T11:59:59.999Z', true],
    ['2026-11-01T00:00:00.000Z', true],
    ['2026-12-01T12:00:00.000Z', false],
    ['2026-12-30T00:00:00.000Z', false],
    ['2027-01-01T00:00:00.000Z', false],
  ])('written %s → stale %s', (at, stale) => {
    expect(isStaleCache(at, NOW)).toBe(stale);
  });

  it('an unreadable write time is kept, never deleted on a guess', () => {
    expect(isStaleCache('not a date', NOW)).toBe(false);
  });
});
