import { counted } from '@ab/core';
import {
  linkAmountProblem,
  type PaymentLinkQuoteView,
  type PaymentLinkStatus,
  type PaymentLinkView,
} from '@ab/shared';
import { equivalentSlots, linkMessageTemplate } from '@ab/client-core';
import { formatAmount, parseAmount, type StatusStyle } from '@ab/money';
import { ApiError, t, ltr, currencyName } from '@ab/mobile-kit';
import { fill } from '@/sales/sales';
import { planText } from '@/subscribe';

// Payment-link wording and checks (docs/30); pure, the API re-checks every amount.

const pl = t.paymentLinks;

/** «{amount} {currency}» lines: the isolated amount, the currency's name. */
const moneyValues = (amount: number, currency: string) => ({
  amount: ltr(formatAmount(amount)),
  currency: currencyName(currency),
});

export const referenceLine = (amount: number, currency: string): string =>
  fill(pl.referencePrice, moneyValues(amount, currency));
export const minLine = (amount: number, currency: string): string =>
  fill(pl.minAmount, moneyValues(amount, currency));
export const agreedLine = (amount: number, currency: string): string =>
  fill(pl.mobile.agreed, moneyValues(amount, currency));

interface Reference {
  /** The calculator price (the quote's afterDiscount). */
  reference: number;
  /** settings max_discount_pct; null = no cap. */
  maxDiscountPct: number | null;
}

type AmountCheck = { ok: true; amount: number } | { ok: false; error: string };

/** The agreed amount: a positive number (≤ 2 decimals, Arabic digits too), not below the admin's minimum. */
export function checkAmount(text: string, ref: Reference): AmountCheck {
  const amount = parseAmount(text);
  if (amount === null) return { ok: false, error: t.salesMoney.error.amount };
  if (linkAmountProblem({ amount, reference: ref.reference, maxDiscountPct: ref.maxDiscountPct })) {
    return { ok: false, error: pl.error.discount_too_large };
  }
  return { ok: true, amount };
}

/**
 * The lines under a new package's price: its plan and, when converted to SAR, the note saying
 * so. An open package keeps its own price and currency, so it has none.
 */
export const priceNotes = (data: PaymentLinkQuoteView, fresh: boolean): string[] =>
  fresh ? [planText(data.quote), ...convertedNotes(data)] : [];

const format = { amount: (n: number) => ltr(formatAmount(n)), currency: currencyName };

/** Both amounts when the quote carries its original; the bare note from an older API. */
function convertedNotes(data: PaymentLinkQuoteView): string[] {
  const { afterDiscount, currency } = data.quote;
  const slots = equivalentSlots(
    { amount: afterDiscount, currency, original: data.original },
    format,
  );
  const note = slots ? fill(pl.convertedAmounts, slots) : pl.convertedNote;
  return data.converted_from === null ? [] : [note];
}

/** Both amounts of a converted link («11 = 107» in their currencies), else the amount alone. */
export function amountText(
  link: Pick<PaymentLinkView, 'amount' | 'currency' | 'original'>,
): string {
  const slots = equivalentSlots(link, format);
  return slots
    ? fill(pl.equalAmounts, slots)
    : `${format.amount(link.amount)} ${currencyName(link.currency)}`;
}

/** The chat text she sends herself: the localized message with the platform link (never sent for her). */
export function linkMessage(link: PaymentLinkView): string {
  const template = linkMessageTemplate(link, { plain: pl.message, converted: pl.messageConverted });
  const equivalent = equivalentSlots(link, format);
  return fill(template, {
    student: link.student.name,
    lessons: counted(t.schedule.lessonCount, link.lessons),
    amount: formatAmount(link.amount),
    currency: currencyName(link.currency),
    ...equivalent,
    url: link.url,
  });
}

// The package's refusals (duplicate_open_package, renewal_overlaps_current…) are worded in
// salesMoney.error; a link's own codes win.
const errors: Record<string, string | undefined> = { ...t.salesMoney.error, ...pl.error };

/** The API's `{ code }` in her words (currency_mismatch names the package's), else `fallback`. */
export function linkErrorText(error: unknown, fallback: string = pl.error.generic): string {
  const body: unknown = error instanceof ApiError ? error.body : null;
  if (typeof body !== 'object' || body === null) return fallback;
  const code: unknown = Reflect.get(body, 'code');
  const text = typeof code === 'string' ? errors[code] : undefined;
  if (text === undefined) return fallback;
  const currency: unknown = Reflect.get(body, 'currency');
  return typeof currency === 'string' ? text.replace('{currency}', currency) : text;
}

/** Status grammar (docs/07 §6): paid is settled; open waits on the family; expired / cancelled stopped. */
export const linkStatusStyle: Record<PaymentLinkStatus, StatusStyle> = {
  open: { tone: 'neutral', glyph: 'hollow' },
  paid: { tone: 'ok', glyph: 'fill' },
  expired: { tone: 'neutral', glyph: 'struck' },
  cancelled: { tone: 'neutral', glyph: 'struck' },
};
