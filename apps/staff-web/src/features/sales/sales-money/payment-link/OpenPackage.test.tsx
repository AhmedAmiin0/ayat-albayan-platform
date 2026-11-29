import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { answer, LINK_QUOTE } from '@/features/sales/sales-money/payment-link/link.fixture';
import { SALES_QUOTE, student } from '@/features/sales/sales-money/sales-money-fixture';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';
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
  usePermissions: () => ({ permissions: [], can: () => false }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const P = t.paymentLinks;
const OPEN = {
  id: '0b6a7c1e-3333-4a8e-9b00-000000000003',
  package: '8' as const,
  duration: 45 as const,
  lessons_total: 8,
  starts_on: '2026-11-20',
  price: 300,
  currency: 'SAR',
};
const refText = (amount: number) =>
  P.referencePrice.replace('{amount}', String(amount)).replace('{currency}', 'ر.س');
const posted = () =>
  apiSend.mock.calls.filter(([, p]) => p === '/sales/payment-links').map((c) => c[2] as object);
const target = (name: string) =>
  screen.getByRole<HTMLInputElement>('radio', { name: new RegExp(name) });

async function online(open = [OPEN]) {
  vi.stubEnv('VITE_FEATURE_STRIPE', '1');
  routeFetch(apiFetch, [
    ['/stripe/feature', { stripe: true }],
    ['/settings', {}],
    ['/sales/money/chat-receipts', []],
    ['/sales/subscriptions/teachers', []],
  ]);
  answer(apiSend, { ...LINK_QUOTE, open_packages: open });
  renderWithClient(
    <SalesMoneyFlow
      start="subscribe"
      students={[student()]}
      phone={PHONE}
      canSend
      onClose={vi.fn()}
    />,
  );
  const method = within(await screen.findByRole('group', { name: t.payments.method }));
  fireEvent.click(method.getByRole('button', { name: t.salesMoney.payOnline }));
}

async function create() {
  const button = screen.getByRole<HTMLButtonElement>('button', { name: P.create });
  await vi.waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.click(button);
}

describe('«دفع إلكتروني» for a student with an open unpaid package', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
    vi.unstubAllEnvs();
  });

  it('«pay this package» is preselected; the amount is its price; the link names it', async () => {
    await online();
    expect(await screen.findByText(refText(OPEN.price))).toBeTruthy();
    expect(target(P.target.existing).checked).toBe(true);
    expect(target(P.target.fresh).checked).toBe(false);
    await create();
    await screen.findByRole('dialog', { name: P.title });
    expect(posted()[0]).toMatchObject({ subscriptionId: OPEN.id, amount: 300, currency: 'SAR' });
  });

  it('«a new package»: the calculator price, and no package id is sent', async () => {
    await online();
    fireEvent.click(await screen.findByRole('radio', { name: P.target.fresh }));
    expect(await screen.findByText(refText(SALES_QUOTE.afterDiscount))).toBeTruthy();
    await create();
    await screen.findByRole('dialog', { name: P.title });
    expect(posted()[0]).toMatchObject({ amount: SALES_QUOTE.afterDiscount });
    expect(posted()[0]).not.toHaveProperty('subscriptionId');
  });

  it('no open package: no choice is offered', async () => {
    await online([]);
    expect(await screen.findByText(refText(SALES_QUOTE.afterDiscount))).toBeTruthy();
    expect(screen.queryByRole('radio', { name: P.target.fresh })).toBeNull();
  });

  it.each([
    'duplicate_open_package',
    'renewal_overlaps_current',
    'used_before_on_renewal',
    'link_already_open',
    'package_not_unpaid',
    'has_payments',
    'subscription_not_found',
  ] as const)('a refusal %s says what to do', async (code) => {
    await online();
    await screen.findByText(refText(OPEN.price));
    apiSend.mockRejectedValueOnce(new ApiError(409, { code }));
    await create();
    expect(await screen.findByText(P.error[code])).toBeTruthy();
  });
});
