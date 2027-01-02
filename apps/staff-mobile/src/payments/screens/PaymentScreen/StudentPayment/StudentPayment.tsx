import { BackButton, Screen, ScreenHeader } from '@ab/mobile-kit';
import { PHASE_VIEWS } from './student-payment.views';
import type { StudentPaymentProps } from './StudentPayment.types';
import { useStudentPayment } from './use-student-payment';

/** Offline it opens too, but only says why nothing can be recorded until the network is back. */
export function StudentPayment(props: StudentPaymentProps) {
  const view = useStudentPayment(props);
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
