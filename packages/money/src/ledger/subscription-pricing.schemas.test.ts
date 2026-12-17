import { describe, expect, it } from 'vitest';
import { subscriptionPricingSchema } from './subscription-pricing.schemas';

const parse = (v: unknown) => subscriptionPricingSchema.safeParse(v);

describe('subscriptionPricingSchema: the lesson length each package is sold at', () => {
  it('weekly opens on 90 minutes', () => {
    expect(parse({ tier: 'weekly' }).data).toEqual({ tier: 'weekly', duration: 90, discount: 0 });
  });

  it.each([30, 45, 60, 90])('weekly at %i minutes', (duration) => {
    expect(parse({ tier: 'weekly', duration }).data?.duration).toBe(duration);
  });

  it('every other package and a custom count open on 45 and refuse 90', () => {
    expect(parse({ tier: 'monthly' }).data?.duration).toBe(45);
    expect(parse({ count: 10 }).data?.duration).toBe(45);
    expect(parse({ tier: 'monthly', duration: 90 }).success).toBe(false);
    expect(parse({ count: 10, duration: 90 }).success).toBe(false);
  });

  it('refuses a length no package is sold at', () => {
    expect(parse({ tier: 'weekly', duration: 75 }).success).toBe(false);
  });
});
