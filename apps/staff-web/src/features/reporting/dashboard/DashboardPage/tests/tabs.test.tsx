import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { SUMMARY, WORK } from '@/features/reporting/dashboard/dashboard-fixture';
import {
  DashboardPage,
  dashboardTabSearch,
  type DashboardTab,
} from '@/features/reporting/dashboard/DashboardPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const DUES = { currency: 'EGP', rows: [], totals: { earned: 0, paid: 0, owed: 0, teachers_owed: 0 } };
const OWED = { rows: [], totals: [], total: 0, currency: 'SAR', fx_missing: [] };
const READS: [string, unknown][] = [
  ['/dashboard/work', WORK],
  ['/teacher-earnings/summary', DUES],
  ['/receivables', OWED],
  ['/lessons', []],
];
const answer = (path: string) => READS.find(([p]) => path.startsWith(p))?.[1] ?? SUMMARY;

function open(tab?: DashboardTab) {
  const onSearch = vi.fn();
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DashboardPage search={{ tab }} onSearch={onSearch} />
    </QueryClientProvider>,
  );
  return onSearch;
}

describe('/admin: one section per tab (docs/66 UX-R2-5)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-02T09:00:00.000Z'));
    mockApi.onRead(({ path }) => Promise.resolve(answer(path)));
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('opens on today: its lessons, no work queue, no money table and no latest messages', async () => {
    open();
    const selected = await screen.findByRole('tab', { selected: true });
    expect(selected.textContent).toContain(t.dashboard.pageTabs.today);
    expect(screen.getByRole('tabpanel')).toBeTruthy();
    expect(screen.getByRole('heading', { name: t.dashboard.home.todayList })).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: t.dashboard.kpiStrip })).toBeNull();
    expect(screen.queryByRole('heading', { name: t.dashboard.home.inbox })).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('a tab press goes to the route, the default tab leaves ?tab= out', async () => {
    const onSearch = open('money');
    fireEvent.click(await screen.findByRole('tab', { name: t.dashboard.pageTabs.work }));
    expect(onSearch).toHaveBeenLastCalledWith(expect.objectContaining({ tab: 'work' }));
    fireEvent.click(screen.getByRole('tab', { name: t.dashboard.pageTabs.today }));
    expect(onSearch).toHaveBeenLastCalledWith(expect.objectContaining({ tab: undefined }));
  });

  it('the work tab shows the queue strip and the queue only', async () => {
    open('work');
    expect(await screen.findByRole('navigation', { name: t.dashboard.kpiStrip })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: t.dashboard.home.todayList })).toBeNull();
  });

  it('the money tab holds the totals and the months, the leads tab the funnel and sources', async () => {
    open('money');
    expect(await screen.findByRole('list', { name: t.finance.moneyKpis })).toBeTruthy();
    expect(screen.queryByRole('table', { name: t.dashboard.bySource })).toBeNull();
    expect(screen.queryByRole('table', { name: t.dashboard.funnel })).toBeNull();
  });

  it('the leads tab holds the funnel and the sources only', async () => {
    open('leads');
    expect(await screen.findByRole('table', { name: t.dashboard.bySource })).toBeTruthy();
    expect(screen.queryByRole('list', { name: t.finance.moneyKpis })).toBeNull();
  });

  it('the week tab holds this week only', async () => {
    open('week');
    expect(await screen.findByRole('table', { name: t.dashboard.teacherLoad })).toBeTruthy();
    expect(screen.queryByRole('table', { name: t.dashboard.bySource })).toBeNull();
  });

  it('?tab= keeps a known section and drops anything else', () => {
    expect(dashboardTabSearch.parse({ tab: 'leads' })).toEqual({ tab: 'leads' });
    expect(dashboardTabSearch.parse({ tab: 'exports' })).toEqual({ tab: undefined });
  });
});
