import { useState } from 'react';
import { t, useHolds } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { useStudentBalance } from '@/payments/hooks/queries';
import { chosenPackage, payablePackages } from '@/payments/lib/payment-form';
import { headOf, phaseOf, readStateOf } from './student-payment.helpers';
import type { StudentPaymentProps, StudentPaymentView } from './StudentPayment.types';

const back = () => backWithin('/students');

/** GET /students/:id/balance, the read the balance card showed: cached, so it opens offline too. */
export function useStudentPayment({ studentId }: StudentPaymentProps): StudentPaymentView {
  const allowed = useHolds('payments.write');
  const { data, isError, error, fetchStatus, refetch } = useStudentBalance(studentId);
  // Held from the first entry on, not from the first look: that may be an old saved balance. Its
  // figures stay the balance's own, only the choice is kept.
  const [heldId, hold] = useState<string>();
  const sub = data ? chosenPackage(data, heldId) : null;
  const read = readStateOf({ isError, error, fetchStatus });
  return {
    studentId,
    ...headOf(sub),
    phase: phaseOf({ allowed, data, isError, sub }),
    sub,
    packages: data ? payablePackages(data, heldId) : [],
    hold,
    read,
    reason: read === 'offline' ? t.payments.mobile.offline : undefined,
    retry: () => void refetch(),
    back,
  };
}
