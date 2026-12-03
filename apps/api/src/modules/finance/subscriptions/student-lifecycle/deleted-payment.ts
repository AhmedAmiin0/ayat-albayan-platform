import { activatesStudent } from './student-activation';
import { deletedPaymentSchema, type DeletedPayment } from './deleted-payment.schemas';

/** A deleted row that was a positive payment, or null when it cannot revert a flip. */
export function deletedPaymentOf(row: unknown): DeletedPayment | null {
  const parsed = deletedPaymentSchema.safeParse(row);
  return parsed.success && activatesStudent(parsed.data) ? parsed.data : null;
}
