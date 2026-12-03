import { courseRemaining, sameDays, type CourseLessonFact } from '@ab/shared';
import type { Duration } from '@ab/catalog';
import type { CourseChangeRequest } from '@ab/schedule';
import { HttpStatus } from '@nestjs/common';
import { plannedCourseEnd } from '@/modules/teaching/booking/core/booking.course-end';
import type { Plan } from '@/modules/teaching/booking/plan/booking.plan';
import { planSeries, type SeriesRule } from '@/modules/teaching/booking/plan/booking.series-plan';
import { isSales } from '@/common/auth/roles';
import { httpError } from '@/common/http/errors';
import type { RouteOwner as ChangeRole } from '@ab/catalog';

// Pure plan of a course's remaining lessons on new days.

/** What the request is checked against: the course's facts, read by CourseChange. */
export interface ChangeFacts {
  role: ChangeRole;
  /** Days a week the plan needs (courseDaysPerWeek); null = a custom count. */
  perWeek: number | null;
  lessonsTotal: number;
  durationMin: Duration;
  /** The course's zone (its rules'). */
  tz: string;
  /**
   * The course's lessons that count and do not move, plus those its old rules will still generate.
   */
  before: readonly CourseLessonFact[];
}

/**
 * 400 date_in_past (the first new lesson is not in the future), 403 override_not_allowed (the
 * assistant never books over a clash), 409 custom_count_admin (the assistant, a custom count),
 * 400 days_count_mismatch (exactly the plan's days a week, when it has one).
 */
type ChangeCheck = readonly [
  code: string,
  status: HttpStatus,
  fails: (req: CourseChangeRequest, facts: ChangeFacts, now: Date) => boolean,
];

const CHANGE_CHECKS: readonly ChangeCheck[] = [
  ['date_in_past', HttpStatus.BAD_REQUEST, (req, _f, now) => Date.parse(req.startsAt) <= +now],
  ['override_not_allowed', HttpStatus.FORBIDDEN, (req, f) => isSales(f) && !!req.override],
  ['custom_count_admin', HttpStatus.CONFLICT, (_req, f) => f.perWeek === null && isSales(f)],
  [
    'days_count_mismatch',
    HttpStatus.BAD_REQUEST,
    (req, f) => f.perWeek !== null && req.byday.length !== f.perWeek,
  ],
];

export function assertChange(req: CourseChangeRequest, facts: ChangeFacts, now: Date): void {
  const failed = CHANGE_CHECKS.find(([, , fails]) => fails(req, facts, now));
  if (failed) throw httpError(failed[1], failed[0]);
}

/** What the change point is checked against (review fix 4, 7). */
interface StartFacts {
  /** subscriptions.starts_on. */
  subStartsOn: string;
  /** Every rule of the course (any status). */
  rules: readonly {
    status: string;
    starts_on: string;
    ends_on: string | null;
    byday: readonly number[];
    start_time_local: string;
  }[];
  /** Same days still count as a change when the teacher changes. */
  teacherChanged?: boolean;
}

/**
 * 400 starts_before_subscription (before the subscription starts), 400 starts_before_course (before
 * the course's first rule starts), 400 no_change (the same weekdays and times as the rules running
 * at the change point, for a client that did not stop it; a new teacher is a change on the same
 * days).
 */
const firstStart = (facts: StartFacts) => facts.rules.map((r) => r.starts_on).sort()[0];

/** The weekdays and times of the rules still running at the change point. */
const runningDays = (facts: StartFacts, startsOn: string) =>
  facts.rules
    .filter((r) => r.status === 'active' && (r.ends_on === null || r.ends_on >= startsOn))
    .flatMap((r) =>
      r.byday.map((weekday) => ({ weekday, startTimeLocal: r.start_time_local.slice(0, 5) })),
    );

const unchanged = (req: CourseChangeRequest, facts: StartFacts) => {
  const days = runningDays(facts, req.startsOn);
  return days.length > 0 && facts.teacherChanged !== true && sameDays(req, days);
};

const START_CHECKS: readonly (readonly [
  string,
  (r: CourseChangeRequest, f: StartFacts) => boolean,
])[] = [
  ['starts_before_subscription', (req, f) => req.startsOn < f.subStartsOn],
  ['starts_before_course', (req, f) => req.startsOn < (firstStart(f) ?? req.startsOn)],
  ['no_change', unchanged],
];

export function assertStart(req: CourseChangeRequest, facts: StartFacts): void {
  const failed = START_CHECKS.find(([, fails]) => fails(req, facts));
  if (failed) throw httpError(HttpStatus.BAD_REQUEST, failed[0]);
}

export interface ChangePlan {
  /** One plan per distinct time (planSeries), the first rule's first. */
  plans: Plan[];
  remaining: number;
  /** The remaining-th new lesson's local date: every new rule's ends_on. */
  endsOn: string;
}

interface ChangePlanInput {
  req: CourseChangeRequest;
  facts: ChangeFacts;
  now: Date;
  horizonWeeks: number;
}

/**
 * REMAINING = lessons_total − the course's lessons that count and stay (courseRemaining: the
 * balance views' rule); 409 course_finished when nothing is left. The new days carry exactly
 * REMAINING lessons: every new rule ends on the local date of the REMAINING-th one (400
 * no_occurrences when a picked day has none). The teacher stays the course's (the caller fills it).
 */
export function planChange({ req, facts, now, horizonWeeks }: ChangePlanInput): ChangePlan {
  const remaining = courseRemaining(facts.lessonsTotal, facts.before);
  if (remaining <= 0) throw httpError(HttpStatus.CONFLICT, 'course_finished');
  const rule: SeriesRule = {
    byday: req.byday,
    startTimeLocal: req.startTimeLocal,
    dayTimes: req.dayTimes,
    tz: facts.tz,
    durationMin: facts.durationMin,
    startsOn: req.startsOn,
    startsAt: req.startsAt,
    single: false,
  };
  const endsOn = plannedCourseEnd({ rule, now, lessonsTotal: remaining });
  if (!endsOn) throw httpError(HttpStatus.BAD_REQUEST, 'no_occurrences');
  return { plans: planSeries({ rule, now, horizonWeeks, endsOn }), remaining, endsOn };
}
