import { describe, expect, it } from 'vitest';
import { pricingPart, pricingTier } from '@/modules/finance/subscriptions/pricing-part';

const base = { duration: 30, discount: 0, country: undefined } as const;

describe('pricingPart', () => {
  it('keeps only the tier of a package pricing', () => {
    expect(pricingPart({ ...base, tier: 'starter' })).toEqual({ tier: 'starter' });
  });

  it('keeps only the count of a custom pricing', () => {
    expect(pricingPart({ ...base, count: 6 })).toEqual({ count: 6 });
  });
});

describe('pricingTier', () => {
  it('reads the tier of a package pricing', () => {
    expect(pricingTier({ ...base, tier: 'starter' })).toBe('starter');
  });

  it('is null for a custom count', () => {
    expect(pricingTier({ ...base, count: 6 })).toBeNull();
  });
});
