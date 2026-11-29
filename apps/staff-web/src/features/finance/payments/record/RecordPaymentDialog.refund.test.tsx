import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { t } from '@ab/web-kit';
import { RecordPaymentDialog } from './RecordPaymentDialog';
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

const posts = () =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter(([, path]) => path === '/payments')
    .map(([m, p, body]) => [m, p, body]);

describe('RecordPaymentDialog refunds and invoices (R-PAY-01)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
    uploadToSignedUrl.mockReset();
  });

  it('a refund defaults to what was paid and posts kind refund; another currency is sent as is', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RecordPaymentDialog
          subscription={{ ...WEEKLY, paid: 100 }}
          kind="refund"
          onClose={vi.fn()}
          onSaved={vi.fn()}
        />
      </QueryClientProvider>,
    );
    const dialog = screen.getByRole('dialog', { name: t.finance.refundTitle });
    expect(
      within(dialog).getByRole<HTMLInputElement>('textbox', { name: new RegExp(t.payments.amount) })
        .value,
    ).toBe('100');
    fireEvent.change(within(dialog).getByRole('combobox', { name: t.payments.currency }), {
      target: { value: 'USD' },
    });
    expect(
      within(dialog).getByText(t.finance.convertedHint.replace('{currency}', WEEKLY.currency)),
    ).toBeTruthy();
    mockApi.onWrite(() => PAYMENT);
    fireEvent.click(within(dialog).getByRole('button', { name: t.finance.refund }));
    await vi.waitFor(() =>
      expect(posts()[0]?.[2]).toMatchObject({ kind: 'refund', currency: 'USD', amount: 100 }),
    );
  });

  it('from a booking invoice: no receipt to upload, the invoice id is sent', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RecordPaymentDialog
          subscription={WEEKLY}
          invoiceId="inv-1"
          onClose={vi.fn()}
          onSaved={vi.fn()}
        />
      </QueryClientProvider>,
    );
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(t.finance.invoiceAsReceipt)).toBeTruthy();
    expect(within(dialog).queryByLabelText(t.payments.addReceipt)).toBeNull();
    mockApi.onWrite(() => PAYMENT);
    fireEvent.click(within(dialog).getByRole('button', { name: t.payments.record }));
    await vi.waitFor(() =>
      expect(posts()[0]?.[2]).toMatchObject({
        invoiceId: 'inv-1',
        receiptPath: null,
        kind: 'payment',
      }),
    );
  });
});
