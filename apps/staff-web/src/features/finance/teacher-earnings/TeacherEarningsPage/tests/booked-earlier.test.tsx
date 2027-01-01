import { earlierWords } from '@ab/client-core';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import { beforeEach, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { t } from '@ab/web-kit';
import { moneyText } from '@/features/finance/subscriptions';
import { signedIn } from '@/test/signed-in';
import { BALANCE, page, PAYMENT, SESSIONS } from '@/features/finance/teacher-earnings/fixtures';
import { TeacherEarningsPage } from '@/features/finance/teacher-earnings/TeacherEarningsPage';
import { earlierLine } from '@/test/earlier-line';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const sent = z.looseObject({ clientRequestId: z.uuid(), amount: z.number() });
const reads = (path: string) => {
  if (path.includes('/sessions')) return page(SESSIONS);
  return path.includes('/payments') ? page([PAYMENT]) : BALANCE;
};
const posts = () => mockApi.writes().map(({ body }) => sent.parse(body));
const answerWith = (amount: number, replayed: boolean) =>
  mockApi.onWrite(() => ({ payment: { ...PAYMENT, amount }, replayed }));

async function openDialog() {
  render(
    <QueryClientProvider client={signedIn('earnings.write')}>
      <TeacherEarningsPage teacherId="t1" />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(t.earnings.pay) }));
  const dialog = within(await screen.findByRole('dialog'));
  const pay = (amount: string) => {
    const field = dialog.getByRole('textbox', { name: new RegExp(t.payments.amount) });
    fireEvent.change(field, { target: { value: amount } });
    fireEvent.click(dialog.getByRole('button', { name: t.earnings.confirm }));
  };
  mockApi.onWrite(() => {
    throw new TypeError('network');
  });
  pay('50');
  expect(await dialog.findByText(t.payments.mobile.offline)).toBeTruthy();
  return { dialog, pay };
}
const said = earlierLine(moneyText(50, 'EGP'));

beforeEach(() => {
  mockApi.reset();
  mockApi.onRead(({ path }) => reads(path));
});

it('the amount was changed after a lost answer: it says what is booked and stays open', async () => {
  const { dialog, pay } = await openDialog();
  answerWith(50, true);
  pay('60');
  expect(await dialog.findByText(said)).toBeTruthy();
  expect(screen.queryByText(t.earnings.replayed)).toBeNull();
  expect(dialog.getByText(`${t.earnings.payAll}: ${moneyText(60, 'EGP')}`)).toBeTruthy();
  const named = { amount: moneyText(50, 'EGP'), rest: moneyText(60, 'EGP'), same: false };
  expect(dialog.getByText(earlierWords(t.payments, named))).toBeTruthy();
  const amount = dialog.getByRole('textbox', { name: new RegExp(t.payments.amount) });
  expect(amount).toHaveProperty('value', '');
  fireEvent.click(dialog.getByRole('button', { name: t.earnings.confirm }));
  expect(await dialog.findByText(t.common.required)).toBeTruthy();
  expect(posts()).toHaveLength(2);
  answerWith(60, false);
  pay('60');
  expect(await screen.findByText(t.earnings.saved)).toBeTruthy();
  const [lost, repeated, next] = posts();
  expect(repeated).toMatchObject({ amount: 60, clientRequestId: lost?.clientRequestId });
  expect(next?.clientRequestId).not.toBe(lost?.clientRequestId);
});

it('what was booked is no longer owed: more than the rest is refused in the form', async () => {
  const { dialog, pay } = await openDialog();
  answerWith(50, true);
  pay('110');
  expect(await dialog.findByText(said)).toBeTruthy();
  pay('110');
  const over = t.earnings.overpayment.replace('{amount}', moneyText(60, 'EGP'));
  expect(await dialog.findByText(over)).toBeTruthy();
  expect(posts()).toHaveLength(2);
});

it('the earlier payment was voided by someone else: nothing is said to be paid', async () => {
  const { dialog, pay } = await openDialog();
  const voided = { ...PAYMENT, amount: 50, voided_at: '2026-10-05T09:00:00Z' };
  mockApi.onWrite(() => ({ payment: voided, replayed: true }));
  pay('50');
  expect(await dialog.findByText(said)).toBeTruthy();
  expect(screen.queryByText(t.earnings.replayed)).toBeNull();
  answerWith(110, false);
  pay('110');
  expect(await screen.findByText(t.earnings.saved)).toBeTruthy();
});
