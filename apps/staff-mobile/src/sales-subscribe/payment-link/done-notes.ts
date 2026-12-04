import type { PaymentLinkStatus } from '@ab/shared';
import { t } from '@ab/mobile-kit';

const pl = t.paymentLinks;

interface DoneInput {
  /** How Stripe came back: 'done' (wait for the webhook) or 'cancelled'. */
  r: string | undefined;
  status: PaymentLinkStatus;
  timedOut: boolean;
}

const isText = (note: string | undefined): note is string => note !== undefined;

function returnNote(r: string | undefined, stuck: boolean): string | undefined {
  const notes = new Map([
    ['cancelled', pl.pay.cancelTitle],
    ['done', stuck ? pl.mobile.notConfirmed : pl.mobile.confirming],
  ]);
  return notes.get(r ?? '');
}

/** The webhook may arrive after Stripe's redirect, so a payment can still be confirming. */
export function doneNotes({ r, status, timedOut }: DoneInput) {
  const stuck = r === 'done' && status === 'open' && timedOut;
  const back = status === 'open' ? returnNote(r, stuck) : undefined;
  const paid = status === 'paid' ? pl.mobile.paid : undefined;
  return { notes: [paid, back].filter(isText), stuck };
}
