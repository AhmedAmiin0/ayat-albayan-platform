import { describe, expect, it } from 'vitest';
import { compareValues } from './client-sort';

describe('compareValues by kind of pair', () => {
  it('compares an invalid date pair by time, like any other date pair', () => {
    expect(compareValues(new Date(Number.NaN), new Date(0))).toBeNaN();
  });

  it('compares booleans as numbers and a mixed pair as text', () => {
    expect(compareValues(true, false)).toBe(1);
    expect(compareValues(2, '10')).toBeLessThan(0);
    expect(compareValues('', 0)).toBe(1);
  });
});
