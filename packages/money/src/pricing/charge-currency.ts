import { z } from 'zod';
import type { ChargeQuote } from './charge-currency.types';
import { CURRENCY_ISOS, SAR_PER_USD_PEG, type CurrencyIso } from './currency';
import type { QuoteResponse } from './quote/quote.schemas';

const currencyEnum = z.enum(CURRENCY_ISOS);

/** Fixed pegs (owner): USD per unit; SAR is 1 USD = SAR_PER_USD_PEG. null = no peg, no conversion. */
const USD_PER_UNIT = z
  .record(currencyEnum, z.number().nullable())
  .readonly()
  .decode({ USD: 1, OMR: 2.6008, KWD: 3.2531, SAR: null, AED: null, QAR: null });

/** What cannot be charged when Stripe's country spec cannot be read. */
export const CHARGE_FALLBACK_UNSUPPORTED: ReadonlySet<CurrencyIso> = new Set(['OMR']);

/** The currency a card link falls back to when the account cannot charge the package's own. */
export const CHARGE_FALLBACK_CURRENCY = 'SAR' satisfies CurrencyIso;

/** `amount` of `from` in whole riyals at the fixed pegs; null when `from` has no peg. */
export function sarEquivalent(amount: number, from: CurrencyIso): number | null {
  if (from === CHARGE_FALLBACK_CURRENCY) return amount;
  const usd = USD_PER_UNIT[from];
  return usd === null ? null : Math.round(amount * usd * SAR_PER_USD_PEG);
}

const cents = (n: number): number => Math.round(n * 100) / 100;

/**
 * The quote in SAR: every amount at the fixed pegs in whole riyals, the original quote and the pegs
 * kept in converted_from. null when its currency has no peg (the caller refuses the link).
 */
export function chargeQuote(quote: QuoteResponse): ChargeQuote | null {
  const from = currencyEnum.parse(quote.currency);
  const sar = (amount: number) => sarEquivalent(amount, from);
  const afterDiscount = sar(quote.afterDiscount);
  const usd = USD_PER_UNIT[from];
  if (afterDiscount === null || usd === null) return null;
  return {
    ...quote,
    currency: CHARGE_FALLBACK_CURRENCY,
    price: sar(quote.price) ?? afterDiscount,
    total: sar(quote.total) ?? afterDiscount,
    discount: sar(quote.discount) ?? 0,
    afterDiscount,
    perLesson: cents(afterDiscount / Math.max(quote.lessons, 1)),
    insteadOf: quote.insteadOf === null ? null : sar(quote.insteadOf),
    fx: null,
    converted_from: { currency: from, quote, usd_per_unit: usd, sar_per_usd: SAR_PER_USD_PEG },
  };
}
