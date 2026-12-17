import { PRICE_TABLE_V1, type PriceTable } from '@ab/money';
import { aPriceTable } from '@ab/money/testing';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { hasBigChange, isStalePriceList, priceChanges } from '../price-diff';

const withStarter30 = (n: number): PriceTable => {
  const [a, b, c, d] = PRICE_TABLE_V1.tiers;
  return { ...PRICE_TABLE_V1, tiers: [{ ...a, base: { ...a.base, 30: n } }, b, c, d] };
};

describe('priceChanges: what a publish changes, cell by cell', () => {
  it('the same table changes nothing', () => {
    expect(priceChanges(PRICE_TABLE_V1, PRICE_TABLE_V1)).toEqual([]);
  });

  it('one edited price: package, minutes, old and new', () => {
    expect(priceChanges(PRICE_TABLE_V1, withStarter30(95))).toEqual([
      { pkg: 'starter', minutes: 30, from: 90, to: 95, big: false },
    ]);
  });

  it('every cell in site order, weekly with its 90 minutes', () => {
    const all = priceChanges(PRICE_TABLE_V1, aPriceTable().raisedBy(10).build());
    expect(all).toHaveLength(19);
    expect(all.map((c) => c.pkg).filter((p, i, a) => a.indexOf(p) === i)).toEqual([
      'starter',
      'standard',
      'premium',
      'bulk',
      'weekly',
      'monthly',
    ]);
    expect(all.find((c) => c.pkg === 'weekly' && c.minutes === 90)).toMatchObject({ to: 155 });
  });

  it.each([
    [117, false],
    [118, true],
    [63, false],
    [62, true],
    [1350, true],
  ])('90 → %d: big change %s (more than 30 %%)', (to, big) => {
    const [change] = priceChanges(PRICE_TABLE_V1, withStarter30(to));
    expect(change?.big).toBe(big);
    expect(hasBigChange(priceChanges(PRICE_TABLE_V1, withStarter30(to)))).toBe(big);
  });
});

describe('isStalePriceList', () => {
  it('reads the 409 a draft of an older version gets', () => {
    expect(isStalePriceList(new ApiError(409, { code: 'price_list_stale' }))).toBe(true);
    expect(isStalePriceList(new ApiError(409, { code: 'duplicate_open_package' }))).toBe(false);
    expect(isStalePriceList(new Error('x'))).toBe(false);
  });
});
