import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { SALES_QUOTE, OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  apiFetch,
  apiSend,
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => false }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const creates = () =>
  apiSend.mock.calls
    .filter(([, path]) => path === '/sales/subscriptions')
    .map((c) => c[2] as Record<string, unknown>);
const duplicate = new ApiError(409, {
  code: 'duplicate_open_package',
  message: 'duplicate_open_package',
  id: OPEN_SUB.id,
});

describe('step 1: the same package saved twice (docs/65 DATA-5)', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('409: «already open», one key for every tap, and «open» continues with the open package', async () => {
    apiSend.mockImplementation(async (_m: string, path: string) => {
      if (path === '/sales/subscriptions/quote') return SALES_QUOTE;
      throw duplicate;
    });
    routeFetch(apiFetch, [
      ['/settings', {}],
      ['/sales/money/chat-receipts', []],
    ]);
    renderWithClient(
      <SalesMoneyFlow
        start="subscribe"
        students={[student({ open: [OPEN_SUB] })]}
        onClose={vi.fn()}
      />,
    );
    const dialog = within(screen.getByRole('dialog', { name: t.salesMoney.newSubscription }));
    const save = () =>
      fireEvent.click(dialog.getByRole('button', { name: t.salesMoney.saveSubscription }));
    save();
    expect((await dialog.findByRole('alert')).textContent).toContain(t.openPackage.duplicate);
    fireEvent.click(dialog.getByRole('button', { name: t.pricing.discounts['10'] }));
    save();
    await vi.waitFor(() => expect(creates()).toHaveLength(2));
    expect(creates()[1]?.clientRequestId).toBe(creates()[0]?.clientRequestId);
    fireEvent.click(dialog.getByRole('button', { name: t.openPackage.open }));
    expect(await screen.findByRole('dialog', { name: t.salesMoney.stepTransfer })).toBeTruthy();
  });
});
