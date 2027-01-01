import { priceChangedSchema, type QuoteResponse } from '@ab/money';
import { ApiError, money, t } from '@ab/mobile-kit';

/** The new quote of a 409 price_changed (a version published since the quote), else null. */
export function priceChangedQuote(error: unknown): QuoteResponse | null {
  const parsed = error instanceof ApiError ? priceChangedSchema.safeParse(error.body) : null;
  return parsed?.success === true ? parsed.data.quote : null;
}

/** The price the user saw, sent so the API refuses a save priced by a newer version. */
export const expectedPriceOf = (
  q: Pick<QuoteResponse, 'afterDiscount'> | undefined,
): { expectedPrice?: number } => (q ? { expectedPrice: q.afterDiscount } : {});

/** What the save failure says for a moved price: the new one, then tap again; else null. */
export function priceChangedText(error: unknown): string | null {
  const fresh = priceChangedQuote(error);
  if (fresh === null) return null;
  const price = money(fresh.afterDiscount, fresh.currency);
  return t.subscriptions.mobile.priceChanged.replace('{price}', price);
}
