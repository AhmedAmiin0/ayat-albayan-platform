import type { RouteOwner as BookingMode } from '@ab/catalog';
import type { SalesCourseView } from '@ab/shared';

export interface CourseBlockedProps {
  view: SalesCourseView;
  mode: BookingMode;
}
