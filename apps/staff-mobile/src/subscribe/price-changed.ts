import { priceChangedSchema, type QuoteResponse } from '@ab/money';
import { ApiError } from '@ab/mobile-kit';

/** The new quote of a 409 price_changed (a version published since the quote), else null. */
export function priceChangedQuote(error: unknown): QuoteResponse | null {
  const parsed = error instanceof ApiError ? priceChangedSchema.safeParse(error.body) : null;
  return parsed?.success === true ? parsed.data.quote : null;
}

/** The price the user saw, sent so the API refuses a save priced by a newer version. */
export const expectedPriceOf = (q: QuoteResponse | undefined): { expectedPrice?: number } =>
  q ? { expectedPrice: q.afterDiscount } : {};
