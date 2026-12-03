import type { SalesStudentSubscription } from '@ab/shared';

export interface HistoryEntryCardProps {
  /** A history entry, or a student's subscription that may carry part_paid. */
  entry: SalesStudentSubscription;
  current: boolean;
  /** Student details (docs/16 row 36): no status changes or payments. */
  brief?: boolean;
}
