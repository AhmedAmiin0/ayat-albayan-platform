import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { ADS, TOOLS } from './expenses-page-data.fixture';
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

  it('lists the month with one total per currency; a draft is not counted and can be confirmed', async () => {
    renderPage([
      ADS,
      TOOLS,
      { ...ADS, id: '00000000-0000-4000-8000-000000000003', amount: 500, note: null },
      {
        ...ADS,
        id: '00000000-0000-4000-8000-000000000004',
        amount: 999,
        is_draft: true,
        note: null,
      },
    ]);
    expect(await screen.findByText(/فيسبوك/)).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/expenses?month=2026-09' });
    expect(screen.getByText('8,500')).toBeTruthy();
    mockApi.onWrite(() => ADS);
    fireEvent.click(screen.getByRole('button', { name: t.finance.confirmDraft }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'PATCH',
        path: '/expenses/00000000-0000-4000-8000-000000000004',
        body: { isDraft: false },
      }),
    );
  });

  it('the CSV button shows with exports.read, and not without it', async () => {
    renderPage([ADS]);
    expect(await screen.findByRole('button', { name: t.payouts.exportCsv })).toBeTruthy();
    cleanup();
    renderPage([ADS], signedIn());
    expect(await screen.findByText(/فيسبوك/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.payouts.exportCsv })).toBeNull();
  });

  it('a reader sees no write button, a writer does', async () => {
    const rows = [{ ...ADS, is_draft: true, has_receipt: true }];
    const f = t.finance;
    const writes = [t.expenses.add, f.confirmDraft, t.common.edit, t.common.delete];
    renderPage(rows);
    expect(await screen.findByText(/فيسبوك/)).toBeTruthy();
    for (const name of writes) expect(screen.getByRole('button', { name })).toBeTruthy();
    cleanup();
    renderPage(rows, signedIn('expenses.read'));
    expect(await screen.findByText(/فيسبوك/)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.payments.viewReceipt })).toBeTruthy();
    for (const name of writes) expect(screen.queryByRole('button', { name })).toBeNull();
  });

  it('adds an expense: a missing amount is a field error; the category comes from the table', async () => {
    renderPage([]);
    expect(await screen.findByText(t.expenses.empty)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.expenses.add }));
    const dialog = await screen.findByRole('dialog', { name: t.expenses.add });
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    expect(await within(dialog).findByText(t.common.required)).toBeTruthy();
    expect(mockApi.writes()).toHaveLength(0);
    await within(dialog).findByRole('option', { name: 'إيجار' });
    fireEvent.change(within(dialog).getByLabelText(t.expenses.category), {
      target: { value: 'rent' },
    });
    fireEvent.change(within(dialog).getByLabelText(t.expenses.amount), {
      target: { value: '8000' },
    });
    fireEvent.change(within(dialog).getByLabelText(t.finance.paidOn), {
      target: { value: '2026-09-15' },
    });
    mockApi.onWrite(() => ADS);
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/expenses',
        body: expect.objectContaining({
          month: '2026-09',
          category: 'rent',
          amount: 8000,
          paidOn: '2026-09-15',
          recurring: false,
        }),
      }),
    );
  });
});
