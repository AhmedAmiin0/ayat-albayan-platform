import type { CalendarLesson } from '@/features/teaching/schedule/calendar/calendar-entry.types';

export interface LessonWeekProps<L extends CalendarLesson> {
  lessons: readonly L[];
  /** Any day of the week shown. */
  date: string;
  now: Date;
  /** Working windows (instants) that widen the hours. */
  windows?: readonly { starts_at: string; ends_at: string }[] | undefined;
  onOpen: (lesson: L) => void;
  onDay: (date: string) => void;
}
