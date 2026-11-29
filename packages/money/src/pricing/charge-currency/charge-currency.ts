import { z } from 'zod';
import type { ChargeQuote, PackageCharge } from './charge-currency.types';
import { CURRENCY_ISOS, SAR_PER_USD_PEG, type CurrencyIso } from '../currency';
import type { QuoteResponse } from '../quote/quote.schemas';

const currencyEnum = z.enum(CURRENCY_ISOS);

/** Fixed pegs: USD per unit (1 USD = SAR_PER_USD_PEG SAR). null = no peg, no conversion. */
const USD_PER_UNIT = z
  .record(currencyEnum, z.number().nullable())
  .readonly()
  .decode({ USD: 1, OMR: 2.6008, KWD: 3.2531, SAR: null, AED: null, QAR: null });

/** What cannot be charged when Stripe's country spec cannot be read. */
export const CHARGE_FALLBACK_UNSUPPORTED: ReadonlySet<CurrencyIso> = new Set(['OMR']);

/** The currency a card link falls back to when the account cannot charge the package's own. */
export const CHARGE_FALLBACK_CURRENCY = 'SAR' satisfies CurrencyIso;

const wholeRiyals = (amount: number, usdPerUnit: number): number =>
  Math.round(amount * usdPerUnit * SAR_PER_USD_PEG);

/** `amount` of `from` in whole riyals at the fixed pegs; null when `from` has no peg. */
export function sarEquivalent(amount: number, from: CurrencyIso): number | null {
  if (from === CHARGE_FALLBACK_CURRENCY) return amount;
  const usd = USD_PER_UNIT[from];
  return usd === null ? null : wholeRiyals(amount, usd);
}

const cents = (n: number): number => Math.round(n * 100) / 100;

/**
 * The quote in SAR: every amount at the fixed pegs in whole riyals, the original quote and the pegs
 * kept in converted_from. null when its currency has no peg (the caller refuses the link).
 */
export function chargeQuote(quote: QuoteResponse): ChargeQuote | null {
  const from = currencyEnum.parse(quote.currency);
  const usd = USD_PER_UNIT[from];
  if (usd === null) return null;
  const sar = (amount: number) => wholeRiyals(amount, usd);
  const afterDiscount = sar(quote.afterDiscount);
  return {
    ...quote,
    currency: CHARGE_FALLBACK_CURRENCY,
    price: sar(quote.price),
    total: sar(quote.total),
    discount: sar(quote.discount),
    afterDiscount,
    perLesson: cents(afterDiscount / Math.max(quote.lessons, 1)),
    insteadOf: quote.insteadOf === null ? null : sar(quote.insteadOf),
    fx: null,
    converted_from: { currency: from, quote, usd_per_unit: usd, sar_per_usd: SAR_PER_USD_PEG },
  };
}

/**
 * An existing package's price, currency and source as the SAR charge writes them, the original
 * price and pegs kept in converted_from. null when its currency is SAR already, has no peg or is unknown.
 */
export function chargePackage(pkg: {
  price: number;
  currency: string;
  price_source: Record<string, unknown>;
}): PackageCharge | null {
  const from = currencyEnum.safeParse(pkg.currency);
  const usd = from.success ? USD_PER_UNIT[from.data] : null;
  if (!from.success || usd === null) return null;
  const converted = { currency: from.data, price: pkg.price, usd_per_unit: usd };
  return {
    price: wholeRiyals(pkg.price, usd),
    currency: CHARGE_FALLBACK_CURRENCY,
    fx_rate: null,
    price_source: {
      ...pkg.price_source,
      currency: CHARGE_FALLBACK_CURRENCY,
      converted_from: { ...converted, sar_per_usd: SAR_PER_USD_PEG },
    },
  };
}
