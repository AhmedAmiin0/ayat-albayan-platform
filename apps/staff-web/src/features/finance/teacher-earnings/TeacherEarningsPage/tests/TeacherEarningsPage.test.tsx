import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { bySend, mockCall } from '@ab/testing/mock-call';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { BALANCE, page, PAYMENT, SESSIONS } from '@/features/finance/teacher-earnings/fixtures';
import { TeacherEarningsPage } from '@/features/finance/teacher-earnings/TeacherEarningsPage/TeacherEarningsPage';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),

  call: (request: unknown) => mockApi.call(request),
}));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl: vi.fn() }) } },
}));

function open(client = signedIn('exports.read', 'earnings.write')) {
  mockApi.answer('GET', '/teacher-earnings/t1', BALANCE);
  mockApi.onRead(({ path }) => (path.includes('/sessions') ? page(SESSIONS) : page([PAYMENT])));
  render(
    <QueryClientProvider client={client}>
      <TeacherEarningsPage teacherId="t1" />
    </QueryClientProvider>,
  );
}
const openDialog = async () => {
  fireEvent.click(
    screen.getByRole('button', {
      name: new RegExp(`${t.earnings.pay}|${t.earnings.payChosen.replace(/\{count\}.*/, '')}`),
    }),
  );
  return screen.findByRole('dialog');
};
const amountBox = (d: HTMLElement) =>
  within(d).getByRole('textbox', { name: new RegExp(t.payments.amount) });
const confirm = (d: HTMLElement) =>
  fireEvent.click(within(d).getByRole('button', { name: t.earnings.confirm }));

describe('TeacherEarningsPage «مستحقات المعلم»', () => {
  beforeEach(() => {
    apiSend.mockReset();
    mockApi.reset('read');
  });

  it('a reader sees no write button, no CSV and nothing to tick; a writer does', async () => {
    const e = t.earnings;
    const shown = () =>
      [e.pay, t.finance.voidPayment, t.finance.ledgerCsv, e.viewReceipt].filter((name) =>
        screen.queryByRole('button', { name }),
      );
    open();
    expect(await screen.findByRole('button', { name: e.viewReceipt })).toBeTruthy();
    expect(await screen.findAllByRole('checkbox')).toHaveLength(4);
    expect(shown()).toHaveLength(4);
    cleanup();
    open(signedIn('earnings.read'));
    expect(await screen.findByRole('button', { name: e.viewReceipt })).toBeTruthy();
    expect(await screen.findByText(e.statusName.partially_paid)).toBeTruthy();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(shown()).toEqual([e.viewReceipt]);
  });

  it('shows the three balance cards, the sessions with their status, and the payment history', async () => {
    open();
    expect(await screen.findByText(t.earnings.earned)).toBeTruthy();
    expect(screen.getByText(t.earnings.paid)).toBeTruthy();
    expect(screen.getByText(t.earnings.unpaidCount.replace('{count}', '2'))).toBeTruthy();
    expect(await screen.findByText(t.earnings.statusName.partially_paid)).toBeTruthy();
    expect(screen.getByText(t.earnings.statusName.paid)).toBeTruthy();
    expect(await screen.findByText('دفعة أكتوبر')).toBeTruthy();
    expect(screen.getByRole('button', { name: t.earnings.viewReceipt })).toBeTruthy();
  });

  it('a fully paid session cannot be ticked; ticking the others names the count in the button', async () => {
    open();
    await screen.findByText(t.earnings.statusName.partially_paid);
    const boxes = screen.getAllByRole<HTMLInputElement>('checkbox'); // [all, e3, e2, e1]
    expect(boxes[3]?.disabled).toBe(true);
    fireEvent.click(boxes[1] as HTMLElement);
    fireEvent.click(boxes[2] as HTMLElement);
    expect(
      screen.getByRole('button', { name: t.earnings.payChosen.replace('{count}', '2') }),
    ).toBeTruthy();
  });

  it('paying the ticked sessions: the amount defaults to what they owe and the ids go with the payment', async () => {
    open();
    await screen.findByText(t.earnings.statusName.partially_paid);
    fireEvent.click(screen.getAllByRole('checkbox')[2] as HTMLElement); // the 60 still owed on e2
    const dialog = await openDialog();
    expect((amountBox(dialog) as HTMLInputElement).value).toBe('60');
    fireEvent.change(amountBox(dialog), { target: { value: '25.5' } });
    apiSend.mockResolvedValue({ payment: { ...PAYMENT, amount: 25.5 }, replayed: false });
    confirm(dialog);
    await waitFor(() => expect(apiSend).toHaveBeenCalled());
    expect(apiSend).toHaveBeenCalledWith(
      'POST',
      '/teacher-earnings/t1/payments',
      expect.objectContaining({
        amount: 25.5,
        method: 'bank',
        earningIds: ['e2'],
        receiptPath: null,
        clientRequestId: expect.any(String),
      }),
    );
    expect(await screen.findByText(t.earnings.saved)).toBeTruthy();
  });

  it('more than the chosen sessions owe is refused in the dialog and nothing is sent', async () => {
    open();
    await screen.findByText(t.earnings.statusName.partially_paid);
    fireEvent.click(screen.getAllByRole('checkbox')[2] as HTMLElement);
    const dialog = await openDialog();
    fireEvent.change(amountBox(dialog), { target: { value: '60.01' } });
    confirm(dialog);
    expect(
      await within(dialog).findByText(t.earnings.overpayment.replace('{amount}', '60 ج.م')),
    ).toBeTruthy();
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('nothing ticked: no ids are sent (the API pays oldest first) and a retry re-sends the same clientRequestId', async () => {
    open();
    await screen.findByText(t.earnings.statusName.partially_paid);
    const dialog = await openDialog();
    expect((amountBox(dialog) as HTMLInputElement).value).toBe('110');
    apiSend
      .mockRejectedValueOnce(new TypeError('network'))
      .mockResolvedValue({ payment: { ...PAYMENT, amount: 110 }, replayed: true });
    confirm(dialog);
    expect(await within(dialog).findByText(t.payments.mobile.offline)).toBeTruthy();
    confirm(dialog);
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(2));
    const [first, second] = apiSend.mock.calls.map(
      (c) => c[2] as { clientRequestId: string; earningIds?: string[] },
    );
    expect(first?.earningIds).toBeUndefined();
    expect(second?.clientRequestId).toBe(first?.clientRequestId);
    expect(await screen.findByText(t.earnings.replayed)).toBeTruthy();
  });
});
