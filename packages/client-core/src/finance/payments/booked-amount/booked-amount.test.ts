import { describe, expect, it } from 'vitest';
import { bookedOtherwise, sentOtherwise } from '..';

const sent = { amount: 60, currency: 'SAR' };

describe('bookedOtherwise', () => {
  it('the answer to this very press is not another payment', () => {
    expect(bookedOtherwise(sent, { amount: 60, currency: 'SAR' })).toBe(false);
  });

  it('an earlier press booked another amount under the same id', () => {
    expect(bookedOtherwise(sent, { amount: 40, currency: 'SAR' })).toBe(true);
    expect(bookedOtherwise({ ...sent, amount: 60.01 }, sent)).toBe(true);
  });

  it('a converted payment is compared with what the family sent, not with the package amount', () => {
    const booked = { amount: 225, currency: 'SAR', original: { ...sent, currency: 'USD' } };
    expect(bookedOtherwise({ ...sent, currency: 'USD' }, booked)).toBe(false);
    expect(bookedOtherwise({ amount: 225, currency: 'SAR' }, booked)).toBe(true);
  });

  it('an answer without an original amount is the package amount', () => {
    expect(bookedOtherwise(sent, { ...sent, original: null })).toBe(false);
  });
});

describe('sentOtherwise', () => {
  const entry = { ...sent, method: 'bank', paidAt: '2026-10-02T09:00:00Z' };

  it('every send was for the day and by the method that are entered now', () => {
    expect(sentOtherwise(entry, [])).toBe(false);
    const sends = [{ ...entry, amount: 40, paidAt: '2026-10-02T12:00:00Z' }, entry];
    expect(sentOtherwise(entry, sends)).toBe(false);
  });

  it('one of them was for another day or by another method', () => {
    expect(sentOtherwise(entry, [entry, { ...entry, method: 'cash' }])).toBe(true);
    expect(sentOtherwise(entry, [{ ...entry, paidAt: '2026-10-01T09:00:00Z' }])).toBe(true);
  });
});
