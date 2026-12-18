import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingRequest, fakePlanner, IDS, NOW, passCourse } from '@/modules/teaching/booking/booking.fakes';
import type { BookingInvoices } from '@/modules/teaching/booking/invoice/booking.invoice';
import type { FamilyInvoices } from '@/modules/teaching/booking/invoice/family';
import type { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import { BookingService } from '@/modules/teaching/booking/core/booking.service';
import { BookingWriter } from '@/modules/teaching/booking/core/booking.writer';
import { fakeTeacherAlert } from '@/modules/teaching/booking/teacher/teacher-alert.fakes';

const ACTOR = 'a0000000-0000-4000-8000-000000000001';
const REQ = 'c1111111-1111-4111-8111-111111111111';
const RESULT = {
  rule_id: 'R1',
  student_ids: [IDS.s1, IDS.s3],
  guardian_ids: [IDS.g1, IDS.g2],
  lessons: [],
  message_ids: [],
  invoice_id: 'I1',
};
const OTHER = { source: 'upload', path: `${REQ}/b.png` } as const;
const ROW = { guardian_id: IDS.g2, storage_path: OTHER.path };
const group = () =>
  bookingRequest({
    clientRequestId: REQ,
    studentIds: [IDS.s1, IDS.s3],
    familyInvoices: [{ studentId: IDS.s3, invoice: OTHER }],
  });

function setup() {
  const deps = fakePlanner();
  const order: string[] = [];
  deps.queries.createBooking.mockImplementation(async () => (order.push('book'), RESULT));
  const invoices = { resolve: vi.fn().mockResolvedValue(null) } as unknown as BookingInvoices;
  const families = {
    resolve: vi.fn(async () => (order.push('files'), [ROW])),
    store: vi.fn(async () => void order.push('store')),
    replayed: vi.fn(),
  };
  const queries = deps.queries as unknown as BookingRepo;
  const { after, alert } = fakeTeacherAlert();
  const writer = new BookingWriter(queries, invoices, after, families as unknown as FamilyInvoices);
  const repo = deps.queries as unknown as BookingRepo;
  const service = new BookingService(deps.planner, writer, repo, passCourse());
  return { ...deps, families, order, service, after, alert };
}

describe('BookingWriter — one invoice per family (R-PAY-03)', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it("resolves the other families' files before create_booking, stores them on its rule after", async () => {
    const { service, families, order } = setup();
    await service.book(group(), ACTOR);
    expect(order).toEqual(['files', 'book', 'store']);
    const files = {
      families: [
        { studentId: IDS.s3, guardianId: IDS.g2, phones: ['+201001234567'], invoice: OTHER },
      ],
      maxBytes: expect.any(Number),
    };
    expect(families.resolve).toHaveBeenCalledWith(expect.anything(), files);
    expect(families.store).toHaveBeenCalledWith([ROW], { ruleId: 'R1', actorId: ACTOR });
  });

  it('a bad family file books nothing', async () => {
    const { service, families, queries } = setup();
    families.resolve.mockRejectedValue(new Error('invoice_message'));
    await expect(service.book(group(), ACTOR)).rejects.toThrow('invoice_message');
    expect(queries.createBooking).not.toHaveBeenCalled();
  });

  it("a replay heals the family rows on the first booking's rule, with no new booking", async () => {
    const { service, families, queries } = setup();
    queries.replay.mockResolvedValue(RESULT);
    expect(await service.book(group(), ACTOR)).toEqual(RESULT);
    expect(families.replayed).toHaveBeenCalledWith(expect.anything(), {
      ruleId: 'R1',
      actorId: ACTOR,
      studentIds: RESULT.student_ids,
    });
    expect(queries.createBooking).not.toHaveBeenCalled();
  });

  it('a failed family store still alerts the teacher once, and the error reaches the client', async () => {
    const { service, families, after } = setup();
    const followUp = vi.spyOn(after, 'afterBooking');
    families.store.mockRejectedValue(new Error('invoices insert failed'));
    await expect(service.book(group(), ACTOR)).rejects.toThrow('invoices insert failed');
    expect(followUp).toHaveBeenCalledTimes(1);
    const done = { req: expect.anything(), result: RESULT, actorId: ACTOR };
    expect(followUp).toHaveBeenCalledWith(done);
  });

  it("the client's retry stores the family rows on the replay and never alerts again", async () => {
    const { service, families, queries, after, alert } = setup();
    const alerted = vi.spyOn(alert, 'afterBooking');
    families.store.mockRejectedValueOnce(new Error('invoices insert failed'));
    await expect(service.book(group(), ACTOR)).rejects.toThrow('invoices insert failed');
    queries.replay.mockResolvedValue(RESULT);
    const followUp = vi.spyOn(after, 'afterBooking');
    expect(await service.book(group(), ACTOR)).toEqual(RESULT);
    expect(families.replayed).toHaveBeenCalledTimes(1);
    expect(followUp).not.toHaveBeenCalled();
    expect(alerted).toHaveBeenCalledTimes(1);
  });
});
