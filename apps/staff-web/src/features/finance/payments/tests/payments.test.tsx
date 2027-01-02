import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { studentListItemFixture } from '@ab/shared/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { PaymentsPage } from '@/features/finance/payments/PaymentsPage';
import type { PaymentsUrlSearch } from '@/features/finance/payments/search';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const uploadToSignedUrl = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl }) } },
}));

const page = <T,>(items: T[]) => ({ items, total: items.length, page: 1, pageSize: 20 });

const STUDENT = studentListItemFixture({ id: 'stu-1', guardian_name: 'أم سهيلة' });

/** The route's URL search, held in state. */
function Harness() {
  const [search, setSearch] = useState<PaymentsUrlSearch>({});
  return (
    <PaymentsPage search={search} onSearch={(patch) => setSearch((s) => ({ ...s, ...patch }))} />
  );
}

function renderPage() {
  mockApi.onRead(async ({ path }) => {
    if (path.startsWith('/subscriptions')) return page([WEEKLY]);
    if (path.startsWith('/students')) return page([STUDENT]);
    if (path.endsWith('/receipt'))
      return { url: 'https://signed/receipt.jpg', expires_at: '2026-10-02T10:00:00Z' };
    return {
      ...page([PAYMENT]),
      totals: [{ currency: 'SAR', net: 145, payments: 145, refunds: 0 }],
    };
  });
  render(
    <QueryClientProvider client={signedIn('payments.read', 'payments.write')}>
      <Harness />
    </QueryClientProvider>,
  );
}

describe('PaymentsPage', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('lists payments and previews a receipt through a signed URL', async () => {
    renderPage();
    const row = (await screen.findByText(t.enums.paymentMethod.bank, { selector: 'td' })).closest(
      'tr',
    );
    if (!row) throw new Error('row missing');
    expect(within(row).getByText(t.enums.paymentMethod.bank)).toBeTruthy();
    expect(within(row).getByText('مدير')).toBeTruthy();
    fireEvent.click(
      within(row).getByRole('button', { name: t.common.rowActions.replace('{name}', 'سهيلة') }),
    );
    fireEvent.click(within(row).getByRole('menuitem', { name: t.payments.viewReceipt }));
    const dialog = await screen.findByRole('dialog', { name: t.payments.receipt });
    expect((await within(dialog).findByRole('img')).getAttribute('src')).toBe(
      'https://signed/receipt.jpg',
    );
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/payments/pay-1/receipt' });
  });

  it('records a payment: search the student, their open package is chosen', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: t.payments.record }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(
      within(dialog).getByRole('searchbox', { name: t.payments.mobile.chooseStudent }),
      { target: { value: 'سهيلة' } },
    );
    fireEvent.click(await within(dialog).findByRole('button', { name: /سهيلة/ }));
    await vi.waitFor(() =>
      expect(mockApi.reads()).toContainEqual({
        method: 'GET',
        path: '/subscriptions?studentId=stu-1&pageSize=100',
      }),
    );
    await within(dialog).findByRole('option', { name: /\d/ });
    // The amount is prefilled after the package is chosen (an effect):
    // wait for it, never read it once.
    await vi.waitFor(() =>
      expect(
        within(dialog).getByRole<HTMLInputElement>('textbox', {
          name: new RegExp(t.payments.amount),
        }).value,
      ).toBe('145'),
    );
    mockApi.onWrite(() => PAYMENT);
    fireEvent.click(within(dialog).getByRole('button', { name: t.payments.record }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/payments',
        body: expect.objectContaining({ subscriptionId: 'sub-1', amount: 145 }),
      }),
    );
    expect(await screen.findByText(t.payments.saved)).toBeTruthy();
  });

  it('deletes a payment only after the confirm', async () => {
    renderPage();
    fireEvent.click(
      await screen.findByRole('button', { name: t.common.rowActions.replace('{name}', 'سهيلة') }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: t.common.delete }));
    const dialog = await screen.findByRole('dialog', { name: t.finance.deletePaymentTitle });
    mockApi.onWrite(() => undefined);
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.delete }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'DELETE',
        path: '/payments/pay-1',
        body: undefined,
      }),
    );
  });
});
