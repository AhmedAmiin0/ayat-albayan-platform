import type { SalesMoneySubscriptionView } from '@ab/shared';
import type { TransferDraft } from './transfer-form';

export interface TransferEntry {
  /** The package as it was at the last entry: the family's list may have lost it since. */
  sub: SalesMoneySubscriptionView;
  /** null while nothing is entered: the amount offered then follows what is still owed. */
  draft: TransferDraft | null;
  /** Rule 8: the same for every press until a transfer is booked with it. */
  clientRequestId: string;
}

/** By package id. */
export type TransferEntries = Readonly<Record<string, TransferEntry | undefined>>;

export type DraftChange = (draft: TransferDraft) => TransferDraft;
