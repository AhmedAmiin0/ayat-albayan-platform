import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { SEAT_REFUNDS, sellSeat, settleSeat } from '..';

const price = fc.integer({ min: 0, max: 10_000_000 });
const sale = fc.integer({ min: 1, max: 60 }).chain((meetings) =>
  fc.record({
    priceMinor: price,
    meetings: fc.constant(meetings),
    left: fc.integer({ min: 1, max: meetings }),
  }),
);
const closing = sale.map(sellSeat).chain((sold) =>
  fc.record({
    priceMinor: fc.constant(sold.priceMinor),
    lessons: fc.constant(sold.lessons),
    had: fc.integer({ min: 0, max: sold.lessons + 5 }),
    paidMinor: fc.integer({ min: 0, max: sold.priceMinor }),
    refund: fc.constantFrom(...SEAT_REFUNDS),
  }),
);

describe('the money of a seat, for every way into it and out of it', () => {
  it('kept + given back + owed + dropped is the price, in whole hundredths', async () => {
    await fc.assert(
      fc.property(closing, (seat) => {
        const { keptMinor, backMinor, owedMinor, droppedMinor } = settleSeat(seat);
        const sums = [keptMinor, backMinor, owedMinor, droppedMinor];
        expect(sums.reduce((a, b) => a + b, 0)).toBe(seat.priceMinor);
        expect(sums.every((sum) => Number.isInteger(sum) && sum >= 0)).toBe(true);
      }),
    );
  });

  it('kept and given back are what was paid; nobody gets money back and owes', async () => {
    await fc.assert(
      fc.property(closing, (seat) => {
        const { keptMinor, backMinor, owedMinor } = settleSeat(seat);
        expect(keptMinor + backMinor).toBe(seat.paidMinor);
        expect(Math.min(backMinor, owedMinor)).toBe(0);
      }),
    );
  });

  it('a seat closed before its first lesson gives back all of it', async () => {
    await fc.assert(
      fc.property(closing, (seat) => {
        const unused = { ...seat, had: 0, paidMinor: seat.priceMinor, refund: 'left' as const };
        expect(settleSeat(unused).backMinor).toBe(seat.priceMinor);
      }),
    );
  });

  it('one more lesson had never gives more back', async () => {
    await fc.assert(
      fc.property(closing, (seat) => {
        const back = (had: number) => settleSeat({ ...seat, had, refund: 'left' }).backMinor;
        expect(back(seat.had + 1)).toBeLessThanOrEqual(back(seat.had));
      }),
    );
  });

  it('one more lesson never makes a late seat cheaper', async () => {
    await fc.assert(
      fc.property(sale, ({ left, ...course }) => {
        const next = sellSeat({ ...course, left: left + 1 }).priceMinor;
        expect(next).toBeGreaterThanOrEqual(sellSeat({ ...course, left }).priceMinor);
      }),
    );
  });
});
