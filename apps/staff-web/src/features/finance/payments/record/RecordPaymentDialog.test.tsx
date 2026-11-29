import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { moneyText } from '@/features/finance/subscriptions';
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

const SIGNED = { bucket: 'receipts', path: 'sub-1/abc.jpg', token: 'tok', signed_url: 'https://x' };

function open(subscription?: typeof WEEKLY) {
  mockApi.onRead(() => ({ items: [WEEKLY], total: 1, page: 1, pageSize: 100 }));
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RecordPaymentDialog subscription={subscription} onClose={vi.fn()} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  const dialog = screen.getByRole('dialog');
  const amount = within(dialog).getByRole('textbox', { name: new RegExp(t.payments.amount) });
  const save = () =>
    fireEvent.click(within(dialog).getByRole('button', { name: t.payments.record }));
  return { dialog, amount, save, onSaved };
}

const posts = () =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter(([, path]) => path === '/payments')
    .map(([m, p, body]) => [m, p, body]);

describe('RecordPaymentDialog (R-PAY-01)', () => {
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

  it('a stopped package: «دُفع X من Y» of what it is owed for, not its price (review 2026-11-06)', () => {
    const stopped = {
      ...WEEKLY,
      status: 'cancelled' as const,
      cancel_kind: 'stopped' as const,
      stop_owed_amount: 70,
      paid: 50,
    };
    const { dialog } = open(stopped);
    const line = t.payments.paidOf
      .replace('{paid}', moneyText(50, 'SAR'))
      .replace('{price}', moneyText(70, 'SAR'));
    expect(dialog.textContent).toContain(line);
  });

  it('Arabic digits are read («١٤٥» → 145)', async () => {
    const { amount, save } = open(WEEKLY);
    fireEvent.change(amount, { target: { value: '١٤٥' } });
    mockApi.onWrite(() => PAYMENT);
    save();
    await vi.waitFor(() =>
      expect(posts()[0]?.[2]).toMatchObject({ amount: 145, subscriptionId: 'sub-1' }),
    );
  });

  it('an empty or bad amount says why, marks the field, and sends nothing', () => {
    const { dialog, amount, save } = open(WEEKLY);
    fireEvent.change(amount, { target: { value: '' } });
    save();
    expect(within(dialog).getByText(t.common.required)).toBeTruthy();
    expect(amount.getAttribute('aria-invalid')).toBe('true');
    fireEvent.change(amount, { target: { value: '12.345' } });
    save();
    expect(within(dialog).getByText(t.payments.mobile.amountInvalid)).toBeTruthy();
    expect(posts()).toHaveLength(0);
  });

  it('a lost reply: says it may be saved; the retry re-sends the same id and the same receipt', async () => {
    const { dialog, save, onSaved } = open(WEEKLY);
    const receipt = new File([new Uint8Array(16)], 'r.jpg', { type: 'image/jpeg' });
    fireEvent.change(within(dialog).getByLabelText(t.payments.addReceipt), {
      target: { files: [receipt] },
    });
    uploadToSignedUrl.mockResolvedValue({ data: {}, error: null });
    mockApi.onWrite(async ({ method: _m, path }) => {
      if (path === '/payments/receipt-upload-url') return SIGNED;
      throw new TypeError('Failed to fetch');
    });
    save();
    expect(await within(dialog).findByText(t.payments.mobile.offline)).toBeTruthy();

    mockApi.onWrite(async ({ method: _m, path }) => (path === '/payments' ? PAYMENT : SIGNED));
    save();
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
    const [first, retry] = posts().map(
      (c) => c[2] as { clientRequestId: string; receiptPath: string },
    );
    expect(first?.clientRequestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(retry).toMatchObject({
      clientRequestId: first?.clientRequestId,
      receiptPath: 'sub-1/abc.jpg',
    });
    expect(uploadToSignedUrl).toHaveBeenCalledTimes(1);
  });
});
