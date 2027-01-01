import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { PAY, REQ, salesDefaults } from './sales-money.fakes';
import { PAYMENT_ID, paymentRow } from './sales-money.pay.fakes';
import { salesMoneyApp } from './sales-money.test-app';

const KNOWS = { 'x-ab-answers': 'replayed' };

describe('POST /sales/payments says whether an earlier send of the id booked it', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof salesMoneyApp>>['call'];
  const pay = (headers: Record<string, string>) =>
    call({ method: 'POST', url: '/sales/payments', token: 'salesA', body: PAY, headers });

  beforeAll(async () => ({ app, m, call } = await salesMoneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    salesDefaults(m);
  });

  it('this send, then an earlier one', async () => {
    expect((await pay(KNOWS)).json()).toMatchObject({ id: PAYMENT_ID, replayed: false });
    m.payments.byRequest.mockResolvedValue(paymentRow({ client_request_id: REQ }));
    expect((await pay(KNOWS)).json()).toMatchObject({ id: PAYMENT_ID, replayed: true });
  });

  it('never to a client that does not say it knows the key', async () => {
    expect((await pay({})).json()).not.toHaveProperty('replayed');
    m.payments.byRequest.mockResolvedValue(paymentRow({ client_request_id: REQ }));
    const again = (await pay({})).json();
    expect(again).toMatchObject({ id: PAYMENT_ID });
    expect(again).not.toHaveProperty('replayed');
  });
});
