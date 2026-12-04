import { useLocalSearchParams } from 'expo-router';
import { t, ltr } from '@ab/mobile-kit';
import { isOffline } from '@/core/lib/money/payment-errors';
import { useStudentBalance } from '@/payments/hooks/queries';

export function usePaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const balance = useStudentBalance(id);
  const current = balance.data?.current;
  const student = current?.student;
  return {
    id,
    balance,
    current,
    offline: balance.isError && isOffline(balance.error),
    retry: () => void balance.refetch(),
    title: student
      ? t.payments.mobile.recordFor.replace('{student}', student.name)
      : t.payments.record,
    subtitle: student ? ltr(student.code) : undefined,
  };
}
