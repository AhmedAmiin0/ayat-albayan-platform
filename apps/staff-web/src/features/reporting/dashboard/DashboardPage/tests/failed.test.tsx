import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { SUMMARY, WORK } from '@/features/reporting/dashboard/dashboard-fixture';
import { DashboardPage, type DashboardTab } from '@/features/reporting/dashboard/DashboardPage';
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
  ['/dashboard/summary', SUMMARY],
];

function failOn(prefix: string) {
  mockApi.onRead(({ path }) =>
    path.startsWith(prefix)
      ? Promise.reject(new Error('down'))
      : Promise.resolve(READS.find(([p]) => path.startsWith(p))?.[1] ?? SUMMARY),
  );
}

function open(tab: DashboardTab) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DashboardPage search={{ tab }} onSearch={vi.fn()} />
    </QueryClientProvider>,
  );
}

const CASES: [DashboardTab, string][] = [
  ['week', '/dashboard/summary'],
  ['leads', '/dashboard/summary'],
  ['money', '/dashboard/summary'],
  ['work', '/dashboard/work'],
  ['today', '/lessons'],
];

describe('/admin: a failed read offers a retry, never an endless loading line (UX-R2-7)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-02T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it.each(CASES)('the %s tab shows a retry when %s fails', async (tab, path) => {
    failOn(path);
    open(tab);
    expect(await screen.findByRole('button', { name: t.common.retry })).toBeTruthy();
    expect(screen.queryByText(t.common.loading)).toBeNull();
    expect(screen.getByText(t.common.loadFailed, { exact: false })).toBeTruthy();
  });

  it('a retry reads the failed block again', async () => {
    failOn('/dashboard/work');
    open('work');
    const retry = await screen.findByRole('button', { name: t.common.retry });
    mockApi.onRead(({ path }) =>
      Promise.resolve(READS.find(([p]) => path.startsWith(p))?.[1] ?? SUMMARY),
    );
    retry.click();
    expect(await screen.findByRole('heading', { name: t.dashboard.pendingReports })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.common.retry })).toBeNull();
  });
});
