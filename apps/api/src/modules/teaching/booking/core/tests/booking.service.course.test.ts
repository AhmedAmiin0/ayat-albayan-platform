import type { CourseSubscription } from '@ab/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { badRequest, errorCode } from '@/common/http/errors';
import type { StartBack } from '@/modules/finance/subscriptions';
import { bookingRequest, fakePlanner, IDS, NOW } from '@/modules/teaching/booking/booking.fakes';
import type { InvoiceRow } from '@/modules/teaching/booking/core/booking.mapper';
import type { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import { BookingService } from '@/modules/teaching/booking/core/booking.service';
import { BookingWriter } from '@/modules/teaching/booking/core/booking.writer';
import type { BookingInvoices } from '@/modules/teaching/booking/invoice/booking.invoice';
import { noFamilies } from '@/modules/teaching/booking/invoice/family/family-invoices.fakes';
import { BookingCourse } from '@/modules/teaching/booking/plan/booking-course';
import type { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';
import { fakeTeacherAlert } from '@/modules/teaching/booking/teacher/teacher-alert.fakes';

// docs/75 calls 1 and 2 through POST /booking: Sundays 17:00 Riyadh, package 8, student S1.

const ACTOR = 'a0000000-0000-4000-8000-000000000001';
const SUB_ID = 'e1000000-0000-4000-8000-000000000001';
const SUB: CourseSubscription = {
  id: SUB_ID,
  package: '8',
  duration: 45,
  lessons_total: 8,
  starts_on: '2026-10-04',
};
const RESULT = {
  rule_id: 'R1',
  student_ids: [IDS.s1],
  guardian_ids: [],
  lessons: [],
  message_ids: [],
  invoice_id: 'I1',
};
const INVOICE: InvoiceRow = {
  kind: 'package',
  path: 'req/a.png',
  mime: 'image/png',
  size_bytes: 10,
  source: 'upload',
  message_id: null,
};
const request = () => bookingRequest({ studentIds: [IDS.s1] });

function setup() {
  const deps = fakePlanner();
  deps.queries.createBooking.mockResolvedValue(RESULT);
  const repo = deps.queries as unknown as BookingRepo;
  const invoices = { resolve: vi.fn().mockResolvedValue(INVOICE) } as unknown as BookingInvoices;
  const writer = new BookingWriter(repo, invoices, fakeTeacherAlert().after, noFamilies());
  const courses = {
    subscription: vi.fn().mockResolvedValue(SUB),
    subscriptionBooked: vi.fn().mockResolvedValue(false),
  };
  const start = { back: vi.fn().mockResolvedValue({ startsBack: '2026-10-01' }), move: vi.fn() };
  const course = new BookingCourse(
    courses as unknown as SalesCourseRepo,
    start as unknown as StartBack,
  );
  return { ...deps, start, service: new BookingService(deps.planner, writer, repo, course) };
}

describe('BookingService with BookingCourse: the admin’s package course', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('book: tied, capped at the 8th Sunday, its start moved back before the write', async () => {
    const { service, queries, start } = setup();
    expect(await service.book(request(), ACTOR)).toEqual(RESULT);
    const [payload] = queries.createBooking.mock.calls[0] ?? [];
    expect(payload?.rule).toMatchObject({ ends_on: '2026-11-22', subscription_id: SUB_ID });
    expect(payload?.audit.after).toMatchObject({ by: 'admin', subscription_id: SUB_ID });
    expect(start.move).toHaveBeenCalledWith({ id: SUB_ID, to: '2026-10-01', actorId: ACTOR });
    const [moved] = start.move.mock.invocationCallOrder;
    const [written] = queries.createBooking.mock.invocationCallOrder;
    expect(moved).toBeLessThan(written ?? 0);
  });

  it('check: the same course is planned and checked, and nothing moves', async () => {
    const { service, start } = setup();
    expect(await service.check(request())).toEqual([]);
    expect(start.back).toHaveBeenCalledWith(SUB, '2026-10-01');
    expect(start.move).not.toHaveBeenCalled();
  });

  it('a start that may not move back: 400 starts_before_subscription, nothing written', async () => {
    const { service, queries, start } = setup();
    start.back.mockRejectedValue(badRequest('starts_before_subscription'));
    const refused = await service.book(request(), ACTOR).catch((e: unknown) => e);
    expect(errorCode(refused)).toBe('starts_before_subscription');
    expect([start.move.mock.calls.length, queries.createBooking.mock.calls.length]).toEqual([0, 0]);
  });
});
