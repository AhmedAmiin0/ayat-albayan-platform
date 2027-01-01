import { aCourseSubscription } from '@ab/shared/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { badRequest, errorCode } from '@/common/http/errors';
import type { BalanceRepo, StartBack } from '@/modules/finance/subscriptions';
import { bookingRequest, fakePlanner, IDS, NOW } from '@/modules/teaching/booking/booking.fakes';
import type { InvoiceRow } from '@/modules/teaching/booking/core/booking.mapper';
import type { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import { BookingService } from '@/modules/teaching/booking/core/booking.service';
import { BookingWriter } from '@/modules/teaching/booking/core/booking.writer';
import type { BookingInvoices } from '@/modules/teaching/booking/invoice/booking.invoice';
import { noFamilies } from '@/modules/teaching/booking/invoice/family/family-invoices.fakes';
import { BookingCourse } from '@/modules/teaching/booking/plan/booking-course';
import type { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import type { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';
import { fakeTeacherAlert } from '@/modules/teaching/booking/teacher/teacher-alert.fakes';

// docs/75 calls 1 and 2 through POST /booking: Sundays 17:00 Riyadh, package 8, student S1.

const ACTOR = 'a0000000-0000-4000-8000-000000000001';
const SUB = aCourseSubscription().startingOn('2026-10-10').build();
const BACK = { from: '2026-10-10', to: '2026-10-04' };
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
  const { after } = fakeTeacherAlert();
  const writer = new BookingWriter(repo, invoices, after, noFamilies());
  const courses = {
    subscription: vi.fn().mockResolvedValue(SUB),
    hasCourse: vi.fn().mockResolvedValue(false),
    rules: vi.fn().mockResolvedValue([]),
  };
  const balance = { forSubscriptions: vi.fn(async () => new Map([[SUB.id, { remaining: 8 }]])) };
  const start = { back: vi.fn().mockResolvedValue({ startsBack: BACK }), recorded: vi.fn() };
  const course = new BookingCourse(
    courses as unknown as SalesCourseRepo,
    balance as unknown as BalanceRepo,
    start as unknown as StartBack,
    { status: vi.fn().mockResolvedValue('active'), get: async () => null } as unknown as CourseDraftRepo,
  );
  const service = new BookingService(deps.planner, writer, repo, course);
  return { ...deps, start, after, invoices, service };
}

describe('BookingService with BookingCourse: the admin’s package course', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('book: tied, capped at the 8th Sunday, its start moved back inside create_booking', async () => {
    const { service, queries, start } = setup();
    expect(await service.book(request(), ACTOR)).toEqual(RESULT);
    const [payload] = queries.createBooking.mock.calls[0] ?? [];
    expect(payload?.rule).toMatchObject({ ends_on: '2026-11-22', subscription_id: SUB.id });
    expect(payload?.audit.after).toMatchObject({ by: 'admin', subscription_id: SUB.id });
    const startsBack = { subscription_id: SUB.id, ...BACK, tz: 'Asia/Riyadh' };
    expect(payload?.starts_back).toEqual(startsBack);
    const done = { subscriptionId: SUB.id, studentId: IDS.s1, actorId: ACTOR };
    expect(start.recorded).toHaveBeenCalledWith(done);
    const [written] = queries.createBooking.mock.invocationCallOrder;
    expect(start.recorded.mock.invocationCallOrder[0]).toBeGreaterThan(written ?? 0);
  });

  it('create_booking refuses (a clash after the move): no follow-up of a start that never moved', async () => {
    const { service, queries, start } = setup();
    queries.createBooking.mockRejectedValue(new Error('teacher_clash'));
    await expect(service.book(request(), ACTOR)).rejects.toThrow('teacher_clash');
    expect(start.recorded).not.toHaveBeenCalled();
  });

  it('a failure after the commit (the teacher alert) still recomputes the moved start', async () => {
    const { service, start, after } = setup();
    vi.spyOn(after, 'afterBooking').mockRejectedValue(new Error('push down'));
    await expect(service.book(request(), ACTOR)).rejects.toThrow('push down');
    const done = { subscriptionId: SUB.id, studentId: IDS.s1, actorId: ACTOR };
    expect(start.recorded).toHaveBeenCalledWith(done);
  });

  it('check: the same course is planned and checked from the first lesson, and nothing moves', async () => {
    const { service, start, queries } = setup();
    expect(await service.check(request())).toEqual([]);
    expect(start.back).toHaveBeenCalledWith(SUB, '2026-10-04');
    expect(start.recorded).not.toHaveBeenCalled();
    expect(queries.createBooking).not.toHaveBeenCalled();
  });

  it('a start that may not move back: 400 starts_before_subscription, nothing written', async () => {
    const { service, queries, start } = setup();
    start.back.mockRejectedValue(badRequest('starts_before_subscription'));
    const refused = await service.book(request(), ACTOR).catch((e: unknown) => e);
    expect(errorCode(refused)).toBe('starts_before_subscription');
    expect(start.recorded).not.toHaveBeenCalled();
    expect(queries.createBooking).not.toHaveBeenCalled();
  });

  it('the package the admin names: booked with no invoice, its subscription on the rule', async () => {
    const { service, queries, invoices } = setup();
    const ids = { studentIds: [IDS.s1], subscriptionId: SUB.id };
    const named = bookingRequest({ ...ids, invoice: undefined });
    expect(await service.book(named, ACTOR)).toEqual(RESULT);
    const [payload] = queries.createBooking.mock.calls[0] ?? [];
    expect(payload?.rule).toMatchObject({ ends_on: '2026-11-22', subscription_id: SUB.id });
    const waived = expect.objectContaining({ waived: true });
    expect(invoices.resolve).toHaveBeenCalledWith(named, waived);
  });

  it('without the package named, the invoice is still asked; a retry replays the first', async () => {
    const { service, queries } = setup();
    const plain = bookingRequest({ studentIds: [IDS.s1], invoice: undefined });
    expect(errorCode(await service.book(plain, ACTOR).catch((e: unknown) => e))).toBe('invoice_required');
    queries.replay.mockResolvedValue(RESULT);
    const again = { ...plain, subscriptionId: SUB.id, clientRequestId: 'r-1' };
    await service.book(again, ACTOR);
    expect(queries.createBooking).not.toHaveBeenCalled();
  });
});
