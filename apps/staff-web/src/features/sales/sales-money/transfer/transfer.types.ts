import type { FollowedSave } from '@ab/client-core/money-save';
import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import type { ReceiptChoice } from './receipt';

export interface TransferForm {
  /** Text while typing (Arabic digits too); parseAmount reads it on submit. */
  amount: string;
  /** Local day (YYYY-MM-DD, Riyadh); paidAtFor turns it into an instant. */
  day: string;
  note: string;
}

export interface TransferInput {
  /** The package as the form showed it. */
  sub: SalesMoneySubscriptionView;
  amount: number;
  form: TransferForm;
  attachments: ReceiptChoice[];
}

/** What is known of the package on the form. */
export interface FamilyPackage {
  /** As the family lists it, while it does. */
  listed?: SalesMoneySubscriptionView | undefined;
  /** As it was just made: it may not be on the list yet. */
  made?: SalesMoneySubscriptionView | undefined;
  /** The list is read, and not being read again: every answered transfer is before it. */
  current: boolean;
}

export type SentTransfer = FollowedSave<TransferInput, SalesPaymentView>;
