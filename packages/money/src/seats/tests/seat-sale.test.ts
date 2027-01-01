import { describe, expect, it } from 'vitest';
import { sellSeat } from '..';

describe('sellSeat: a child who joins late pays for the lessons left', () => {
  it.each([
    { left: 12, lessons: 12, priceMinor: 12_000 },
    { left: 10, lessons: 10, priceMinor: 10_000 },
    { left: 1, lessons: 1, priceMinor: 1_000 },
  ])('12,000 for 12 lessons, $left left: $priceMinor', ({ left, ...sold }) => {
    expect(sellSeat({ priceMinor: 12_000, meetings: 12, left })).toStrictEqual(sold);
  });

  it.each([
    { priceMinor: 10_000, meetings: 3, left: 1, expected: 3_333 },
    { priceMinor: 10_000, meetings: 3, left: 2, expected: 6_667 },
    { priceMinor: 5, meetings: 2, left: 1, expected: 3 },
  ])('to the nearest hundredth, a half goes up: $expected', ({ expected, ...sale }) => {
    expect(sellSeat(sale).priceMinor).toBe(expected);
  });

  it('a course without a price stays without one', () => {
    expect(sellSeat({ priceMinor: 0, meetings: 12, left: 5 })).toStrictEqual({
      lessons: 5,
      priceMinor: 0,
    });
  });

  it('lessons added beyond the course cost nothing more', () => {
    expect(sellSeat({ priceMinor: 12_000, meetings: 12, left: 14 })).toStrictEqual({
      lessons: 12,
      priceMinor: 12_000,
    });
  });

  it.each([
    [{ left: 0 }, 'lessons left of a seat cannot be 0'],
    [{ left: -1 }, 'lessons left of a seat cannot be -1'],
    [{ left: 1.5 }, 'lessons left of a seat cannot be 1.5'],
    [{ meetings: 0 }, 'lessons of a seat cannot be 0'],
    [{ priceMinor: 100.5 }, 'price of a seat cannot be 100.5'],
    [{ priceMinor: -100 }, 'price of a seat cannot be -100'],
  ])('refuses %o instead of reckoning a wrong sum', (over, message) => {
    const sale = { priceMinor: 100, meetings: 4, left: 1, ...over };
    expect(() => sellSeat(sale)).toThrow(new RangeError(message));
  });
});
