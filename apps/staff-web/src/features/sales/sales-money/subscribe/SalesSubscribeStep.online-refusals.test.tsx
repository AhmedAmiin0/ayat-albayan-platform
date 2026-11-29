import type { SalesFamilyStudent } from '@ab/shared';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { answer } from '@/features/sales/sales-money/payment-link/link.fixture';
import { student } from '@/features/sales/sales-money/sales-money-fixture';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';
import { create, postedTo } from './testing/SalesSubscribeStep.online.fixture';
import { online as openOnline } from './testing/SalesSubscribeStep.online.render-fixture';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({
    permissions: [],
    can: (p: string) => p === 'subscriptions.set_start_date',
  }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const P = t.paymentLinks;
const online = (students?: SalesFamilyStudent[]) =>
  openOnline({ read: apiFetch, write: apiSend }, students);
const posted = (path: string) => postedTo(apiSend, path);

describe('«اشتراك جديد» → «دفع إلكتروني» (owner 2026-10-29, the Stripe test build)', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
    vi.unstubAllEnvs();
  });

  it('a child due for a renewal: no kind is sent, the API derives it from her priced packages', async () => {
    await online([student({ status: 'active', renew_due: true })]);
    await create();
    await screen.findByRole('dialog', { name: P.title });
    expect(posted('/sales/payment-links')[0]).toMatchObject({ studentId: student().id });
    expect(posted('/sales/payment-links')[0]).not.toHaveProperty('kind');
  });

  it('an API refusal is said in the form', async () => {
    await online();
    apiSend.mockRejectedValueOnce(new Error('x'));
    await create();
    expect(await screen.findByText(P.error.generic)).toBeTruthy();
  });

  it('a refusal with the subscribe step’s own code (the teacher gone inactive) says it, never «try again»', async () => {
    await online();
    apiSend.mockRejectedValueOnce(new ApiError(400, { code: 'teacher_not_found' }));
    await create();
    expect(await screen.findByText(t.salesMoney.error.teacher_not_found)).toBeTruthy();
  });

  it('a child listed through sales.renew_any (mine: false): no method to pick, the bank transfer only', async () => {
    vi.stubEnv('VITE_FEATURE_STRIPE', '1');
    routeFetch(apiFetch, [
      ['/stripe/feature', { stripe: true }],
      ['/settings', {}],
      ['/sales/subscriptions/teachers', []],
    ]);
    answer(apiSend);
    renderWithClient(
      <SalesMoneyFlow
        start="subscribe"
        students={[student({ mine: false })]}
        phone={PHONE}
        onClose={vi.fn()}
      />,
    );
    await vi.waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/stripe/feature'));
    expect(await screen.findByText(t.salesMoney.price)).toBeTruthy();
    expect(screen.queryByRole('group', { name: t.payments.method })).toBeNull();
  });
});
