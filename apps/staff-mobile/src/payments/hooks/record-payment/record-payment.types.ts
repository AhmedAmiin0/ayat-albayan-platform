import type { SubscriptionView } from '@ab/money';
import type { MutationStatus } from '@tanstack/react-query';

export interface RecordPaymentOptions {
  studentId: string;
  /** The package on the form. */
  sub: SubscriptionView;
  /** The amount in the open form; null while there is none. */
  typed: number | null;
  /** An earlier payment was booked in place of this one. */
  onEarlier?: () => void;
}

/** What the app remembers of a payment it sent, whether or not its form is still open. */
export interface SentPayment {
  studentId: string;
  subscriptionId: string;
  clientRequestId: string;
  amount: number;
  currency: string;
  /** What was paid of the package, as the server had said by then. */
  standing: number;
  status: MutationStatus;
}

/** Where a payment's files lie in the storage. */
export interface SentFiles {
  receipt: string | undefined;
  attachments: string[];
}
