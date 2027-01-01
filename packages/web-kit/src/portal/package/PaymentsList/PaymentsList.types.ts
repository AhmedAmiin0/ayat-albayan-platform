import type { PortalPayment } from '@ab/shared';

export interface PaymentsListProps {
  payments: PortalPayment[];
  /** The zone the payment days are read in (the student's). */
  tz: string;
}
