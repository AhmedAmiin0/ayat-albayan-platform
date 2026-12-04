import { backWithin } from '@/core/nav/back-within';
import {
  t,
  BackButton,
  EmptyState,
  ErrorState,
  Screen,
  ScreenHeader,
  KeyboardScroll,
} from '@ab/mobile-kit';
import { PaymentForm } from '@/payments/components/PaymentForm';
import { usePaymentScreen } from './use-payment-screen';

const back = () => backWithin('/students');

/**
 * /students/payment/:id (R-MOB-02 «record payment with camera»), opened from the student's balance
 * card. Reads the same GET /students/:id/balance the card showed (cached, R-MOB-03), so it opens
 * offline too, but then only says why nothing can be recorded until the network is back.
 */
export function PaymentScreen() {
  const { id, balance, current, offline, retry, title, subtitle } = usePaymentScreen();
  const data = balance.data;
  const failed = balance.isError ? (
    <ErrorState onRetry={retry} message={offline ? t.payments.mobile.offline : undefined} />
  ) : null;
  const fallback = data ? <EmptyState title={t.subscriptions.empty} /> : failed;

  return (
    <Screen>
      <ScreenHeader
        title={title}
        subtitle={subtitle}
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
