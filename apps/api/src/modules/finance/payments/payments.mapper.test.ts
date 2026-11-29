import type { PaymentWrite } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { toPaymentInsert } from './payments.mapper';

const converted = {
  amount: 50,
  currency: 'USD',
  original_amount: null,
  original_currency: null,
  fx_rate: null,
};

const write = (more: Partial<PaymentWrite> = {}): PaymentWrite => ({
  subscriptionId: 'sub-1',
  amount: 50,
  currency: 'USD',
  kind: 'payment',
  method: 'bank',
  paidAt: '2026-01-02T10:00:00.000Z',
  clientRequestId: 'req-1',
  ...more,
});

const booked = { subscriptionId: 'sub-1', converted, actorId: 'admin-1' };

describe('toPaymentInsert', () => {
  it('fills the row from the checked payment and the actor', () => {
    expect(toPaymentInsert(write(), booked)).toEqual({
      subscription_id: 'sub-1',
      ...converted,
      kind: 'payment',
      invoice_id: null,
      method: 'bank',
      paid_at: '2026-01-02T10:00:00.000Z',
      receipt_path: null,
      recorded_by: 'admin-1',
      note: null,
      client_request_id: 'req-1',
    });
  });

  it('keeps the invoice, receipt and note that were sent', () => {
    const sent = write({ invoiceId: 'inv-1', receiptPath: 'r/1.pdf', note: 'first month' });
    expect(toPaymentInsert(sent, booked)).toMatchObject({
      invoice_id: 'inv-1',
      receipt_path: 'r/1.pdf',
      note: 'first month',
    });
  });

  it('takes the converted amount, not the amount sent', () => {
    const fx = { ...converted, amount: 40, original_amount: 50, original_currency: 'EUR' };
    const row = toPaymentInsert(write({ currency: 'EUR' }), { ...booked, converted: fx });
    expect(row).toMatchObject({ amount: 40, currency: 'USD', original_amount: 50 });
  });
});
