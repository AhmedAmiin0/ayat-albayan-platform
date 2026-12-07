import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkTab } from '@ab/money';
import { t } from '@ab/web-kit';
import { SUMMARY, WORK } from '@/features/reporting/dashboard/dashboard-fixture';
import { DashboardPage } from '@/features/reporting/dashboard/DashboardPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const work = (extra: number) => ({
  ...WORK,
  unpaid: { ...WORK.unpaid, total: WORK.unpaid.items.length + extra },
  tasks: { ...WORK.tasks, total: WORK.tasks.items.length + extra },
});

function open(queue: WorkTab, extra: number) {
  const reads: [string, unknown][] = [
    ['/dashboard/work', work(extra)],
    ['/lessons', []],
  ];
  mockApi.onRead(({ path }) =>
    Promise.resolve(reads.find(([p]) => path.startsWith(p))?.[1] ?? SUMMARY),
  );
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DashboardPage search={{ tab: 'work', work: queue }} onSearch={vi.fn()} />
    </QueryClientProvider>,
  );
}

const more = (n: number) => t.dashboard.more.replace('{n}', String(n));

describe('/admin work queue: the rest past the first items (UX-R2-4)', () => {
  afterEach(() => mockApi.reset('read'));

  it('unpaid packages past the queue link to the receivables list', async () => {
    open('unpaid', 7);
    const link = await screen.findByRole('link', { name: more(7) });
    expect(link.getAttribute('href')).toBe('/admin/receivables');
  });

  it('nothing past the queue: no «more» line at all', async () => {
    open('unpaid', 0);
    await screen.findByRole('heading', { name: t.dashboard.unpaidSubscriptions });
    expect(screen.queryByText(more(0))).toBeNull();
  });

  it('a queue with no other admin list yet keeps the plain count', async () => {
    open('tasks', 3);
    expect(await screen.findByText(more(3))).toBeTruthy();
    expect(screen.queryByRole('link', { name: more(3) })).toBeNull();
  });
});
