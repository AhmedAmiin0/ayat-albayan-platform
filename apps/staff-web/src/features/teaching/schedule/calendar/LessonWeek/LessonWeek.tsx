import { CalendarWeek } from '@ab/web-kit';
import type { CalendarLesson } from '@/features/teaching/schedule/calendar/calendar-entry.types';
import type { LessonWeekProps } from './LessonWeek.types';
import { useLessonWeek } from './use-lesson-week';

/** A week of lessons on the hour calendar in the viewer's zone, for every staff role. */
export function LessonWeek<L extends CalendarLesson>(props: LessonWeekProps<L>) {
  const w = useLessonWeek(props);
  return <CalendarWeek view={w.view} entry={w.entry} onLesson={props.onOpen} onDay={props.onDay} />;
}
