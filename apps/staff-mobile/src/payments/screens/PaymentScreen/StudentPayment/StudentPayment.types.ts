import type { PaymentView, SubscriptionView } from '@ab/money';
import type { ReadState } from '@/payments/lib/read-state';

export interface StudentPaymentProps {
  studentId: string;
}

export type PaymentPhase = 'empty' | 'error' | 'forbidden' | 'form' | 'loading';

export interface StudentPaymentView {
  studentId: string;
  title: string;
  /** The student's code, once a package names the student. */
  code: string | undefined;
  phase: PaymentPhase;
  /** The package the form is on; null while there is none to pay. */
  sub: SubscriptionView | null;
  packages: SubscriptionView[];
  hold: (subscriptionId: string) => void;
  /** A payment without an answer, once its package says that so much more is paid. */
  before: Pick<PaymentView, 'amount' | 'currency'> | undefined;
  read: ReadState;
  /** Why nothing could be read, when the reason is known. */
  reason: string | undefined;
  retry: () => void;
  back: () => void;
}
