import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { OPEN_SUB, paymentView, student } from '@/features/sales/sales-money/sales-money-fixture';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

// sales.renew_any (docs/16 row 38): the transfer for a child of the chat's family not hers.

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const PHONE = '+966551110000';

async function open(mine: boolean) {
  const students = [student({ mine, open: [OPEN_SUB] })];
  routeFetch(apiFetch, [
    ['/settings', {}],
    ['/sales/money/family?', { students }],
  ]);
  apiSend.mockResolvedValue(paymentView());
  renderWithClient(
    <SalesMoneyFlow
      start="transfer"
      phone={PHONE}
      students={students}
      onClose={vi.fn()}
    />,
  );
  const dialog = within(screen.getByRole('dialog', { name: t.salesMoney.stepTransfer }));
  const save = dialog.getByRole<HTMLButtonElement>('button', { name: t.salesMoney.saveTransfer });
  await vi.waitFor(() => expect(save.disabled).toBe(false));
  return dialog;
}

describe('step 2 for a child listed through sales.renew_any', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('not hers: POST /sales/payments carries the chat phone; no «إلغاء الباقة»', async () => {
    const dialog = await open(false);
    expect(dialog.queryByRole('button', { name: t.subscriptions.cancel.action })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.salesMoney.saveTransfer }));
    await vi.waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith(
        'POST',
        '/sales/payments',
        expect.objectContaining({ subscriptionId: OPEN_SUB.id, phone: PHONE }),
      ),
    );
    // Done: course days can be booked for it too (docs/16 row 38).
    expect(await screen.findByRole('button', { name: t.booking.bookCourseDays })).toBeTruthy();
  });

  it('hers: the body has no phone (unchanged) and «إلغاء الباقة» stays', async () => {
    const dialog = await open(true);
    expect(dialog.getByRole('button', { name: t.subscriptions.cancel.action })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.salesMoney.saveTransfer }));
    await vi.waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith(
        'POST',
        '/sales/payments',
        expect.not.objectContaining({ phone: expect.anything() }),
      ),
    );
  });
});
