import { riyadhToday } from '@ab/time';
import type { PaymentEntry } from './same-entry.types';

const dayOf = (instant: string | undefined): string | undefined =>
  instant === undefined ? undefined : riyadhToday(new Date(instant));

const agree = (one: string | undefined, other: string | undefined): boolean =>
  one === undefined || other === undefined || one === other;

/**
 * Whether a repeated send is about the payment that its id booked: the amount, the method and the
 * day. A form may repeat an id with the next payment's entry, whose slip must not land on the
 * first one. Two equal payments of one day cannot be told apart here.
 */
export const sameEntry = (booked: PaymentEntry, sent: PaymentEntry): boolean =>
  booked.amount === sent.amount &&
  booked.currency === sent.currency &&
  agree(booked.method, sent.method) &&
  agree(dayOf(booked.paidAt), dayOf(sent.paidAt));
