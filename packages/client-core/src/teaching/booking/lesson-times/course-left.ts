import { courseDates, type TimeGroup, wallParts } from '@ab/schedule';
import type { BookedCourse } from '@ab/shared';

// The lessons a course change books (courseRemaining, course-change.plan.ts): lessons_total minus
// the course's counted lessons that stay. Every lesson before the change's first day, and one of
// that day that already began, stays; each later lesson of its days is replaced. A count-based
// course ends on its lessonsTotal-th lesson, so what is left is its days' lessons from the change
// to its end. The weekly read and the lesson preview then span the real course, not the full count.

type LeftCourse = Pick<
  BookedCourse,
  'tz' | 'startsOn' | 'endsOn' | 'opensOn' | 'days' | 'lessonsTotal'
>;

const groupsOf = (course: LeftCourse): TimeGroup[] =>
  course.days.map((day) => ({ startTimeLocal: day.startTimeLocal, byday: [day.weekday] }));

/** A pending change: its old rules hold lessons before these days, not listed in the course. */
const hasHiddenRules = (course: LeftCourse): boolean => course.opensOn < course.startsOn;

const countsUnknown = (course: LeftCourse): boolean =>
  course.days.length === 0 || hasHiddenRules(course);

/** The change's first day: its earliest pick's local day, today while nothing is picked. */
const changeStartsOn = (picks: readonly string[], tz: string, now: string): string =>
  picks.map((pick) => wallParts(pick, tz).date).sort()[0] ?? wallParts(now, tz).date;

/**
 * The lessons left for a change from `picks` (UTC instants, as the flows keep them), at least one:
 * none left is the server's 409 course_finished, not an empty span.
 */
export function changeLessonsLeft(
  course: LeftCourse,
  at: { picks: readonly string[]; now: string },
): number {
  if (countsUnknown(course)) return course.lessonsTotal;
  const startsOn = changeStartsOn(at.picks, course.tz, at.now);
  const from = startsOn > course.startsOn ? startsOn : course.startsOn;
  const now = Date.parse(at.now);
  const left = courseDates({
    groups: groupsOf(course),
    startsOn: from,
    lessonsTotal: course.lessonsTotal,
    tz: course.tz,
  }).filter((lesson) => lesson.date <= course.endsOn && Date.parse(lesson.startsAt) >= now);
  return Math.max(left.length, 1);
}
