import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { totalsByCurrency } from '@/features/finance/expenses/api';
import { ADS, CATEGORIES } from './expenses-page-data.fixture';
import { mockApi, renderPage } from './expenses-page.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl: vi.fn() }) } },
}));

describe('ExpensesPage (R-RPT-02, E4)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('edits with PATCH and deletes after the confirm', async () => {
    renderPage([ADS]);
    fireEvent.click(await screen.findByRole('button', { name: t.common.edit }));
    const dialog = await screen.findByRole('dialog');
    mockApi.onWrite(() => ADS);
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'PATCH',
        path: '/expenses/00000000-0000-4000-8000-000000000001',
        body: expect.objectContaining({ amount: 8000 }),
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: t.common.delete }));
    const confirm = await screen.findByRole('dialog', { name: t.expenses.deleteConfirm });
    fireEvent.click(within(confirm).getByRole('button', { name: t.common.delete }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'DELETE',
        path: '/expenses/00000000-0000-4000-8000-000000000001',
        body: undefined,
      }),
    );
  });

  it('the year table shows the months in the reporting currency and warns about a missing rate', async () => {
    renderPage([ADS]);
    mockApi.onRead(async ({ path }) => {
      if (path === '/expense-categories') return CATEGORIES;
      if (path.startsWith('/expenses/year')) {
        const months = Array.from({ length: 12 }, (_, i) => ({
          month: `2026-${String(i + 1).padStart(2, '0')}`,
          total: i === 8 ? 615 : 0,
          by_category: i === 8 ? { ads: 615 } : {},
        }));
        return {
          year: '2026',
          currency: 'SAR',
          months,
          categories: ['ads'],
          total: 615,
          fx_missing: ['AED'],
          fx_date: null,
        };
      }
      return [ADS];
    });
    fireEvent.click(
      await screen.findByRole('button', { name: t.finance.yearView.replace('{year}', '2026') }),
    );
    expect(
      await screen.findByText(t.finance.fxMissing.replace('{currencies}', 'AED')),
    ).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/expenses/year?year=2026' });
  });
});

describe('totalsByCurrency', () => {
  it('sums per currency without float drift, sorted; drafts left out', () => {
    const row = (amount: number, currency: string, is_draft = false) => ({
      amount,
      currency,
      is_draft,
    });
    expect(
      totalsByCurrency([row(0.1, 'USD'), row(0.2, 'USD'), row(5, 'EGP'), row(50, 'EGP', true)]),
    ).toEqual([
      ['EGP', 5],
      ['USD', 0.3],
    ]);
  });
});
