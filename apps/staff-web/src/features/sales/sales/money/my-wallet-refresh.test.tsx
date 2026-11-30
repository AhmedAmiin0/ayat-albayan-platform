import type { NotificationItem } from '@ab/shared';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t, notificationsQuery } from '@ab/web-kit';
import { openWallet, row } from '@/features/sales/sales/money/testing/my-wallet-kit';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.assistantPortal.wallet;
let bell: NotificationItem[] = [];
type WalletArgs = Parameters<typeof openWallet>;
const open = (rows: WalletArgs[1], over?: WalletArgs[2]) =>
  openWallet(mockApi, rows, { ...over, bell: () => bell });
const calls = (prefix: string) => mockApi.reads().filter((r) => r.path.startsWith(prefix)).length;

afterEach(() => {
  mockApi.reset();
  bell = [];
});

describe('MyWallet «العمولات»: paging, refresh and the balance edge cases', () => {
  it('more than one page: the pager asks for page 2', async () => {
    open(
      Array.from({ length: 20 }, (_, i) => row({ id: `c${i}` })),
      { total: 25 },
    );
    await screen.findByRole('list', { name: W.list });
    fireEvent.click(screen.getByRole('button', { name: '2' }));
    await waitFor(() =>
      expect(mockApi.reads()).toContainEqual({
        method: 'GET',
        path: '/sales/me/commissions?page=2&pageSize=20',
      }),
    );
  });

  it('a new «عمولة جديدة» on the bell refreshes the wallet; watching the bell adds no request of its own', async () => {
    const client = open([row()]);
    await screen.findByRole('list', { name: W.list });
    await waitFor(() => expect(calls('/me/notifications')).toBe(1));
    const before = { list: calls('/sales/me/commissions'), earnings: calls('/sales/me/earnings') };
    bell = [
      {
        id: 'n1',
        kind: 'commission_earned',
        title: '',
        body: '',
        data: {},
        created_at: '2026-10-29T16:42:15Z',
        read_at: null,
      },
    ];
    await act(async () => client.refetchQueries({ queryKey: notificationsQuery.queryKey }));
    await waitFor(() => expect(calls('/sales/me/commissions')).toBe(before.list + 1));
    expect(calls('/sales/me/earnings')).toBe(before.earnings + 1);
    expect(calls('/me/notifications')).toBe(2);
  });

  it('the balance failed to load: its own message and retry above the entries', async () => {
    open([row()], { earningsDown: true });
    expect(await screen.findByText(new RegExp(t.sales.loadFailed))).toBeTruthy();
    expect(await screen.findByRole('list', { name: W.list })).toBeTruthy();
    const before = calls('/sales/me/earnings');
    fireEvent.click(screen.getByRole('button', { name: t.sales.retry }));
    await waitFor(() => expect(calls('/sales/me/earnings')).toBe(before + 1));
  });

  it('below zero (voided after it was paid): «يُخصم من كشفك القادم» and the amount without a minus', async () => {
    open([row()], { wallet: { EGP: { due: -50, paid: 50, this_month: 0 } } });
    const egp = (await screen.findByText(W.owedBack)).closest('[data-currency]') as HTMLElement;
    expect(egp.textContent).toContain('50');
    expect(egp.textContent).not.toMatch(/[-−]\s*50/);
    expect(screen.queryByText(W.due, { selector: '[data-currency] span' })).toBeNull();
  });
});
