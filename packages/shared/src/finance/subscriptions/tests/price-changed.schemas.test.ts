import { PRICE_TABLE_V1, quote } from '@ab/money';
import { describe, expect, it } from 'vitest';
import { priceChangedSchema } from '../subscriptions.schemas';

const fresh = {
  ...quote({
    table: PRICE_TABLE_V1,
    tier: 'starter',
    duration: 45,
    country: 'SA',
    students: 1,
    discount: 0,
  }),
  fx: null,
};

describe('priceChangedSchema: the 409 of a create whose shown price is out of date', () => {
  it('keeps the new quote the client shows instead', () => {
    const body = { code: 'price_changed', message: 'price_changed', quote: fresh };
    expect(priceChangedSchema.parse(body)).toEqual({ code: 'price_changed', quote: fresh });
  });

  it('another code or no quote is not this error', () => {
    expect(priceChangedSchema.safeParse({ code: 'duplicate', quote: fresh }).success).toBe(false);
    expect(priceChangedSchema.safeParse({ code: 'price_changed' }).success).toBe(false);
  });
});
