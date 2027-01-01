import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { t } from '@ab/web-kit';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { BALANCE, page, PAYMENT, SESSIONS } from '@/features/finance/teacher-earnings/fixtures';
import { TeacherEarningsPage } from '@/features/finance/teacher-earnings/TeacherEarningsPage';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const sent = z.looseObject({ clientRequestId: z.uuid(), amount: z.number() });
const noAnswer = () => {
  throw new TypeError('network');
};
const reads = (path: string) => {
  if (path.includes('/sessions')) return page(SESSIONS);
  return path.includes('/payments') ? page([PAYMENT]) : BALANCE;
};
const settled = () => act(() => new Promise<void>((drawn) => setTimeout(drawn, 0)));
const opener = () =>
  screen.queryByRole<HTMLButtonElement>('button', { name: new RegExp(t.earnings.pay) });

describe('TeacherEarningsPage: one payment is booked once', () => {
  const booked = new Map<string, number>();
  const answer = (body: unknown) => {
    const { clientRequestId: id, amount } = sent.parse(body);
    const replayed = booked.has(id);
    if (!replayed) booked.set(id, amount);
    return { payment: { ...PAYMENT, amount: booked.get(id) }, replayed };
  };
  async function pressPay() {
    await vi.waitFor(() => expect(opener()?.disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.earnings.pay) }));
    const dialog = within(await screen.findByRole('dialog'));
    const amount = dialog.getByRole('textbox', { name: new RegExp(t.payments.amount) });
    fireEvent.change(amount, { target: { value: '50' } });
    fireEvent.click(dialog.getByRole('button', { name: t.earnings.confirm }));
    return dialog;
  }
  const loseAndCancel = async () => {
    mockApi.onWrite(({ body }) => {
      answer(body);
      return noAnswer();
    });
    const dialog = await pressPay();
    expect(await dialog.findByText(t.payments.mobile.offline)).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: t.common.cancel }));
    await settled();
  };
  const openPage = async () => {
    render(
      <QueryClientProvider client={appClient('earnings.write')}>
        <TeacherEarningsPage teacherId="t1" />
      </QueryClientProvider>,
    );
    await vi.waitFor(() => expect(opener()?.disabled).toBe(false));
  };

  beforeEach(() => {
    mockApi.reset();
    booked.clear();
    mockApi.onRead(({ path }) => reads(path));
  });
  afterEach(() => onlineManager.setOnline(true));

  it('the balance is still being read again: no payment is offered', async () => {
    await openPage();
    mockApi.onRead(noAnswer);
    await loseAndCancel();
    expect(opener()?.disabled).toBe(true);
  });

  it('offline the balance is not read again: that is said in place of the old figures', async () => {
    await openPage();
    onlineManager.setOnline(false);
    await loseAndCancel();
    expect(screen.getByRole('alert').textContent).toBe(t.mobileFinance.offline);
    expect(opener()).toBeNull();
  });

  it('the balance read again is older than the booking: paid again, it names the same payment', async () => {
    await openPage();
    await loseAndCancel();
    mockApi.onWrite(({ body }) => answer(body));
    const dialog = await pressPay();
    expect((await dialog.findByRole('alert')).textContent).toContain('50');
    expect(screen.queryByText(t.earnings.replayed)).toBeNull();
    expect([...booked.values()]).toEqual([50]);
  });

  it('a payment voided meanwhile is not the answer to the next one', async () => {
    await openPage();
    await loseAndCancel();
    mockApi.onWrite(({ path, body }) => (path.endsWith('/void') ? PAYMENT : answer(body)));
    fireEvent.click(await screen.findByRole('button', { name: t.finance.voidPayment }));
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.change(dialog.getByRole('textbox'), { target: { value: 'مبلغ خاطئ' } });
    fireEvent.click(dialog.getByRole('button', { name: t.finance.voidPayment }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await pressPay();
    expect(await screen.findByText(t.earnings.saved)).toBeTruthy();
    expect([...booked.values()]).toEqual([50, 50]);
  });

  it('the answer closes the dialog though the balance hangs; the old rest is not offered', async () => {
    await openPage();
    mockApi.onWrite(({ body }) => answer(body));
    mockApi.onRead(() => new Promise<never>(() => undefined));
    await pressPay();
    expect(await screen.findByText(t.earnings.saved)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener()?.disabled).toBe(true);
  });
});
