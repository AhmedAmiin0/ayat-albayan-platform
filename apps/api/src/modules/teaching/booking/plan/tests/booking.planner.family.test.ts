import { HttpException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingRequest, fakePlanner, IDS, NOW } from '@/modules/teaching/booking/booking.fakes';

const T1 = {
  id: 'T1',
  starts_at: new Date('2026-10-04T14:00:00Z'),
  ends_at: new Date('2026-10-04T14:45:00Z'),
};
const OTHER = { source: 'upload', path: 'req/b.png' } as const;
const group = (over: Record<string, unknown> = {}) =>
  bookingRequest({ studentIds: [IDS.s1, IDS.s3], ...over });
const codeOf = async (p: Promise<unknown>) => {
  const e: unknown = await p.catch((err: unknown) => err);
  if (!(e instanceof HttpException)) throw new Error('expected an HttpException');
  return { status: e.getStatus(), code: (e.getResponse() as { code: string }).code };
};

describe('BookingPlanner — a group lesson of two families (R-PAY-03, R-NFR-02)', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it("carries the other family's invoice with its own chat; `invoice` keeps the first's", async () => {
    const { planner } = fakePlanner();
    const prepared = await planner.prepare(
      group({ familyInvoices: [{ studentId: IDS.s3, invoice: OTHER }] }),
    );
    expect(prepared.families).toEqual([
      { studentId: IDS.s3, guardianId: IDS.g2, phones: ['+201001234567'], invoice: OTHER },
    ]);
    expect(prepared.phones).toEqual(['+966552147730']);
  });

  it('the family of studentIds[0] is the first, whatever order the students are read in', async () => {
    const { planner } = fakePlanner();
    const req = group({
      studentIds: [IDS.s3, IDS.s1],
      familyInvoices: [{ studentId: IDS.s1, invoice: OTHER }],
    });
    const prepared = await planner.prepare(req);
    expect(prepared.phones).toEqual(['+201001234567']);
    expect(prepared.families).toEqual([
      { studentId: IDS.s1, guardianId: IDS.g1, phones: ['+966552147730'], invoice: OTHER },
    ]);
  });

  it('no invoice for the other family is 400 invoice_family_missing, even on a clashing slot', async () => {
    const { planner, busy } = fakePlanner();
    busy.teacherLessons.mockResolvedValue([T1]);
    expect(await codeOf(planner.prepare(group()))).toEqual({
      status: 400,
      code: 'invoice_family_missing',
    });
  });

  it("the assistant's waived course asks no family for an invoice", async () => {
    const { planner } = fakePlanner();
    const prepared = await planner.prepare(group({ invoice: undefined }), { invoiceWaived: true });
    expect(prepared.families).toEqual([]);
  });

  it('one family (siblings) is planned as before: no other invoice', async () => {
    const { planner } = fakePlanner();
    const prepared = await planner.prepare(bookingRequest());
    expect(prepared).toMatchObject({ families: [], phones: ['+966552147730'] });
  });
});
