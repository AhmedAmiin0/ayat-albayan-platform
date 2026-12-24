import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PAYOUT } from '@/features/finance/subscriptions/money-fixture';
import { t } from '@ab/web-kit';
import { openFilters } from '@/test/open-filters';
import { mockApi, renderPage } from './payouts-page.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const ROWS = [
  { ...PAYOUT, amount: 1200.1 },
  { ...PAYOUT, id: 'po-2', amount: 850.2, teacher: { id: 't2', display_name_ar: 'سارة' } },
  { ...PAYOUT, id: 'po-3', amount: 640.3, status: 'approved' as const },
];
const total = () => screen.getByText(t.expenses.total).parentElement?.textContent ?? '';

describe('PayoutsPage: the month total', () => {
  beforeEach(() => mockApi.reset('read'));

  it('sums in cents, so the float drift never reaches the screen', async () => {
    renderPage(ROWS);
    await screen.findByText(t.expenses.total);
    expect(total()).toContain('2,690.6');
    expect(total()).not.toContain('0000');
  });

  it('follows the table’s filters: only the rows it shows', async () => {
    renderPage(ROWS);
    await screen.findByText(t.expenses.total);
    const by = t.table.filterBy.replace('{col}', t.subscriptions.status);
    fireEvent.change(within(openFilters()).getByRole('combobox', { name: by }), {
      target: { value: 'approved' },
    });
    expect(total()).toContain('640.3');
    expect(total()).not.toContain('2,690');
  });
});
