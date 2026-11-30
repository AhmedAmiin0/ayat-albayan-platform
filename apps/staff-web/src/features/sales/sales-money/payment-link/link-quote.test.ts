import { minLinkAmount, type OpenUnpaidPackage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { LINK_QUOTE } from './link.fixture';
import { quoteNumbers } from './link-quote';

const open: OpenUnpaidPackage = {
  id: 'p1',
  package: '8',
  duration: 60,
  lessons_total: 8,
  starts_on: '2026-11-20',
  price: 300,
  currency: 'AED',
};

describe('quoteNumbers', () => {
  it('asks nothing before the quote arrives', () => {
    expect(quoteNumbers(undefined, null)).toEqual({ price: null, cap: null, minAmount: null });
  });

  it('starts a new package from the quoted price and its cap', () => {
    const { price, cap, minAmount } = quoteNumbers(LINK_QUOTE, null);
    const reference = LINK_QUOTE.quote.afterDiscount;
    expect(price).toEqual({ reference, currency: LINK_QUOTE.quote.currency });
    expect(cap).toBe(10);
    expect(minAmount).toBe(minLinkAmount(reference, 10));
  });

  it('pays an open package at its own price', () => {
    const numbers = quoteNumbers(LINK_QUOTE, open);
    expect(numbers.price).toEqual({ reference: 300, currency: 'AED' });
    expect(numbers.minAmount).toBe(270);
  });

  it('has no lowest amount when the quote has no cap', () => {
    const numbers = quoteNumbers({ ...LINK_QUOTE, max_discount_pct: null }, open);
    expect(numbers).toEqual({
      price: { reference: 300, currency: 'AED' },
      cap: null,
      minAmount: null,
    });
  });
});
