import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { systemResolver } from '@/common/auth/auth.guard';
import type { PermissionResolver } from '@/common/auth/permissions';
import {
  paymentRow,
  STUDENT_ID,
  SUB_ID,
  subRow,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { resetMocks, SALES_B, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import {
  REQ,
  stripeDefaults,
  type StripeMocks,
} from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const RECEIPT = `${SUB_ID}/0f0e0d0c-0000-4000-8000-000000000001.jpg`;
const PAY = {
  subscriptionId: SUB_ID,
  amount: 120,
  currency: 'SAR',
  paidAt: '2026-10-11T09:00:00Z',
  receiptPath: RECEIPT,
  clientRequestId: REQ,
};
const NOBODYS = { leadIds: [], guardianIds: [], studentIds: [], phones: [] };
const renewsAny: PermissionResolver = async (user) => [
  ...(await systemResolver(user)),
  ...(user.role === 'sales' ? (['sales.renew_any'] as const) : []),
];

// After «pay now» the package of the link stands unpaid. The family may still pay it by transfer.
describe('a transfer for the package of an automatic link', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let call: Awaited<ReturnType<typeof stripeApp>>['call'];

  beforeAll(async () => ({ app, m, s, call } = await stripeApp(renewsAny)));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    stripeDefaults(s);
    const own = subRow({ price: 120 });
    m.sales.ownership.mockResolvedValue(NOBODYS);
    m.subs.get.mockResolvedValue(own);
    m.subs.forStudent.mockResolvedValue([own]);
    m.family.studentsOfPhone.mockResolvedValue([
      {
        id: STUDENT_ID,
        code: 'AB-0183',
        name: 'سهيلة',
        status: 'pending_renewal',
        teacher_id: null,
      },
    ]);
    m.family.familyPhone.mockResolvedValue('+966551110000');
    m.family.studentStatus.mockResolvedValue('active');
    m.payments.subscription.mockResolvedValue({
      id: SUB_ID,
      student_id: STUDENT_ID,
      currency: 'SAR',
    });
    m.payments.insert.mockResolvedValue(paymentRow({ amount: 120, recorded_by: SALES_B.id }));
    m.payments.get.mockResolvedValue(paymentRow({ amount: 120, recorded_by: SALES_B.id }));
    m.storage.exists.mockResolvedValue(true);
  });

  it('the transfer step offers it, and who renews any student records it for an unowned one', async () => {
    const url = '/sales/money/family?phone=%2B966551110000';
    const family = await call({ method: 'GET', url, token: 'salesB' });
    expect(family.json().students[0].open.map((p: { id: string }) => p.id)).toEqual([SUB_ID]);
    const paid = await call({ method: 'POST', url: '/sales/payments', token: 'salesB', body: PAY });
    expect(paid.statusCode).toBe(201);
    expect(m.payments.insert).toHaveBeenCalledWith(
      expect.objectContaining({ subscription_id: SUB_ID, amount: 120, recorded_by: SALES_B.id }),
    );
  });
});
