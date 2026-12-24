import {
  courseDaysPerWeek,
  type BookedCourse,
  type CourseSubscription,
  salesCourseViewSchema,
  type SalesCourseView,
} from '@ab/shared';
import { wallParts } from '@ab/schedule';
import { addLocalDays } from '@ab/time';
import { Injectable } from '@nestjs/common';
import { asResponse } from '@/common/http/returns';
import { courseFacts } from '@/modules/teaching/booking/core/course-read';
import { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import { draftCourse } from '@/modules/teaching/booking/sales/course-draft/course-draft.rules';
import { SalesCourseRepo } from './sales-course.repo';
import { courseBlock } from './sales-course.rules';

/**
 * How a viewer books: the assistant's unpaid package with an open link is held (a draft until its
 * payment) and a custom count is the admin's; the admin books at once, any count, an active
 * package only (BookingCourse: its money is recorded).
 */
interface Viewer {
  holds: boolean;
  anyCount: boolean;
  activeOnly: boolean;
}

const SALES: Viewer = { holds: true, anyCount: false, activeOnly: false };
const ADMIN: Viewer = { holds: false, anyCount: true, activeOnly: true };

/**
 * The course wizard's view: the student, the subscription to book, its days a week, why not
 * (blocked), the previous course a renewal may continue and the running course to change. A
 * previous course still running does not block: the new one starts after its last day. Ownership
 * is the caller's (SalesCourseController).
 */
@Injectable()
export class CourseViews {
  constructor(
    private readonly queries: SalesCourseRepo,
    private readonly drafts: CourseDraftRepo,
  ) {}

  /** GET /sales/booking/course. */
  view(studentId: string): Promise<SalesCourseView> {
    return this.read(studentId, SALES);
  }

  /** GET /booking/course (booking.write): any student. */
  adminView(studentId: string): Promise<SalesCourseView> {
    return this.read(studentId, ADMIN);
  }

  private async read(studentId: string, viewer: Viewer): Promise<SalesCourseView> {
    const student = await this.queries.student(studentId);
    const [sub, rules, rows] = await Promise.all([
      this.queries.subscription(studentId),
      this.queries.rules(studentId),
      this.queries.courseRules(studentId),
    ]);
    const now = new Date();
    const booked = await this.booked(sub);
    const subscriptionId = sub ? sub.id : null;
    const { previous, current } = courseFacts({ rows, now, subscriptionId, booked });
    const from = firstFreeDay(previous, wallParts(now.toISOString(), student.tz).date);
    const [held, open] = await Promise.all([this.holdOf(sub, previous), this.isOpen(sub, viewer)]);
    const block = courseBlock({ sub, rules, today: from, booked, anyCount: viewer.anyCount });
    return asResponse(salesCourseViewSchema, {
      student,
      subscription: sub,
      perWeek: sub && courseDaysPerWeek(sub),
      blocked: open ? block : 'subscription_required',
      // A saved draft first: its picks, never the older course's, are the ones to edit.
      previous: held.prefill ?? previous,
      current,
      hold: viewer.holds && held.hold,
      draft: held.draft,
    });
  }

  private booked(sub: CourseSubscription | null): Promise<boolean> {
    return sub ? this.queries.subscriptionBooked(sub.id) : Promise.resolve(false);
  }

  /** Unpaid with an open link saves a draft, which also returns as `previous` for prefill. */
  private async holdOf(sub: CourseSubscription | null, previous: BookedCourse | null) {
    if (!sub) return { hold: false, draft: null, prefill: null };
    const [hold, draft] = await Promise.all([this.drafts.held(sub.id), this.drafts.get(sub.id)]);
    const prefill = draft ? draftCourse(draft.request, sub, previous) : null;
    return { hold, draft: draft ? { saved_at: draft.savedAt } : null, prefill };
  }

  private async isOpen(sub: CourseSubscription | null, viewer: Viewer): Promise<boolean> {
    if (!sub || !viewer.activeOnly) return true;
    return (await this.drafts.status(sub.id)) === 'active';
  }
}

/** Today, or the day after a previous course that still runs: the new course starts after it. */
function firstFreeDay(previous: BookedCourse | null, today: string): string {
  const after = previous ? addLocalDays(previous.endsOn, 1) : today;
  return after > today ? after : today;
}
