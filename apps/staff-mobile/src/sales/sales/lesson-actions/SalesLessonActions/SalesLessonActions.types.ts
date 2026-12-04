import type { SalesScheduleLesson } from '@ab/shared';

export interface SalesLessonActionsProps {
  lesson: SalesScheduleLesson;
  /** The reschedule sheet belongs to the screen, mounted over the lesson details. */
  onReschedule: (lesson: SalesScheduleLesson) => void;
  /** Set while confirming applies; called once it is confirmed. */
  onConfirmed?: (() => void) | undefined;
}
