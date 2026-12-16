import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { salesMoneyApp } from '@/modules/sales/sales-money/tests/sales-money.test-app';
import { CREATE, salesDefaults } from '@/modules/sales/sales-money/tests/sales-money.fakes';

// docs/71 Part 4: the salesperson's form sends the price it showed; the weekly SA quote is 145.
const post = (expectedPrice: number) => ({
  method: 'POST' as const,
  url: '/sales/subscriptions',
  token: 'salesA' as const,
  body: { ...CREATE, expectedPrice },
});

describe('POST /sales/subscriptions with the price the form showed', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof salesMoneyApp>>['call'];

  beforeAll(async () => ({ app, m, call } = await salesMoneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    salesDefaults(m);
  });

  it('a price a newer version moved: 409 price_changed, nothing stored', async () => {
    const res = await call(post(140));
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ message: 'price_changed', quote: { afterDiscount: 145 } });
    expect(m.subs.insert).not.toHaveBeenCalled();
  });

  it('the price it showed: created', async () => {
    expect((await call(post(145))).statusCode).toBe(201);
  });
});
