import type { TimedItem } from '@ab/schedule';
import type { CalendarLesson, OwnWord } from '@/calendar/views/calendar-text.types';

export type MonthLesson = CalendarLesson & TimedItem;

export interface MonthPaneProps<L extends MonthLesson> {
  lessons: readonly L[];
  /** A day of the month shown. */
  date: string;
  today: string;
  tz: string;
  teacher: (lesson: L) => string;
  word?: OwnWord<L> | undefined;
  onDay: (date: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
  /** Said over the calendar when the period has no lessons. */
  emptyNote?: string;
  /** The last period's lessons are kept on screen while this one loads. */
  updating?: boolean;
}
