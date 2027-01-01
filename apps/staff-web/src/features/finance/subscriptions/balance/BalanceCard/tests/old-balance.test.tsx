import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { MONEY_KEY } from '@/features/finance/subscriptions/api';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard/BalanceCard';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { signedIn } from '@/test/signed-in';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const UNUSED = { ...WEEKLY, balance: { ...WEEKLY.balance, lessons_used: 0, remaining: 4 } };
const OPENERS = [
  t.payments.record,
  t.salesMoney.usedBeforeEdit.action,
  t.salesMoney.startDateEdit.action,
  t.subscriptions.cancel.action,
  t.subscriptions.new,
];
const noAnswer = () => {
  throw new ApiError(0, null);
};
const reads = (path: string): unknown => {
  if (path.endsWith('/balance')) return balanceOf([UNUSED]);
  if (path.endsWith('/lessons-used-before'))
    return { subscription_id: UNUSED.id, lessons_used_before: 0, max: 3, blocked: null };
  return { items: [], total: 0, page: 1, pageSize: 100 };
};

async function openDialog(button: string) {
  const client = signedIn('subscriptions.edit_terms');
  render(
    <QueryClientProvider client={client}>
      <BalanceCard student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183' }} />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: button }));
  return { client, dialog: await screen.findByRole('dialog') };
}
const readAgain = (client: QueryClient) =>
  act(async () => {
    await client.refetchQueries({ queryKey: MONEY_KEY });
    await new Promise((drawn) => setTimeout(drawn, 0));
  });
const cardShows = (role: 'alert' | 'button') => {
  const dialog = screen.queryByRole('dialog');
  return screen
    .queryAllByRole(role)
    .filter((shown) => !dialog?.contains(shown))
    .map((shown) => shown.textContent);
};

describe('BalanceCard: the balance could not be read again', () => {
  beforeEach(() => {
    mockApi.reset();
    mockApi.onRead(({ path }) => reads(path));
  });

  it.each(OPENERS)(
    '«%s» is open: it stays, the card behind it is the error alone',
    async (name) => {
      const { client, dialog } = await openDialog(name);
      mockApi.onRead(noAnswer);
      await readAgain(client);
      expect(screen.getByRole('dialog')).toBe(dialog);
      expect(cardShows('alert')).toEqual([t.common.error]);
      expect(cardShows('button')).toEqual([]);
    },
  );

  it('a payment without an answer is not offered again until the balance is read', async () => {
    const { client, dialog } = await openDialog(t.payments.record);
    mockApi.onWrite(noAnswer);
    mockApi.onRead(noAnswer);
    fireEvent.click(within(dialog).getByRole('button', { name: t.payments.record }));
    await readAgain(client);
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.cancel }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(cardShows('button')).toEqual([]);
    mockApi.onRead(() => balanceOf([{ ...UNUSED, status: 'active', paid: UNUSED.price }]));
    await readAgain(client);
    expect(cardShows('alert')).toEqual([]);
    expect(cardShows('button')).toContain(t.subscriptions.new);
    expect(cardShows('button')).not.toContain(t.payments.record);
  });
});
