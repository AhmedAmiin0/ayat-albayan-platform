import type { SalesFamilyStudent, SalesMoneySubscriptionView } from '@ab/shared';

export interface SalesSaveAlertProps {
  /** The failed bank-transfer save's error. */
  error: unknown;
  /** Her students of the family: their open packages are the ones a 409 can name. */
  students: SalesFamilyStudent[];
  /** Continues the flow with a package, as after a save. */
  onSaved: (sub: SalesMoneySubscriptionView) => void;
  /** Puts the first allowed day into the start date; absent without set_start_date. */
  onStartFrom?: ((from: string) => void) | undefined;
  /** Opens the cancel of the unpaid package in the way. */
  onCancelUnpaid: (id: string) => void;
}
