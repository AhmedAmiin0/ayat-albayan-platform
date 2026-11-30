import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { OPEN_SUB, SALES_QUOTE, student } from '@/features/sales/sales-money/sales-money-fixture';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';
import { dateLabel } from '@/features/teaching/schedule';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
const grants = vi.hoisted(() => ({ canSetStart: true }));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => grants.canSetStart }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const FROM = '2030-01-20';
const UNTIL = '2030-01-19';
const CANCEL_URL = `/sales/subscriptions/${OPEN_SUB.id}/cancel`;
const overlap = (body: object) =>
  new ApiError(400, { code: 'renewal_overlaps_current', message: 'x', from: FROM, ...body });
const unpaid = overlap({ id: OPEN_SUB.id, status: 'unpaid', until: UNTIL });

function open(failure: ApiError) {
  routeFetch(apiFetch, [
    ['/settings', {}],
    ['/sales/money/chat-receipts', []],
    [
      `/sales/packages/${OPEN_SUB.id}/cancel`,
      { subscriptionId: OPEN_SUB.id, block: null, lessons: 0 },
    ],
  ]);
  apiSend.mockImplementation(async (_m: string, path: string) => {
    if (path === '/sales/subscriptions/quote') return SALES_QUOTE;
    if (path === CANCEL_URL) return { ...OPEN_SUB, status: 'cancelled', cancelledLessons: 0 };
    throw failure;
  });
  renderWithClient(
    <SalesMoneyFlow
      start="subscribe"
      students={[student({ open: [OPEN_SUB] })]}
      onClose={vi.fn()}
    />,
  );
  const dialog = within(screen.getByRole('dialog', { name: t.salesMoney.newSubscription }));
  fireEvent.click(dialog.getByRole('button', { name: t.salesMoney.saveSubscription }));
  return dialog;
}

describe('step 1: an open package in the way of the new one', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
    grants.canSetStart = true;
  });

  it('400 overlap with an unpaid package: says the days; «start from» fills the date', async () => {
    const dialog = open(unpaid);
    const text = t.openPackage.overlapUnpaid
      .replace('{until}', dateLabel(UNTIL))
      .replace('{from}', dateLabel(FROM));
    expect((await dialog.findByRole('alert')).textContent).toContain(text);
    const start = t.openPackage.startFrom.replace('{from}', dateLabel(FROM));
    fireEvent.click(dialog.getByRole('button', { name: start }));
    expect(dialog.getByLabelText<HTMLInputElement>(t.salesMoney.startsOn).value).toBe(FROM);
  });

  it('«cancel the unpaid package» cancels it by id and clears the alert', async () => {
    const dialog = open(unpaid);
    fireEvent.click(await dialog.findByRole('button', { name: t.openPackage.cancelUnpaid }));
    const confirm = within(
      await screen.findByRole('dialog', { name: t.subscriptions.cancel.title }),
    );
    const confirmButton = confirm.getByRole('button', { name: t.subscriptions.cancel.confirm });
    await vi.waitFor(() => expect(confirmButton.hasAttribute('disabled')).toBe(false));
    fireEvent.click(confirmButton);
    await vi.waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', CANCEL_URL, { lessons: 0 }),
    );
    await vi.waitFor(() => expect(dialog.queryByRole('alert')).toBeNull());
  });

  it('without subscriptions.set_start_date the message shows but no start action', async () => {
    grants.canSetStart = false;
    const dialog = open(unpaid);
    await dialog.findByRole('alert');
    expect(dialog.queryByRole('button', { name: /^.*2030.*$/ })).toBeNull();
    expect(dialog.getByRole('button', { name: t.openPackage.cancelUnpaid })).toBeTruthy();
  });

  it('a running package: the days and the start action, no cancel', async () => {
    const dialog = open(overlap({ id: OPEN_SUB.id, status: 'active', until: UNTIL }));
    const text = t.openPackage.overlap
      .replace('{until}', dateLabel(UNTIL))
      .replace('{from}', dateLabel(FROM));
    expect((await dialog.findByRole('alert')).textContent).toContain(text);
    expect(dialog.queryByRole('button', { name: t.openPackage.cancelUnpaid })).toBeNull();
  });

  it('409 duplicate_open_package keeps «open» and adds the cancel of the unpaid twin', async () => {
    const dialog = open(
      new ApiError(409, { code: 'duplicate_open_package', message: 'x', id: OPEN_SUB.id }),
    );
    expect((await dialog.findByRole('alert')).textContent).toContain(t.openPackage.duplicate);
    expect(dialog.getByRole('button', { name: t.openPackage.open })).toBeTruthy();
    expect(dialog.getByRole('button', { name: t.openPackage.cancelUnpaid })).toBeTruthy();
  });
});
