import { describe, expect, it } from 'vitest';
import {
  INITIAL_PRICING,
  packageChange,
  pricingBody,
  pricingLessons,
} from '@/features/finance/subscriptions/create/pricing-form/pricing-form';

describe('pricingBody: the length goes with the package', () => {
  it('weekly is sent at the length picked, 90 included', () => {
    const weekly = { ...INITIAL_PRICING, pkg: 'weekly' as const };
    expect(pricingBody({ ...weekly, duration: 90 })).toEqual({ tier: 'weekly', duration: 90, discount: 0 });
    expect(pricingBody({ ...weekly, duration: 30 })).toMatchObject({ tier: 'weekly', duration: 30 });
  });

  it('another package or a custom count is never sent at 90', () => {
    expect(pricingBody({ ...INITIAL_PRICING, duration: 90 })).toMatchObject({ tier: 'standard', duration: 45 });
    const custom = { ...INITIAL_PRICING, pkg: 'custom' as const, duration: 90 as const };
    expect(pricingBody(custom)).toMatchObject({ count: INITIAL_PRICING.count, duration: 45 });
  });
});

describe('no length chosen (the last package had one that is not sold)', () => {
  const open = { ...INITIAL_PRICING, duration: null };

  it('gives nothing to quote or save', () => {
    expect(pricingBody(open)).toBeNull();
    expect(pricingBody({ ...open, pkg: 'custom' })).toBeNull();
  });

  it('a package change keeps it open; the lesson count is known all the same', () => {
    expect(packageChange('weekly', null)).toEqual({ pkg: 'weekly', duration: null });
    expect(pricingLessons(open)).toBe(12);
    expect(pricingLessons({ ...open, pkg: 'custom', count: 99 })).toBe(60);
  });
});

describe('packageChange', () => {
  it('picking weekly opens on 90; leaving it falls back from 90 to 45', () => {
    expect(packageChange('weekly', 45)).toEqual({ pkg: 'weekly', duration: 90 });
    expect(packageChange('premium', 90)).toEqual({ pkg: 'premium', duration: 45 });
    expect(packageChange('premium', 60)).toEqual({ pkg: 'premium', duration: 60 });
  });
});
