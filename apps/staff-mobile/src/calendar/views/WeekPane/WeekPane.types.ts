import type { TimedItem } from '@ab/schedule';
import type { CompactLesson } from '@/calendar/compact/CompactLessonRow';
import type { CalendarLesson, OwnWord } from '@/calendar/views/calendar-text.types';

export type WeekLesson = CalendarLesson & CompactLesson & TimedItem;

export interface WeekPaneProps<L extends WeekLesson> {
  lessons: readonly L[];
  /** A day of the week shown; the week runs Saturday to Friday around it. */
  date: string;
  today: string;
  /** The viewer's zone: blocks sit on its days and clock. */
  tz: string;
  /** Working windows (instants) that widen the hours shown. */
  windows?: readonly { starts_at: string; ends_at: string }[];
  teacher: (lesson: L) => string;
  word?: OwnWord<L> | undefined;
  onOpen: (lesson: L) => void;
  onDay: (date: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
  /** Said over the calendar when the period has no lessons. */
  emptyNote?: string;
  /** The last period's lessons are kept on screen while this one loads. */
  updating?: boolean;
}
