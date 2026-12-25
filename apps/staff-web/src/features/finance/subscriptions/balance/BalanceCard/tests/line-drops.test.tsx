import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard/BalanceCard';
import { balanceOf, PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const sentId = z.object({ clientRequestId: z.uuid() });
const line = { up: true };
const overTheLine = <T,>(answer: T): T => {
  if (!line.up) throw new ApiError(0, null);
  return answer;
};
const posts = () => mockApi.writes().filter((w) => w.path === '/payments');

function renderCard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <BalanceCard student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183' }} />
    </QueryClientProvider>,
  );
  return client;
}

describe('BalanceCard: the line drops', () => {
  beforeEach(() => {
    mockApi.reset();
    line.up = true;
    mockApi.onRead(() => overTheLine(balanceOf([{ ...WEEKLY, price: 81, paid: 0 }])));
    mockApi.onWrite(() => overTheLine(PAYMENT));
  });

  it('during a payment: the dialog keeps the entry, the second press sends the same id', async () => {
    const client = renderCard();
    fireEvent.click(await screen.findByRole('button', { name: t.payments.record }));
    const dialog = within(await screen.findByRole('dialog'));
    const amount = dialog.getByLabelText(new RegExp(t.payments.amount));
    fireEvent.change(amount, { target: { value: '80' } });
    line.up = false;
    fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    await client.refetchQueries();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByDisplayValue('80')).toBeTruthy();
    line.up = true;
    fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
    await waitFor(() => expect(posts()).toHaveLength(2));
    const [first] = posts().map((w) => sentId.parse(w.body));
    const same = { amount: 80, clientRequestId: first?.clientRequestId };
    expect(posts()).toMatchObject([{ body: same }, { body: same }]);
  });

  it('on the first look: the error in place of the card', async () => {
    line.up = false;
    renderCard();
    expect(await screen.findByText(t.common.error)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.subscriptions.new })).toBeNull();
  });
});
