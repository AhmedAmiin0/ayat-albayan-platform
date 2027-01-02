import { PRICE_TABLE_V1 } from '../../price-table';
import { describe, expect, it } from 'vitest';
import { PRICING_DURATIONS } from '../../catalog';
import { quote } from '../../quote';
import { ROUNDING_MODES } from '../../quote/rounding.schemas';
import { priceList } from '../price-list';
import type { PriceListOptions } from '../price-list.types';

const base = {
  table: PRICE_TABLE_V1,
  country: 'SA',
  students: 1,
  discount: 0,
} satisfies PriceListOptions;
const PER_DURATION = ['starter', 'standard', 'premium', 'bulk', 'weekly', 'monthly'] as const;

const after = (o: PriceListOptions): number[][] =>
  priceList(o).groups.map((g) => g.packages.map((q) => q.afterDiscount));

describe('priceList — the whole list of one country (docs/08 §3b)', () => {
  it('SA: 30, 45 and 60 minutes, all six packages each in site order, then weekly at 90', () => {
    const list = priceList({ ...base, table: PRICE_TABLE_V1 });
    expect(list).toMatchObject({ country: 'SA', currency: 'SAR', students: 1, discount: 0 });
    expect(list.groups.map((g) => g.duration)).toEqual([...PRICING_DURATIONS]);
    for (const group of list.groups) {
      expect(group.packages.map((q) => q.package)).toEqual([...PER_DURATION]);
      expect(group.packages.map((q) => q.duration)).toEqual(Array(6).fill(group.duration));
    }
    expect(after({ ...base, table: PRICE_TABLE_V1 })).toEqual([
      [90, 135, 175, 275, 45, 210],
      [120, 180, 240, 385, 60, 285],
      [160, 235, 315, 495, 80, 375],
    ]);
  });

  it('weekly is also listed at 90 minutes, the one length no group has', () => {
    const list = priceList({ ...base, table: PRICE_TABLE_V1 });
    expect(list.weekly).toMatchObject({ package: 'weekly', lessons: 4, duration: 90, price: 145 });
    const grouped = list.groups.flatMap((g) => g.packages.map((q) => q.package));
    expect(grouped.filter((id) => id === 'weekly')).toHaveLength(3);
    expect(grouped).toHaveLength(18);
  });

  it('KW divides by 10 and keeps its currency on every price', () => {
    const list = priceList({ ...base, country: 'kw' });
    expect([list.country, list.currency]).toEqual(['KW', 'KWD']);
    expect(after({ ...base, country: 'kw' })[1]).toEqual([12, 18, 24, 39, 6, 29]);
    expect(list.weekly.afterDiscount).toBe(15);
    expect(new Set(list.groups.flatMap((g) => g.packages.map((q) => q.currency)))).toEqual(
      new Set(['KWD']),
    );
  });

  it('another country is USD through the given rate', () => {
    const list = priceList({ ...base, country: 'EG', usdRate: 0.25 });
    expect([list.country, list.currency]).toEqual([null, 'USD']);
    expect(after({ ...base, country: 'EG', usdRate: 0.25 })[1]).toEqual([30, 45, 60, 97, 15, 72]);
    expect(list.weekly.afterDiscount).toBe(37);
  });

  it('no country at all is USD too, and needs the rate', () => {
    expect(priceList({ ...base, country: null, usdRate: 0.25 }).currency).toBe('USD');
    expect(
      priceList({ table: PRICE_TABLE_V1, students: 1, discount: 0, usdRate: 0.25 }).currency,
    ).toBe('USD');
    expect(() => priceList({ ...base, country: 'EG' })).toThrow(/usdRate/);
  });

  it('students multiply and the discount applies, on every price', () => {
    const o = { ...base, students: 2, discount: 10 };
    const list = priceList({ ...o, table: PRICE_TABLE_V1 });
    expect([list.students, list.discount]).toEqual([2, 10]);
    expect(after({ ...o, table: PRICE_TABLE_V1 })).toEqual([
      [162, 243, 315, 495, 81, 378],
      [216, 324, 432, 693, 108, 513],
      [288, 423, 567, 891, 144, 675],
    ]);
    expect(list.weekly.afterDiscount).toBe(261);
  });

  it('keeps a fractional percent as chosen', () => {
    const list = priceList({ ...base, discount: 12.5 });
    expect(list.discount).toBe(12.5);
    expect(after({ ...base, discount: 12.5 })[1]).toEqual([105, 158, 210, 337, 53, 249]);
  });
});

describe('priceList — rounding', () => {
  // 5 % of SA at 30 minutes: 85.5, 128.25, 166.25, 261.25, 42.75, 199.5; weekly at 90: 137.75.
  const o = { ...base, discount: 5 };

  it.each([
    ['nearest', [86, 128, 166, 261, 43, 200], 138],
    ['up', [86, 129, 167, 262, 43, 200], 138],
    ['down', [85, 128, 166, 261, 42, 199], 137],
  ] as const)('%s', (rounding, thirty, weekly) => {
    const list = priceList({ ...o, rounding });
    expect(list.groups[0]?.packages.map((q) => q.afterDiscount)).toEqual(thirty);
    expect(list.weekly.afterDiscount).toBe(weekly);
  });

  it('no rounding given is nearest', () => {
    expect(priceList({ ...o, table: PRICE_TABLE_V1 })).toEqual(
      priceList({ ...o, rounding: 'nearest' }),
    );
  });

  it('with no discount every mode gives the same list', () => {
    const lists = ROUNDING_MODES.map((rounding) => priceList({ ...base, rounding }));
    expect(lists[1]).toEqual(lists[0]);
    expect(lists[2]).toEqual(lists[0]);
  });
});

describe('priceList — a list price is the single quote for the same choice', () => {
  const PLACES = [{ country: 'SA' }, { country: 'OM' }, { country: 'EG', usdRate: 0.266667 }];
  const PICKS = [
    { students: 1, discount: 0 },
    { students: 3, discount: 15 },
    { students: 6, discount: 33.3 },
  ];
  const choices = ROUNDING_MODES.flatMap((rounding) =>
    PLACES.flatMap((place) => PICKS.map((pick) => ({ ...place, ...pick, rounding }))),
  );

  it.each(choices)('$country, $students at $discount %, rounding $rounding', (o) => {
    const list = priceList({ ...o, table: PRICE_TABLE_V1 });
    const singles = PRICING_DURATIONS.map((duration) => ({
      duration,
      packages: PER_DURATION.map((tier) => quote({ ...o, table: PRICE_TABLE_V1, tier, duration })),
    }));
    expect(list.groups).toEqual(singles);
    expect(list.weekly).toEqual(
      quote({ table: PRICE_TABLE_V1, ...o, tier: 'weekly', duration: 90 }),
    );
  });

  it('covers every rounding mode, place and pick', () => {
    expect(choices).toHaveLength(27);
  });
});
