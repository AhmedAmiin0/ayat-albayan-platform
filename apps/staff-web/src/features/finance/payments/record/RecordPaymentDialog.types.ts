import type { PaymentKind } from '@ab/catalog';
import type { StudentLabel } from '@ab/shared';
import type { SubscriptionView } from '@/features/finance/subscriptions';
import type { PaymentForm } from './PaymentFields';

export interface RecordPaymentDialogProps {
  subscription?: SubscriptionView;
  /** The booking's invoice is the receipt, so nothing to upload. */
  invoiceId?: string;
  /** A refund is counted against what was paid. */
  kind?: PaymentKind;
  /** The student whose packages to offer (from an invoice). */
  student?: StudentLabel;
  onClose: () => void;
  onSaved: () => void;
}

/** What a payment is recorded on. */
export interface PaymentTarget {
  sub: SubscriptionView | null;
  kind: PaymentKind;
}

/** One press of the form. */
export interface PaymentInput {
  sub: SubscriptionView;
  /** What `form.amount` reads. */
  amount: number;
  /** Another currency than the package's is converted by the API (fx at paid_at). */
  currency: string;
  form: PaymentForm;
  file: File | null;
  /** Sent only for a bank payment. */
  attachments: readonly File[];
  invoiceId: string | undefined;
}

export interface EntryProblems {
  amount: string | null;
  day: string | null;
  receipt: string | null;
}
