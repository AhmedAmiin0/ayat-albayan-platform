import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { studentListItemFixture } from '@ab/shared/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { openFilters } from '@/test/open-filters';
import { WEEKLY } from './money-fixture';
import { parseSubscriptionsSearch, type SubscriptionsUrlSearch } from './search';
import { SubscriptionsPage } from './SubscriptionsPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const TASK = {
  id: 'k1',
  kind: 'renewal_due',
  subject_type: 'subscription',
  subject_id: 'sub-1',
  student: WEEKLY.student,
  title: 'بقيت حلقتان',
  due_at: null,
  done_at: null,
  created_at: '2026-10-02T09:00:00Z',
};
const page = <T,>(items: T[]) => ({ items, total: items.length, page: 1, pageSize: 20 });

function route(path: string) {
  if (path.startsWith('/admin-tasks')) return page([TASK]);
  if (path.startsWith('/students?'))
    return page([
      studentListItemFixture({ ...WEEKLY.student, guardian_name: 'أم سهيلة', status: 'active' }),
    ]);
  return page([WEEKLY]);
}

/** The route: the URL search in state, each patch re-validated. */
function Harness({ onChange }: { onChange: (patch: Record<string, unknown>) => void }) {
  const [search, setSearch] = useState<SubscriptionsUrlSearch>({ page: 2 });
  const onSearch = (patch: Record<string, unknown>) => (
    onChange(patch),
    setSearch((s) => parseSubscriptionsSearch({ ...s, ...patch }))
  );
  return <SubscriptionsPage search={search} onSearch={onSearch} onOpenStudent={vi.fn()} />;
}

function renderPage() {
  mockApi.onRead(async ({ path }) => route(path));
  const onChange = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Harness onChange={onChange} />
    </QueryClientProvider>,
  );
  return { onChange };
}

describe('SubscriptionsPage (R-SUB-01/02)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('rows: student, package, price + paid, the package line, status; the open tasks', async () => {
    renderPage();
    const row = (await screen.findByRole('button', { name: 'سهيلة' })).closest('tr');
    if (!row) throw new Error('row missing');
    const cells = within(row);
    expect(cells.getByText(t.enums.packageSize['4'])).toBeTruthy();
    expect(cells.getByText('بقيت حلقتان')).toBeTruthy();
    expect(cells.getByText(t.enums.subscriptionStatus.unpaid)).toBeTruthy();
    // The task never repeats the balance it was raised with (it can be stale); the row above has it live.
    expect(await screen.findByText('باقة سهيلة قاربت على الانتهاء')).toBeTruthy();
  });

  it('filters by status (in the «تصفية» panel) from the first page', async () => {
    const { onChange } = renderPage();
    await screen.findByRole('button', { name: t.subscriptions.price });
    openFilters();
    fireEvent.change(screen.getByRole('combobox', { name: t.subscriptions.status }), {
      target: { value: 'unpaid' },
    });
    expect(onChange).toHaveBeenCalledWith({ status: 'unpaid', page: undefined });
  });

  it('sorts by price and filters by the student name server-side (R-NFR-08)', async () => {
    const { onChange } = renderPage();
    fireEvent.click(await screen.findByRole('button', { name: t.subscriptions.price }));
    await vi.waitFor(() =>
      expect(mockApi.reads()).toContainEqual({
        method: 'GET',
        path: '/subscriptions?sort=price&page=1&pageSize=20',
      }),
    );
    const by = t.table.filterBy.replace('{col}', t.subscriptions.package);
    openFilters();
    fireEvent.change(screen.getByRole('combobox', { name: by }), { target: { value: '8' } });
    expect(onChange).toHaveBeenLastCalledWith({ f_package: '8', page: undefined });
    await vi.waitFor(() =>
      expect(mockApi.reads()).toContainEqual({
        method: 'GET',
        path: '/subscriptions?sort=price&package=8&page=1&pageSize=20',
      }),
    );
  });

  it('a task is marked done', async () => {
    renderPage();
    mockApi.onWrite(() => ({ ...TASK, done_at: '2026-10-03T09:00:00Z' }));
    fireEvent.click(await screen.findByRole('button', { name: t.dashboard.taskDone }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/admin-tasks/k1/done',
        body: undefined,
      }),
    );
  });

  it('new package: pick the student, the API quote is shown, saved with calculator inputs only', async () => {
    renderPage();
    mockApi.onWrite(async ({ method: _m, path }) =>
      path === '/subscriptions/quote' ? WEEKLY.price_source : WEEKLY,
    );
    fireEvent.click(await screen.findByRole('button', { name: t.subscriptions.new }));
    const dialog = await screen.findByRole('dialog', { name: t.subscriptions.new });
    fireEvent.change(within(dialog).getByRole('searchbox'), { target: { value: 'سهي' } });
    fireEvent.click(await within(dialog).findByRole('button', { name: /سهيلة/ }));
    expect(await within(dialog).findByText('145')).toBeTruthy();
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/subscriptions/quote',
      body: {
        studentId: 'stu-1',
        pricing: { tier: 'standard', duration: 45, discount: 0 },
      },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/subscriptions',
        body: expect.objectContaining({ studentId: 'stu-1', notes: null }),
      }),
    );
    const body = mockApi
      .writes()
      .map((r): [string, string, unknown] => [r.method, r.path, r.body])
      .find((c) => c[1] === '/subscriptions')?.[2] as Record<string, unknown>;
    expect(body).not.toHaveProperty('price');
  });
});
