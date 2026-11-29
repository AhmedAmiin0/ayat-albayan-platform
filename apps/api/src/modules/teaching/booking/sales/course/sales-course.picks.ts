import type { BookedCourse, BookingRequest, CourseSubscription } from '@ab/shared';
import { courseLessonCount } from '@ab/shared';
import { addLocalDays } from '@ab/time';
import { HttpStatus } from '@nestjs/common';
import { plannedCourseEnd } from '@/modules/teaching/booking/core/booking.course-end';
import { httpError } from '@/common/http/errors';

/** 400 date_in_past: the earliest pick already passed. */
export function assertPickAhead(req: BookingRequest, now: Date): void {
  if (req.startsAt && Date.parse(req.startsAt) < now.getTime())
    throw httpError(HttpStatus.BAD_REQUEST, 'date_in_past');
}

/** The new course's last lesson date, null without a subscription. */
export const courseEndOf = (req: BookingRequest, sub: CourseSubscription | null, now: Date) =>
  sub &&
  plannedCourseEnd({ rule: { ...req, single: false }, now, lessonsTotal: courseLessonCount(sub) });

/** The audit names the course a renewal follows, whichever days were picked. */
export const courseTieOf = (sub: CourseSubscription, previous: BookedCourse | null) => ({
  package: sub.package,
  subscriptionId: sub.id,
  follows: previous?.subscriptionId ?? null,
});

/** The first day a new course may start: after the previous one ends, never before today. */
export function firstBookableDay(previous: BookedCourse | null, today: string): string {
  const after = previous ? addLocalDays(previous.endsOn, 1) : today;
  return after > today ? after : today;
}
