import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { discountOptions } from './discount-options';

describe('discountOptions', () => {
  it('labels a named discount from the catalogue', () => {
    expect(discountOptions([0])).toEqual([{ value: '0', label: t.pricing.discounts['0'] }]);
  });

  it('falls back to the bare percent for an unnamed discount', () => {
    expect(discountOptions([7])).toEqual([{ value: '7', label: '7%' }]);
  });

  it('returns no pills for no discounts', () => {
    expect(discountOptions([])).toEqual([]);
  });
});
