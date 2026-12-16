import { describe, expect, it } from 'vitest';
import { expiryThreshold } from '@/modules/messaging/numbers/meta-apps/expiry/expiry-threshold';

const NOW = new Date('2026-12-16T12:00:00Z');
const DAY_MS = 86_400_000;
const inDays = (days: number) => new Date(NOW.getTime() + days * DAY_MS).toISOString();

describe('expiryThreshold: the smallest of 14, 3 and 1 days the token is within', () => {
  it.each([
    [14, 14],
    [13.5, 14],
    [3.5, 14],
    [3, 3],
    [2.5, 3],
    [1, 1],
    [0.25, 1],
  ])('%s days left → %s', (days, threshold) => {
    expect(expiryThreshold(inDays(days), NOW)).toBe(threshold);
  });

  it('more than 14 days left (20, or 14 and a minute) sends nothing', () => {
    expect(expiryThreshold(inDays(20), NOW)).toBeNull();
    expect(
      expiryThreshold(new Date(NOW.getTime() + 14 * DAY_MS + 60_000).toISOString(), NOW),
    ).toBeNull();
  });

  it("a token that never expires (Graph's 0 → null) sends nothing", () => {
    expect(expiryThreshold(null, NOW)).toBeNull();
  });

  it('an already expired token (or one expiring right now) sends nothing', () => {
    expect(expiryThreshold(inDays(-1), NOW)).toBeNull();
    expect(expiryThreshold(NOW.toISOString(), NOW)).toBeNull();
  });
});
