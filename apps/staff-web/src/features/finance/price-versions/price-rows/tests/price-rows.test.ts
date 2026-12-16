import { PACKAGE_IDS, PRICE_TABLE_V1 } from '@ab/money';
import { aPriceTable } from '@ab/money/testing';
import { describe, expect, it } from 'vitest';
import { editableCells, priceRows } from '@/features/finance/price-versions/price-rows';

describe('priceRows: one row per package in site order, one cell per lesson length', () => {
  it('lists every package once, in the site order, with its lesson count', () => {
    const rows = priceRows(PRICE_TABLE_V1);
    expect(rows.map((r) => r.id)).toEqual([...PACKAGE_IDS]);
    expect(rows.find((r) => r.id === 'standard')?.lessons).toBe(12);
  });

  it('reads each SAR price from the table it is given, not from version 1', () => {
    const rows = priceRows(aPriceTable().raisedBy(10).build());
    const standard = rows.find((r) => r.id === 'standard');
    expect(standard?.cells.map((c) => c.amount)).toEqual([145, 190, 245, null]);
  });

  it('only weekly has a 90-minute price; the other rows leave that cell empty', () => {
    const rows = priceRows(PRICE_TABLE_V1);
    const ninety = rows.map((r) => r.cells.find((c) => c.minutes === 90)?.amount ?? null);
    expect(ninety).toEqual([null, null, null, null, 145, null]);
  });

  it('names the form field behind each price, and none for an empty cell', () => {
    const rows = priceRows(PRICE_TABLE_V1);
    const fields = (id: string) => rows.find((r) => r.id === id)?.cells.map((c) => c.field);
    expect(fields('premium')).toEqual([
      'data.tiers[2].base.30',
      'data.tiers[2].base.45',
      'data.tiers[2].base.60',
      null,
    ]);
    expect(fields('weekly')?.at(-1)).toBe('data.weekly.base.90');
    expect(fields('monthly')?.[0]).toBe('data.monthly.base.30');
  });
});

describe('editableCells: the prices a draft can change', () => {
  it('leaves out the empty cells, so only weekly offers a 90-minute field', () => {
    const rows = priceRows(PRICE_TABLE_V1);
    const minutes = (id: string) =>
      rows.filter((r) => r.id === id).flatMap(editableCells).map((c) => c.minutes);
    expect(minutes('starter')).toEqual([30, 45, 60]);
    expect(minutes('weekly')).toEqual([30, 45, 60, 90]);
  });
});
