import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { dateLabel } from '@/features/teaching/schedule';
import type { SalesSubscriptionKind, SalesSubscriptionView } from '@ab/shared';
import { SalesSubscriptions } from '@/features/sales/sales/subscriptions/SalesSubscriptions/SalesSubscriptions';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const sub = (over: Partial<SalesSubscriptionView>): SalesSubscriptionView => ({
  id: 'p1',
  student: { id: 's1', code: 'AB-0183', name: 'سهيلة' },
  package: '8',
  status: 'unpaid',
  starts_on: '2026-10-05',
  lessons_total: 8,
  ...over,
});
const PENDING = [sub({})];
const CONFIRMED = [
  sub({ id: 'p2', student: { id: 's2', code: 'AB-0190', name: 'يوسف' }, status: 'active' }),
];

/** The route's `kind` as local state, so the tabs swap the list as they do on /sales/subscriptions. */
function Harness() {
  const [kind, setKind] = useState<SalesSubscriptionKind>('pending');
  return <SalesSubscriptions kind={kind} onKind={setKind} />;
}

function open(
  rows: Record<string, SalesSubscriptionView[]> = { pending: PENDING, confirmed: CONFIRMED },
) {
  mockApi.onRead(async ({ path }) => rows[path.split('kind=')[1] ?? ''] ?? []);
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <Harness />
    </QueryClientProvider>,
  );
}

afterEach(() => mockApi.reset('read'));

describe('SalesSubscriptions «الاشتراكات»', () => {
  it('opens on «في الانتظار» and the «مؤكدة» tab swaps the list, never mixing the two', async () => {
    open();
    expect(await screen.findByText('سهيلة')).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/sales/subscriptions?kind=pending',
    });
    expect(screen.queryByText('يوسف')).toBeNull();
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((x) => [x.textContent, x.getAttribute('aria-selected')])).toEqual([
      ['في الانتظار', 'true'],
      ['مؤكدة', 'false'],
    ]);
    fireEvent.click(tabs[1] as HTMLElement);
    expect(await screen.findByText('يوسف')).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/sales/subscriptions?kind=confirmed',
    });
    expect(screen.queryByText('سهيلة')).toBeNull();
  });

  it('shows student, code, package and lessons, and never a price or money', async () => {
    open();
    await screen.findByText('سهيلة');
    expect(screen.getByText('AB-0183')).toBeTruthy();
    expect(screen.getByText('8')).toBeTruthy();
    expect(screen.getByText(/8 حلقة/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/SAR|EGP|ريال|جنيه|سعر|\$/);
  });

  it('puts the list in a tab panel named by its selected tab', async () => {
    open();
    await screen.findByText('سهيلة');
    const panel = screen.getByRole('tabpanel');
    const tab = screen.getByRole('tab', { selected: true });
    expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
    expect(tab.getAttribute('aria-controls')).toBe(panel.id);
  });

  it('shows the status as a chip and the start as a written day, not an ISO string', async () => {
    open();
    await screen.findByText('سهيلة');
    const chip = screen.getByText(t.enums.subscriptionStatus.unpaid);
    expect(chip.closest('[data-tone]')).toBeTruthy();
    expect(document.body.textContent).not.toContain('2026-10-05');
    expect(document.body.textContent).toContain(dateLabel('2026-10-05'));
  });

  it('says so when a segment is empty', async () => {
    open({ pending: [], confirmed: [] });
    expect(await screen.findByText(t.sales.subscriptions.emptyPending)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('tab')[1] as HTMLElement);
    expect(await screen.findByText(t.sales.subscriptions.emptyConfirmed)).toBeTruthy();
  });

  it('a failed load shows the error with a retry', async () => {
    mockApi.onRead(() => Promise.reject(new Error('down')));
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <Harness />
      </QueryClientProvider>,
    );
    expect(await screen.findByRole('button', { name: t.common.retry })).toBeTruthy();
    expect(screen.getByText(t.sales.loadFailed, { exact: false })).toBeTruthy();
  });
});
