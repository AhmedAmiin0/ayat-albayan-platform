import { courseDaysFit, courseRemaining, sameDays, type CourseLessonFact } from '@ab/shared';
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
export type ChangeFacts = {
  role: ChangeRole;
  /** The most days a week a change may pick (courseDaysPerWeek); null = a custom count. */
  perWeek: number | null;
  lessonsTotal: number;
  durationMin: Duration;
  /** The course's zone (its rules'). */
  tz: string;
  /** The course's lessons that count and do not move, plus those its old rules will still generate. */
  before: readonly CourseLessonFact[];
};

/**
 * 400 date_in_past (the first new lesson is not in the future), 403 override_not_allowed (the
 * assistant never books over a clash), 409 custom_count_admin (the assistant, a custom count),
 * 400 days_count_mismatch (not one up to the plan's days a week, when it has one; fewer days run
 * the remaining lessons over more weeks).
 */
export function assertChange(req: CourseChangeRequest, facts: ChangeFacts, now: Date): void {
  if (Date.parse(req.startsAt) <= now.getTime())
    throw httpError(HttpStatus.BAD_REQUEST, 'date_in_past');
  if (isSales(facts) && req.override)
    throw httpError(HttpStatus.FORBIDDEN, 'override_not_allowed');
  if (facts.perWeek === null && isSales(facts))
    throw httpError(HttpStatus.CONFLICT, 'custom_count_admin');
  if (facts.perWeek !== null && !courseDaysFit(facts.perWeek, req.byday.length))
    throw httpError(HttpStatus.BAD_REQUEST, 'days_count_mismatch');
}

/** What the change point is checked against (review fix 4, 7). */
type StartFacts = {
  /** subscriptions.starts_on. */
  subStartsOn: string;
  /** Every rule of the course (any status). */
  rules: readonly {
    status: string;
    teacher_id: string;
    starts_on: string;
    ends_on: string | null;
    byday: readonly number[];
    start_time_local: string;
  }[];
  /** Same days still count as a change when the teacher changes. */
  teacherChanged?: boolean;
  /** The teacher the new rules get: the request's, else the course's (changePayload's head). */
  teacherId?: string | undefined;
};

type StartRule = StartFacts['rules'][number];

/**
 * Rules starting after the change point leave days before them that the change books, unless
 * they are another teacher's: a pending teacher move the same days must not undo.
 */
const booksDaysBefore = (later: readonly StartRule[], teacherId: string | undefined): boolean =>
  later.length > 0 && later.every((r) => r.teacher_id === teacherId);

/**
 * 400 starts_before_subscription (before the subscription starts), 400 no_change (the same
 * weekdays and times as the rules running at the change point, for a client that did not stop it;
 * a new teacher is a change on the same days, and so are the same days before the course's own
 * later rules: booksDaysBefore). A course may start on any day from today on, also before its
 * first booked day.
 */
export function assertStart(req: CourseChangeRequest, facts: StartFacts): void {
  if (req.startsOn < facts.subStartsOn) throw httpError(HttpStatus.BAD_REQUEST, 'starts_before_subscription');
  const reaching = facts.rules.filter(
    (r) => r.status === 'active' && (r.ends_on === null || r.ends_on >= req.startsOn),
  );
  const later = reaching.filter((r) => r.starts_on > req.startsOn);
  const days = reaching.flatMap((r) =>
    r.byday.map((weekday) => ({ weekday, startTimeLocal: r.start_time_local.slice(0, 5) })),
  );
  const ahead = booksDaysBefore(later, facts.teacherId);
  const same = days.length > 0 && !ahead && facts.teacherChanged !== true && sameDays(req, days);
  if (same) throw httpError(HttpStatus.BAD_REQUEST, 'no_change');
}

export type ChangePlan = {
  /** One plan per distinct time (planSeries), the first rule's first. */
  plans: Plan[];
  remaining: number;
  /** The remaining-th new lesson's local date: every new rule's ends_on. */
  endsOn: string;
};

type ChangePlanInput = {
  req: CourseChangeRequest;
  facts: ChangeFacts;
  now: Date;
  horizonWeeks: number;
};

/**
 * REMAINING = lessons_total − the course's lessons that count and stay (courseRemaining: the
 * balance views' rule); 409 course_finished when nothing is left. The new days carry exactly
 * REMAINING lessons: every new rule ends on the local date of the REMAINING-th one (400 no_occurrences
 * when a picked day has none). The teacher stays the course's (the caller fills it).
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
