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

export type SentTransfer = FollowedSave<TransferInput, SalesPaymentView>;
