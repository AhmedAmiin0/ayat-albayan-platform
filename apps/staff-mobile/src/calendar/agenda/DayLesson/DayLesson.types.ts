import type { LessonView } from '@ab/schedule';
import type { StatusChipProps } from '@ab/mobile-kit';

export interface DayLessonProps {
  lesson: LessonView;
  onReschedule: (lesson: LessonView) => void;
  onEditTime?: ((lesson: LessonView) => void) | undefined;
  onOpen?: ((lesson: LessonView) => void) | undefined;
  /** The viewer's own word for the lesson, in place of its status; null keeps the status. */
  word?: ((lesson: LessonView) => Omit<StatusChipProps, 'size'> | null) | undefined;
}
