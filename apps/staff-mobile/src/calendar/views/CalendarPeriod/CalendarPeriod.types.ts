import type { SchedulePeriod } from '@ab/schedule';
import type { PeriodGateProps } from '@/calendar/views/PeriodGate/PeriodGate.types';
import type { OwnWord } from '@/calendar/views/calendar-text.types';
import type { WeekLesson } from '@/calendar/views/WeekPane';

/** The week or the month of a role whose lessons serve both (the assistant, the teacher). */
export interface CalendarPeriodProps<L extends WeekLesson> {
  period: Exclude<SchedulePeriod, 'day'>;
  read: PeriodGateProps['read'];
  lessons: readonly L[];
  date: string;
  today: string;
  tz: string;
  teacher: (lesson: L) => string;
  word?: OwnWord<L> | undefined;
  onOpen: (lesson: L) => void;
  onDay: (date: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
  /** The empty week's words when the role has its own. */
  weekNote?: string;
}
