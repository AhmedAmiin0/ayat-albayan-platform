import { sameEntry, type PaymentEntry } from '@ab/money';
import type { BookedAmount, SentAmount } from './booked-amount.types';

/**
 * The server answers a known clientRequestId with the payment already booked for it and does not
 * compare the amounts: after a lost answer and a changed amount, what is booked is the first one.
 */
export function bookedOtherwise(sent: SentAmount, booked: BookedAmount): boolean {
  const { amount, currency } = booked.original ?? booked;
  return amount !== sent.amount || currency !== sent.currency;
}

/**
 * One of the sends that may have booked the payment was for another day or method: what is booked
 * is not what is entered now, and the server leaves the files of this entry off it.
 */
export const sentOtherwise = (
  { method, paidAt }: Pick<PaymentEntry, 'method' | 'paidAt'>,
  sends: readonly PaymentEntry[],
): boolean => sends.some((sent) => !sameEntry(sent, { ...sent, method, paidAt }));
