import type { CourseBlock } from '@ab/shared';
import type { CourseViewState } from '@/sales-course/hooks/use-course-view';

export interface CourseStatusProps {
  course: CourseViewState['course'];
  block: CourseBlock | null;
  /** A link without a student. */
  missing: boolean;
}
