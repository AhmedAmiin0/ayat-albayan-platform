import type { BookedCourse } from '@ab/shared';
import type { BookFailure } from '@/booking';
import type { ChangeTarget } from '@/sales-course/change/change-body';
import type { ChangeBody } from '@/sales-course/change/change-calls.types';

export interface CourseChangeReviewProps {
  course: BookedCourse;
  picks: readonly string[];
  /** Null until a day is picked. */
  body: ChangeBody | null;
  /** reason: the admin's clash override (target.override), else none. */
  saving: { busy: boolean; failure: BookFailure | null; submit: (reason?: string) => void };
  onChangeSlot: () => void;
  target?: ChangeTarget | undefined;
}
