import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard/BalanceCard';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const OWED = { ...WEEKLY, price: 81, paid: 0 };

describe('BalanceCard: a payment the server refuses', () => {
  beforeEach(() => mockApi.reset());

  it('the package was cancelled meanwhile: the dialog keeps the entry and says why', async () => {
    mockApi.onRead(() => balanceOf([OWED]));
    mockApi.onWrite(() => {
      mockApi.onRead(() => balanceOf([]));
      throw new ApiError(409, { code: 'subscription_cancelled' });
    });
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <BalanceCard student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183' }} />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: t.payments.record }));
    const dialog = within(await screen.findByRole('dialog'));
    const amount = dialog.getByLabelText(new RegExp(t.payments.amount));
    fireEvent.change(amount, { target: { value: '80' } });
    fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
    // The card behind the dialog has read the family again: the package is gone from it.
    expect(await screen.findByText(t.subscriptions.empty)).toBeTruthy();
    expect(await screen.findByText(t.payments.error.subscription_cancelled)).toBeTruthy();
    expect(screen.getByDisplayValue('80')).toBeTruthy();
  });
});
