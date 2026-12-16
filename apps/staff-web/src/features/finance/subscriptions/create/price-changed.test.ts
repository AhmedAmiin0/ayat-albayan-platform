import { ApiError } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { expectedPricePart, priceChangedQuote } from './price-changed';

const QUOTE = WEEKLY.price_source;

describe('priceChangedQuote: the new quote of a 409 price_changed', () => {
  it('reads the quote of a price_changed refusal', () => {
    const error = new ApiError(409, { code: 'price_changed', quote: QUOTE });
    expect(priceChangedQuote(error)).toEqual(QUOTE);
  });

  it.each([
    ['another code', new ApiError(409, { code: 'open_package', quote: QUOTE })],
    ['no quote', new ApiError(409, { code: 'price_changed' })],
    ['not an API error', new Error('offline')],
    ['nothing', null],
  ])('%s is not a price change', (_name, error) => {
    expect(priceChangedQuote(error)).toBeNull();
  });
});

describe('expectedPricePart: the price the form showed goes with the body', () => {
  it('the quote shown, when the price is the quote', () => {
    expect(expectedPricePart({}, 145)).toEqual({ expectedPrice: 145 });
  });

  it('nothing with a custom price, or before a quote came', () => {
    expect(expectedPricePart({ customPrice: 120 }, 145)).toEqual({});
    expect(expectedPricePart({}, undefined)).toEqual({});
  });
});
