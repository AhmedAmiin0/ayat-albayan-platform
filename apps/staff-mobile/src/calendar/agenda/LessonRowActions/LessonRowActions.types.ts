import type { LessonView } from '@ab/schedule';
import type { useLessonAction } from '@/today';

export type LessonAction = ReturnType<typeof useLessonAction>;

export interface LessonRowActionsProps {
  lesson: LessonView;
  /** The screen's one confirm / cancel mutation (Today's, R-MOB-03). */
  action: LessonAction;
  onReschedule: (lesson: LessonView) => void;
  /** R-SCH-11: shown when the lesson allows it. */
  onEditTime?: (lesson: LessonView) => void;
  /** Inside the details sheet: closes it before an action navigates away. */
  onLeave?: () => void;
}
