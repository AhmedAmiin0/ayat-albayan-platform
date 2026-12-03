import type { TodayLesson } from '@/today/lib/today-lesson';

export interface LessonRowProps<L extends TodayLesson> {
  lesson: L;
  /** Opens the lesson details sheet, where the lesson's actions live. */
  onOpen: (lesson: L) => void;
  /** An ended lesson under the fold: a tighter, quieter row. */
  compact?: boolean;
}
