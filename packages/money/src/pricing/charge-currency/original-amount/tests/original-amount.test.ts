import { describe, expect, it } from 'vitest';
import { originalOfLink } from '../original-amount';

const fromQuote = { currency: 'OMR', quote: { afterDiscount: 8 } };
const fromPackage = { currency: 'OMR', price: 11 };

describe('originalOfLink', () => {
  it('the asked amount in the package currency wins (a discount stays exact)', () => {
    const asked = { amount: 11, currency: 'OMR' };
    expect(originalOfLink({ charged: 107, converted: fromQuote, asked })).toEqual({
      amount: 11,
      currency: 'OMR',
    });
  });

  it('a SAR ask that is the calculator price in SAR gives the calculator price', () => {
    const asked = { amount: 78, currency: 'SAR' };
    expect(originalOfLink({ charged: 78, converted: fromQuote, asked })).toEqual({
      amount: 8,
      currency: 'OMR',
    });
  });

  it('a SAR ask below the calculator price cannot be inverted: null', () => {
    const asked = { amount: 70, currency: 'SAR' };
    expect(originalOfLink({ charged: 70, converted: fromQuote, asked })).toBeNull();
  });

  it('a stored link: the package price when the charge is exactly its equivalent', () => {
    expect(originalOfLink({ charged: 107, converted: fromPackage })).toEqual({
      amount: 11,
      currency: 'OMR',
    });
  });

  it('a stored discounted link, an unconverted package or garbage: null', () => {
    expect(originalOfLink({ charged: 90, converted: fromPackage })).toBeNull();
    expect(originalOfLink({ charged: 107, converted: undefined })).toBeNull();
    expect(originalOfLink({ charged: 107, converted: { currency: 'XXX' } })).toBeNull();
  });
});
