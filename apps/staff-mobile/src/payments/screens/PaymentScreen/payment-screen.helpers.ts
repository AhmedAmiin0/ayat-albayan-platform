import type { StudentBalanceView, SubscriptionView } from '@ab/money';
import { ltr, t } from '@ab/mobile-kit';
import type { PaymentPhase, PaymentScreenView } from './PaymentScreen.types';

interface BalanceRead {
  /** Holds payments.write. */
  allowed: boolean;
  data: StudentBalanceView | undefined;
  isError: boolean;
  /** The package the form opens on. */
  owed: SubscriptionView | null;
}

/** In this order: a saved balance is shown even when its refresh failed. */
const PHASES: readonly { phase: PaymentPhase; holds: (read: BalanceRead) => boolean }[] = [
  { phase: 'forbidden', holds: (read) => !read.allowed },
  { phase: 'form', holds: (read) => read.owed !== null },
  { phase: 'empty', holds: (read) => read.data !== undefined },
  { phase: 'error', holds: (read) => read.isError },
];

export const phaseOf = (read: BalanceRead): PaymentPhase =>
  PHASES.find(({ holds }) => holds(read))?.phase ?? 'loading';

export const headOf = (
  owed: SubscriptionView | null,
): Pick<PaymentScreenView, 'title' | 'code'> => {
  if (owed === null) return { title: t.payments.record, code: undefined };
  const title = t.payments.mobile.recordFor.replace('{student}', owed.student.name);
  return { title, code: ltr(owed.student.code) };
};
