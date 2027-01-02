import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import { beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { BALANCE, page, PAYMENT, SESSIONS } from '@/features/finance/teacher-earnings/fixtures';
import { TeacherEarningsPage } from '@/features/finance/teacher-earnings/TeacherEarningsPage';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const payTicked = t.earnings.payChosen.replace('{count}', '1');
const button = (name: string) => screen.findByRole('button', { name });

/** The server's paid sum is `booked` more than before. */
const readsSay = (booked: number) =>
  mockApi.onRead(({ path }) => {
    if (path.includes('/sessions')) return page(SESSIONS);
    if (path.includes('/payments')) return page([PAYMENT]);
    const { paid, outstanding } = BALANCE;
    return { ...BALANCE, paid: paid + booked, outstanding: outstanding - booked };
  });

/** One lesson is ticked and its form is open. */
async function openTicked() {
  render(
    <QueryClientProvider client={signedIn('earnings.write')}>
      <TeacherEarningsPage teacherId="t1" />
    </QueryClientProvider>,
  );
  await button(t.earnings.pay);
  const [, first] = await screen.findAllByRole('checkbox');
  if (first) fireEvent.click(first);
  fireEvent.click(await button(payTicked));
  return within(await screen.findByRole('dialog'));
}

beforeEach(() => {
  mockApi.reset();
  readsSay(0);
});

it('the answer was lost and the balance counts it: the lesson has to be ticked anew', async () => {
  const dialog = await openTicked();
  mockApi.onWrite(() => {
    readsSay(20);
    throw new TypeError('network');
  });
  const amount = dialog.getByRole('textbox', { name: new RegExp(t.payments.amount) });
  fireEvent.change(amount, { target: { value: '20' } });
  fireEvent.click(dialog.getByRole('button', { name: t.earnings.confirm }));
  expect(await dialog.findByText(t.payments.mobile.offline)).toBeTruthy();
  fireEvent.click(dialog.getByRole('button', { name: t.common.cancel }));
  expect(await button(t.earnings.pay)).toBeTruthy();
  expect(screen.queryByRole('button', { name: payTicked })).toBeNull();
  await waitFor(() => expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0));
});

it('closed with nothing paid: the lesson is still ticked', async () => {
  const dialog = await openTicked();
  fireEvent.click(dialog.getByRole('button', { name: t.common.cancel }));
  expect(await button(payTicked)).toBeTruthy();
});
