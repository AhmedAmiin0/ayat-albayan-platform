import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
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

const sentId = z.object({ clientRequestId: z.uuid() });
const line = { up: true };
const overTheLine = <T,>(answer: T): T => {
  if (!line.up) throw new TypeError('network');
  return answer;
};
const reads = (path: string) => {
  if (path.includes('/sessions')) return page(SESSIONS);
  return path.includes('/payments') ? page([PAYMENT]) : BALANCE;
};
const posts = () => mockApi.writes().filter((w) => w.path === '/teacher-earnings/t1/payments');

function open() {
  const client = signedIn('earnings.write');
  render(
    <QueryClientProvider client={client}>
      <TeacherEarningsPage teacherId="t1" />
    </QueryClientProvider>,
  );
  return client;
}
const confirm = () =>
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: t.earnings.confirm }),
  );

describe('TeacherEarningsPage: the line drops', () => {
  beforeEach(() => {
    mockApi.reset();
    line.up = true;
    mockApi.onRead(({ path }) => overTheLine(reads(path)));
    mockApi.onWrite(() => overTheLine({ payment: PAYMENT, replayed: true }));
  });

  it('while a teacher is paid: the dialog keeps the entry, the second press sends the same id', async () => {
    const client = open();
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(t.earnings.pay) }));
    const amount = { name: new RegExp(t.payments.amount) };
    fireEvent.change(within(await screen.findByRole('dialog')).getByRole('textbox', amount), {
      target: { value: '70' },
    });
    line.up = false;
    confirm();
    expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
    await client.refetchQueries();
    expect(screen.getByDisplayValue('70')).toBeTruthy();
    line.up = true;
    confirm();
    await waitFor(() => expect(posts()).toHaveLength(2));
    const [first] = posts().map((w) => sentId.parse(w.body));
    const same = { amount: 70, clientRequestId: first?.clientRequestId };
    expect(posts()).toMatchObject([{ body: same }, { body: same }]);
  });

  it('the payment was booked but its answer was lost: the second press still goes out, same id', async () => {
    const client = open();
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(t.earnings.pay) }));
    await screen.findByRole('dialog');
    mockApi.onWrite(() => {
      throw new TypeError('network');
    });
    confirm();
    expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
    mockApi.onRead(({ path }) =>
      path.includes('/sessions') || path.includes('/payments')
        ? reads(path)
        : { ...BALANCE, outstanding: 0 },
    );
    await act(async () => {
      await client.refetchQueries();
      await new Promise((drawn) => setTimeout(drawn, 0));
    });
    const booked = { ...PAYMENT, amount: BALANCE.outstanding };
    mockApi.onWrite(() => ({ payment: booked, replayed: true }));
    confirm();
    expect(await screen.findByText(t.earnings.replayed)).toBeTruthy();
    const [first] = posts().map((w) => sentId.parse(w.body));
    const same = { amount: BALANCE.outstanding, clientRequestId: first?.clientRequestId };
    expect(posts()).toMatchObject([{ body: same }, { body: same }]);
  });

  it('on the first look: the message in place of the page', async () => {
    line.up = false;
    open();
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
  });
});
