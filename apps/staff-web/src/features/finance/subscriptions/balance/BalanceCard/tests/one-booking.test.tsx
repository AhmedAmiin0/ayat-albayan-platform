import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient, paymentsServer } from '@/features/finance/subscriptions/payments-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const noAnswer = () => {
  throw new TypeError('network');
};
const never = () => new Promise<never>(() => undefined);
const settled = () => act(() => new Promise<void>((drawn) => setTimeout(drawn, 0)));
const opener = () => screen.queryByRole<HTMLButtonElement>('button', { name: t.payments.record });

function openCard(client = appClient()) {
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <BalanceCard student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183' }} />
    </QueryClientProvider>,
  );
  return { client, unmount };
}
async function openDialog() {
  await vi.waitFor(() => expect(opener()?.disabled).toBe(false));
  fireEvent.click(screen.getByRole('button', { name: t.payments.record }));
  const dialog = within(await screen.findByRole('dialog'));
  const pay = () => fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
  return { dialog, pay };
}
async function pressPay() {
  const { dialog, pay } = await openDialog();
  pay();
  return dialog;
}

describe('BalanceCard: one payment is booked once', () => {
  let server = paymentsServer();
  /** The server books the payment; its answer never comes. */
  const bookAndLose = () => {
    mockApi.onWrite(({ body }) => {
      server.book(body);
      return noAnswer();
    });
  };
  const loseAndCancel = async () => {
    bookAndLose();
    const dialog = await pressPay();
    expect(await dialog.findByText(t.payments.mobile.offline)).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: t.common.cancel }));
    await settled();
  };

  beforeEach(() => {
    mockApi.reset();
    server = paymentsServer();
    mockApi.onRead(() => balanceOf([WEEKLY]));
  });
  afterEach(() => onlineManager.setOnline(true));

  it('the balance is still being read again: no payment is offered', async () => {
    openCard();
    await vi.waitFor(() => expect(opener()?.disabled).toBe(false));
    mockApi.onRead(noAnswer);
    await loseAndCancel();
    expect(opener()?.disabled).toBe(true);
  });

  it('offline the balance is not read again: that is said in place of the old figures', async () => {
    openCard();
    await vi.waitFor(() => expect(opener()?.disabled).toBe(false));
    onlineManager.setOnline(false);
    await loseAndCancel();
    expect(screen.getByRole('alert').textContent).toBe(t.mobileFinance.offline);
    expect(opener()).toBeNull();
    onlineManager.setOnline(true);
    await vi.waitFor(() => expect(opener()?.disabled).toBe(false));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('the balance read again is older than the booking: paid again, it is the same payment', async () => {
    openCard();
    await loseAndCancel();
    mockApi.onWrite(({ body }) => server.book(body));
    await pressPay();
    expect(await screen.findByText(t.payments.saved)).toBeTruthy();
    expect(server.booked()).toEqual(['sub-1: 145']);
  });

  it.each(['before', 'after'])(
    'she leaves during the save, comes back and pays %s its answer: the same payment',
    async (press) => {
      const answers: (() => void)[] = [];
      mockApi.onWrite(({ body }) => {
        const booked = server.book(body);
        return new Promise((resolve) => answers.push(() => resolve(booked)));
      });
      const { client, unmount } = openCard();
      await pressPay();
      await vi.waitFor(() => expect(answers).toHaveLength(1));
      unmount();
      openCard(client);
      const { pay } = await openDialog();
      if (press === 'before') pay();
      answers[0]?.();
      await settled();
      if (press === 'after') pay();
      await vi.waitFor(() => expect(answers).toHaveLength(2));
      answers[1]?.();
      expect(await screen.findByText(t.payments.saved)).toBeTruthy();
      expect(server.booked()).toEqual(['sub-1: 145']);
    },
  );

  it('the answer closes the dialog though the balance hangs; the old rest is not offered', async () => {
    openCard();
    await vi.waitFor(() => expect(opener()?.disabled).toBe(false));
    mockApi.onWrite(({ body }) => server.book(body));
    mockApi.onRead(never);
    await pressPay();
    expect(await screen.findByText(t.payments.saved)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener()?.disabled).toBe(true);
  });
});
