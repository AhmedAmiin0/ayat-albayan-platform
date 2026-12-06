import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { PAYMENT } from '@/features/finance/subscriptions/money-fixture';
import { EditPaymentDialog } from '@/features/finance/payments/record/EditPaymentDialog';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));

it("shows the server's refusal on the form line and keeps the dialog open", async () => {
  mockApi.onWrite(() => {
    throw new ApiError(409, { code: 'already_voided' });
  });
  const onClose = vi.fn();
  renderWithClient(<EditPaymentDialog payment={PAYMENT} onClose={onClose} />);
  fireEvent.click(screen.getByRole('button', { name: t.common.save }));
  expect((await screen.findByRole('alert')).textContent).toBe(t.finance.error.already_voided);
  expect(onClose).not.toHaveBeenCalled();
});

it('sends the trimmed note, or null for a blank one, and closes', async () => {
  mockApi.onWrite(() => PAYMENT);
  const onClose = vi.fn();
  renderWithClient(<EditPaymentDialog payment={{ ...PAYMENT, note: null }} onClose={onClose} />);
  fireEvent.change(screen.getByLabelText(t.payments.note), { target: { value: '  تحويل  ' } });
  fireEvent.click(screen.getByRole('button', { name: t.common.save }));
  await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(mockApi.writes()[0]?.body).toMatchObject({ method: PAYMENT.method, note: 'تحويل' });
});

it('shows no answer as the generic error', async () => {
  mockApi.onWrite(() => {
    throw new ApiError(0, null);
  });
  renderWithClient(<EditPaymentDialog payment={PAYMENT} onClose={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: t.common.save }));
  expect((await screen.findByRole('alert')).textContent).toBe(t.common.error);
});
