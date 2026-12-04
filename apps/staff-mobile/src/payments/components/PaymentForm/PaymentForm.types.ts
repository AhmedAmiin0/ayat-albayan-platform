import type { StudentBalanceView } from '@ab/money';

export interface PaymentFormProps {
  studentId: string;
  /** Has a current package (the screen shows the empty state otherwise). */
  balance: StudentBalanceView;
  /** The last read got no answer from the network: nothing may be sent until a retry gets one. */
  offline: boolean;
  onRetry: () => void;
  /** After the API recorded the payment. */
  onDone: () => void;
}
