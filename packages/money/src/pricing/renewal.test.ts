import { PRICE_TABLE_V1 } from './price-table';
import { describe, expect, it } from 'vitest';
import { quote, type QuoteOptions, type QuoteResponse } from './quote';
import { DEFAULT_RENEWAL_PRICING, renewalPricing, type LastPackage } from './renewal';

const source = (o: QuoteOptions): QuoteResponse => ({ ...quote(o), fx: null });

const WEEKLY: LastPackage = {
  duration: 90,
  lessons_total: 4,
  price_source: source({
    table: PRICE_TABLE_V1,
    tier: 'weekly',
    duration: 90,
    country: 'SA',
    students: 1,
    discount: 0,
  }),
};

describe('renewalPricing («جدّد الاشتراك» from the last package)', () => {
  it('no last package: the calculator defaults', () => {
    expect(renewalPricing(null)).toEqual(DEFAULT_RENEWAL_PRICING);
    expect(renewalPricing(undefined)).toEqual(DEFAULT_RENEWAL_PRICING);
  });

  it('a tier keeps its tier, duration, discount and country', () => {
    const last = {
      ...WEEKLY,
      duration: 60 as const,
      price_source: source({
        table: PRICE_TABLE_V1,
        tier: 'premium',
        duration: 60,
        country: 'AE',
        students: 1,
        discount: 10,
      }),
    };
    expect(renewalPricing(last)).toEqual({
      pkg: 'premium',
      count: DEFAULT_RENEWAL_PRICING.count,
      duration: 60,
      discount: 10,
      country: 'AE',
    });
  });

  it('a card link charged in SAR renews at the percent it was sold with, not at saved riyals', () => {
    const terms = { table: PRICE_TABLE_V1, tier: 'weekly', duration: 45, country: 'OM' } as const;
    const sold = source({ ...terms, students: 1, discount: 10 });
    const last = (discount: number) => ({
      ...WEEKLY,
      price_source: { ...sold, currency: 'SAR', discount, converted_from: { quote: sold } },
    });
    expect([98, 146, 10].map((d) => renewalPricing(last(d)).discount)).toEqual([10, 10, 10]);
  });

  it('a package converted by its price alone has no kept quote: its own discount stands', () => {
    const own = source({ table: PRICE_TABLE_V1, tier: 'weekly', duration: 45, country: 'OM', students: 1, discount: 15 });
    const price_source = { ...own, currency: 'SAR', converted_from: { currency: 'OMR', price: 8 } };
    expect(renewalPricing({ ...WEEKLY, price_source }).discount).toBe(15);
  });

  it('a custom count keeps the count; a USD quote leaves the country to the guardian', () => {
    const last = {
      ...WEEKLY,
      price_source: source({
        table: PRICE_TABLE_V1,
        count: 14,
        duration: 30,
        country: null,
        usdRate: 3.75,
        students: 1,
        discount: 0,
      }),
    };
    expect(renewalPricing(last)).toEqual({
      pkg: 'custom',
      count: 14,
      duration: 30,
      discount: 0,
      country: '',
    });
  });

  it('weekly keeps weekly and its length, 90 included', () => {
    expect(renewalPricing(WEEKLY)).toMatchObject({ pkg: 'weekly', duration: 90, country: 'SA' });
    const short = source({
      table: PRICE_TABLE_V1,
      tier: 'weekly',
      duration: 45,
      country: 'SA',
      students: 1,
      discount: 0,
    });
    expect(renewalPricing({ ...WEEKLY, duration: 45, price_source: short }).duration).toBe(45);
  });

  it('a package of a length that is not sold renews with none, never with the usual one', () => {
    const bare = { package: 'weekly', lessons: 4 } as unknown as QuoteResponse;
    expect(renewalPricing({ ...WEEKLY, duration: 50, price_source: bare }).duration).toBeNull();
    const later = { package: 'standard', duration: 40 } as unknown as QuoteResponse;
    const forty = { ...WEEKLY, duration: 40, lessons_total: 8, price_source: later };
    expect(renewalPricing(forty)).toMatchObject({ pkg: 'standard', duration: null });
    const imported = { ...forty, price_source: 'tier' as unknown as QuoteResponse };
    expect(renewalPricing(imported)).toMatchObject({ pkg: 'custom', count: 8, duration: null });
  });

  it('a 90-minute row of another package renews at 45: only weekly has a 90-minute price', () => {
    const premium = source({
      table: PRICE_TABLE_V1,
      tier: 'premium',
      duration: 60,
      country: 'SA',
      students: 1,
      discount: 0,
    });
    const last = { ...WEEKLY, price_source: { ...premium, duration: 90 } };
    expect(renewalPricing(last)).toMatchObject({ pkg: 'premium', duration: 45 });
  });

  it('an unusable quote (an imported row): a custom package of its lesson count, clamped', () => {
    const last = {
      ...WEEKLY,
      duration: 30 as const,
      lessons_total: 12,
      price_source: 'tier' as unknown as QuoteResponse,
    };
    expect(renewalPricing(last)).toEqual({
      pkg: 'custom',
      count: 12,
      duration: 30,
      discount: 0,
      country: '',
    });
    expect(renewalPricing({ ...last, lessons_total: 500 }).count).toBe(60);
  });
});
