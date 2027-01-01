import { earlierWords } from '@ab/client-core';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { moneyText } from '@/features/finance/subscriptions';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient, paymentsServer } from '@/features/finance/subscriptions/payments-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const PACKAGE = { ...WEEKLY, price: 290 };
const said = (amount: number, rest?: number) =>
  earlierWords(t.payments, {
    amount: moneyText(amount, 'SAR'),
    rest: rest === undefined ? undefined : moneyText(rest, 'SAR'),
    same: false,
  });
const listOf = (paid: number) => ({
  items: [{ ...PACKAGE, paid }],
  total: 1,
  page: 1,
  pageSize: 100,
});

/** 100 is typed by mistake and booked without an answer; then 290 is pressed in its place. */
async function corrected() {
  const server = paymentsServer();
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={appClient()}>
      <RecordPaymentDialog subscription={PACKAGE} onClose={vi.fn()} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog'));
  const amount = () => dialog.getByLabelText<HTMLInputElement>(new RegExp(t.payments.amount));
  const press = () => fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
  const enter = (value: string) => {
    fireEvent.change(amount(), { target: { value } });
    press();
  };
  mockApi.onWrite(({ body }) => {
    server.book(body);
    throw new TypeError('no answer');
  });
  enter('100');
  await dialog.findByText(t.payments.mobile.offline);
  mockApi.onWrite(({ body }) => server.book(body));
  enter('290');
  return { dialog, amount, press, enter, server, onSaved };
}

describe('the payment window after an earlier payment turned up', () => {
  beforeEach(() => mockApi.reset());

  it('names the rest and asks for the next amount: one more press books nothing', async () => {
    mockApi.onRead(() => listOf(100));
    const { dialog, amount, press, enter, server, onSaved } = await corrected();
    expect(await dialog.findByText(said(100, 190))).toBeTruthy();
    expect(amount().value).toBe('');
    press();
    expect(await dialog.findByText(t.common.required)).toBeTruthy();
    expect(server.booked()).toEqual(['sub-1: 100']);
    enter('190');
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(server.booked()).toEqual(['sub-1: 100', 'sub-1: 190']);
  });

  it('the rest is the one that the server has: a colleague paid 50 as well', async () => {
    mockApi.onRead(() => listOf(150));
    const { dialog } = await corrected();
    expect(await dialog.findByText(said(100, 140))).toBeTruthy();
  });

  it('while the packages can not be read it names no rest', async () => {
    mockApi.onRead(() => Promise.reject(new TypeError('no answer')));
    const { dialog } = await corrected();
    expect(await dialog.findByText(said(100))).toBeTruthy();
  });
});
