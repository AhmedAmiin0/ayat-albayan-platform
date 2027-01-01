import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ACTOR, PAYMENT, paymentRow, REQUEST, TEACHER } from './earnings.fakes';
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
});
