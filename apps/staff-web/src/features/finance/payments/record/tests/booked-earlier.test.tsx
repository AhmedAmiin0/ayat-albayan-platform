import { earlierWords } from '@ab/client-core';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { PaymentView } from '@ab/money';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { moneyText } from '@/features/finance/subscriptions';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard';
import { balanceOf, PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { signedIn } from '@/test/signed-in';

const mockApi = mockCall();
const uploadToSignedUrl = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl }) } },
}));

const sentBody = z.looseObject({ clientRequestId: z.uuid(), amount: z.number() });
const posts = () =>
  mockApi
    .writes()
    .filter((w) => w.path === '/payments')
    .map((w) => sentBody.parse(w.body));
const balanceReads = () => mockApi.reads().filter((r) => r.path.endsWith('/balance')).length;
const said = (amount: number, currency: string, rest?: number) =>
  earlierWords(t.payments, {
    amount: moneyText(amount, currency),
    rest: rest === undefined ? undefined : moneyText(rest, 'SAR'),
    same: false,
  });

/** Uploads are answered with one new path each; a payment with `answer`. */
const answerPayments = (answer: () => PaymentView) => {
  mockApi.onWrite(({ path }) =>
    path === '/payments'
      ? answer()
      : {
          bucket: 'receipts',
          path: `sub-1/${crypto.randomUUID()}.jpg`,
          token: 'a',
          signed_url: 'b',
        },
  );
};

type Dialog = ReturnType<typeof within>;
const amount = (dialog: Dialog) =>
  dialog.getByRole('textbox', { name: new RegExp(t.payments.amount) });

async function openDialog() {
  render(
    <QueryClientProvider client={signedIn()}>
      <BalanceCard student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183' }} />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: t.payments.record }));
  const dialog = within(await screen.findByRole('dialog'));
  const type = (value: string) => fireEvent.change(amount(dialog), { target: { value } });
  const save = () => fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
  /** The first press: the server books it, its answer never comes. */
  const lose = async (value: string) => {
    answerPayments(() => {
      throw new TypeError('network');
    });
    type(value);
    save();
    expect(await dialog.findByText(t.payments.mobile.offline)).toBeTruthy();
  };
  return { dialog, type, save, lose };
}

describe('RecordPaymentDialog: the amount was changed after a lost answer', () => {
  beforeEach(() => {
    mockApi.reset();
    mockApi.onRead(({ path }) =>
      path.startsWith('/subscriptions') ? { items: [] } : balanceOf([WEEKLY]),
    );
    uploadToSignedUrl.mockResolvedValue({ data: {}, error: null });
  });

  it('says what is booked and stays open; the next press is a payment of its own', async () => {
    const { dialog, type, save, lose } = await openDialog();
    await lose('80');
    type('65');
    answerPayments(() => ({ ...PAYMENT, amount: 80 }));
    const readsBefore = balanceReads();
    save();
    expect(await dialog.findByText(said(80, 'SAR'))).toBeTruthy();
    expect(screen.queryByText(t.payments.saved)).toBeNull();
    expect(amount(dialog)).toHaveProperty('value', '');
    expect(balanceReads()).toBeGreaterThan(readsBefore);
    const left = t.payments.paidOf
      .replace('{paid}', moneyText(80, 'SAR'))
      .replace('{price}', moneyText(145, 'SAR'));
    expect(dialog.getByText(new RegExp(left))).toBeTruthy();
    expect(dialog.queryByRole('status')).toBeNull();
    answerPayments(() => ({ ...PAYMENT, amount: 65 }));
    save();
    expect(await dialog.findByText(t.common.required)).toBeTruthy();
    expect(posts()).toHaveLength(2);
    type('65');
    save();
    expect(await screen.findByText(t.payments.saved)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    const [first, second, third] = posts();
    expect(second).toMatchObject({ amount: 65, clientRequestId: first?.clientRequestId });
    expect(third?.amount).toBe(65);
    expect(third?.clientRequestId).not.toBe(first?.clientRequestId);
  });

  it('names the amount as the family sent it, not the converted one', async () => {
    const { dialog, type, save, lose } = await openDialog();
    const currency = { name: t.payments.currency };
    fireEvent.change(dialog.getByRole('combobox', currency), { target: { value: 'USD' } });
    await lose('20');
    type('30');
    const original = { amount: 20, currency: 'USD', fx_rate: 3.75 };
    answerPayments(() => ({ ...PAYMENT, amount: 75, original }));
    save();
    expect(await dialog.findByText(said(20, 'USD'))).toBeTruthy();
  });

  it('the next payment uploads its files anew: a stored file belongs to one payment', async () => {
    const { dialog, type, save, lose } = await openDialog();
    const slip = new File([new Uint8Array(16)], 'slip.jpg', { type: 'image/jpeg' });
    fireEvent.change(dialog.getByLabelText(t.payments.attachmentsAdd), {
      target: { files: [slip] },
    });
    await lose('80');
    type('65');
    answerPayments(() => ({ ...PAYMENT, amount: 80 }));
    save();
    expect(await dialog.findByText(said(80, 'SAR'))).toBeTruthy();
    type('65');
    save();
    await waitFor(() => expect(posts()).toHaveLength(3));
    const [first, second, third] = posts().map((body) => body.attachments);
    expect(second).toEqual(first);
    expect(third).not.toEqual(first);
  });
});
