import type { NotificationItem } from '@ab/shared';
import type { MyCommissionRow, MyEarnings } from '@ab/money';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { MockCall } from '@ab/testing/mock-call';
import { MyWallet } from '@/features/sales/sales/money/MyWallet';

export const row = (over: Partial<MyCommissionRow> = {}): MyCommissionRow => ({
  id: 'c1',
  student: { code: 'AB-1022', name: 'lmkl' },
  kind: 'first',
  share_percent: 100,
  amount: 50,
  currency: 'EGP',
  earned_at: '2026-10-29T16:42:13Z',
  method: 'card',
  state: 'due',
  statement_month: null,
  void_reason: null,
  ...over,
});
const EARNINGS: MyEarnings = {
  terms: null,
  this_month: {},
  commissions_total: {},
  statements: [],
  wallet: { EGP: { due: 50, paid: 40, this_month: 50 }, SAR: { due: 75, paid: 0, this_month: 0 } },
};
const noBell = (): NotificationItem[] => [];

export function openWallet(
  mockApi: MockCall,
  rows: MyCommissionRow[],
  over: {
    total?: number;
    wallet?: MyEarnings['wallet'];
    earningsDown?: boolean;
    bell?: () => NotificationItem[];
  } = {},
) {
  const bellOf = over.bell ?? noBell;
  mockApi.onRead(({ path }) => {
    const bell = bellOf();
    if (path.startsWith('/me/notifications'))
      return { items: bell, total: bell.length, page: 1, pageSize: 20, unread: 0 };
    if (path.startsWith('/sales/me/commissions'))
      return { items: rows, total: over.total ?? rows.length, page: 1, pageSize: 20 };
    if (over.earningsDown) throw new Error('down');
    return { ...EARNINGS, wallet: over.wallet ?? EARNINGS.wallet };
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MyWallet />
    </QueryClientProvider>,
  );
  return client;
}
