import type { LessonStatus } from '@ab/catalog';
import { DAY_MS } from '@ab/time';
import type { ChildLesson, SeriesLesson } from '../owed';

const FIRST = Date.parse('2027-01-02T14:00:00Z');

/** The start of the n-th weekly lesson (1 = the first one, 2 January 2027). */
export const weekOf = (n: number): Date => new Date(FIRST + (n - 1) * 7 * DAY_MS);

/** One lesson a week, each with the status at its place. */
export const weeklyLessons = (...statuses: readonly LessonStatus[]): SeriesLesson[] =>
  statuses.map((status, i) => ({ startsAt: weekOf(i + 1), status }));

/** Lessons a child is on for one seat (null: for none), one a week from week `first` on. */
export const lessonsOfChild = (
  seatId: string | null,
  first: number,
  ...statuses: readonly LessonStatus[]
): ChildLesson[] => statuses.map((status, i) => ({ seatId, startsAt: weekOf(first + i), status }));
