import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ACTOR, eid, PAYMENT, paymentRow, REQUEST, TEACHER } from './earnings.fakes';
import { EarningsService } from './earnings.service';

const queries = { byRequest: vi.fn(), addReceipt: vi.fn() };
const receipts = { check: vi.fn() };
const service = () => new EarningsService(queries as never, receipts as never);
const ctx = { teacherId: TEACHER, actorId: ACTOR };
const base = {
  amount: 100,
  method: 'bank' as const,
  paidAt: '2026-10-01T09:00:00Z',
  clientRequestId: REQUEST,
};

beforeEach(() => vi.resetAllMocks());

describe('a repeated payment of a teacher that brings a receipt', () => {
  it('a receipt added after a lost answer stands on the payment; of another entry it does not', async () => {
    const receiptPath = `${TEACHER}/late.png`;
    queries.byRequest.mockResolvedValue(paymentRow({ client_request_id: REQUEST }));
    await service().record(ctx, { ...base, receiptPath });
    expect(receipts.check).toHaveBeenCalledWith(TEACHER, receiptPath);
    expect(queries.addReceipt).toHaveBeenCalledWith(PAYMENT, receiptPath);
    queries.addReceipt.mockClear();
    await service().record(ctx, { ...base, amount: 70, receiptPath });
    queries.byRequest.mockResolvedValue(paymentRow({ receipt_path: `${TEACHER}/a.png` }));
    await service().record(ctx, { ...base, receiptPath });
    expect(queries.addReceipt).not.toHaveBeenCalled();
  });

  it('a late receipt that is refused never fails the answer', async () => {
    queries.byRequest.mockResolvedValue(paymentRow({ client_request_id: REQUEST }));
    receipts.check.mockRejectedValue(new Error('receipt_path'));
    const res = await service().record(ctx, { ...base, receiptPath: `${TEACHER}/late.png` });
    expect(res).toMatchObject({ replayed: true, payment: { id: PAYMENT } });
    expect(queries.addReceipt).not.toHaveBeenCalled();
  });

  const receiptPath = `${TEACHER}/late.png`;
  // The booked payment of `paymentRow` covers the lessons 1 and 2.
  it.each([
    ['the same lessons', [eid(2), eid(1)], 1],
    ['its lessons and one that the amount did not reach', [eid(1), eid(2), eid(3)], 1],
    ['the whole balance', undefined, 1],
    ['another lesson', [eid(3)], 0],
    ['only one of its lessons', [eid(1)], 0],
  ])('sent for %s: the receipt is stored on it or left out', async (_for, earningIds, stored) => {
    queries.byRequest.mockResolvedValue(paymentRow({ client_request_id: REQUEST }));
    const res = await service().record(ctx, { ...base, earningIds, receiptPath });
    expect(res).toMatchObject({ replayed: true, payment: { id: PAYMENT } });
    expect(res.payment.has_receipt).toBe(stored === 1);
    expect(queries.addReceipt).toHaveBeenCalledTimes(stored);
  });

  it.each([
    ['the whole balance', undefined],
    ['the same lessons', [eid(1), eid(2)]],
  ])(
    'sent for %s by a form that knew of no try: its receipt may be of another lesson',
    async (_for, earningIds) => {
      queries.byRequest.mockResolvedValue(paymentRow({ client_request_id: REQUEST }));
      const input = { ...base, earningIds, receiptPath, inDoubt: true };
      const res = await service().record(ctx, input);
      expect(res).toMatchObject({ replayed: true, payment: { id: PAYMENT, has_receipt: false } });
      expect(queries.addReceipt).not.toHaveBeenCalled();
    },
  );

  it.each([[[eid(1), eid(2)]], [undefined]])('a voided payment takes none', async (earningIds) => {
    queries.byRequest.mockResolvedValue(paymentRow({ voided_at: '2026-10-02T09:00:00Z' }));
    const res = await service().record(ctx, { ...base, earningIds, receiptPath });
    expect(res.payment.has_receipt).toBe(false);
    expect(queries.addReceipt).not.toHaveBeenCalled();
  });
});
