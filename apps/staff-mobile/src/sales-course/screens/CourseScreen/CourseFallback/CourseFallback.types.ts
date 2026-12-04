import type { CourseBlock, SalesCourseView } from '@ab/shared';
import type { CourseViewState } from '@/sales-course/hooks/use-course-view';

export interface CourseFallbackProps {
  view: SalesCourseView | undefined;
  course: CourseViewState['course'];
  refusal: CourseBlock | null;
  missing: boolean;
  change: { course: NonNullable<SalesCourseView['current']>; open: () => void } | undefined;
  transfer: (() => void) | undefined;
  leave: () => void;
}
