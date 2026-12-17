import { describe, expect, it } from 'vitest';
import { MONTHLY, TIER_IDS, TIERS, WEEKLY } from '../../catalog';
import { priceTableSchema } from '../price-table.schemas';
import { PRICE_TABLE_V1 } from '../price-table.v1';

const withStarter30 = (n: number) => ({
  ...PRICE_TABLE_V1,
  tiers: PRICE_TABLE_V1.tiers.map((t) =>
    t.id === 'starter' ? { ...t, base: { ...t.base, 30: n } } : t,
  ),
});

describe('PRICE_TABLE_V1 (the seed of price_lists v1)', () => {
  it('is catalog.ts exactly', () => {
    expect(PRICE_TABLE_V1).toEqual({
      tiers: TIERS.map((t) => ({ ...t, base: { ...t.base } })),
      weekly: { lessons: WEEKLY.lessons, duration: WEEKLY.duration, base: { ...WEEKLY.base } },
      monthly: { lessons: MONTHLY.lessons, base: { ...MONTHLY.base } },
    });
  });

  it('pins every number of today', () => {
    expect(PRICE_TABLE_V1.tiers.map((t) => [t.id, t.lessons, t.base])).toEqual([
      ['starter', 8, { 30: 90, 45: 120, 60: 160 }],
      ['standard', 12, { 30: 135, 45: 180, 60: 235 }],
      ['premium', 16, { 30: 175, 45: 240, 60: 315 }],
      ['bulk', 28, { 30: 275, 45: 385, 60: 495 }],
    ]);
    expect(PRICE_TABLE_V1.weekly.base).toEqual({ 30: 45, 45: 60, 60: 80, 90: 145 });
    expect(PRICE_TABLE_V1.monthly.base).toEqual({ 30: 210, 45: 285, 60: 375 });
  });

  it('lists the tiers in the order of TIER_IDS', () => {
    expect(PRICE_TABLE_V1.tiers.map((t) => t.id)).toEqual([...TIER_IDS]);
    expect(TIERS.map((t) => t.id)).toEqual([...TIER_IDS]);
  });

  it('parses as a price table', () => {
    expect(priceTableSchema.parse(PRICE_TABLE_V1)).toEqual(PRICE_TABLE_V1);
  });
});

describe('priceTableSchema', () => {
  it('reads the jsonb keys "30"/"45"/"60" back as the table', () => {
    const json: unknown = JSON.parse(JSON.stringify(PRICE_TABLE_V1));
    expect(priceTableSchema.parse(json)).toEqual(PRICE_TABLE_V1);
  });

  it.each([0, -5, 12.5, Number.NaN])('refuses a base price of %d', (n) => {
    expect(priceTableSchema.safeParse(withStarter30(n)).success).toBe(false);
  });

  it('accepts a new whole price', () => {
    expect(priceTableSchema.parse(withStarter30(95)).tiers[0].base[30]).toBe(95);
  });

  it('keeps the lesson counts of the catalog', () => {
    const tiers = PRICE_TABLE_V1.tiers.map((t) => ({ ...t, lessons: t.lessons + 1 }));
    expect(priceTableSchema.safeParse({ ...PRICE_TABLE_V1, tiers }).success).toBe(false);
  });

  it('keeps the four tiers in site order', () => {
    const tiers = [...PRICE_TABLE_V1.tiers].reverse();
    expect(priceTableSchema.safeParse({ ...PRICE_TABLE_V1, tiers }).success).toBe(false);
  });

  it('refuses a missing duration', () => {
    const weekly = { ...PRICE_TABLE_V1.weekly, base: { 30: 45, 45: 60, 60: 80 } };
    expect(priceTableSchema.safeParse({ ...PRICE_TABLE_V1, weekly }).success).toBe(false);
  });

  it('keeps the popular and featured marks', () => {
    const marks = priceTableSchema.parse(PRICE_TABLE_V1).tiers.map((t) => [t.popular, t.featured]);
    expect(marks).toEqual([
      [undefined, undefined],
      [true, undefined],
      [undefined, undefined],
      [undefined, true],
    ]);
  });
});
