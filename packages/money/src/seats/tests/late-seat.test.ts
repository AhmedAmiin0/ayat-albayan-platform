import { describe, expect, it } from 'vitest';
import { sellSeat, settleSeat } from '..';

/** 12 lessons for 120.00; the child joins after the first one and pays all of her part. */
const late = sellSeat({ priceMinor: 12_000, meetings: 12, left: 11 });
const paid = { ...late, paidMinor: late.priceMinor };

describe('a child who joined late and leaves', () => {
  it('pays for the lessons she had, at the price of one lesson of the course', () => {
    expect(settleSeat({ ...paid, had: 3, refund: 'left' })).toMatchObject({
      keptMinor: 3_000,
      backMinor: 8_000,
    });
  });

  it('before her first lesson she gets all of it back', () => {
    expect(settleSeat({ ...paid, had: 0, refund: 'left' }).backMinor).toBe(11_000);
  });
});

describe('the course grows after the seat was sold', () => {
  it('the seat keeps the lessons it was sold with, more of them are had for nothing', () => {
    expect(settleSeat({ ...paid, had: 11, refund: 'left' }).keptMinor).toBe(11_000);
    expect(settleSeat({ ...paid, had: 13, refund: 'left' })).toStrictEqual({
      keptMinor: 11_000,
      backMinor: 0,
      owedMinor: 0,
      droppedMinor: 0,
    });
  });
});
