import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { mockCall } from '@ab/testing/mock-call';
import { monthLabel } from '@/features/finance/payouts';
import { t } from '@ab/web-kit';
import { openWallet, row } from '@/features/sales/sales/money/testing/my-wallet-kit';

const mockApi = mockCall();
const sent: unknown[] = [];
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => {
    sent.push(request);
    return mockApi.call(request);
  },
}));

const W = t.assistantPortal.wallet;
const L = t.assistants.ledger;
const LIST = '/sales/me/commissions';
const sentQuery = z.object({
  route: z.object({ path: z.string() }),
  query: z.record(z.string(), z.unknown()).default({}),
});
const listQueries = () =>
  sent
    .map((r) => sentQuery.safeParse(r))
    .flatMap((r) => (r.success && r.data.route.path === LIST ? [r.data.query] : []));
const monthSelect = () => screen.getByLabelText<HTMLSelectElement>(L.month);
const values = () => [...monthSelect().options].map((o) => o.value);
const pick = (month: string) => fireEvent.change(monthSelect(), { target: { value: month } });

afterEach(() => {
  mockApi.reset();
  sent.length = 0;
  vi.useRealTimers();
});

describe('MyWallet «عمولاتي» by month', () => {
  it('offers every month first, then 24 months from the server month, not the browser clock', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2031-03-15T12:00:00Z'));
    openWallet(mockApi, [row()], { currentMonth: '2026-10' });
    await waitFor(() => expect(values()[1]).toBe('2026-10'));
    expect(values()).toHaveLength(25);
    expect(values()[0]).toBe('');
    expect(values().at(-1)).toBe('2024-11');
    expect(values()).not.toContain('2031-03');
    expect(monthSelect().options[0]?.textContent).toBe(L.allMonths);
    expect(within(monthSelect()).getByText(monthLabel('2026-09'))).toBeTruthy();
  });

  it('only «كل الأشهر» while my month from the server is unknown', async () => {
    openWallet(mockApi, [row()], { earningsDown: true });
    await screen.findByRole('list', { name: W.list });
    expect(values()).toEqual(['']);
  });

  it('a month asks for its first page, and «كل الأشهر» asks again without a month', async () => {
    openWallet(mockApi, [row()]);
    await waitFor(() => expect(values()).toContain('2026-09'));
    pick('2026-09');
    await waitFor(() =>
      expect(mockApi.reads()).toContainEqual({
        method: 'GET',
        path: `${LIST}?page=1&pageSize=20&month=2026-09`,
      }),
    );
    pick('');
    await waitFor(() => expect(listQueries()).toHaveLength(3));
    expect(Object.keys(listQueries()[0] ?? {})).toEqual(['page', 'pageSize']);
    expect(Object.keys(listQueries()[2] ?? {})).toEqual(['page', 'pageSize']);
  });

  it('a new month from page 2 starts again at page 1', async () => {
    const rows = Array.from({ length: 20 }, (_, i) => row({ id: `c${i}` }));
    openWallet(mockApi, rows, { total: 25 });
    await waitFor(() => expect(values()).toContain('2026-08'));
    fireEvent.click(screen.getByRole('button', { name: '2' }));
    await waitFor(() => expect(listQueries().at(-1)).toEqual({ page: 2, pageSize: 20 }));
    pick('2026-08');
    await waitFor(() =>
      expect(listQueries().at(-1)).toEqual({ page: 1, pageSize: 20, month: '2026-08' }),
    );
  });

  it('a month with no commission shows the empty list and its hint', async () => {
    openWallet(mockApi, [], { byMonth: { '': [row()] } });
    await screen.findByRole('list', { name: W.list });
    pick('2026-10');
    expect(await screen.findByText(W.empty)).toBeTruthy();
    expect(screen.getByText(W.emptyHint)).toBeTruthy();
    expect(screen.queryByRole('list', { name: W.list })).toBeNull();
  });

  it("never shows the last month's rows under a newly picked month while it loads", async () => {
    const old = row({ student: { code: 'AB-1', name: 'earlier' } });
    openWallet(mockApi, [], { byMonth: { '': [old] }, pendingMonth: '2026-10' });
    expect(await screen.findByText(/earlier/)).toBeTruthy();
    pick('2026-10');
    await waitFor(() => expect(screen.queryByText(/earlier/)).toBeNull());
    expect(screen.queryByText(W.empty)).toBeNull();
  });
});
