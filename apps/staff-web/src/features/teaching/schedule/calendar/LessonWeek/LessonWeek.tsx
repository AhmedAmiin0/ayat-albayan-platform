import { CalendarWeek } from '@ab/web-kit';
import type { CalendarLesson } from '@/features/teaching/schedule/calendar/calendar-entry.types';
import type { LessonWeekProps } from './LessonWeek.types';
import { useLessonWeek } from './use-lesson-week';

/**
 * A week of lessons on the hour calendar in the viewer's zone, for every staff role; an empty
 * week says so above the grid, as the phone does.
 */
export function LessonWeek<L extends CalendarLesson>(props: LessonWeekProps<L>) {
  const w = useLessonWeek(props);
  return (
    <>
      {w.empty && <p className="mb-2 text-sm text-ink-2">{w.empty}</p>}
      <CalendarWeek view={w.view} entry={w.entry} onLesson={props.onOpen} onDay={props.onDay} />
    </>
  );
}
