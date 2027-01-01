import { describe, expect, it } from 'vitest';
import { settleSeat } from '..';

/** A seat of 100.00 for ten lessons, four of them had. */
const seat = { priceMinor: 10_000, lessons: 10, had: 4 };
const NOTHING = { keptMinor: 0, backMinor: 0, owedMinor: 0, droppedMinor: 0 };

describe('settleSeat: what a closed seat leaves behind', () => {
  it('left (the default choice): the lessons left are given back', () => {
    expect(settleSeat({ ...seat, paidMinor: 10_000, refund: 'left' })).toStrictEqual({
      ...NOTHING,
      keptMinor: 4_000,
      backMinor: 6_000,
    });
  });

  it('left, a price that does not divide: the odd unit goes back, none is lost', () => {
    const odd = { priceMinor: 5, lessons: 2, had: 1, paidMinor: 5 };
    expect(settleSeat({ ...odd, refund: 'left' })).toStrictEqual({
      ...NOTHING,
      keptMinor: 2,
      backMinor: 3,
    });
  });

  it('left, half paid: only what is above the lessons had goes back', () => {
    expect(settleSeat({ ...seat, paidMinor: 5_000, refund: 'left' })).toStrictEqual({
      keptMinor: 4_000,
      backMinor: 1_000,
      owedMinor: 0,
      droppedMinor: 5_000,
    });
  });

  it('left, paid less than she had: the rest of the lessons had is owed, never more', () => {
    expect(settleSeat({ ...seat, paidMinor: 1_000, refund: 'left' })).toStrictEqual({
      keptMinor: 1_000,
      backMinor: 0,
      owedMinor: 3_000,
      droppedMinor: 6_000,
    });
  });

  it('none: the academy keeps what is paid and asks nothing for lessons to come', () => {
    expect(settleSeat({ ...seat, paidMinor: 5_000, refund: 'none' })).toStrictEqual({
      ...NOTHING,
      keptMinor: 5_000,
      droppedMinor: 5_000,
    });
    expect(settleSeat({ ...seat, paidMinor: 1_000, refund: 'none' })).toStrictEqual({
      ...NOTHING,
      keptMinor: 1_000,
      owedMinor: 3_000,
      droppedMinor: 6_000,
    });
  });

  it('all: a course that is called off gives everything back and is owed nothing', () => {
    expect(settleSeat({ ...seat, paidMinor: 5_000, refund: 'all' })).toStrictEqual({
      ...NOTHING,
      backMinor: 5_000,
      droppedMinor: 5_000,
    });
  });

  it.each([
    ['left', 4_000, 6_500],
    ['none', 10_000, 500],
    ['all', 0, 10_500],
  ] as const)('%s: what was paid above the price comes back too', (refund, kept, back) => {
    expect(settleSeat({ ...seat, paidMinor: 10_500, refund })).toStrictEqual({
      ...NOTHING,
      keptMinor: kept,
      backMinor: back,
    });
  });

  it('a seat without a price has nothing to settle', () => {
    const free = { ...seat, priceMinor: 0, paidMinor: 0 };
    for (const refund of ['left', 'none', 'all'] as const) {
      expect(settleSeat({ ...free, refund })).toStrictEqual(NOTHING);
    }
  });

  it.each([
    [{ had: -1 }, 'lessons had of a seat cannot be -1'],
    [{ had: 0.5 }, 'lessons had of a seat cannot be 0.5'],
    [{ lessons: 0 }, 'lessons of a seat cannot be 0'],
    [{ paidMinor: -1 }, 'sum paid of a seat cannot be -1'],
    [{ paidMinor: 10.5 }, 'sum paid of a seat cannot be 10.5'],
    [{ priceMinor: -1 }, 'price of a seat cannot be -1'],
  ])('refuses %o instead of reckoning a wrong sum', (over, message) => {
    for (const refund of ['left', 'none', 'all'] as const) {
      const reckon = () => settleSeat({ ...seat, paidMinor: 100, refund, ...over });
      expect(reckon).toThrow(new RangeError(message));
    }
  });
});
