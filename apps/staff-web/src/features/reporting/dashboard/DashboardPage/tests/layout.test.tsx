import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { SUMMARY, WORK } from '@/features/reporting/dashboard/dashboard-fixture';
import { DashboardPage } from '@/features/reporting/dashboard/DashboardPage/DashboardPage';
import type { DashboardTab } from '@/features/reporting/dashboard/DashboardPage';
import { mockCall } from '@ab/testing/mock-call';

// Overflow guard for the dashboard. jsdom has no layout, so this
// pins the class contract that fixes it: a single-column grid is `grid-cols-1` (minmax(0, 1fr)), never
// the implicit `auto` track that grows to a wide table's min-content; wide tables scroll in their own
// box; row headers wrap instead of forcing the table wider. Measured for real by the responsive e2e.

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const answer = (path: string): unknown => {
  if (path === '/dashboard/work') return WORK;
  if (path === '/teacher-earnings/summary')
    return { currency: 'EGP', rows: [], totals: { earned: 0, paid: 0, owed: 0, teachers_owed: 0 } };
  if (path === '/receivables')
    return { rows: [], totals: [], total: 0, currency: 'SAR', fx_missing: [] };
  if (path.startsWith('/lessons')) return [];
  if (path.startsWith('/threads')) return { items: [], total: 0, page: 1, pageSize: 30 };
  return SUMMARY;
};

const hasBaseColumns = (el: Element) => [...el.classList].some((c) => c.startsWith('grid-cols-'));
const isLoose = (el: Element) => el.classList.contains('grid') && !hasBaseColumns(el);

function looseGrids(table: Element, page: Element): string[] {
  const out: string[] = [];
  for (let el = table.parentElement; el && el !== page; el = el.parentElement) {
    if (isLoose(el)) out.push(el.className);
  }
  return out;
}

const money = `${t.dashboard.byMonth} (${SUMMARY.finance.currency})`;
/** The tab each table lives on (docs/66 UX-R2-5) and the table that says it has loaded. */
const TABS: [DashboardTab, string][] = [
  ['money', money],
  ['leads', t.dashboard.bySource],
  ['week', t.dashboard.teacherLoad],
];
const tabOf = (table: string) => TABS.find(([, name]) => name === table)?.[0] ?? 'money';

async function renderPage(tab: DashboardTab, ready: string): Promise<HTMLElement> {
  cleanup();
  const { container } = render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DashboardPage search={{ tab }} onSearch={vi.fn()} />
    </QueryClientProvider>,
  );
  await screen.findByRole('table', { name: ready });
  return container;
}

/** Money and leads draw charts first (UX-R2-6); their table view is the visible wide table. */
const showTables = () =>
  screen
    .queryAllByRole('button', { name: t.dashboard.chartView.table })
    .forEach((b) => fireEvent.click(b));

describe('dashboard layout never grows past the page', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-02T09:00:00.000Z'));
    mockApi.onRead(({ path }) => Promise.resolve(answer(path)));
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('every grid above a table has explicit tracks (no auto track that a 640px table can stretch)', async () => {
    const loose = new Set<string>();
    let count = 0;
    for (const [tab, ready] of TABS) {
      const page = await renderPage(tab, ready);
      const tables = [...page.querySelectorAll('table')];
      count += tables.length;
      tables.flatMap((table) => looseGrids(table, page)).forEach((c) => loose.add(c));
    }
    expect(count).toBeGreaterThanOrEqual(5);
    expect([...loose]).toEqual([]);
  });

  it('the wide tables (by month, by source, teacher load) scroll inside their own box', async () => {
    for (const [tab, name] of TABS) {
      await renderPage(tab, name);
      showTables();
      const box = screen.getByRole('table', { name }).closest('.ab-scroll-x');
      expect(box, name).not.toBeNull();
      // Reachable by keyboard and named (axe scrollable-region-focusable): Tab lands on it, arrows scroll it.
      expect(box?.getAttribute('tabindex'), name).toBe('0');
      expect(box?.getAttribute('role'), name).toBe('region');
      expect(box?.getAttribute('aria-label'), name).toBe(name);
    }
  });

  it('row headers wrap (expense category, teacher): a long name cannot widen the table', async () => {
    for (const name of [t.dashboard.expensesByCategory, t.dashboard.teacherLoad]) {
      await renderPage(tabOf(name), name);
      const header = screen.getByRole('table', { name }).querySelector('tbody th');
      expect(header?.className, name).not.toContain('whitespace-nowrap');
      expect(header?.className, name).toContain('[overflow-wrap:anywhere]');
    }
  });

  it('the period totals go one column on a narrow page, then two, then four', async () => {
    const page = await renderPage('money', money);
    const totals = page.querySelector('dl');
    for (const c of ['grid-cols-1', '@sm:grid-cols-2', '@2xl:grid-cols-4'])
      expect(totals?.className).toContain(c);
    expect(totals?.querySelector('dd')?.className).not.toContain('whitespace-nowrap');
  });

  it('the last column head stays flush: its sort button does not stick out of the scroll box', async () => {
    await renderPage('week', t.dashboard.teacherLoad);
    const last = screen
      .getByRole('table', { name: t.dashboard.teacherLoad })
      .querySelector('thead th:last-child button');
    expect(last?.className).toContain('[th:last-child>&]:pe-0');
    expect(last?.className).toContain('[th:last-child>&]:me-0');
  });
});
