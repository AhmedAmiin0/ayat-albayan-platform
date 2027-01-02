import type { WeekLesson } from '@/calendar/views/WeekPane';
import type { CalendarPeriodProps } from './CalendarPeriod.types';

/** What every role's schedule screen state holds for its calendars. */
interface ScreenState<L> {
  date: string;
  today: string;
  tz: string;
  details: { open: (lesson: L) => void };
  openDay: (date: string) => void;
  pull: { refreshing: boolean; onRefresh: () => void };
}

type Own<L extends WeekLesson> = Pick<
  CalendarPeriodProps<L>,
  'read' | 'lessons' | 'teacher' | 'word'
>;

/** A screen's calendar props: its read, lessons and teacher names; the rest from its state. */
export const calendarProps = <L extends WeekLesson>(s: ScreenState<L>, own: Own<L>) => ({
  ...own,
  date: s.date,
  today: s.today,
  tz: s.tz,
  onOpen: s.details.open,
  onDay: s.openDay,
  refreshing: s.pull.refreshing,
  onRefresh: s.pull.onRefresh,
});
