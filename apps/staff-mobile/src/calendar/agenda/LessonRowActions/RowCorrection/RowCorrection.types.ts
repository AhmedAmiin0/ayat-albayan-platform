import type { LessonView } from '@ab/schedule';
import type { LessonAction } from '@/calendar/agenda/LessonRowActions/LessonRowActions.types';

export interface RowCorrectionProps {
  lesson: LessonView;
  action: LessonAction;
  busy: boolean;
}
