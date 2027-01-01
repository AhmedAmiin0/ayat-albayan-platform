import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { moneyText } from '@/features/finance/subscriptions';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient, paymentsServer } from '@/features/finance/subscriptions/payments-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

it('a refund speaks of refunds: no sentence sends her to record a payment', async () => {
  const server = paymentsServer();
  const sub = { ...WEEKLY, paid: 100 };
  render(
    <QueryClientProvider client={appClient()}>
      <RecordPaymentDialog subscription={sub} kind="refund" onClose={vi.fn()} onSaved={vi.fn()} />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog'));
  const giveBack = (amount: string) => {
    const field = dialog.getByLabelText(new RegExp(t.payments.amount));
    fireEvent.change(field, { target: { value: amount } });
    fireEvent.click(dialog.getByRole('button', { name: t.finance.refund }));
  };
  mockApi.onWrite(({ body }) => {
    server.book(body);
    throw new TypeError('no answer');
  });
  giveBack('40');
  expect(await dialog.findByText(t.finance.refundOffline)).toBeTruthy();
  mockApi.onWrite(({ body }) => server.book(body));
  giveBack('60');
  const said = t.finance.refundedEarlier.replace('{amount}', moneyText(40, 'SAR'));
  expect(await dialog.findByText(said)).toBeTruthy();
  expect(screen.queryByText(/دفعة جديدة|تسجيل الدفعة/)).toBeNull();
});
