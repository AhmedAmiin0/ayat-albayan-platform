import { t, useHolds } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { useStudentBalance } from '@/payments/hooks/queries';
import { readStateOf } from '@/payments/lib/read-state';
import { headOf, phaseOf } from './student-payment.helpers';
import type { StudentPaymentProps, StudentPaymentView } from './StudentPayment.types';
import { useHeldPackage } from './use-held-package';

const back = () => backWithin('/students');

/** GET /students/:id/balance, the read the balance card showed: cached, so it opens offline too. */
export function useStudentPayment({ studentId }: StudentPaymentProps): StudentPaymentView {
  const allowed = useHolds('payments.write');
  const { data, isError, error, fetchStatus, refetch } = useStudentBalance(studentId);
  const held = useHeldPackage(studentId, data);
  const read = readStateOf({ error, fetchStatus });
  return {
    studentId,
    ...held,
    ...headOf(held.sub),
    phase: phaseOf({ allowed, data, isError, sub: held.sub }),
    read,
    reason: read === 'offline' ? t.payments.mobile.offline : undefined,
    retry: () => void refetch(),
    back,
  };
}
