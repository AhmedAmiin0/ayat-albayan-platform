import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STUDENT_ID,
  SUB_ID,
  subRow,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import {
  ADMIN,
  resetMocks,
  SALES_A,
  type Mocks,
} from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import {
  linkRow,
  REQ,
  stripeDefaults,
  type StripeMocks,
} from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const OTHER = '7c000000-0000-4000-8000-000000000002';
const BODY = {
  studentId: STUDENT_ID,
  subscriptionId: SUB_ID,
  pricing: { tier: 'weekly' },
  amount: 200,
  currency: 'SAR',
  clientRequestId: REQ,
};
const unpaid = (patch = {}) => subRow({ price: 200, package: '8', lessons_total: 8, ...patch });

describe('POST /sales/payment-links with subscriptionId: the link pays that unpaid package', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let call: Awaited<ReturnType<typeof stripeApp>>['call'];
  const create = (patch: object = {}) =>
    call({
      method: 'POST',
      url: '/sales/payment-links',
      token: 'salesA',
      body: { ...BODY, ...patch },
    });
  const refused = async (patch: object = {}) => {
    const res = await create(patch);
    expect(s.links.insert).not.toHaveBeenCalled();
    return [res.statusCode, res.json().code];
  };

  beforeAll(async () => ({ app, m, s, call } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    stripeDefaults(s);
    m.subs.get.mockResolvedValue(unpaid());
    s.links.student.mockResolvedValue({ broughtBy: null, priced: [SUB_ID] });
    s.links.insert.mockImplementation(async (row: object) => linkRow(row));
  });

  it('no package is made: the link carries the package’s own terms, priced from it', async () => {
    const res = await create();
    expect(res.statusCode).toBe(201);
    expect(m.subs.insert).not.toHaveBeenCalled();
    expect(m.pricing.quote).not.toHaveBeenCalled();
    expect(s.links.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        student_id: STUDENT_ID,
        subscription_id: SUB_ID,
        kind: 'new',
        package: '8',
        lessons: 8,
        duration: 90,
        amount: 200,
        reference_price: 200,
        currency: 'SAR',
        created_by: SALES_A.id,
        client_request_id: REQ,
      }),
    );
    const audit = expect.objectContaining({ subscription_id: SUB_ID, reference_price: 200 });
    expect(m.audit.record).toHaveBeenCalledWith(expect.objectContaining({ after: audit }));
  });

  it('kind renewal when the student has another priced package', async () => {
    s.links.student.mockResolvedValue({ broughtBy: null, priced: [SUB_ID, 'older-package'] });
    expect((await create({ kind: 'new' })).statusCode).toBe(201);
    expect(s.links.insert).toHaveBeenCalledWith(expect.objectContaining({ kind: 'renewal' }));
  });

  it('pricing, start and used lessons build nothing, so they refuse nothing', async () => {
    expect((await create({ lessonsUsedBefore: 2, startsOn: '2026-01-01' })).statusCode).toBe(201);
    expect(m.subs.insert).not.toHaveBeenCalled();
  });

  it('an admin links any student’s package; a teacher may not', async () => {
    const none = { leadIds: [], guardianIds: [], studentIds: [], phones: [] };
    m.sales.ownership.mockResolvedValue(none);
    const send = (token: 'admin' | 'teacher', url: string, body: object) =>
      call({ method: 'POST', url: `/sales/payment-links${url}`, token, body });
    const { studentId, pricing } = BODY;
    expect((await send('admin', '/quote', { studentId, pricing })).statusCode).toBe(200);
    expect((await send('admin', '', BODY)).statusCode).toBe(201);
    expect(s.links.insert).toHaveBeenCalledWith(expect.objectContaining({ created_by: ADMIN.id }));
    s.links.insert.mockClear();
    expect((await send('teacher', '', BODY)).statusCode).toBe(403);
    expect(s.links.insert).not.toHaveBeenCalled();
  });

  it('404 subscription_not_found: a missing package or another student’s', async () => {
    m.subs.get.mockResolvedValueOnce(null);
    expect(await refused()).toEqual([404, 'subscription_not_found']);
    m.subs.get.mockResolvedValueOnce(
      unpaid({ student_id: OTHER, student: { id: OTHER, code: 'AB-0002', name: 'x' } }),
    );
    expect(await refused()).toEqual([404, 'subscription_not_found']);
  });

  it('409 package_not_unpaid for an active or cancelled package; nothing cancelled', async () => {
    m.subs.get.mockResolvedValueOnce(unpaid({ status: 'active' }));
    expect(await refused()).toEqual([409, 'package_not_unpaid']);
    m.subs.get.mockResolvedValueOnce(unpaid({ status: 'cancelled' }));
    expect(await refused()).toEqual([409, 'package_not_unpaid']);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });

  it('409 has_payments when part of it is paid', async () => {
    m.subs.paid.mockResolvedValue(new Map([[SUB_ID, 50]]));
    expect(await refused()).toEqual([409, 'has_payments']);
  });

  it('409 link_already_open while another link on it can be paid', async () => {
    s.links.forStudent.mockResolvedValue([linkRow({ client_request_id: OTHER })]);
    expect(await refused()).toEqual([409, 'link_already_open']);
  });

  it('a retry of the same form replays its link and makes nothing', async () => {
    s.links.byRequest.mockResolvedValue(linkRow());
    expect((await create()).statusCode).toBe(201);
    expect(s.links.insert).not.toHaveBeenCalled();
    expect(m.subs.get).not.toHaveBeenCalled();
  });
});
