import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { lateSeatPrice, SEAT_REFUNDS, settleSeat } from '..';

const share = fc
  .integer({ min: 1, max: 60 })
  .chain((all) => fc.record({ all: fc.constant(all), left: fc.integer({ min: 0, max: all }) }));
const seat = fc.record({ priceMinor: fc.integer({ min: 0, max: 10_000_000 }), share }).chain((s) =>
  fc.record({
    priceMinor: fc.constant(s.priceMinor),
    all: fc.constant(s.share.all),
    left: fc.constant(s.share.left),
    paidMinor: fc.integer({ min: 0, max: s.priceMinor }),
    refund: fc.constantFrom(...SEAT_REFUNDS),
  }),
);

describe('the money of a seat, for every way out of it', () => {
  it('kept + given back + owed + dropped is the price, in whole hundredths', async () => {
    await fc.assert(
      fc.property(seat, (input) => {
        const { keptMinor, backMinor, owedMinor, droppedMinor } = settleSeat(input);
        const sums = [keptMinor, backMinor, owedMinor, droppedMinor];
        expect(sums.reduce((a, b) => a + b, 0)).toBe(input.priceMinor);
        expect(sums.every((sum) => Number.isInteger(sum) && sum >= 0)).toBe(true);
      }),
    );
  });

  it('kept and given back are what was paid; nobody gets money back and owes', async () => {
    await fc.assert(
      fc.property(seat, (input) => {
        const { keptMinor, backMinor, owedMinor } = settleSeat(input);
        expect(keptMinor + backMinor).toBe(input.paidMinor);
        expect(Math.min(backMinor, owedMinor)).toBe(0);
      }),
    );
  });

  it('a seat closed before its first lesson gives back all of it', async () => {
    await fc.assert(
      fc.property(seat, ({ priceMinor, all }) => {
        const input = { priceMinor, all, left: all, paidMinor: priceMinor };
        expect(settleSeat({ ...input, refund: 'left' }).backMinor).toBe(priceMinor);
      }),
    );
  });

  it('one more lesson never makes a late seat cheaper', async () => {
    await fc.assert(
      fc.property(seat, ({ priceMinor, all, left }) => {
        fc.pre(left < all);
        const next = lateSeatPrice({ priceMinor, all, left: left + 1 });
        expect(next).toBeGreaterThanOrEqual(lateSeatPrice({ priceMinor, all, left }));
      }),
    );
  });
});
