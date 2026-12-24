import type { StudentBalanceView } from '@ab/money';

export type PaymentPhase = 'empty' | 'error' | 'forbidden' | 'form' | 'loading';

export interface PaymentScreenView {
  studentId: string;
  title: string;
  /** The student's code, once a package names the student. */
  code: string | undefined;
  phase: PaymentPhase;
  balance: StudentBalanceView | undefined;
  /** The last read got no answer from the network. */
  offline: boolean;
  /** Why nothing could be read, when the reason is known. */
  reason: string | undefined;
  retry: () => void;
  back: () => void;
}
