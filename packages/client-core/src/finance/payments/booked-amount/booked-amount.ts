import type { BookedAmount, SentAmount } from './booked-amount.types';

/**
 * The server answers a known clientRequestId with the payment already booked for it and does not
 * compare the amounts: after a lost answer and a changed amount, what is booked is the first one.
 */
export function bookedOtherwise(sent: SentAmount, booked: BookedAmount): boolean {
  const { amount, currency } = booked.original ?? booked;
  return amount !== sent.amount || currency !== sent.currency;
}
