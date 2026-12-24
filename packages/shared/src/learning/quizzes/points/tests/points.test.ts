import { describe, expect, it } from 'vitest';
import { fromQuarters, isSum, reaches, toQuarters } from '..';

describe('quarter points', () => {
  it.each([
    [1, 4],
    [0.5, 2],
    [0.25, 1],
    [100, 400],
  ])('keeps %s points as %s whole quarters', (points, quarters) => {
    expect(toQuarters(points)).toBe(quarters);
    expect(fromQuarters(quarters)).toBe(points);
  });
});

describe('reaches', () => {
  it('counts the edge itself as reached', () => {
    expect(reaches({ points: 320, out_of: 400 }, 80)).toBe(true);
    expect(reaches({ points: 319, out_of: 400 }, 80)).toBe(false);
  });

  it('compares without rounding: 2 of 3 is not 67 percent', () => {
    expect(reaches({ points: 8, out_of: 12 }, 66)).toBe(true);
    expect(reaches({ points: 8, out_of: 12 }, 67)).toBe(false);
  });

  it('never reaches anything out of nothing', () => {
    expect(reaches({ points: 0, out_of: 0 }, 1)).toBe(false);
  });
});

describe('isSum', () => {
  it.each([
    [{ points: 0, out_of: 4 }, true],
    [{ points: 4, out_of: 4 }, true],
    [{ points: 5, out_of: 4 }, false],
  ])('%o holds: %s', (sum, holds) => {
    expect(isSum(sum)).toBe(holds);
  });
});
