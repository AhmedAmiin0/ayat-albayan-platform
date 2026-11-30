import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { paymentCalls } from '../payments-api';

const ID = '00000000-0000-4000-8000-0000000000a1';
const SUB = '00000000-0000-4000-8000-0000000000a2';
const payment = {
  id: ID,
  subscription_id: SUB,
  student: { id: '00000000-0000-4000-8000-0000000000a3', code: 'AB-0001', name: 'S' },
  amount: 100,
  currency: 'USD',
  method: 'bank',
  paid_at: '2026-10-01T08:00:00.000Z',
  receipt_path: null,
  recorded_by: null,
  note: null,
  created_at: '2026-10-01T08:00:00.000Z',
  kind: 'payment',
  original: null,
  invoice_id: null,
};
const page = { items: [payment], total: 1, page: 1, pageSize: 25, totals: [] };

describe('paymentCalls: reads', () => {
  it('reads one page of payments with its filters and sort', async () => {
    const api = answeringCall(page);
    const query = { kind: 'refund', page: 2, pageSize: 25, sort: 'amount', dir: 'desc' } as const;
    await expect(paymentCalls(api.call).list(query)).resolves.toEqual(page);
    expect(api.reads()).toEqual([
      { method: 'GET', path: '/payments?kind=refund&page=2&pageSize=25&sort=amount&dir=desc' },
    ]);
  });

  it('reads one payment, its receipt link and its attachments', async () => {
    const link = { url: 'https://files.example/r.pdf', expires_at: 'e' };
    const api = answeringCall(payment);
    await paymentCalls(api.call).get(ID);
    expect(api.reads().at(-1)).toEqual({ method: 'GET', path: `/payments/${ID}` });
    api.answer('GET', `/payments/${ID}/receipt`, link);
    await expect(paymentCalls(api.call).receipt(ID)).resolves.toEqual(link);
    expect(api.reads().at(-1)).toEqual({ method: 'GET', path: `/payments/${ID}/receipt` });
    api.answer('GET', `/payments/${ID}/attachments`, []);
    await expect(paymentCalls(api.call).attachments(ID)).resolves.toEqual([]);
    expect(api.reads().at(-1)).toEqual({ method: 'GET', path: `/payments/${ID}/attachments` });
  });

  it('throws bad_response for a payment with an unknown kind', async () => {
    const api = answeringCall({ ...page, items: [{ ...payment, kind: 'gift' }] });
    const error: unknown = await paymentCalls(api.call)
      .list({})
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ body: { code: 'bad_response' } });
  });
});

describe('paymentCalls: writes', () => {
  it('records a payment', async () => {
    const api = answeringCall(payment);
    const body = {
      subscriptionId: SUB,
      amount: 100,
      currency: 'USD',
      kind: 'payment',
      method: 'bank',
      paidAt: '2026-10-01T08:00:00.000Z',
      receiptPath: null,
      note: null,
      clientRequestId: '00000000-0000-4000-8000-0000000000a4',
    } as const;
    await expect(paymentCalls(api.call).create(body)).resolves.toEqual(payment);
    expect(api.writes()).toEqual([{ method: 'POST', path: '/payments', body }]);
  });

  it('asks for a signed receipt upload', async () => {
    const slot = { bucket: 'receipts', path: `${SUB}/r.pdf`, token: 't', signed_url: 'u' };
    const api = answeringCall(slot);
    const body = { subscriptionId: SUB, mime: 'application/pdf', size: 10 } as const;
    await expect(paymentCalls(api.call).receiptUploadUrl(body)).resolves.toEqual(slot);
    expect(api.writes()).toEqual([{ method: 'POST', path: '/payments/receipt-upload-url', body }]);
  });

  it('edits and removes a payment', async () => {
    const api = answeringCall(payment);
    await paymentCalls(api.call).update(ID, { amount: 90 });
    expect(api.writes().at(-1)).toEqual({
      method: 'PATCH',
      path: `/payments/${ID}`,
      body: { amount: 90 },
    });
    api.answer('DELETE', `/payments/${ID}`, undefined);
    await expect(paymentCalls(api.call).remove(ID)).resolves.toBeUndefined();
    expect(api.writes().at(-1)).toEqual({ method: 'DELETE', path: `/payments/${ID}` });
  });
});
