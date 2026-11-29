import { paymentAttachmentListSchema, type PaymentAttachmentView } from '@ab/money';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PAYMENT } from '@/features/finance/subscriptions/money-fixture';
import { ApiError, t } from '@ab/web-kit';
import { AttachmentsDialog } from './AttachmentsDialog';
import { PaymentsPage } from '@/features/finance/payments/PaymentsPage';
import type { PaymentsUrlSearch } from '@/features/finance/payments/search';
import { mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const call = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiFetch,
  call,
}));
const mockApi = mockCall();

const row = (id: string, legacy = false): PaymentAttachmentView => ({
  id,
  mime: 'image/jpeg',
  size: 9,
  url: `https://signed/${id}`,
  expires_at: '',
  legacy,
});

function Harness() {
  const [search, setSearch] = useState<PaymentsUrlSearch>({});
  return (
    <PaymentsPage search={search} onSearch={(patch) => setSearch((s) => ({ ...s, ...patch }))} />
  );
}

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {ui}
    </QueryClientProvider>,
  );

describe('«عرض المرفقات»', () => {
  beforeEach(() => {
    apiFetch.mockReset();
    mockApi.reset();
    call.mockImplementation((request: unknown) => mockApi.call(request));
  });

  it('admin list: a bank payment opens its attachments, the legacy receipt first, then numbered links', async () => {
    apiFetch.mockResolvedValue({ items: [PAYMENT], total: 1, page: 1, pageSize: 20, totals: [] });
    mockApi.onRead(() => [row('receipt', true), row('a1'), row('a2')]);
    wrap(<Harness />);
    fireEvent.click(await screen.findByRole('button', { name: t.common.rowActions.replace('{name}', 'سهيلة') }));
    fireEvent.click(screen.getByRole('menuitem', { name: t.payments.viewAttachments }));
    const dialog = within(await screen.findByRole('dialog', { name: t.payments.attachments }));
    const links = await dialog.findAllByRole('link');
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      [t.payments.legacyReceipt, 'https://signed/receipt'],
      [t.payments.attachmentN.replace('{n}', '1'), 'https://signed/a1'],
      [t.payments.attachmentN.replace('{n}', '2'), 'https://signed/a2'],
    ]);
    expect(links[0]?.getAttribute('target')).toBe('_blank');
    expect(call).toHaveBeenCalledWith({
      path: '/payments/pay-1/attachments',
      schema: paymentAttachmentListSchema,
    });
  });

  it('a cash payment without a receipt has no «عرض المرفقات»', async () => {
    apiFetch.mockResolvedValue({
      items: [{ ...PAYMENT, method: 'cash', receipt_path: null }],
      total: 1,
      page: 1,
      pageSize: 20,
      totals: [],
    });
    wrap(<Harness />);
    fireEvent.click(await screen.findByRole('button', { name: t.common.rowActions.replace('{name}', 'سهيلة') }));
    expect(screen.getByRole('menuitem', { name: t.common.delete })).toBeTruthy();
    expect(screen.queryByRole('menuitem', { name: t.payments.viewAttachments })).toBeNull();
  });

  it('none: «لا توجد مرفقات»; a failure says why', async () => {
    mockApi.onRead(() => []);
    const { unmount } = wrap(
      <AttachmentsDialog path="/payments/p/attachments" description="x" onClose={vi.fn()} />,
    );
    expect(await screen.findByText(t.payments.noAttachments)).toBeTruthy();
    unmount();
    mockApi.onRead(() => Promise.reject(new ApiError(404, { code: 'payment_not_found' })));
    wrap(<AttachmentsDialog path="/payments/q/attachments" description="x" onClose={vi.fn()} />);
    expect(await screen.findByText(t.payments.error.payment_not_found)).toBeTruthy();
  });
});
