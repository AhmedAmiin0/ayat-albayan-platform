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

  it('an empty date says why and is never sent, so a later lost answer is still found', async () => {
    const { dialog, save, onSaved } = open(WEEKLY);
    const day = within(dialog).getByLabelText<HTMLInputElement>(new RegExp(t.payments.paidAt));
    const { value } = day;
    fireEvent.change(day, { target: { value: '' } });
    save();
    expect(within(dialog).getByText(t.common.required)).toBeTruthy();
    expect(day.getAttribute('aria-invalid')).toBe('true');
    fireEvent.change(day, { target: { value } });
    mockApi.onWrite(() => Promise.reject(new TypeError('network')));
    save();
    expect(await within(dialog).findByText(t.payments.mobile.offline)).toBeTruthy();
    expect(within(dialog).queryByText(t.common.required)).toBeNull();
    mockApi.onWrite(() => ({ ...PAYMENT, amount: 145, replayed: true }));
    save();
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(posts()).toHaveLength(2);
  });

  it.each([
    ['0026-10-12', t.payments.dayTooEarly],
    ['2999-01-01', t.payments.dayInFuture],
  ])('the day %s says why under its field, and nothing is sent', (value, why) => {
    const { dialog, save } = open(WEEKLY);
    const day = within(dialog).getByLabelText(new RegExp(t.payments.paidAt));
    fireEvent.change(day, { target: { value } });
    save();
    const line = within(dialog).getByText(why);
    expect(day.getAttribute('aria-describedby')).toContain(line.id);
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
