import type { BookedCourse, SalesCourseView } from '@ab/shared';
import type { ChangeTarget } from '@/sales-course/change/change-body';
import type { useCourseChangeFlow } from './use-course-change-flow';

export interface CourseChangeFlowProps {
  student: Pick<SalesCourseView['student'], 'id' | 'name' | 'code'>;
  /** The course to change (view.current: running today, else the next one booked ahead). */
  course: BookedCourse;
  onLeave: () => void;
  /** After the change: out of the screen. */
  onDone: () => void;
  /** The student profile's routes; absent = the assistant's own. */
  target?: ChangeTarget | undefined;
}

export type CourseChangeFlowState = ReturnType<typeof useCourseChangeFlow>;
