import { earlierWords } from '@ab/client-core';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { studentListItemFixture } from '@ab/shared/testing';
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

const page = (items: unknown[]) => ({ items, total: items.length, page: 1, pageSize: 100 });
const student = studentListItemFixture({ id: WEEKLY.student.id, name: WEEKLY.student.name });
const paidOf = (paid: number) =>
  t.payments.paidOf
    .replace('{paid}', moneyText(paid, WEEKLY.currency))
    .replace('{price}', moneyText(WEEKLY.price, WEEKLY.currency));
/** The line of the picked package; the list to pick from says the same. */
const LINE = { selector: 'p' };
/** `same`: that amount is the one pressed, and not the rest that is offered by then. */
const said = (amount: number, same: boolean) =>
  earlierWords(t.payments, {
    amount: moneyText(amount, WEEKLY.currency),
    rest: moneyText(WEEKLY.price - amount, WEEKLY.currency),
    same,
  });

let server = paymentsServer();
/** Its lists count what it has booked. */
const paid = () => server.booked().reduce((sum, line) => sum + Number(line.split(': ')[1]), 0);

beforeEach(() => {
  mockApi.reset();
  server = paymentsServer();
  mockApi.onRead(({ path }) =>
    page([path.startsWith('/students') ? student : { ...WEEKLY, paid: paid() }]),
  );
});

/** `first` is booked without an answer; then the student is picked again, to see it. */
async function loseAndPickAgain(first: string) {
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={appClient()}>
      <RecordPaymentDialog student={WEEKLY.student} onClose={vi.fn()} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog'));
  const amount = () => dialog.getByLabelText<HTMLInputElement>(new RegExp(t.payments.amount));
  const press = () => fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
  await dialog.findByText(new RegExp(paidOf(0)), LINE);
  fireEvent.change(amount(), { target: { value: first } });
  mockApi.onWrite(({ body }) => {
    server.book(body);
    throw new TypeError('network');
  });
  press();
  await dialog.findByText(t.payments.mobile.offline);
  mockApi.onWrite(({ body }) => server.book(body));
  fireEvent.click(dialog.getByRole('button', { name: t.finance.changeStudent }));
  fireEvent.change(dialog.getByRole('searchbox'), { target: { value: student.name } });
  fireEvent.click(await dialog.findByRole('button', { name: new RegExp(student.name) }));
  await dialog.findByText(new RegExp(paidOf(Number(first))), LINE);
  return { dialog, amount, press, onSaved };
}

describe('a lost payment, and its package picked again on a sum that counts it', () => {
  it('the other half is not called saved while only the first is booked', async () => {
    const { dialog, amount, press, onSaved } = await loseAndPickAgain('72.5');
    expect(amount().value).toBe('72.5');
    press();
    expect(await dialog.findByText(said(72.5, true))).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
    fireEvent.change(amount(), { target: { value: '72.5' } });
    press();
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(server.booked()).toEqual(['sub-1: 72.5', 'sub-1: 72.5']);
  });

  it('it is not counted a second time', async () => {
    const { dialog, press } = await loseAndPickAgain('80');
    press();
    expect(await dialog.findByText(said(80, false))).toBeTruthy();
    expect(dialog.getByText(new RegExp(paidOf(80)), LINE)).toBeTruthy();
    expect(server.booked()).toEqual(['sub-1: 80']);
  });
});
