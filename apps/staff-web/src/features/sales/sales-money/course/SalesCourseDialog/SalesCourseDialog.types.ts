import type { RouteOwner as BookingMode } from '@ab/catalog';
import type { SalesCourseView } from '@ab/shared';
import type { UseQueryResult } from '@tanstack/react-query';

export interface SalesCourseDialogProps {
  studentId: string;
  onClose: () => void;
  /** The assistant's routes (default), or an admin's: booked at once on the package, no draft. */
  mode?: BookingMode;
}

export interface SalesCourseDialogView {
  mode: BookingMode;
  course: UseQueryResult<SalesCourseView>;
  /** The first bookable view, kept; else the latest read. */
  view: SalesCourseView | undefined;
  close: () => void;
}
