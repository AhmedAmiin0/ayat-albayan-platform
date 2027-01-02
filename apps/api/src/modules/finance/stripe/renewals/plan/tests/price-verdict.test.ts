import { describe, expect, it } from 'vitest';
import { priceVerdict, renewalInput } from '@/modules/finance/stripe/renewals/plan/price-verdict';
import { aPackage, aQuote } from '@/modules/finance/stripe/renewals/tests/renewal.builder';

const source = aPackage().price_source;
/** 8 rials as the card charges them. */
const rials = aQuote({ price: 8, total: 8, afterDiscount: 8, currency: 'OMR', country: 'OM' });
const inRiyals = aQuote({
  afterDiscount: 78,
  country: 'OM',
  converted_from: { currency: 'OMR', quote: rials, usd_per_unit: 2.6008, sar_per_usd: 3.75 },
});

describe('priceVerdict: the platform writes by itself only at the price the family knows', () => {
  it('the same lessons, length and price: send', () => {
    expect(priceVerdict(aPackage(), aQuote())).toBe('send');
  });

  it.each([
    ['a refused quote', aPackage(), null],
    ['another price', aPackage({ price: 110 }), aQuote()],
    ['another currency with the same number', aPackage({ currency: 'AED' }), aQuote()],
    ['another length', aPackage({ duration: 30 }), aQuote()],
    ['10 lessons sold at the price of 8', aPackage({ lessons_total: 10 }), aQuote()],
  ])('%s: price', (_name, finished, quote) => {
    expect(priceVerdict(finished, quote)).toBe('price');
  });

  it('a fraction lost in the arithmetic is no other price', () => {
    const finished = aPackage({ price: 0.3 });
    expect(priceVerdict(finished, aQuote({ afterDiscount: 0.1 + 0.2 }))).toBe('send');
  });
});

describe('priceVerdict for Oman: the card charges riyals, the family knows rials', () => {
  const sold = (over: Parameters<typeof aPackage>[0]) => priceVerdict(aPackage(over), inRiyals);
  const converted = (price: number) => ({
    price,
    price_source: { ...source, converted_from: inRiyals.converted_from },
  });

  it('sold at 8 rials, quoted 78 riyals for the same 8 rials: send', () => {
    expect(sold({ price: 8, currency: 'OMR' })).toBe('send');
  });

  it('sold by card at 78 riyals for 8 rials: send', () => {
    expect(sold(converted(78))).toBe('send');
  });

  it('sold by card, quoted in rials again: the rials are compared', () => {
    expect(priceVerdict(aPackage(converted(78)), rials)).toBe('send');
    expect(priceVerdict(aPackage(converted(70)), rials)).toBe('price');
  });

  it('sold at another number of rials: price', () => {
    expect(sold({ price: 7, currency: 'OMR' })).toBe('price');
  });
});

describe('renewalInput: what the calculator is asked', () => {
  it('a package asks for its size, length, discount and country', () => {
    const finished = aPackage({ price_source: { ...source, discount: 10 } });
    const asked = { tier: 'starter', duration: 45, discount: 10, country: 'SA' };
    expect(renewalInput(finished)).toEqual(asked);
  });

  it('a custom count asks for its lessons; no country is the guardian’s', () => {
    const finished = aPackage({ package: null, lessons_total: 10, price_source: {} });
    expect(renewalInput(finished)).toEqual({ count: 10, duration: 45, discount: 0 });
  });

  it('the weekly package keeps its 90 minutes', () => {
    const weekly = { package: 'weekly', lessons: 4, duration: 90, discount: 0, country: 'SA' };
    const finished = aPackage({ lessons_total: 4, duration: 90, price_source: weekly });
    expect(renewalInput(finished)).toMatchObject({ tier: 'weekly', duration: 90 });
  });

  it('a length that is no longer sold asks for nothing', () => {
    const price_source = { ...source, duration: 50 };
    expect(renewalInput(aPackage({ duration: 50, price_source }))).toBeNull();
  });

  it('a discount a person typed is not offered again, so its price differs', () => {
    const finished = aPackage({ price: 108.6, price_source: { ...source, discount: 9.5 } });
    expect(renewalInput(finished)).toMatchObject({ discount: 0 });
    expect(priceVerdict(finished, aQuote())).toBe('price');
  });
});
