import { DURATIONS, type Duration, type PackageSize } from '@ab/catalog';
import { packagePerWeek } from '@ab/money';
import { wallParts } from '@ab/schedule';
import type { CourseObstacle, CourseSubscription, SalesCourseView } from './sales-course';
import { continueFrom } from './course-follow';

// The assistant books the weekly course of a subscription she sold (R-ASST-01):
// exactly the plan's lesson count, the plan's days a week, each day with its own time.

type CountedPackage = Pick<
  CourseSubscription,
  'lessons_total' | 'lessons_used_before' | 'lessons_to_book'
>;

/**
 * How many lessons the course books: lessons_total − lessons_used_before, or the API's own count
 * for a student with lessons on another student's course.
 */
export const courseLessonCount = (sub: CountedPackage): number =>
  sub.lessons_to_book ?? sub.lessons_total - (sub.lessons_used_before ?? 0);

/**
 * Days a week the course must have: the package's (8 → 2), or for a custom count lessons_total / 4
 * when it divides evenly (a month = 4 weeks). null = the admin books it (custom_count_admin).
 */
export function courseDaysPerWeek(
  sub: Pick<CourseSubscription, 'package' | 'lessons_total'>,
): number | null {
  if (sub.package) return packagePerWeek(sub.package);
  const n = sub.lessons_total / 4;
  return Number.isInteger(n) && n >= 1 && n <= 7 ? n : null;
}

/**
 * The `package` a course's POST /sales/booking body carries: the subscription's, or for a custom count
 * any paid size the schema accepts ('8'). The API ignores it for a course and labels every rule with
 * the subscription's own package (null for a custom count, PR #113 review M4); never show it as a label.
 */
export const courseBodyPackage = (
  sub: Pick<CourseSubscription, 'package'>,
): Exclude<PackageSize, 'trial'> =>
  sub.package === null || sub.package === 'trial' ? '8' : sub.package;

/**
 * What a course is booked from: the sold subscription and its length; null while one is missing or
 * the length is one this build cannot book. It is never replaced by another length: the course
 * would not be the one the family paid for.
 */
export function courseBasis(
  view: Pick<SalesCourseView, 'subscription'>,
): { sub: CourseSubscription; durationMin: Duration } | null {
  const sub = view.subscription;
  const durationMin = DURATIONS.find((min) => min === sub?.duration);
  return sub && durationMin ? { sub, durationMin } : null;
}

/** Why the course cannot be booked here: the API's own reason first, or a length not bookable. */
export function courseObstacle(
  view: Pick<SalesCourseView, 'blocked' | 'subscription'>,
): CourseObstacle | null {
  if (view.blocked) return view.blocked;
  if (!view.subscription) return 'subscription_required';
  return courseBasis(view) ? null : 'length_unknown';
}

/**
 * The first local day the course may start: the subscription's, or after a previous course's last
 * day (the guard refuses an overlap with course_exists), never before today in the family's zone
 * (`now` given). The slot grid opens on it.
 */
export function courseOpensOn(
  view: Pick<SalesCourseView, 'subscription' | 'previous' | 'student'>,
  now?: string,
): string | null {
  const sub = view.subscription;
  if (!sub) return null;
  const opens = view.previous ? continueFrom(view.previous, sub.starts_on) : sub.starts_on;
  if (!now) return opens;
  const today = wallParts(now, view.student.tz).date;
  return opens > today ? opens : today;
}

/**
 * Whether `days` weekdays may book a course of `perWeek` (courseDaysPerWeek): one up to the plan's
 * days a week; fewer days keep the lesson count and run over more weeks. A custom count the admin
 * books (perWeek null) takes any days, one at least.
 */
export const courseDaysFit = (perWeek: number | null, days: number): boolean =>
  days >= 1 && days <= (perWeek ?? Number.POSITIVE_INFINITY);

/**
 * Continue on the same days only when the previous course's days fit the new plan; the admin's
 * custom count (perWeek null) takes any number.
 */
export const continueFits = (view: Pick<SalesCourseView, 'previous' | 'perWeek'>): boolean =>
  !!view.previous && courseDaysFit(view.perWeek, view.previous.days.length);

/**
 * A weekly course rule (a schedule_rules row): not a trial and more than one day (a makeup or an
 * instant lesson ends the day it starts; a rule ended before its first day holds none, migration
 * 20261219000300). An imported rule may have no package: it still counts.
 */
export const isCourseRule = (r: {
  starts_on: string;
  ends_on: string | null;
  package: string | null;
}): boolean => r.package !== 'trial' && (r.ends_on === null || r.ends_on > r.starts_on);
