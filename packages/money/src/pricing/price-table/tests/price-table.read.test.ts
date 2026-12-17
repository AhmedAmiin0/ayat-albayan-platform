import { describe, expect, it } from 'vitest';
import { basePrice, tierOf } from '../price-table.read';
import { PRICE_TABLE_V1 } from '../price-table.v1';
import { aPriceTable } from '../testing';

const V2 = aPriceTable().raisedBy(10).build();

describe('basePrice (the SAR base of one package in one version)', () => {
  it.each([
    { tier: 'starter', duration: 30, v1: 90, v2: 100 },
    { tier: 'standard', duration: 45, v1: 180, v2: 190 },
    { tier: 'bulk', duration: 60, v1: 495, v2: 505 },
    { tier: 'monthly', duration: 45, v1: 285, v2: 295 },
  ] as const)('$tier $duration min: v1 $v1, v2 $v2', ({ v1, v2, ...p }) => {
    expect(basePrice(PRICE_TABLE_V1, p)).toBe(v1);
    expect(basePrice(V2, p)).toBe(v2);
  });

  it('weekly has its 90 minutes in each version', () => {
    expect(basePrice(PRICE_TABLE_V1, { tier: 'weekly', duration: 90 })).toBe(145);
    expect(basePrice(V2, { tier: 'weekly', duration: 90 })).toBe(155);
    expect(basePrice(V2, { tier: 'weekly', duration: 30 })).toBe(55);
  });
});

describe('tierOf', () => {
  it('finds a tier of the given table', () => {
    expect(tierOf(V2, 'starter').base[30]).toBe(100);
    expect(tierOf(PRICE_TABLE_V1, 'bulk').featured).toBe(true);
  });
});
