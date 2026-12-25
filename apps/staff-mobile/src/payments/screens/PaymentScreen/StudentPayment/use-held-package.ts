import type { StudentBalanceView } from '@ab/money';
import { useState } from 'react';
import { useLastPayment } from '@/payments/hooks/record-payment';
import {
  bookedMeanwhile,
  chosenPackage,
  payablePackages,
  resumedPackage,
} from '@/payments/lib/payment-form';
import type { StudentPaymentView } from './StudentPayment.types';

type HeldPackage = Pick<StudentPaymentView, 'sub' | 'packages' | 'hold' | 'before'>;

/**
 * The package the form is on. Held from the first entry on, not from the first look: that may be an
 * old saved balance. Its figures stay the balance's own, only the choice is kept. A form opened
 * while a payment is on its way holds that one's package, for the answer is about it.
 */
export function useHeldPackage(
  studentId: string,
  balance: StudentBalanceView | undefined,
): HeldPackage {
  const last = useLastPayment(studentId);
  const [heldId, hold] = useState(last?.status === 'pending' ? last.subscriptionId : undefined);
  if (!balance) return { sub: null, packages: [], hold, before: undefined };
  const id = heldId ?? resumedPackage(balance, last);
  return {
    sub: chosenPackage(balance, id),
    packages: payablePackages(balance, id),
    hold,
    before: bookedMeanwhile(balance, last),
  };
}
