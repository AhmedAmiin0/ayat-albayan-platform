import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SUMMARY } from '@/features/reporting/dashboard/dashboard-fixture';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import {
  FinanceSummaryPage,
  financeSearch,
  financeTabSearchOf,
  type FinanceTab,
} from '@/features/finance/finance/FinanceSummaryPage';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const DUES = {
  currency: 'EGP',
  rows: [],
  totals: { earned: 0, paid: 0, owed: 0, teachers_owed: 0 },
};
const OWED = { rows: [], totals: [], total: 0, currency: 'SAR', fx_missing: [] };

interface Opened {
  fail?: boolean;
  canExport?: boolean;
}

function open(tab: FinanceTab, { fail = false, canExport = true }: Opened = {}) {
  let down = fail;
  mockApi.onRead(async ({ path }) => {
    if (path.startsWith('/dashboard/summary') && down) throw new Error('down');
    if (path.startsWith('/teacher-earnings')) return DUES;
    if (path.startsWith('/receivables')) return OWED;
    return SUMMARY;
  });
  const onTab = vi.fn();
  const onYear = vi.fn();
  render(
    <QueryClientProvider client={canExport ? signedIn('exports.read') : signedIn()}>
      <FinanceSummaryPage year="2026" onYear={onYear} tab={tab} onTab={onTab} />
    </QueryClientProvider>,
  );
  return { onTab, onYear, heal: () => (down = false) };
}

describe('FinanceSummaryPage tabs (docs/66 UX-R2-35, 36, 37)', () => {
  beforeEach(() => mockApi.reset('read'));

  it('the month tab shows the totals and months, not the categories or exports', async () => {
    open('month');
    expect((await screen.findAllByText(t.dashboard.grossMargin)).length).toBeGreaterThan(0);
    expect(screen.queryByRole('region', { name: t.exports.title })).toBeNull();
    expect(screen.queryByRole('table', { name: t.dashboard.expensesByCategory })).toBeNull();
  });

  it('the category tab shows only the expenses by category', async () => {
    open('category');
    expect(await screen.findByRole('table', { name: t.dashboard.expensesByCategory })).toBeTruthy();
    expect(screen.queryByText(t.dashboard.grossMargin)).toBeNull();
  });

  it('without exports.read: no exports tab, and ?tab=exports shows the month', async () => {
    open('exports', { canExport: false });
    expect((await screen.findAllByText(t.dashboard.grossMargin)).length).toBeGreaterThan(0);
    expect(screen.queryByRole('region', { name: t.exports.title })).toBeNull();
    expect(screen.queryByRole('tab', { name: t.finance.tabs.exports })).toBeNull();
    const month = screen.getByRole('tab', { name: t.finance.tabs.month });
    expect(month.getAttribute('aria-selected')).toBe('true');
  });

  it('a failed summary shows the error with a retry, not a loading line forever', async () => {
    const { heal } = open('month', { fail: true });
    await screen.findByRole('alert');
    expect(screen.queryByText(t.common.loading)).toBeNull();
    heal();
    fireEvent.click(screen.getByRole('button', { name: t.common.retry }));
    expect((await screen.findAllByText(t.dashboard.grossMargin)).length).toBeGreaterThan(0);
  });

  it('the all-time tiles say «to date», and the year sits with the tabs', async () => {
    const { onYear, onTab } = open('month');
    expect(t.finance.teachersOwedKpi).toContain(t.finance.toDate);
    expect(t.finance.receivablesKpi).toContain(t.finance.toDate);
    fireEvent.change(await screen.findByLabelText(t.finance.year), { target: { value: '2025' } });
    expect(onYear).toHaveBeenCalledWith('2025');
    fireEvent.click(screen.getByRole('tab', { name: t.finance.tabs.exports }));
    expect(onTab).toHaveBeenCalledWith('exports');
  });

  it('?year= and ?tab= keep valid values and drop the rest', () => {
    expect(financeSearch.parse({ year: '2025', tab: 'category' })).toEqual({
      year: '2025',
      tab: 'category',
    });
    expect(financeSearch.parse({ year: '25', tab: 'x' })).toEqual({
      year: undefined,
      tab: undefined,
    });
    expect(financeTabSearchOf('month')).toEqual({ tab: undefined });
  });
});
