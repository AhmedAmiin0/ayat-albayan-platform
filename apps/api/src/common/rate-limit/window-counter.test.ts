import { describe, expect, it } from 'vitest';
import { WindowCounter } from './window-counter';

const MIN = 60_000;

describe('WindowCounter', () => {
  it('allows `max` hits per window, then refuses until the oldest ages out', () => {
    const c = new WindowCounter(3);
    expect([0, 1, 2].map((i) => c.allow('k', i * MIN))).toEqual([true, true, true]);
    expect(c.allow('k', 3 * MIN)).toBe(false);
    expect(c.allow('k', 10 * MIN)).toBe(true);
  });

  it('keeps keys apart', () => {
    const c = new WindowCounter(1);
    expect(c.allow('a', 0)).toBe(true);
    expect(c.allow('b', 0)).toBe(true);
    expect(c.allow('a', 1)).toBe(false);
  });
});
