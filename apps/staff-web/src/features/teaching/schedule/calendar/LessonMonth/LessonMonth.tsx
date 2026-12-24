import { CalendarMonth } from '@ab/web-kit';
import type { CalendarLesson } from '@/features/teaching/schedule/calendar/calendar-entry.types';
import type { LessonMonthProps } from './LessonMonth.types';
import { useLessonMonth } from './use-lesson-month';

/**
 * A month of lessons in whole weeks in the viewer's zone, for every staff role; an empty month
 * says so above the grid, as the phone does.
 */
export function LessonMonth<L extends CalendarLesson>(props: LessonMonthProps<L>) {
  const m = useLessonMonth(props);
  return (
    <>
      {m.empty && <p className="mb-2 text-sm text-ink-2">{m.empty}</p>}
      <CalendarMonth weeks={m.weeks} entry={m.entry} onLesson={props.onOpen} onDay={props.onDay} />
    </>
  );
}
