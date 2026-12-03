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
  current_month: '2026-10',
};
const noBell = (): NotificationItem[] => [];
const monthOf = (path: string): string =>
  new URLSearchParams(path.split('?')[1] ?? '').get('month') ?? '';

export function openWallet(
  mockApi: MockCall,
  rows: MyCommissionRow[],
  over: {
    total?: number;
    wallet?: MyEarnings['wallet'];
    earningsDown?: boolean;
    bell?: () => NotificationItem[];
    /** The rows of a filtered month (`''` is every month); a month not listed has none. */
    byMonth?: Readonly<Record<string, MyCommissionRow[]>>;
    currentMonth?: string;
    /** A month whose list never answers, to see what shows while it loads. */
    pendingMonth?: string;
  } = {},
) {
  const bellOf = over.bell ?? noBell;
  const listFor = (path: string) => (over.byMonth ? (over.byMonth[monthOf(path)] ?? []) : rows);
  mockApi.onRead(({ path }) => {
    const bell = bellOf();
    if (path.startsWith('/me/notifications'))
      return { items: bell, total: bell.length, page: 1, pageSize: 20, unread: 0 };
    if (path.startsWith('/sales/me/commissions')) {
      if (monthOf(path) === over.pendingMonth) return new Promise(() => undefined);
      const items = listFor(path);
      return { items, total: over.total ?? items.length, page: 1, pageSize: 20 };
    }
    if (over.earningsDown) throw new Error('down');
    const current_month = over.currentMonth ?? EARNINGS.current_month;
    return { ...EARNINGS, wallet: over.wallet ?? EARNINGS.wallet, current_month };
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MyWallet />
    </QueryClientProvider>,
  );
  return client;
}
