import {
  courseLessonCount,
  type BookingRequest,
  type CourseSubscription,
} from '@ab/shared';
import { HttpStatus, Injectable } from '@nestjs/common';
import { StartBack } from '@/modules/finance/subscriptions';
import { TeacherFit } from '@/modules/people/teachers';
import {
  plannedCourseEnd,
  plannedCourseFirstDay,
} from '@/modules/teaching/booking/core/booking.course-end';
import { courseFacts } from '@/modules/teaching/booking/core/course-read';
import type { PrepareOptions } from '@/modules/teaching/booking/plan/booking.planner';
import { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import { settledTeacher } from '@/modules/teaching/booking/sales/course-draft/course-draft.rules';
import { SalesCourseRepo } from './sales-course.repo';
import { courseProblem } from './sales-course.rules';
import { httpError } from '@/common/http/errors';

const studentIdsOf = (req: BookingRequest): string[] =>
  'studentIds' in req ? req.studentIds : [];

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
    private readonly drafts: CourseDraftRepo,
    private readonly start: StartBack,
    private readonly fit: TeacherFit,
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
    const [studentId = ''] = studentIdsOf(req);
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
    const settled = await this.settled(sub.id, req);
    return { invoiceWaived: true, endsOn, course, ...settled, ...back };
  }

  /**
   * A retry of a course this clientRequestId already booked (review m6): replayed before the guard.
   */
  async isReplay(req: BookingRequest): Promise<boolean> {
    return req.clientRequestId ? this.queries.requested(req.clientRequestId) : false;
  }

  /**
   * 409 gender_rule before a draft is saved (R-OPEN-01): after the payment it could only be missed.
   */
  assertTeacher(req: BookingRequest): Promise<void> {
    return this.fit.assertPair({ teacherId: req.teacherId, studentIds: studentIdsOf(req) });
  }

  /** Is the package held (unpaid with an open link): booked only after its payment? */
  held(subscriptionId: string): Promise<boolean> {
    return this.drafts.held(subscriptionId);
  }

  /** Has the package its course already (any rule with its subscription_id)? */
  isBooked(subscriptionId: string): Promise<boolean> {
    return this.queries.subscriptionBooked(subscriptionId);
  }

  /** Only a paid plan: one whose link expired unpaid was never anybody's course. */
  private async settled(
    subscriptionId: string,
    req: BookingRequest,
  ): Promise<Pick<PrepareOptions, 'isTeacherSettled'>> {
    const [draft, status] = await Promise.all([
      this.drafts.get(subscriptionId),
      this.drafts.status(subscriptionId),
    ]);
    return status === 'active' ? settledTeacher(draft, req) : {};
  }

  private booked(sub: CourseSubscription | null): Promise<boolean> {
    return sub ? this.queries.subscriptionBooked(sub.id) : Promise.resolve(false);
  }
}
