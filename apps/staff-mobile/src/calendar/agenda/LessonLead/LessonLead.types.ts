import type { LessonView } from '@ab/schedule';
import type { useLessonAction } from '@/today';

export interface LessonLeadProps {
  lesson: LessonView;
  /** The screen's one confirm / cancel mutation (Today's, R-MOB-03). */
  action: ReturnType<typeof useLessonAction>;
}
