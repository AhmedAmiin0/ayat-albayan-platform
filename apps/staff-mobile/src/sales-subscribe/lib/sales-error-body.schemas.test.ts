import { salesErrorBodySchema } from './sales-error-body.schemas';

test('reads the currency next to the code', () => {
  const body = salesErrorBodySchema.parse({ code: 'currency_mismatch', currency: 'SAR' });
  expect(body).toEqual({ code: 'currency_mismatch', currency: 'SAR', issues: [] });
});

test('a currency that is not text reads as absent', () => {
  expect(salesErrorBodySchema.parse({ currency: 5 }).currency).toBeUndefined();
});
