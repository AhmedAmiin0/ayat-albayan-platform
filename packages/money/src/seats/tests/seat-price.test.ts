import { describe, expect, it } from 'vitest';
import { lateSeatPrice } from '..';

describe('lateSeatPrice: price × lessons left ÷ all lessons', () => {
  it.each([
    { left: 12, expected: 12_000 },
    { left: 10, expected: 10_000 },
    { left: 1, expected: 1_000 },
    { left: 0, expected: 0 },
  ])('12,000 for 12 lessons, $left left: $expected', ({ left, expected }) => {
    expect(lateSeatPrice({ priceMinor: 12_000, all: 12, left })).toBe(expected);
  });

  it.each([
    { priceMinor: 10_000, all: 3, left: 1, expected: 3_333 },
    { priceMinor: 10_000, all: 3, left: 2, expected: 6_667 },
    { priceMinor: 5, all: 2, left: 1, expected: 3 },
  ])('to the nearest hundredth, a half goes up: $expected', ({ expected, ...share }) => {
    expect(lateSeatPrice(share)).toBe(expected);
  });

  it('a seat without a price stays without one', () => {
    expect(lateSeatPrice({ priceMinor: 0, all: 12, left: 5 })).toBe(0);
  });

  it.each([
    { all: 4, left: 5 },
    { all: 4, left: -1 },
    { all: 0, left: 0 },
  ])('refuses $left of $all lessons instead of reckoning a wrong sum', ({ all, left }) => {
    const reckon = () => lateSeatPrice({ priceMinor: 100, all, left });
    expect(reckon).toThrow(new RangeError(`${left} of ${all} lessons is no share of a seat`));
  });
});
