import { useMutationState } from '@tanstack/react-query';
import type { SentPayment } from './record-payment.types';
import { sentPaymentOf } from './sent-payments';

/** The last payment sent for a student, also when its form is closed by now. */
export function useLastPayment(studentId: string): SentPayment | undefined {
  const sent = useMutationState({ select: sentPaymentOf }).flat();
  return sent.findLast((payment) => payment.studentId === studentId);
}
