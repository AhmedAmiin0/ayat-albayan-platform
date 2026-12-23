import { describe, expect, it } from 'vitest';
import type { QuoteResponse } from '../quote/quote.schemas';
import {
  CHARGE_FALLBACK_UNSUPPORTED,
  chargePackage,
  chargeQuote,
  sarEquivalent,
} from './charge-currency';

describe('sarEquivalent (card links in a currency the account cannot charge)', () => {
  it('1 OMR = 2.6008 USD = 9.753 SAR, in whole riyals', () => {
    expect(sarEquivalent(8, 'OMR')).toBe(78);
    expect(sarEquivalent(1, 'OMR')).toBe(10);
    expect(sarEquivalent(12.5, 'OMR')).toBe(122);
  });

  it('1 KWD = 3.2531 USD, 1 USD = 3.75 SAR', () => {
    expect(sarEquivalent(10, 'KWD')).toBe(122);
    expect(sarEquivalent(100, 'USD')).toBe(375);
  });

  it('SAR is itself; a currency with no peg has no equivalent', () => {
    expect(sarEquivalent(78, 'SAR')).toBe(78);
    expect(sarEquivalent(9, 'AED')).toBeNull();
    expect(sarEquivalent(9, 'QAR')).toBeNull();
  });

  it('the static fallback names only OMR', () => {
    expect([...CHARGE_FALLBACK_UNSUPPORTED]).toEqual(['OMR']);
  });
});

const OMR_QUOTE: QuoteResponse = {
  package: 'weekly',
  lessons: 8,
  duration: 45,
  country: 'OM',
  currency: 'OMR',
  price: 10,
  students: 1,
  total: 10,
  discount: 20,
  afterDiscount: 8,
  perLesson: 1,
  insteadOf: 12,
  savingsPct: 33,
  popular: false,
  featured: false,
  fx: null,
};

describe('chargeQuote (the quote in the currency the card is charged in)', () => {
  it('8 OMR becomes 78 SAR and keeps the original quote and the pegs for price_source', () => {
    const q = chargeQuote(OMR_QUOTE);
    expect(q).toMatchObject({ currency: 'SAR', afterDiscount: 78, perLesson: 9.75, fx: null });
    expect(q?.converted_from).toEqual({
      currency: 'OMR',
      quote: OMR_QUOTE,
      usd_per_unit: 2.6008,
      sar_per_usd: 3.75,
    });
  });

  it('the discount is a percent, so it keeps its number while the amounts become riyals', () => {
    const off = { ...OMR_QUOTE, price: 11, total: 11, discount: 10, afterDiscount: 10 };
    expect(chargeQuote(off)).toMatchObject({ total: 107, discount: 10, afterDiscount: 98 });
  });

  it('a currency with no peg cannot be converted', () => {
    expect(chargeQuote({ ...OMR_QUOTE, currency: 'QAR' })).toBeNull();
  });
});

describe('chargePackage (an existing package charged in SAR)', () => {
  const omr = { price: 8, currency: 'OMR', price_source: { source: 'quote', currency: 'OMR' } };

  it('converts the price at the pegs and keeps the original in price_source', () => {
    expect(chargePackage(omr)).toEqual({
      price: 78,
      currency: 'SAR',
      fx_rate: null,
      price_source: {
        source: 'quote',
        currency: 'SAR',
        converted_from: { currency: 'OMR', price: 8, usd_per_unit: 2.6008, sar_per_usd: 3.75 },
      },
    });
  });

  it('a currency with no peg cannot be converted: null', () => {
    expect(chargePackage({ ...omr, currency: 'AED' })).toBeNull();
    expect(chargePackage({ ...omr, currency: 'SAR' })).toBeNull();
    expect(chargePackage({ ...omr, currency: 'XXX' })).toBeNull();
  });
});
