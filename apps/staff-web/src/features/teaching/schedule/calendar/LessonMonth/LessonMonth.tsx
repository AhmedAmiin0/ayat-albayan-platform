import { CalendarMonth } from '@ab/web-kit';
import type { CalendarLesson } from '@/features/teaching/schedule/calendar/calendar-entry.types';
import type { LessonMonthProps } from './LessonMonth.types';
import { useLessonMonth } from './use-lesson-month';

/** A month of lessons in whole weeks in the viewer's zone, for every staff role. */
export function LessonMonth<L extends CalendarLesson>(props: LessonMonthProps<L>) {
  const m = useLessonMonth(props);
  return (
    <CalendarMonth weeks={m.weeks} entry={m.entry} onLesson={props.onOpen} onDay={props.onDay} />
  );
}
