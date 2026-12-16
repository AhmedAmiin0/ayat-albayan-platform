import { PRICE_TABLE_V1 } from '@ab/money';
import { aPriceTable } from '@ab/money/testing';
import { describe, expect, it } from 'vitest';
import { publicPricingOf } from '../public-pricing';
import { publicPricingSchema } from '../public-pricing.schemas';

const at = '2026-12-17T08:00:00.000Z';

describe('publicPricingOf (GET /public/pricing, docs/71 Part 4)', () => {
  it('v1 is the site data/pricing.ts shape with today numbers', () => {
    expect(publicPricingOf({ version: 1, published_at: at, data: PRICE_TABLE_V1 })).toEqual({
      version: 1,
      published_at: at,
      tiers: [
        { id: 'starter', sessions: 8, base: { '30': 90, '45': 120, '60': 160 } },
        { id: 'standard', sessions: 12, popular: true, base: { '30': 135, '45': 180, '60': 235 } },
        { id: 'premium', sessions: 16, base: { '30': 175, '45': 240, '60': 315 } },
        { id: 'bulk', sessions: 28, featured: true, base: { '30': 275, '45': 385, '60': 495 } },
      ],
      weekly: { sessions: 4, minutes: 90, base: 145 },
      monthly: { sessions: 20, daysPerWeek: 5, base: { '30': 210, '45': 285, '60': 375 } },
    });
  });

  it('a later version carries its own prices and number', () => {
    const v2 = publicPricingOf({
      version: 2,
      published_at: at,
      data: aPriceTable().raisedBy(10).build(),
    });
    expect(v2.version).toBe(2);
    expect(v2.weekly.base).toBe(155);
    expect(v2.tiers[0]?.base['30']).toBe(100);
  });

  it('parses with the contract, and never has a key the site does not know', () => {
    const v1 = publicPricingOf({ version: 1, published_at: at, data: PRICE_TABLE_V1 });
    expect(publicPricingSchema.strict().safeParse(v1).success).toBe(true);
    expect(Object.keys(v1.tiers[0] ?? {})).toEqual(['id', 'sessions', 'base']);
  });
});

describe('publicPricingSchema', () => {
  const v1 = publicPricingOf({ version: 1, published_at: at, data: PRICE_TABLE_V1 });

  it.each([
    ['a fractional version', { ...v1, version: 1.5 }],
    ['an unknown tier', { ...v1, tiers: [{ ...v1.tiers[0], id: 'gold' }] }],
    ['popular false', { ...v1, tiers: [{ ...v1.tiers[0], popular: false }] }],
    ['a missing 60', { ...v1, monthly: { ...v1.monthly, base: { '30': 1, '45': 2 } } }],
    ['a date without offset', { ...v1, published_at: '2026-12-17 08:00' }],
  ])('refuses %s', (_, bad) => {
    expect(publicPricingSchema.safeParse(bad).success).toBe(false);
  });
});
