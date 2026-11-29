import { lessonsOf } from '@ab/money';
import { describe, expect, it } from 'vitest';
import { pricingLessons } from './pricing-form';

describe('pricingLessons', () => {
  it("reads a tier's lessons from the catalogue", () => {
    expect(pricingLessons({ tier: 'standard', duration: 30, discount: 0 })).toBe(
      lessonsOf('standard'),
    );
  });

  it('reads a custom package as its count', () => {
    expect(pricingLessons({ count: 7, duration: 30, discount: 0 })).toBe(7);
  });
});
