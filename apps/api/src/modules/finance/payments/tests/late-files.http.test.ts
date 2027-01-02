import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PaymentRow } from '@/modules/finance/payments';
import {
  PAYMENT_ID,
  paymentRow,
  STUDENT_ID,
  SUB_ID,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { moneyApp, resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import {
  ADMIN_PAY,
  attachment,
  JPEG,
} from '@/modules/sales/sales-money/tests/sales-money.pay.fakes';

const NEW_SLIP = attachment(2);
const USD = { original_amount: 40, original_currency: 'USD', fx_rate: 3.625 };

describe('a repeated id with a slip that its booked payment does not hold', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof moneyApp>>['call'];

  beforeAll(async () => ({ app, m, call } = await moneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    const sub = { id: SUB_ID, student_id: STUDENT_ID, currency: 'SAR' };
    m.payments.subscription.mockResolvedValue(sub);
    m.storage.info.mockResolvedValue({ size: 2048, contentType: 'image/jpeg' });
    m.storage.head.mockResolvedValue(JPEG);
    m.storage.exists.mockResolvedValue(true);
    m.attachments.owners.mockResolvedValue([]);
  });

  /** Whether the slip of a second send lands on the payment that the first one booked. */
  async function lands(body: object, booked: Partial<PaymentRow> = {}): Promise<boolean> {
    const row = paymentRow({ client_request_id: ADMIN_PAY.clientRequestId, ...booked });
    m.payments.byRequest.mockResolvedValue(row);
    m.payments.get.mockResolvedValue(row);
    const sent = { ...ADMIN_PAY, attachments: [NEW_SLIP], ...body };
    const res = await call({ method: 'POST', url: '/payments', body: sent });
    expect([res.statusCode, res.json().id]).toEqual([201, PAYMENT_ID]);
    return m.attachments.save.mock.calls.length > 0;
  }

  it('the same amount, method and day: the payment gets it', async () => {
    expect(await lands({})).toBe(true);
  });

  it('later on the same day in Riyadh: the payment gets it', async () => {
    expect(await lands({ paidAt: '2026-10-01T20:59:00Z' })).toBe(true);
  });

  it('a converted payment is compared with what the family sent', async () => {
    expect(await lands({ amount: 40, currency: 'USD' }, USD)).toBe(true);
  });

  /** What of a second send's single receipt is written on the payment booked without one. */
  async function receiptWritten(body: object, booked: Partial<PaymentRow> = {}) {
    const row = { receipt_path: null, method: 'wallet' as const, ...booked };
    const sent = { method: 'wallet', receiptPath: NEW_SLIP, attachments: undefined };
    await lands({ ...sent, ...body }, row);
    return m.payments.update.mock.calls.map(([id, patch]: unknown[]) => [id, patch]);
  }

  it('a receipt added after a lost answer stands on the payment', async () => {
    expect(await receiptWritten({})).toEqual([[PAYMENT_ID, { receipt_path: NEW_SLIP }]]);
  });

  it('a receipt of another entry, or beside one that stands, is not written', async () => {
    expect(await receiptWritten({ amount: 70 })).toEqual([]);
    expect(await receiptWritten({}, { receipt_path: attachment(1) })).toEqual([]);
  });

  it('a receipt that is not there never fails the answer', async () => {
    m.storage.exists.mockResolvedValue(false);
    expect(await receiptWritten({})).toEqual([]);
  });

  it.each([
    ['another amount', { amount: 70 }, {}],
    ['another currency', { currency: 'EGP' }, {}],
    ['another day in Riyadh', { paidAt: '2026-10-01T21:00:00Z' }, {}],
    ['the converted amount', { amount: 145 }, USD],
  ])('%s: it belongs to another payment', async (_what, body, booked) => {
    expect(await lands(body, booked)).toBe(false);
  });
});
