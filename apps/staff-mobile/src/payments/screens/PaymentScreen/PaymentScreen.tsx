import { StudentPayment } from './StudentPayment';
import { usePaymentScreen } from './use-payment-screen';

/**
 * /students/payment/:id (R-MOB-02 «record payment with camera»), opened from the student's balance
 * card. The key: another student never meets what was entered for the one before.
 */
export function PaymentScreen() {
  const { studentId } = usePaymentScreen();
  return <StudentPayment key={studentId} studentId={studentId} />;
}
