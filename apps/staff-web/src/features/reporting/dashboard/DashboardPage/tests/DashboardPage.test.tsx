import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { SUMMARY, WORK } from '@/features/reporting/dashboard/dashboard-fixture';
import { DashboardPage } from '@/features/reporting/dashboard/DashboardPage/DashboardPage';
import { previousMonth, type DashboardSearch } from '@/features/reporting/dashboard/search';
import { setConfirmationRequired } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const DUES = {
  currency: 'EGP',
  rows: [],
  totals: { earned: 900, paid: 300, owed: 600, teachers_owed: 2 },
};
const OWED = { rows: [], totals: [], total: 450, currency: 'SAR', fx_missing: [] };
/** The dashboard's reads: work queue, today's lessons, latest threads, money, else a summary. */
function answer(path: string): unknown {
  if (path === '/dashboard/work') return WORK;
  if (path === '/teacher-earnings/summary') return DUES;
  if (path === '/receivables') return OWED;
  if (path.startsWith('/lessons')) return [];
  if (path.startsWith('/threads')) return { items: [], total: 0, page: 1, pageSize: 30 };
  return SUMMARY;
}

function renderPage(search: DashboardSearch = {}) {
  render(
    <QueryClientProvider
      client={setConfirmationRequired(
        new QueryClient({ defaultOptions: { queries: { retry: false } } }),
        true,
      )}
    >
      <DashboardPage search={search} onSearch={vi.fn()} />
    </QueryClientProvider>,
  );
}

describe('DashboardPage (/admin, R-RPT-01/02/03)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-02T09:00:00.000Z'));
    mockApi.onRead(({ path }) => Promise.resolve(answer(path)));
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('reads this Riyadh week and the default six-month period, plus the queue', async () => {
    renderPage({ tab: 'leads' });
    await screen.findByRole('table', { name: t.dashboard.funnel });
    const paths = mockApi
      .reads()
      .map((r): [string] => [r.path])
      .map((c) => c[0]);
    expect(paths).toContain('/dashboard/summary?from=2026-09-26&to=2026-10-02');
    expect(paths).toContain('/dashboard/summary?from=2026-05-01&to=2026-10-02');
    expect(paths).toContain('/dashboard/work');
  });

  it('the pending reports queue says how many more there are', async () => {
    renderPage({ tab: 'work' });
    expect(await screen.findByText(t.dashboard.more.replace('{n}', '22'))).toBeTruthy();
    expect(screen.getByRole('link', { name: t.reports.open }).getAttribute('href')).toBe(
      '/admin/students/s1/reports/l1',
    );
  });

  it('a failed read says so instead of showing zeros', async () => {
    mockApi.onRead(() => Promise.reject(new Error('down')));
    renderPage();
    const texts = () => screen.queryAllByRole('alert').map((a) => a.textContent);
    await vi.waitFor(() => expect(texts()).toContain(t.dashboard.loadFailed));
  });

  it("opens with today: today's two numbers, today's lessons and the quick actions", async () => {
    renderPage();
    const today = await screen.findByRole('region', { name: t.dashboard.home.today });
    expect(
      await within(today).findByRole('link', { name: `${t.dashboard.home.remainingToday} 0` }),
    ).toBeTruthy();
    expect(screen.getByRole('heading', { name: t.dashboard.home.todayList })).toBeTruthy();
    expect(await screen.findByText(t.dashboard.home.todayEmpty)).toBeTruthy();
    expect(screen.getByRole('group', { name: t.dashboard.home.quick })).toBeTruthy();
  });

  it('UX-8: the confirmation and unpaid counts show once, in the work tab, not on today', async () => {
    renderPage();
    const today = await screen.findByRole('region', { name: t.dashboard.home.today });
    await within(today).findByRole('link', { name: `${t.dashboard.home.remainingToday} 0` });
    expect(within(today).queryByText(t.dashboard.unpaidSubscriptions)).toBeNull();
    expect(within(today).queryByText(t.enums.lessonStatus.scheduled)).toBeNull();
    expect(screen.queryByRole('navigation', { name: t.dashboard.kpiStrip })).toBeNull();
  });

  it('payouts export defaults to the month that just ended', () => {
    expect(previousMonth('2026-10-02')).toBe('2026-09');
    expect(previousMonth('2026-01-15')).toBe('2025-12');
  });
});
