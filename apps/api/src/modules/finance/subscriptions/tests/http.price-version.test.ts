import { priceChangedSchema } from '@ab/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { V1, V2 } from '@/modules/finance/price-lists/tests/price-tables.fakes';
import {
  REQUEST_ID,
  STUDENT_ID,
  subRow,
  WEEKLY_SA,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { moneyApp, resetMocks, type Mocks } from './test-app';

// POST /subscriptions over HTTP with a price version (docs/71 Part 4): the 409 body, the stored id.
describe('POST /subscriptions: the student’s price version and expectedPrice', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof moneyApp>>['call'];

  beforeAll(async () => ({ app, m, call } = await moneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    m.subs.studentForQuote.mockResolvedValue({ id: STUDENT_ID, country: 'SA' });
    m.pricing.quote.mockResolvedValue(WEEKLY_SA);
    m.subs.insert.mockResolvedValue(subRow());
    m.subs.get.mockResolvedValue(subRow());
  });

  const create = {
    studentId: STUDENT_ID,
    startsOn: '2026-10-01',
    pricing: { tier: 'weekly' },
    clientRequestId: REQUEST_ID,
  };
  const post = (body: object) => call({ method: 'POST', url: '/subscriptions', body });

  it('a stale expectedPrice is 409 price_changed carrying the server quote; nothing stored', async () => {
    const res = await post({ ...create, expectedPrice: 120 });
    expect(res.statusCode).toBe(409);
    expect(priceChangedSchema.parse(res.json()).quote).toEqual(WEEKLY_SA);
    expect(m.subs.insert).not.toHaveBeenCalled();
  });

  it('the price the form showed → 201, stored with the version it was priced from', async () => {
    m.tables.forStudent.mockResolvedValue(V2);
    const res = await post({ ...create, expectedPrice: WEEKLY_SA.afterDiscount });
    expect(res.statusCode).toBe(201);
    expect(m.subs.insert).toHaveBeenCalledWith(expect.objectContaining({ price_list_id: V2.id }));
    expect(m.tables.pinFirst).toHaveBeenCalledWith(STUDENT_ID, V2);
  });

  it('an older client without expectedPrice → 201 at the server price', async () => {
    const res = await post(create);
    expect(res.statusCode).toBe(201);
    expect(m.subs.insert).toHaveBeenCalledWith(
      expect.objectContaining({ price: WEEKLY_SA.afterDiscount, price_list_id: V1.id }),
    );
  });
});
