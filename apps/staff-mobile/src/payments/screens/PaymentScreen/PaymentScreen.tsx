import { useLocalSearchParams } from 'expo-router';
import { backWithin } from '@/core/nav/back-within';
import {
  t,
  BackButton,
  EmptyState,
  ErrorState,
  ltr,
  Screen,
  ScreenHeader,
  KeyboardScroll,
} from '@ab/mobile-kit';
import { isOffline } from '@/core/lib/money/payment-errors';
import { PaymentForm } from '@/payments/components/PaymentForm';
import { useStudentBalance } from '@/payments/hooks/queries';

const back = () => backWithin('/students');

/**
 * /students/payment/:id (R-MOB-02 «record payment with camera»), opened from the student's balance
 * card. Reads the same GET /students/:id/balance the card showed (cached, R-MOB-03), so it opens
 * offline too, but then only says why nothing can be recorded until the network is back.
 */
export function PaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const balance = useStudentBalance(id);
  const data = balance.data;
  const current = data?.current;
  const offline = balance.isError && isOffline(balance.error);
  const retry = () => void balance.refetch();
  const failed = balance.isError ? (
    <ErrorState onRetry={retry} message={offline ? t.payments.mobile.offline : undefined} />
  ) : null;
  const fallback = data ? <EmptyState title={t.subscriptions.empty} /> : failed;

  return (
    <Screen>
      <ScreenHeader
        title={current ? t.payments.mobile.recordFor.replace('{student}', current.student.name) : t.payments.record}
        subtitle={current ? ltr(current.student.code) : undefined}
        leading={<BackButton onPress={back} />}
      />
      {data && current ? (
        <KeyboardScroll
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 32 }}
          keyboardDismissMode="on-drag"
        >
          <PaymentForm
            studentId={id}
            balance={data}
            offline={offline}
            onRetry={retry}
            onDone={back}
          />
        </KeyboardScroll>
      ) : (
        fallback
      )}
    </Screen>
  );
}
