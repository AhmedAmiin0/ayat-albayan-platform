import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { MONEY_KEY } from '@/features/finance/subscriptions/api';
import { BALANCE, page, PAYMENT, SESSIONS } from '@/features/finance/teacher-earnings/fixtures';
import { TeacherEarningsPage } from '@/features/finance/teacher-earnings/TeacherEarningsPage/TeacherEarningsPage';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const PAY = new RegExp(t.earnings.pay);
const noAnswer = () => {
  throw new TypeError('network');
};
const reads = (path: string) => {
  if (path.includes('/sessions')) return page(SESSIONS);
  return path.includes('/payments') ? page([PAYMENT]) : BALANCE;
};

async function openDialog(name: string | RegExp) {
  const client = signedIn('earnings.write');
  render(
    <QueryClientProvider client={client}>
      <TeacherEarningsPage teacherId="t1" />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name }));
  return { client, dialog: await screen.findByRole('dialog') };
}
const readAgain = (client: QueryClient) =>
  act(async () => {
    await client.refetchQueries({ queryKey: MONEY_KEY });
    await new Promise((drawn) => setTimeout(drawn, 0));
  });
const pageShows = (role: 'alert' | 'button') => {
  const dialog = screen.queryByRole('dialog');
  return screen
    .queryAllByRole(role)
    .filter((shown) => !dialog?.contains(shown))
    .map((shown) => shown.textContent);
};

describe('TeacherEarningsPage: the balance could not be read again', () => {
  beforeEach(() => {
    mockApi.reset();
    mockApi.onRead(({ path }) => reads(path));
  });

  it.each([PAY, t.finance.voidPayment])(
    '«%s» is open: it stays, the page behind it is the error alone',
    async (name) => {
      const { client, dialog } = await openDialog(name);
      mockApi.onRead(noAnswer);
      await readAgain(client);
      expect(screen.getByRole('dialog')).toBe(dialog);
      expect(pageShows('alert')).toEqual([t.common.notFound]);
      expect(pageShows('button')).toEqual([]);
    },
  );

  it('a payment without an answer is not offered again until the balance is read', async () => {
    const { client, dialog } = await openDialog(PAY);
    mockApi.onWrite(noAnswer);
    mockApi.onRead(noAnswer);
    fireEvent.click(within(dialog).getByRole('button', { name: t.earnings.confirm }));
    await within(dialog).findByText(t.payments.mobile.offline);
    await readAgain(client);
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.cancel }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(pageShows('button')).toEqual([]);
    mockApi.onRead(({ path }) => reads(path));
    await readAgain(client);
    expect(screen.getByRole('button', { name: PAY })).toBeTruthy();
    expect(pageShows('alert')).toEqual([]);
  });
});
