import { describe, expect, it } from 'vitest';
import { priceList } from '../../price-list';
import { PRICE_TABLE_V1 } from '../../price-table';
import { aPriceTable } from '../../price-table/testing';
import { quote } from '../quote';

// docs/71 Part 4: every price reads the version it is given, never the bundled catalog.
const V2 = aPriceTable().raisedBy(10).build();
const sa = { country: 'SA', students: 1, discount: 0 } as const;

describe('quote reads the price version it is given', () => {
  it('a package: v1 180, v2 190', () => {
    const at = { ...sa, tier: 'standard', duration: 45 } as const;
    expect(quote({ ...at, table: PRICE_TABLE_V1 }).price).toBe(180);
    expect(quote({ ...at, table: V2 }).price).toBe(190);
  });

  it('a custom count uses the version starter rate below 28 and bulk from 28', () => {
    expect(quote({ ...sa, count: 8, duration: 30, table: V2 }).price).toBe(100);
    expect(quote({ ...sa, count: 28, duration: 30, table: V2 }).price).toBe(285);
  });

  it('the featured saving compares against the same version starter rate', () => {
    const bulk = quote({ ...sa, tier: 'bulk', duration: 30, table: V2 });
    expect(bulk.insteadOf).toBe(Math.ceil((100 / 8) * 28));
    expect(bulk.featured).toBe(true);
  });

  it('the list is the same version throughout', () => {
    const list = priceList({ ...sa, table: V2 });
    expect(list.weekly.price).toBe(155);
    expect(list.groups[0]?.packages[0]?.price).toBe(100);
  });
});
