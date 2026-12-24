import { routeOwnerSchema, type RouteOwner } from '@ab/catalog';
import {
  courseBlockSchema,
  courseBodyDuration,
  courseBodyPackage,
  dayTimesKeeping,
  type BookingRequest,
  type CourseBlock,
  type PrefilledPick,
  type SalesCourseView,
} from '@ab/shared';
import { courseEndsOn, timeGroups } from '@ab/schedule';
import { z } from 'zod';

// The course of a sold subscription (R-ASST-01, R-SCH-06): the plan's
// package and length, the student's zone, one pick per weekday. Pure; the wizard only holds picks.

/** A custom lesson count has no days a week: the assistant leaves it to staff who book. */
const UNCOUNTED = z.record(routeOwnerSchema, courseBlockSchema.nullable()).readonly().decode({
  sales: 'custom_count_admin',
  admin: null,
});

/** Why the wizard cannot go on: the API's own reason, or days a week it could not count. */
export function courseBlock(view: SalesCourseView, mode: RouteOwner): CourseBlock | null {
  if (view.blocked) return view.blocked;
  if (!view.subscription) return 'subscription_required';
  return view.perWeek === null ? UNCOUNTED[mode] : null;
}

interface CourseInput {
  view: SalesCourseView;
  teacherId: string;
  /** The picked slots (UTC instants), one per weekday of the student's zone. */
  picks: readonly string[];
  /** Idempotency key, the same on every retry of this wizard (rule 8). */
  requestId: string;
  /** A still-prefilled day keeps its own time, which stays DST-safe. */
  prefilled?: readonly PrefilledPick[];
  /** Staff booking a package name it: the server waives the invoice and ends on its last lesson. */
  linked?: boolean;
  /** Confirmed to book outside the teacher's hours: the API skips only that check. */
  outside?: boolean;
}

type StaffFlags = Pick<CourseInput, 'linked' | 'outside'>;

/** What staff who book add: the package they book and a series confirmed outside the hours. */
const staffFields = (subscriptionId: string, { linked, outside }: StaffFlags) => ({
  ...(linked === true ? { subscriptionId } : {}),
  ...(outside === true ? { outsideHours: true } : {}),
});

/**
 * POST /sales/booking or /booking (and /check): a package course for the one student, from the
 * earliest pick.
 * Its `package` only satisfies the schema (courseBodyPackage: a custom count sends '8'); the API
 * labels the rule with the subscription's own package, and so does every label here.
 */
export function courseRequest({
  view,
  teacherId,
  picks,
  requestId,
  prefilled = [],
  ...flags
}: CourseInput): BookingRequest | null {
  const picked = dayTimesKeeping(picks, view.student.tz, prefilled);
  if (!view.subscription || !picked) return null;
  const { dayTimes, ...rule } = picked;
  return {
    kind: 'package',
    studentIds: [view.student.id],
    teacherId,
    ...rule,
    ...(dayTimes.length > 0 ? { dayTimes } : {}),
    tz: view.student.tz,
    durationMin: courseBodyDuration(view.subscription),
    package: courseBodyPackage(view.subscription),
    clientRequestId: requestId,
    ...staffFields(view.subscription.id, flags),
  };
}

/** The local date of the course's last lesson (its lessonsTotal-th: courseLessonCount), or null. */
export function courseEnd(body: BookingRequest, lessonsTotal: number): string | null {
  return courseEndsOn({ groups: timeGroups(body), startsOn: body.startsOn, lessonsTotal });
}
