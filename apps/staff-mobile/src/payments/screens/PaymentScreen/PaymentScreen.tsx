import { BackButton, Screen, ScreenHeader } from '@ab/mobile-kit';
import { PHASE_VIEWS } from './payment-screen.views';
import { usePaymentScreen } from './use-payment-screen';

/**
 * /students/payment/:id (R-MOB-02 «record payment with camera»), opened from the student's balance
 * card. Offline it opens too, but only says why nothing can be recorded until the network is back.
 */
export function PaymentScreen() {
  const view = usePaymentScreen();
  return (
    <Screen>
      <ScreenHeader
        title={view.title}
        subtitle={view.code}
        leading={<BackButton onPress={view.back} />}
      />
      {PHASE_VIEWS[view.phase](view)}
    </Screen>
  );
}
