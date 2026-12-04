import { courseLessonCount, type BookingRequest, type SalesCourseView } from '@ab/shared';
import { courseEnd } from '@/sales-course/lib/course-body';

interface ConfirmInput {
  view: SalesCourseView;
  body: BookingRequest | null;
  picks: readonly string[];
  check: { isSuccess: boolean; data?: { conflicts: readonly unknown[] } | undefined };
}

const isClean = (check: ConfirmInput['check']): boolean =>
  check.isSuccess && check.data?.conflicts.length === 0;

/** Booking waits for exactly the plan's weekly days and a clean series check. */
export function confirmState({ view, body, picks, check }: ConfirmInput) {
  // Lessons used before the platform are not booked.
  const total = view.subscription ? courseLessonCount(view.subscription) : 0;
  return {
    total,
    ends: body ? courseEnd(body, total) : null,
    ready: body !== null && picks.length === view.perWeek && isClean(check),
  };
}
