import { ApiError } from '@ab/mobile-kit';
import { quote } from '@/subscribe/fixtures';
import { expectedPriceOf, priceChangedQuote } from '@/subscribe/price-changed';

const raised = { ...quote, afterDiscount: 200 };

test('a 409 price_changed gives its new quote', () => {
  const error = new ApiError(409, { code: 'price_changed', quote: raised });
  expect(priceChangedQuote(error)).toEqual(raised);
});

test.each([
  ['another 409', new ApiError(409, { code: 'duplicate_open_package', id: 'x' })],
  ['a price_changed without its quote', new ApiError(409, { code: 'price_changed' })],
  ['a network failure', new TypeError('Network request failed')],
])('%s gives null', (_name, error) => {
  expect(priceChangedQuote(error)).toBeNull();
});

test('the seen price is the quote after the discount; no quote sends none', () => {
  expect(expectedPriceOf({ ...quote, afterDiscount: 162 })).toEqual({ expectedPrice: 162 });
  expect(expectedPriceOf(undefined)).toEqual({});
});
