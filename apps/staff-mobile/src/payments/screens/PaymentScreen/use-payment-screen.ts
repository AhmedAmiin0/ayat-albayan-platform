import { t, useHolds } from '@ab/mobile-kit';
import { useLocalSearchParams } from 'expo-router';
import { isOffline } from '@/core/lib/money/payment-errors';
import { backWithin } from '@/core/nav/back-within';
import { useStudentBalance } from '@/payments/hooks/queries';
import { defaultPackage } from '@/payments/lib/payment-form';
import { headOf, phaseOf } from './payment-screen.helpers';
import type { PaymentScreenView } from './PaymentScreen.types';

const back = () => backWithin('/students');

/** GET /students/:id/balance, the read the balance card showed: cached, so it opens offline too. */
export function usePaymentScreen(): PaymentScreenView {
  const { id } = useLocalSearchParams<{ id: string }>();
  const allowed = useHolds('payments.write');
  const { data, isError, error, refetch } = useStudentBalance(id);
  const owed = data ? defaultPackage(data) : null;
  const offline = isError && isOffline(error);
  return {
    studentId: id,
    ...headOf(owed),
    phase: phaseOf({ allowed, data, isError, owed }),
    balance: data,
    offline,
    reason: offline ? t.payments.mobile.offline : undefined,
    retry: () => void refetch(),
    back,
  };
}
