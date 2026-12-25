import { useState } from 'react';
import { t, useHolds } from '@ab/mobile-kit';
import { isOffline } from '@/core/lib/money/payment-errors';
import { backWithin } from '@/core/nav/back-within';
import { useStudentBalance } from '@/payments/hooks/queries';
import { chosenPackage, payablePackages } from '@/payments/lib/payment-form';
import { headOf, phaseOf } from './student-payment.helpers';
import type { StudentPaymentProps, StudentPaymentView } from './StudentPayment.types';

const back = () => backWithin('/students');

/** GET /students/:id/balance, the read the balance card showed: cached, so it opens offline too. */
export function useStudentPayment({ studentId }: StudentPaymentProps): StudentPaymentView {
  const allowed = useHolds('payments.write');
  const { data, isError, error, refetch } = useStudentBalance(studentId);
  // Held from the first entry on, not from the first look: that may be an old saved balance. Its
  // figures stay the balance's own, only the choice is kept.
  const [heldId, hold] = useState<string>();
  const sub = data ? chosenPackage(data, heldId) : null;
  const offline = isError && isOffline(error);
  return {
    studentId,
    ...headOf(sub),
    phase: phaseOf({ allowed, data, isError, sub }),
    sub,
    packages: data ? payablePackages(data, heldId) : [],
    hold,
    offline,
    reason: offline ? t.payments.mobile.offline : undefined,
    retry: () => void refetch(),
    back,
  };
}
