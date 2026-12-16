import { priceChangedSchema, type QuoteResponse } from '@ab/money';
import { ApiError } from '@ab/web-kit';

/** The new quote of a `price_changed` refusal, else null. */
export function priceChangedQuote(error: unknown): QuoteResponse | null {
  const body = error instanceof ApiError ? priceChangedSchema.safeParse(error.body) : null;
  return body?.success ? body.data.quote : null;
}

/** The quote's price the admin saw, unless a typed custom price replaces it. */
export const expectedPricePart = (custom: { customPrice?: number }, shown: number | undefined) =>
  custom.customPrice === undefined && shown !== undefined ? { expectedPrice: shown } : {};
