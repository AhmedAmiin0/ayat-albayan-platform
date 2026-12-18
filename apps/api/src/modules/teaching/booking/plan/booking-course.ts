import { bookingKindOf } from '@ab/schedule';
import { courseLessonCount, type BookingRequest, type CourseSubscription } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { StartBack } from '@/modules/finance/subscriptions';
import { plannedCourseEnd } from '@/modules/teaching/booking/core/booking.course-end';
import { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';
import type { PrepareOptions } from './booking.planner';

/** One existing student: the only booking a subscription is read for. */
const oneStudent = z.object({ studentIds: z.tuple([z.uuid()]) });

/** A package size's lessons ('8' → 8); 0, so no end, when it names none. */
const sizeLessons = z.coerce.number().int().positive().catch(0);

/** The admin books that subscription's package: the same length and size. */
const fitsPackage = (sub: CourseSubscription, req: BookingRequest): boolean =>
  sub.duration === req.durationMin && sub.package === req.package;

/** Every rule ends on the N-th lesson (plannedCourseEnd); no N lesson: open-ended, as before. */
function capped(req: BookingRequest, lessonsTotal: number): PrepareOptions {
  const rule = { ...req, single: false };
  return { endsOn: plannedCourseEnd({ rule, now: new Date(), lessonsTotal }) };
}

/**
 * The course side of a package booking. The admin's package ends on its N-th lesson like the
 * assistant's (docs/75 call 2): tied to the student's subscription when it is that package's (one
 * student, no course yet, same length and size: N = its lessons, CourseLabel), else N = the
 * package's size, untied. A first lesson before the subscription's start moves that start back
 * just before the write (call 1, StartBack); create_booking runs after it, not in its transaction.
 */
@Injectable()
export class BookingCourse {
  constructor(
    private readonly courses: SalesCourseRepo,
    private readonly start: StartBack,
  ) {}

  /** `given` (the assistant's course) wins; the admin's package gets its course; else none. */
  async options(req: BookingRequest, given?: PrepareOptions): Promise<PrepareOptions | undefined> {
    if (given !== undefined || bookingKindOf(req) !== 'package') return given;
    const sub = await this.subscriptionOf(req);
    return sub ? this.tied(req, sub) : capped(req, sizeLessons.parse(req.package));
  }

  /** Before the write: the subscription's start moves back to the first lesson. */
  async startBack(opts: PrepareOptions | undefined, actorId: string): Promise<void> {
    const id = opts?.course?.subscriptionId;
    const to = opts?.startsBack;
    if (id !== undefined && to !== undefined) await this.start.move({ id, to, actorId });
  }

  private async subscriptionOf(req: BookingRequest): Promise<CourseSubscription | null> {
    const one = oneStudent.safeParse(req);
    if (!one.success) return null;
    const sub = await this.courses.subscription(one.data.studentIds[0]);
    const free = sub !== null && fitsPackage(sub, req) && !(await this.booked(sub.id));
    return free ? sub : null;
  }

  private booked(subscriptionId: string): Promise<boolean> {
    return this.courses.subscriptionBooked(subscriptionId);
  }

  /** 400 starts_before_subscription: before its start once a lesson counted (StartBack.back). */
  private async tied(req: BookingRequest, sub: CourseSubscription): Promise<PrepareOptions> {
    const back = await this.start.back(sub, req.startsOn);
    const by = 'admin' as const;
    const course = { package: sub.package, subscriptionId: sub.id, follows: null, by };
    return { ...capped(req, courseLessonCount(sub)), course, ...back };
  }
}
