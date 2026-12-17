import { describe, expect, it } from 'vitest';
import { PRICE_TABLE_V1, quote } from '../pricing';
import { priceChangedSchema } from './price-changed.schemas';

const fresh = {
  ...quote({
    table: PRICE_TABLE_V1,
    tier: 'bulk',
    duration: 45,
    country: 'SA',
    students: 1,
    discount: 0,
  }),
  fx: null,
};

describe('priceChangedSchema (409 on POST /subscriptions, docs/71 Part 4)', () => {
  it('reads the new quote the user must confirm', () => {
    const body = priceChangedSchema.parse({ code: 'price_changed', quote: fresh });
    expect(body.quote.afterDiscount).toBe(fresh.afterDiscount);
  });

  it('is not another 409', () => {
    expect(priceChangedSchema.safeParse({ code: 'duplicate_open_package', id: 'x' }).success).toBe(
      false,
    );
  });
});
