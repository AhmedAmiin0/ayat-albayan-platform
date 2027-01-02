import type { CourseCardView } from '@ab/shared';
import { COURSE_CARD_UPCOMING } from '@ab/shared';
import type { PackageSize } from '@ab/catalog';
import { wallParts } from '@ab/schedule';
import type { SharedPlaces } from './shared-place.types';

/** Whose weekly rule it is, and who stands on it. */
interface RuleOwner {
  package: PackageSize | null;
  /** 'seat': a group course (R-GRP-01), never shared this way. */
  counted_on: string;
  sub: { student_id: string } | null;
  places: { student_id: string }[];
}
interface WeeklyRule extends RuleOwner {
  tz: string;
  byday: number[];
  /** Postgres time "HH:MM:SS". */
  start_time_local: string;
  ends_on: string | null;
  teacher: { display_name_ar: string } | null;
}
interface Place<R> {
  counted: boolean;
  rule: R;
}
type SharedCourse = SharedPlaces['courses'][number];

/** On the rule with a place that counts: without a package on it, the course is their own too. */
const isOwn = ({ places }: RuleOwner, studentId: string, counted: boolean): boolean =>
  counted && places.some((p) => p.student_id === studentId);

const isWeekly = (rule: RuleOwner): boolean =>
  rule.package !== 'trial' && rule.counted_on === 'package';

/** As course_ties (20261230000120): another's package, or a guest on a rule without one. */
export const isSharedWith =
  (studentId: string) =>
  (place: Place<RuleOwner | null>): boolean => {
    const { rule, counted } = place;
    if (!rule || !isWeekly(rule)) return false;
    return rule.sub ? rule.sub.student_id !== studentId : !isOwn(rule, studentId, counted);
  };

const isRunning = (rule: WeeklyRule, now: Date): boolean =>
  rule.ends_on === null || rule.ends_on >= wallParts(now.toISOString(), rule.tz).date;

const daysOf = (rule: WeeklyRule): SharedCourse['days'] =>
  rule.byday.map((weekday) => ({
    weekday,
    startTimeLocal: rule.start_time_local.slice(0, 5),
  }));

const keyOf = (rule: WeeklyRule): string => `${rule.teacher?.display_name_ar ?? ''}|${rule.tz}`;

/** One line per teacher: a course with different hours has one rule for each. */
export function toSharedCourses(places: readonly Place<WeeklyRule>[], now: Date): SharedCourse[] {
  const running = places.map((p) => p.rule).filter((rule) => isRunning(rule, now));
  const courses = [...new Set(running.map(keyOf))].map((key) =>
    running.filter((rule) => keyOf(rule) === key),
  );
  return courses.map((rules) => ({
    teacherName: rules[0]?.teacher?.display_name_ar ?? null,
    days: rules.flatMap(daysOf).sort((a, b) => a.weekday - b.weekday),
    tz: rules[0]?.tz ?? '',
  }));
}

/** The card with the shared courses: one list of lessons, and what is left without a date. */
export function withShared(card: CourseCardView, places: SharedPlaces | null): CourseCardView {
  if (!places) return card;
  const { upcoming, ...shared } = places;
  const { course } = card;
  const lessons = [...card.upcoming, ...upcoming].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
  );
  return {
    ...card,
    course: course && { ...course, unbooked: shared.toBook ?? course.unbooked },
    shared,
    upcoming: lessons.slice(0, COURSE_CARD_UPCOMING),
  };
}
