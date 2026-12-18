import {
  courseDaysPerWeek,
  type BookedCourse,
  courseLessonCount,
  type BookingRequest,
  type CourseSubscription,
  salesCourseViewSchema,
  type SalesCourseView,
} from '@ab/shared';
import { wallParts } from '@ab/schedule';
import { addLocalDays } from '@ab/time';
import { HttpStatus, Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import { StartBack } from '@/modules/finance/subscriptions';
import type { AuthUser } from '@/common/auth/verify-token';
import {
  plannedCourseEnd,
  plannedCourseFirstDay,
} from '@/modules/teaching/booking/core/booking.course-end';
import { courseFacts } from '@/modules/teaching/booking/core/course-read';
import type { PrepareOptions } from '@/modules/teaching/booking/plan/booking.planner';
import { SalesBookingScope } from '@/modules/teaching/booking/sales/booking/sales-booking.ownership';
import { assertOwnStudents } from '@/modules/teaching/booking/sales/booking/sales-booking.scope';
import { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import { draftCourse } from '@/modules/teaching/booking/sales/course-draft/course-draft.rules';
import { SalesCourseRepo } from './sales-course.repo';
import { courseBlock, courseProblem } from './sales-course.rules';
import { httpError } from '@/common/http/errors';
import { asResponse } from '@/common/http/returns';

/**
 * The assistant books the weekly course of the subscription she sold (R-ASST-01,
 * R-ASST-04): exactly lessons_total − lessons_used_before lessons (courseLessonCount;
 * every rule ends on plannedCourseEnd), the plan's days a
 * week, no invoice (the transfer is recorded on the subscription), the subscription's own package
 * and one course per subscription (every rule carries its subscription_id, migration 470).
 * Ownership and the request's shape are checked before (assertBookingScope); this guard reads the
 * subscription and rules.
 */
@Injectable()
export class SalesCourse {
  constructor(
    private readonly queries: SalesCourseRepo,
    private readonly scope: SalesBookingScope,
    private readonly drafts: CourseDraftRepo,
    private readonly start: StartBack,
  ) {}

  /**
   * The booking options of an allowed course: { invoiceWaived, endsOn, course, startsBack? }.
   * Throws courseProblem's code (409 subscription_required / custom_count_admin / course_exists,
   * 400 course_mismatch / days_count_mismatch / no_occurrences), 400 starts_before_subscription
   * (StartBack.back) or 400 date_in_past (the earliest pick already passed). `req` is a
   * one-student course (assertBookingScope); `only` books that package (a draft on its payment)
   * instead of the one the wizard would pick.
   */
  async options(req: BookingRequest, only?: string): Promise<PrepareOptions> {
    const studentId = 'studentIds' in req ? (req.studentIds[0] ?? '') : '';
    const now = new Date();
    if (req.startsAt && Date.parse(req.startsAt) < now.getTime()) throw httpError(HttpStatus.BAD_REQUEST, 'date_in_past');
    const [sub, rules, rows] = await Promise.all([
      this.queries.subscription(studentId, only),
      this.queries.rules(studentId),
      this.queries.courseRules(studentId),
    ]);
    const booked = await this.booked(sub);
    const endsOn = sub && plannedCourseEnd({ rule: { ...req, single: false }, now, lessonsTotal: courseLessonCount(sub) });
    const bad = courseProblem({ req, sub, rules, endsOn, booked });
    if (bad) throw httpError(bad.status, bad.code);
    if (!sub) throw httpError(HttpStatus.CONFLICT, 'subscription_required');
    // The audit names the course a renewal follows, whichever days were picked.
    const { previous } = courseFacts({ rows, now, subscriptionId: sub.id, booked });
    const course = { package: sub.package, subscriptionId: sub.id, follows: previous?.subscriptionId ?? null };
    const firstDay = plannedCourseFirstDay({ rule: { ...req, single: false }, now });
    const back = await this.start.back(sub, firstDay ?? req.startsOn);
    return { invoiceWaived: true, endsOn, course, ...back };
  }

  /**
   * A retry of a course this clientRequestId already booked (review m6): replayed before the guard.
   */
  async isReplay(req: BookingRequest): Promise<boolean> {
    return req.clientRequestId ? this.queries.requested(req.clientRequestId) : false;
  }

  /**
   * GET /sales/booking/course: the student, the subscription to book, its days a week, why not
   * (blocked), the previous course a renewal may continue and the running course she may change.
   * A previous course still running does not block: the new one starts after its last day (the
   * guard's rule). 403 not_your_student unless the student is hers while SalesOwnershipRule
   * enforces it; ANY student with sales.renew_any (docs/16 row 38) or while it does not.
   */
  async view(studentId: string, user: AuthUser): Promise<SalesCourseView> {
    if (!can(user, 'sales.renew_any')) assertOwnStudents([studentId], await this.scope.of(user));
    const student = await this.queries.student(studentId);
    const [sub, rules, rows] = await Promise.all([
      this.queries.subscription(studentId),
      this.queries.rules(studentId),
      this.queries.courseRules(studentId),
    ]);
    const now = new Date();
    const today = wallParts(now.toISOString(), student.tz).date;
    const booked = await this.booked(sub);
    const { previous, current } = courseFacts({ rows, now, subscriptionId: sub?.id ?? null, booked });
    const after = previous ? addLocalDays(previous.endsOn, 1) : today;
    const from = after > today ? after : today;
    const held = await this.holdOf(sub, previous);
    return asResponse(salesCourseViewSchema, {
      student,
      subscription: sub,
      perWeek: sub && courseDaysPerWeek(sub),
      blocked: courseBlock({ sub, rules, today: from, booked }),
      // A saved draft first: its picks, never the older course's, are the ones to edit.
      previous: held.prefill ?? previous,
      current,
      hold: held.hold,
      draft: held.draft,
    });
  }

  /** Unpaid with an open link saves a draft, which also returns as `previous` for prefill. */
  private async holdOf(sub: CourseSubscription | null, previous: BookedCourse | null) {
    if (!sub) return { hold: false, draft: null, prefill: null };
    const [hold, draft] = await Promise.all([this.drafts.held(sub.id), this.drafts.get(sub.id)]);
    const prefill = draft ? draftCourse(draft.request, sub, previous) : null;
    return { hold, draft: draft ? { saved_at: draft.savedAt } : null, prefill };
  }

  /** Is the package held (unpaid with an open link): booked only after its payment? */
  held(subscriptionId: string): Promise<boolean> {
    return this.drafts.held(subscriptionId);
  }

  /** Has the package its course already (any rule with its subscription_id)? */
  isBooked(subscriptionId: string): Promise<boolean> {
    return this.queries.subscriptionBooked(subscriptionId);
  }

  private booked(sub: CourseSubscription | null): Promise<boolean> {
    return sub ? this.queries.subscriptionBooked(sub.id) : Promise.resolve(false);
  }
}
