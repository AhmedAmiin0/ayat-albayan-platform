import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { PAYOUT } from '@/features/finance/subscriptions/money-fixture';
import { PayPayoutDialog } from '@/features/finance/payouts/pay/PayPayoutDialog';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));

function renderDialog() {
  renderWithClient(<PayPayoutDialog payout={PAYOUT} onClose={vi.fn()} onSaved={vi.fn()} />);
  return screen.getByRole('button', { name: t.finance.confirmPaid });
}

it('shows a receipt of the wrong type under the receipt and sends nothing', async () => {
  const pay = renderDialog();
  const input = screen.getByLabelText(t.payments.addReceipt);
  const file = new File(['x'], 'notes.txt', { type: 'text/plain' });
  fireEvent.change(input, { target: { files: [file] } });
  fireEvent.click(pay);
  expect((await screen.findByRole('alert')).textContent).toBe(t.payments.error.receipt_type);
  expect(input.getAttribute('aria-invalid')).toBe('true');
  expect(mockApi.writes()).toHaveLength(0);
});

it("shows the server's refusal on the form line", async () => {
  mockApi.onWrite(() => {
    throw new ApiError(409, { code: 'payout_frozen' });
  });
  fireEvent.click(renderDialog());
  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toBe(t.payouts.error.payout_frozen);
});

it('pays with the trimmed note and no receipt', async () => {
  mockApi.onWrite(() => PAYOUT);
  renderWithClient(<PayPayoutDialog payout={PAYOUT} onClose={vi.fn()} onSaved={vi.fn()} />);
  fireEvent.change(screen.getByLabelText(t.payments.note), { target: { value: ' نقدا ' } });
  fireEvent.click(screen.getByRole('button', { name: t.finance.confirmPaid }));
  await vi.waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  expect(mockApi.writes()[0]?.body).toMatchObject({
    method: 'bank',
    note: 'نقدا',
    receiptPath: null,
  });
});
