import { equivalentSlots } from '@ab/client-core';
import { formatAmount } from '@ab/money';
import { renewalVerdictSchema, type RenewalPreviewRow, type RenewalVerdict } from '@ab/shared';
import { dateText } from '@ab/time';
import { z } from 'zod';
import { currencySymbol, locale, moneyText, t, viewerZone } from '@ab/web-kit';
import { fillText } from '@/features/messaging/notification-rules/rule-text';

const P = t.paymentLinks;
const WORDS = { ...P.auto.why, ...P.auto.preview };

export const verdictWords = (verdict: RenewalVerdict): string => WORDS[verdict];

/** The shape says the state (docs/07 §6), the colour only confirms it. */
const LOOKS = {
  goes: { shape: 'fill', className: 'text-ok' },
  done: { shape: 'fill', className: 'text-ink-2' },
  ended: { shape: 'struck', className: 'text-ink-2' },
  asks: { shape: 'hollow', className: 'text-act' },
} as const;

/** The message goes, nothing is left to do, the student is gone, or a person decides. */
const lookOf = z
  .record(renewalVerdictSchema, z.enum(['goes', 'done', 'ended', 'asks']))
  .readonly()
  .decode({
    ...{ send: 'goes', came_back: 'done', renewed: 'done', already_written: 'done' },
    ...{ left: 'ended', paused: 'asks', maybe_written: 'asks', unpaid_package: 'asks' },
    ...{ owes: 'asks', sent_file: 'asks', opted_out: 'asks', says_paid: 'asks', said_no: 'asks' },
    ...{ lesson_open: 'asks', not_ready: 'asks', price: 'asks' },
  });

export const stateOf = (verdict: RenewalVerdict): keyof typeof LOOKS => lookOf[verdict];

export const verdictLook = (verdict: RenewalVerdict) => LOOKS[stateOf(verdict)];

const day = (iso: string): string =>
  dateText(new Date(iso), { tz: viewerZone(), locale }, { dateStyle: 'medium' });

export const endedText = (row: Pick<RenewalPreviewRow, 'ended_at'>): string =>
  fillText(t.subscriptions.endedAt, { date: day(row.ended_at) });

export const lastPriceText = (
  row: Pick<RenewalPreviewRow, 'last_price' | 'last_currency'>,
): string => moneyText(row.last_price, row.last_currency);

const format = { amount: formatAmount, currency: currencySymbol };

/** Today's price, beside its equivalent when the card charges another currency. */
export function newPriceText({
  amount,
  currency,
  original,
}: Pick<RenewalPreviewRow, 'amount' | 'currency' | 'original'>): string | null {
  if (amount === null || currency === null) return null;
  const both = equivalentSlots({ amount, currency, original }, format);
  return both ? fillText(P.equalAmounts, both) : moneyText(amount, currency);
}
