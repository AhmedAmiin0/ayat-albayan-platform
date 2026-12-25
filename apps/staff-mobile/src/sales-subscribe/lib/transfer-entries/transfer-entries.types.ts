import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import type { TransferDraft, TransferInput } from '@/sales-subscribe/lib/transfer-form';

export interface Booking {
  payment: SalesPaymentView;
  /** The payment is of an earlier press with another amount: the last one sent is not booked. */
  earlier: boolean;
  /** When the list known at the booking was read: until a newer one, its rest is the old one. */
  listReadAt: number;
  /** Its confirmation has been on the screen. */
  seen: boolean;
}

export interface TransferEntry {
  /** The package as it was at the last entry: the family's list may have lost it since. */
  sub: SalesMoneySubscriptionView;
  /** null while nothing is entered: the amount offered then follows what is still owed. */
  draft: TransferDraft | null;
  /** Rule 8: the same for every press until a transfer is booked with it. */
  clientRequestId: string;
  /** Stands in place of the form until she leaves it with the new rest known. */
  booked?: Booking | undefined;
}

/** By package id. */
export type TransferEntries = Readonly<Record<string, TransferEntry | undefined>>;

export type DraftChange = (draft: TransferDraft) => TransferDraft;

export interface BookedAnswer {
  /** The id the transfer was sent with. */
  clientRequestId: string;
  /** The id of the package's next transfer. */
  nextId: string;
  booking: Booking;
}

export interface SentTransfer extends TransferInput {
  /** What the transfer was made from: a screen opened later has only this of it. */
  entry: TransferEntry;
}

/** A save of the chat, on its way or answered. */
export interface TransferSave {
  data: BookedAnswer | undefined;
  variables: SentTransfer | undefined;
}

/** The same with how it ended. */
export interface TransferTry extends TransferSave {
  status: 'idle' | 'pending' | 'error' | 'success';
}
