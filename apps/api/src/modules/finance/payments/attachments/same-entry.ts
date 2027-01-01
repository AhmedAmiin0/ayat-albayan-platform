import { riyadhToday } from '@ab/time';
import type { BookedEntry, SentEntry } from './same-entry.types';

const dayOf = (instant: string): string => riyadhToday(new Date(instant));

/**
 * Whether a repeated send is about the payment that its id booked: the amount as the family sent
 * it, the method and the day. A form may repeat an id with the next payment's entry, whose slip
 * must not land on the first one. Two equal payments of one day cannot be told apart here.
 */
export function sameEntry(booked: BookedEntry, sent: SentEntry): boolean {
  const amount = booked.original_amount ?? booked.amount;
  const currency = booked.original_currency ?? booked.currency;
  return (
    JSON.stringify([amount, currency, booked.method, dayOf(booked.paid_at)]) ===
    JSON.stringify([sent.amount, sent.currency, sent.method, dayOf(sent.paidAt)])
  );
}
