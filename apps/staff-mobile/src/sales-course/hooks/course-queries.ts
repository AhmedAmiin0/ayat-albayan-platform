import type { RouteOwner } from '@ab/catalog';
import { courseActionsKey, salesCourseCalls } from '@ab/client-core';
import type { BookingRequest } from '@ab/shared';
import type { BookingResult } from '@ab/schedule';
import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pathKey, call } from '@ab/mobile-kit';
import { useBookingMode } from '@/booking';
import { courseCallsOf } from './course-calls';

const salesCourse = salesCourseCalls(call);

/** GET /sales/booking/course?studentId=: the student, the plan and why she may not book it. */
export function useSalesCourse(studentId: string) {
  return useCourseRead(studentId, 'sales');
}

/** The wizard's view: the assistant's route, or GET /booking/course for staff who book. */
export function useCourseRead(studentId: string, mode: RouteOwner) {
  const calls = courseCallsOf[mode];
  return useQuery({
    queryKey: calls.viewKey(studentId),
    queryFn: () => calls.view(studentId),
    enabled: studentId !== '',
  });
}

/** Keyed by the body minus its idempotency key; never retried. */
export function useCourseCheck(body: BookingRequest | null) {
  const calls = courseCallsOf[useBookingMode()];
  const key: Partial<BookingRequest> = { ...body };
  delete key.clientRequestId;
  return useQuery({
    queryKey: calls.checkKey(JSON.stringify(key)),
    queryFn: body ? () => calls.check(body) : skipToken,
    retry: false,
  });
}

/** PUT …/course/draft: null = kept as a draft, booked after the payment. */
async function saveDraft(body: BookingRequest): Promise<BookingResult | null> {
  const saved = await salesCourse.draft(body);
  return saved.state === 'booked' ? saved.booking : null;
}

/** After a booking: the schedule, both course views, the student page and its course card. */
const staleAfter = (studentId: string) => [
  pathKey('/lessons'),
  pathKey('/sales/booking/course'),
  pathKey('/booking/course'),
  pathKey('/students'),
  courseActionsKey(studentId),
];

/** R-ASST-01: hold mode keeps a draft until payment; one clientRequestId per wizard (rule 8). */
export function useBookCourse(studentId: string, hold = false) {
  const client = useQueryClient();
  const calls = courseCallsOf[useBookingMode()];
  return useMutation({
    mutationKey: ['sales', 'booking', 'course'],
    mutationFn: (body: BookingRequest): Promise<BookingResult | null> =>
      hold ? saveDraft(body) : calls.book(body),
    onSuccess: () => {
      for (const queryKey of staleAfter(studentId)) void client.invalidateQueries({ queryKey });
    },
  });
}
