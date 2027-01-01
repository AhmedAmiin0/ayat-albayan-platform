import type { CalendarLesson } from '@/features/teaching/schedule/calendar/calendar-entry.types';

export interface LessonMonthProps<L extends CalendarLesson> {
  lessons: readonly L[];
  /** Any day of the month shown. */
  date: string;
  /** Today in the viewer's zone, from the server clock. */
  today: string;
  /** A line: its lesson, or its day where the caller has no sheet for it. */
  onOpen: (lesson: L, date: string) => void;
  onDay: (date: string) => void;
}
