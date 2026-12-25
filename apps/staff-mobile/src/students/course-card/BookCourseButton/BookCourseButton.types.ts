import type { CourseCardView } from '@ab/shared';

export interface BookCourseButtonProps {
  studentId: string;
  /** The admin's course card; undefined while it loads. */
  card: CourseCardView | undefined;
}
