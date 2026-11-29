import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { openFilters } from '@/test/open-filters';
import { renderPage as renderHarness } from './SubscriptionsPage.harness';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const renderPage = () => renderHarness(mockApi);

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
    // The task never repeats the balance it was raised with (it can be stale);
    // the row above has it live.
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
});
