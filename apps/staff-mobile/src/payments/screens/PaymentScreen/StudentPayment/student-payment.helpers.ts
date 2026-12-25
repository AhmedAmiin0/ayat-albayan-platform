import type { StudentBalanceView, SubscriptionView } from '@ab/money';
import { ltr, t } from '@ab/mobile-kit';
import type { PaymentPhase, StudentPaymentView } from './StudentPayment.types';

interface BalanceRead {
  /** Holds payments.write. */
  allowed: boolean;
  data: StudentBalanceView | undefined;
  isError: boolean;
  /** The package the form is on. */
  sub: SubscriptionView | null;
}

/** In this order: a saved balance is shown even when its refresh failed. */
const PHASES: readonly { phase: PaymentPhase; holds: (read: BalanceRead) => boolean }[] = [
  { phase: 'forbidden', holds: (read) => !read.allowed },
  { phase: 'form', holds: (read) => read.sub !== null },
  { phase: 'empty', holds: (read) => read.data !== undefined },
  { phase: 'error', holds: (read) => read.isError },
];

export const phaseOf = (read: BalanceRead): PaymentPhase =>
  PHASES.find(({ holds }) => holds(read))?.phase ?? 'loading';

export const headOf = (
  sub: SubscriptionView | null,
): Pick<StudentPaymentView, 'title' | 'code'> => {
  if (sub === null) return { title: t.payments.record, code: undefined };
  const title = t.payments.mobile.recordFor.replace('{student}', sub.student.name);
  return { title, code: ltr(sub.student.code) };
};
