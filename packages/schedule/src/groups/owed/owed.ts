import { isClosedLesson } from '../../lessons';
import type { GroupSeries, SeriesLesson } from './owed.types';

// Worked out from the lessons each time, never stored: cancelling, moving or adding one lesson on
// today's routes needs no second write.

const stands = (lesson: SeriesLesson): boolean => !isClosedLesson(lesson.status);

/** Lessons the families paid for that are neither held nor in the calendar; of a running group. */
export const owedLessons = ({ meetings, lessons }: GroupSeries): number =>
  Math.max(0, meetings - lessons.filter((lesson) => stands(lesson)).length);

const lessonsBegun = ({ lessons }: GroupSeries, now: Date): number =>
  lessons.filter((lesson) => stands(lesson) && lesson.startsAt <= now).length;

/** Lessons still to come, an owed one counted in. */
export const lessonsLeft = (series: GroupSeries, now: Date): number =>
  Math.max(0, series.meetings - lessonsBegun(series, now));

/** The number of the first lesson that has not begun; null when none is left. */
export const nextLessonNo = (series: GroupSeries, now: Date): number | null =>
  lessonsLeft(series, now) === 0 ? null : lessonsBegun(series, now) + 1;
