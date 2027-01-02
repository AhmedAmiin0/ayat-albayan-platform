import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { STUDENT_ID, subRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import {
  ADMIN,
  resetMocks,
  SALES_A,
  type Mocks,
} from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import {
  LINK_ID,
  linkRow,
  stripeDefaults,
  type StripeMocks,
} from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const LIST = '/sales/payment-links';
const CANCEL = `${LIST}/${LINK_ID}/cancel`;
/** The maker of an unowned family's automatic link is an admin. */
const automatic = linkRow({ created_by: ADMIN.id, kind: 'renewal' });
const owning = (studentIds: string[]) => ({ leadIds: [], guardianIds: [], studentIds, phones: [] });

describe('an automatic payment link in the hands of the office', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let call: Awaited<ReturnType<typeof stripeApp>>['call'];

  beforeAll(async () => ({ app, m, s, call } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    stripeDefaults(s);
    m.sales.ownership.mockImplementation(async (id: string) =>
      owning(id === SALES_A.id ? [STUDENT_ID] : []),
    );
    m.subs.get.mockResolvedValue(subRow({ price: 120 }));
    s.links.list.mockResolvedValue([]);
    s.links.get.mockResolvedValue(automatic);
    s.links.cancel.mockResolvedValue({ ...automatic, status: 'cancelled' });
    s.automatic.has.mockResolvedValue(true);
  });

  it('list: the assistant who holds the student reads it beside her own links', async () => {
    s.automatic.list.mockResolvedValue([automatic]);
    const res = await call({ method: 'GET', url: LIST, token: 'salesA' });
    expect(res.json().map((l: { id: string }) => l.id)).toEqual([LINK_ID]);
    expect(s.links.list).toHaveBeenCalledWith({ createdBy: SALES_A.id });
    expect(s.automatic.list).toHaveBeenCalledWith([STUDENT_ID]);
  });

  it('list: an admin still reads every link in one list', async () => {
    s.links.list.mockResolvedValue([automatic]);
    const res = await call({ method: 'GET', url: LIST });
    expect(res.json()).toHaveLength(1);
    expect(s.links.list).toHaveBeenCalledWith({ createdBy: null });
    expect(s.automatic.list).not.toHaveBeenCalled();
  });

  it('cancel: she cancels it, and its unpaid package goes with it', async () => {
    const res = await call({ method: 'POST', url: CANCEL, token: 'salesA' });
    expect([res.statusCode, res.json().status]).toEqual([200, 'cancelled']);
    expect(m.cancels.cancel).toHaveBeenCalledTimes(1);
  });

  it('cancel: 404 for an assistant who does not hold the student', async () => {
    const res = await call({ method: 'POST', url: CANCEL, token: 'salesB' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'link_not_found']);
    expect(s.links.cancel).not.toHaveBeenCalled();
  });

  it('cancel: a link a person made stays 404, also for who holds the student', async () => {
    s.automatic.has.mockResolvedValue(false);
    const res = await call({ method: 'POST', url: CANCEL, token: 'salesA' });
    expect(res.statusCode).toBe(404);
    expect(s.links.cancel).not.toHaveBeenCalled();
  });
});
