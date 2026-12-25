import { isClosedLesson } from '../../lessons';
import type { ChildLesson, GroupSeries, SeriesLesson } from './owed.types';

// Worked out from the lessons each time, never stored: cancelling, moving or adding one lesson on
// today's routes needs no second write.

const standing = (lessons: readonly SeriesLesson[]): SeriesLesson[] =>
  lessons.filter((lesson) => !isClosedLesson(lesson.status));

/** Lessons the families paid for that are neither held nor in the calendar; of a running group. */
export const owedLessons = ({ meetings, lessons }: GroupSeries): number =>
  Math.max(0, meetings - standing(lessons).length);

/** The lessons that took place or run now; for the money of one seat ask lessonsHad. */
export const lessonsBegun = (lessons: readonly SeriesLesson[], now: Date): number =>
  standing(lessons).filter((lesson) => lesson.startsAt <= now).length;

/**
 * What a child had of one seat, out of all lessons it is on: only those that count for this seat.
 * Neither dates nor lesson numbers are asked, since lessons change their order when one is moved.
 */
export const lessonsHad = (seatId: string, lessons: readonly ChildLesson[], now: Date): number =>
  lessonsBegun(
    lessons.filter((lesson) => lesson.seatId === seatId),
    now,
  );

/** Lessons of the group still to come, an owed one counted in. */
export const lessonsLeft = ({ meetings, lessons }: GroupSeries, now: Date): number =>
  Math.max(meetings, standing(lessons).length) - lessonsBegun(lessons, now);

/** The number of the first lesson that has not begun; null when none is left. */
export const nextLessonNo = (series: GroupSeries, now: Date): number | null =>
  lessonsLeft(series, now) === 0 ? null : lessonsBegun(series.lessons, now) + 1;
