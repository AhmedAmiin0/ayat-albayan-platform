import { counted } from '@ab/core';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

// Cancelling a package she made by mistake, with nothing paid.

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

function open(sub = OPEN_SUB, lessons = 0) {
  routeFetch(apiFetch, [
    ['/settings', {}],
    [`/sales/packages/${sub.id}/cancel`, { subscriptionId: sub.id, block: null, lessons }],
  ]);
  const onClose = vi.fn();
  renderWithClient(
    <SalesMoneyFlow start="transfer" students={[student({ open: [sub] })]} onClose={onClose} />,
  );
  return {
    dialog: within(screen.getByRole('dialog', { name: t.salesMoney.stepTransfer })),
    onClose,
  };
}

/** The confirm waits for the booked-lessons check: click it once it is enabled. */
async function clickConfirm(button: HTMLElement) {
  await vi.waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(button);
}

describe('step 2: cancel a package made by mistake', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('nothing paid: «إلغاء الباقة» → confirm → POST /sales/subscriptions/:id/cancel, and the flow closes', async () => {
    const { dialog, onClose } = open({ ...OPEN_SUB, paid: 0 });
    fireEvent.click(dialog.getByRole('button', { name: t.subscriptions.cancel.action }));
    const confirm = within(
      await screen.findByRole('dialog', { name: t.subscriptions.cancel.title }),
    );
    apiSend.mockResolvedValue({ ...OPEN_SUB, status: 'cancelled', cancelledLessons: 0 });
    await clickConfirm(confirm.getByRole('button', { name: t.subscriptions.cancel.confirm }));
    await vi.waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', `/sales/subscriptions/${OPEN_SUB.id}/cancel`, {
        lessons: 0,
      }),
    );
    await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(apiSend).toHaveBeenCalledTimes(1);
    expect(apiSend).not.toHaveBeenCalledWith('POST', '/sales/payments', expect.anything());
  });

  it('Enter in the reason field cancels only: the transfer form never submits', async () => {
    const { dialog } = open({ ...OPEN_SUB, paid: 0 });
    fireEvent.click(dialog.getByRole('button', { name: t.subscriptions.cancel.action }));
    const confirm = within(
      await screen.findByRole('dialog', { name: t.subscriptions.cancel.title }),
    );
    apiSend.mockResolvedValue({ ...OPEN_SUB, status: 'cancelled', cancelledLessons: 0 });
    const field = confirm.getByLabelText(t.subscriptions.cancel.reason);
    fireEvent.submit(field.closest('form') as HTMLFormElement);
    await vi.waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1));
    expect(apiSend.mock.calls.map((c) => c[1])).toEqual([
      `/sales/subscriptions/${OPEN_SUB.id}/cancel`,
    ]);
  });

  it('the confirmation says how many booked lessons go with the package', async () => {
    const { dialog } = open({ ...OPEN_SUB, paid: 0 }, 8);
    fireEvent.click(dialog.getByRole('button', { name: t.subscriptions.cancel.action }));
    const confirm = within(
      await screen.findByRole('dialog', { name: t.subscriptions.cancel.title }),
    );
    const line = counted(t.subscriptions.cancel.lessons, 8);
    expect(await confirm.findByText(line)).toBeTruthy();
  });

  it('a package with money already paid offers no cancel', () => {
    const { dialog } = open({ ...OPEN_SUB, paid: 50 });
    expect(dialog.queryByRole('button', { name: t.subscriptions.cancel.action })).toBeNull();
  });
});
