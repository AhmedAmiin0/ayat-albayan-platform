import type { BookingResult } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { BookedPanel } from '@/features/teaching/booking/steps/review/BookedPanel';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
// The dialog's own form is tested in finance; here only which invoice and student it is given.
interface Paying {
  invoiceId: string;
  student: { name: string };
  onClose: () => void;
}
vi.mock('@/features/finance/payments/record/RecordPaymentDialog', () => ({
  RecordPaymentDialog: (p: Paying) => (
    <div role="dialog" aria-label={p.invoiceId}>
      {p.student.name}
      <button type="button" onClick={p.onClose}>
        {t.common.close}
      </button>
    </div>
  ),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const SUHAILA = { id: 's-1', name: 'سهيلة', code: 'AB-0183' };
const REEM = { id: 's-2', name: 'ريم', code: 'AB-0190' };
const RESULT: BookingResult = {
  rule_id: 'r-1',
  invoice_id: null,
  student_ids: [SUHAILA.id, REEM.id],
  guardian_ids: ['g-1', 'g-2'],
  lessons: [],
  message_ids: [],
};
const offer = (name: string) => t.booking.subscribeFor.replace('{name}', name);

afterEach(() => {
  mockApi.reset('write');
  mockApi.reset('read');
});

const invoice = (id: string, students: (typeof SUHAILA)[]) => ({
  id,
  rule_id: 'r-1',
  kind: 'package',
  mime: 'image/png',
  size_bytes: 10,
  source: 'upload',
  created_at: '2026-10-03T09:00:00.000Z',
  students,
});
// GET /invoices?ruleId lists newest first: the other family's invoice comes first.
const INVOICES = [invoice('inv-2', [REEM]), invoice('inv-1', [SUHAILA])];

function renderPanel(result: BookingResult = RESULT) {
  mockApi.onWrite(async ({ path }) =>
    path === '/subscriptions/quote' ? Promise.reject(new Error('no quote')) : WEEKLY,
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <BookedPanel
        result={result}
        teacherId="t-1"
        tz="Asia/Riyadh"
        kind="package"
        subscribeFor={[SUHAILA, REEM]}
      />
    </QueryClientProvider>,
  );
}

async function subscribe(name: string): Promise<void> {
  fireEvent.click(screen.getByRole('button', { name: offer(name) }));
  const dialog = within(screen.getByRole('dialog', { name: t.subscriptions.new }));
  fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
  await screen.findByText(t.subscriptions.saved);
}

async function openReceipt(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: t.booking.invoice.view }));
  await screen.findByRole('dialog', { name: new RegExp(t.booking.invoice.label) });
}

const downloads = () =>
  mockApi
    .reads()
    .filter((r) => r.path.endsWith('/download'))
    .map((r) => r.path);

describe('BookedPanel after a group lesson of two families (R-SUB-01, R-PAY-03)', () => {
  it('shows the first family’s receipt before anyone subscribes', async () => {
    mockApi.onRead(({ path }) => (path.startsWith('/invoices?') ? INVOICES : { url: 'u' }));
    renderPanel({ ...RESULT, invoice_id: 'inv-1' });
    await openReceipt();
    expect(downloads()).toEqual(['/invoices/inv-1/download']);
  });

  it('records the other family’s payment against that family’s own invoice', async () => {
    mockApi.onRead(({ path }) => (path.startsWith('/invoices?') ? INVOICES : { url: 'u' }));
    renderPanel({ ...RESULT, invoice_id: 'inv-1' });
    await subscribe('ريم');
    fireEvent.click(await screen.findByRole('button', { name: t.finance.recordFromInvoice }));
    expect(within(await screen.findByRole('dialog', { name: 'inv-2' })).getByText('ريم')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.common.close }));
    await openReceipt();
    expect(downloads()).toEqual(['/invoices/inv-2/download']);
  });

  it('records the first family’s payment against its own invoice, not the newer one', async () => {
    mockApi.onRead(({ path }) => (path.startsWith('/invoices?') ? INVOICES : { url: 'u' }));
    renderPanel({ ...RESULT, invoice_id: 'inv-1' });
    await subscribe('سهيلة');
    fireEvent.click(await screen.findByRole('button', { name: t.finance.recordFromInvoice }));
    expect(within(await screen.findByRole('dialog', { name: 'inv-1' })).getByText('سهيلة')).toBeTruthy();
  });

  it('offers no record from an invoice that does not list the payer', async () => {
    mockApi.onRead(() => [invoice('inv-1', [SUHAILA])]);
    renderPanel();
    await subscribe('ريم');
    expect(await screen.findByRole('button', { name: t.booking.invoice.view })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.finance.recordFromInvoice })).toBeNull();
  });

  it('offers each student’s subscription, and keeps the others after one is made', async () => {
    mockApi.onRead(() => []);
    renderPanel();
    expect(screen.queryByRole('button', { name: t.inbox.subscription.make })).toBeNull();
    await subscribe('ريم');
    expect(screen.queryByRole('button', { name: offer('ريم') })).toBeNull();
    expect(screen.getByRole('button', { name: offer('سهيلة') })).toBeTruthy();
  });
});
