import { bookingKindOf } from '@ab/schedule';
import type { BookingRequest, CourseSubscription } from '@ab/shared';
import { HttpStatus, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { httpError } from '@/common/http/errors';
import {
  BalanceRepo,
  emptyBalance,
  StartBack,
  startsBackRow,
} from '@/modules/finance/subscriptions';
import {
  plannedCourseEnd,
  plannedCourseFirstDay,
} from '@/modules/teaching/booking/core/booking.course-end';
import { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import { settledTeacher } from '@/modules/teaching/booking/sales/course-draft/course-draft.rules';
import { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';
import { courseOverlaps } from '@/modules/teaching/booking/sales/course/sales-course.rules';
import { assertBookable, assertNamedPackage, lessonsLeft } from './booking-course.named';
import type { PrepareOptions, Prepared } from './booking.planner';

/** One existing student: the only booking a subscription is read for. */
const oneStudent = z.object({ studentIds: z.tuple([z.uuid()]) });

/** A course of one existing student, the only booking a package is named for; else 400. */
function courseStudent(req: BookingRequest): string {
  const one = oneStudent.safeParse(req);
  const course = bookingKindOf(req) === 'package';
  if (!one.success || !course) throw httpError(HttpStatus.BAD_REQUEST, 'course_mismatch');
  return one.data.studentIds[0];
}

/** The package the admin books the course of (BookingRequest.subscriptionId). */
const named = z.object({ subscriptionId: z.uuid() });

/** The admin books that subscription's package: the same length and size. */
const fitsPackage = (sub: CourseSubscription, req: BookingRequest): boolean =>
  sub.duration === req.durationMin && sub.package === req.package;

interface Tie { sub: CourseSubscription; studentId: string; remaining: number }

/**
 * The course side of the admin's package booking (docs/75 call 2). Tied to the student's
 * subscription when it is that package's: one student, the same length and size, no course of
 * its own yet (course_rules_of, so a student's untied imported rules count too) and lessons left
 * (v_subscription_balance.remaining = N): it ends on its N-th lesson like the assistant's, and
 * moves the package's start back to an earlier first lesson (call 1). Any other package booking
 * stays open-ended, as before. A package the admin names (subscriptionId) is that course or a
 * refusal, and its invoice is waived like the assistant's: the money is the package's.
 */
@Injectable()
export class BookingCourse {
  constructor(
    private readonly courses: SalesCourseRepo,
    private readonly balance: BalanceRepo,
    private readonly start: StartBack,
    private readonly packages: CourseDraftRepo,
  ) {}

  /**
   * `given` (the assistant's course) wins; then the package the admin names; the admin's tied
   * package gets its course; else none.
   */
  async options(req: BookingRequest, given?: PrepareOptions): Promise<PrepareOptions | undefined> {
    if (given !== undefined) return given;
    const id = named.safeParse(req);
    if (id.success) return this.ofPackage(req, id.data.subscriptionId);
    if (bookingKindOf(req) !== 'package') return undefined;
    const tie = await this.tieOf(req);
    return tie ? this.tied(req, tie) : undefined;
  }

  /** create_booking moves the start in its transaction (migration 20261219000700). */
  moving(prepared: Prepared, opts: PrepareOptions | undefined): Prepared {
    const subscriptionId = opts?.course?.subscriptionId;
    const back = opts?.startsBack;
    if (subscriptionId === undefined || back === undefined) return prepared;
    const starts_back = startsBackRow({ subscriptionId, back, tz: prepared.payload.rule.tz });
    return { ...prepared, payload: { ...prepared.payload, starts_back } };
  }

  /** After the commit: the moved start's statuses and alerts (StartBack.recorded). */
  async moved(prepared: Prepared, actorId: string): Promise<void> {
    const moved = prepared.payload.starts_back;
    if (moved === undefined) return;
    const studentId = prepared.payload.student_ids[0] ?? null;
    await this.start.recorded({ subscriptionId: moved.subscription_id, studentId, actorId });
  }

  /** 409 subscription_required / course_exists / course_finished, 400 course_mismatch. */
  private async ofPackage(req: BookingRequest, subscriptionId: string): Promise<PrepareOptions> {
    const studentId = courseStudent(req);
    const [found, status] = await Promise.all([
      this.courses.subscription(studentId, subscriptionId),
      this.packages.status(subscriptionId),
    ]);
    const sub = assertNamedPackage({ sub: found, status, durationMin: req.durationMin });
    const [booked, balances] = await Promise.all([
      this.courses.hasCourse(sub.id),
      this.balance.forSubscriptions([sub.id]),
    ]);
    const { remaining } = balances.get(sub.id) ?? emptyBalance(sub);
    assertBookable({ booked, remaining });
    const settled = settledTeacher(await this.packages.get(sub.id), req);
    const tied = await this.tied(req, { sub, studentId, remaining: lessonsLeft(sub, remaining) });
    return { invoiceWaived: true, ...settled, ...tied };
  }

  private async tieOf(req: BookingRequest): Promise<Tie | null> {
    const one = oneStudent.safeParse(req);
    if (!one.success) return null;
    const studentId = one.data.studentIds[0];
    const sub = await this.courses.subscription(studentId);
    const free = sub !== null && fitsPackage(sub, req) && !(await this.courses.hasCourse(sub.id));
    return free ? this.withLessons(sub, studentId) : null;
  }

  /** N = what the balance leaves of it (used before, spilled over): none left, untied. */
  private async withLessons(sub: CourseSubscription, studentId: string): Promise<Tie | null> {
    const balances = await this.balance.forSubscriptions([sub.id]);
    const { remaining } = balances.get(sub.id) ?? emptyBalance(sub);
    const left = lessonsLeft(sub, remaining);
    return left > 0 ? { sub, studentId, remaining: left } : null;
  }

  /**
   * 409 course_exists: another weekly course of the student runs on its days (SalesCourse's rule);
   * 400 starts_before_subscription: before its start once a lesson counted (StartBack.back).
   */
  private async tied(req: BookingRequest, tie: Tie): Promise<PrepareOptions> {
    const rule = { ...req, single: false };
    const now = new Date();
    const endsOn = plannedCourseEnd({ rule, now, lessonsTotal: tie.remaining });
    const rules = await this.courses.rules(tie.studentId);
    if (courseOverlaps(rules, { from: req.startsOn, to: endsOn })) {
      throw httpError(HttpStatus.CONFLICT, 'course_exists');
    }
    const firstDay = plannedCourseFirstDay({ rule, now });
    const back = firstDay === null ? {} : await this.start.back(tie.sub, firstDay);
    const course = { package: tie.sub.package, subscriptionId: tie.sub.id, follows: null };
    return { endsOn, course: { ...course, by: 'admin' }, ...back };
  }
}
