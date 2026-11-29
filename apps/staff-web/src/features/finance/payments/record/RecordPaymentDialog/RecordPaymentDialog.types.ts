import type { PaymentKind } from '@ab/catalog';
import type { PickedStudent, SubscriptionView } from '@/features/finance/subscriptions';

export interface RecordPaymentDialogProps {
  subscription?: SubscriptionView;
  /** The booking's invoice is the receipt, so nothing to upload. */
  invoiceId?: string;
  /** A refund is counted against what was paid. */
  kind?: PaymentKind;
  /** The student whose packages to offer (from an invoice). */
  student?: PickedStudent;
  onClose: () => void;
  onSaved: () => void;
}

export interface DueInOptions {
  kind: PaymentKind;
  currency: string;
}
