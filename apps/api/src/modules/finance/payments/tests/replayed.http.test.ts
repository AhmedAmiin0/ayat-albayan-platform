import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  PAYMENT_ID,
  paymentRow,
  STUDENT_ID,
  SUB_ID,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { moneyApp, resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { ADMIN_PAY } from '@/modules/sales/sales-money/tests/sales-money.pay.fakes';

const KNOWS = { 'x-ab-answers': 'replayed' };
const booked = paymentRow({ client_request_id: ADMIN_PAY.clientRequestId });

describe('POST /payments says whether an earlier send of the id booked it', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof moneyApp>>['call'];
  const pay = (headers?: Record<string, string>) =>
    call({ method: 'POST', url: '/payments', body: ADMIN_PAY, ...(headers ? { headers } : {}) });

  beforeAll(async () => ({ app, m, call } = await moneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    const sub = { id: SUB_ID, student_id: STUDENT_ID, currency: 'SAR' };
    m.payments.subscription.mockResolvedValue(sub);
    m.payments.insert.mockResolvedValue(booked);
    m.payments.get.mockResolvedValue(booked);
  });

  it('this send booked it', async () => {
    expect((await pay(KNOWS)).json()).toMatchObject({ id: PAYMENT_ID, replayed: false });
  });

  it('an earlier send booked it', async () => {
    m.payments.byRequest.mockResolvedValue(booked);
    expect((await pay(KNOWS)).json()).toMatchObject({ id: PAYMENT_ID, replayed: true });
  });

  it('another send of the id won the race', async () => {
    m.payments.insert.mockResolvedValue(null);
    m.payments.byRequest.mockResolvedValueOnce(null).mockResolvedValueOnce(booked);
    expect((await pay(KNOWS)).json()).toMatchObject({ id: PAYMENT_ID, replayed: true });
  });

  it.each([undefined, { 'x-ab-answers': 'later' }])(
    'never to a client that does not say it knows the key (%j)',
    async (headers) => {
      expect((await pay(headers)).json()).not.toHaveProperty('replayed');
      m.payments.byRequest.mockResolvedValue(booked);
      expect((await pay(headers)).json()).not.toHaveProperty('replayed');
    },
  );

  it('no other answer about the payment has it', async () => {
    const one = await call({ method: 'GET', url: `/payments/${PAYMENT_ID}`, headers: KNOWS });
    expect([one.statusCode, one.json()]).toMatchObject([200, { id: PAYMENT_ID }]);
    expect(one.json()).not.toHaveProperty('replayed');
  });
});
