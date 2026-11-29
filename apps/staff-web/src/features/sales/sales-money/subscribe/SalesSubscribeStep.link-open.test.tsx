import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { answer } from '@/features/sales/sales-money/payment-link/link.fixture';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';
import { linkView } from '@/features/sales/sales/money/links/link.fixture';
import { dateLabel } from '@/features/teaching/schedule';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  apiFetch,
  apiSend,
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const P = t.paymentLinks;
const FROM = '2030-01-20';
const UNTIL = '2030-01-19';
const FOR_PACKAGE = '/sales/payment-links/for-package';
const overlap = new ApiError(400, {
  code: 'renewal_overlaps_current',
  from: FROM,
  id: OPEN_SUB.id,
  status: 'unpaid',
  until: UNTIL,
});
const duplicate = new ApiError(409, { code: 'duplicate_open_package', id: OPEN_SUB.id });

async function failedLink(failure: ApiError) {
  vi.stubEnv('VITE_FEATURE_STRIPE', '1');
  routeFetch(apiFetch, [
    ['/stripe/feature', { stripe: true }],
    ['/settings', {}],
    ['/sales/money/chat-receipts', []],
    [
      `/sales/packages/${OPEN_SUB.id}/cancel`,
      { subscriptionId: OPEN_SUB.id, block: null, lessons: 0 },
    ],
  ]);
  answer(apiSend);
  const base = apiSend.getMockImplementation();
  apiSend.mockImplementation(async (m: string, path: string, body: unknown) => {
    if (path === '/sales/payment-links') throw failure;
    if (path === FOR_PACKAGE) return linkView({ subscription_id: OPEN_SUB.id });
    return base?.(m, path, body);
  });
  renderWithClient(
    <SalesMoneyFlow
      start="subscribe"
      students={[student({ open: [OPEN_SUB] })]}
      phone={PHONE}
      canSend
      onClose={vi.fn()}
    />,
  );
  const dialog = within(screen.getByRole('dialog', { name: t.salesMoney.newSubscription }));
  fireEvent.click(await dialog.findByRole('button', { name: t.salesMoney.payOnline }));
  const create = await dialog.findByRole<HTMLButtonElement>('button', { name: P.create });
  await vi.waitFor(() => expect(create.disabled).toBe(false));
  fireEvent.click(create);
  return dialog;
}

describe('the link sheet: an open package in the way of the new link', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
    vi.unstubAllEnvs();
  });

  it('renewal_overlaps_current says the days and offers «start from» and cancel', async () => {
    const dialog = await failedLink(overlap);
    const text = t.openPackage.overlapUnpaid
      .replace('{until}', dateLabel(UNTIL))
      .replace('{from}', dateLabel(FROM));
    expect((await dialog.findByRole('alert')).textContent).toContain(text);
    expect(dialog.queryByText(t.salesMoney.error.renewal_overlaps_current)).toBeNull();
    fireEvent.click(
      dialog.getByRole('button', {
        name: t.openPackage.startFrom.replace('{from}', dateLabel(FROM)),
      }),
    );
    expect(dialog.getByLabelText<HTMLInputElement>(t.salesMoney.startsOn).value).toBe(FROM);
    fireEvent.click(dialog.getByRole('button', { name: t.openPackage.cancelUnpaid }));
    expect(await screen.findByRole('dialog', { name: t.subscriptions.cancel.title })).toBeTruthy();
  });

  it('duplicate_open_package offers the link for the existing package by its id', async () => {
    const dialog = await failedLink(duplicate);
    expect((await dialog.findByRole('alert')).textContent).toContain(t.openPackage.duplicate);
    expect(dialog.getByRole('button', { name: t.openPackage.cancelUnpaid })).toBeTruthy();
    fireEvent.click(await dialog.findByRole('button', { name: P.forPackage }));
    expect(await screen.findByRole('dialog', { name: P.title })).toBeTruthy();
    expect(apiSend).toHaveBeenCalledWith('POST', FOR_PACKAGE, {
      subscriptionId: OPEN_SUB.id,
      clientRequestId: expect.any(String),
    });
    expect(screen.getByRole('button', { name: P.sendInChat })).toBeTruthy();
  });
});
