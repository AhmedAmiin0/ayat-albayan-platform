import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard';
import { balanceOf, PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { signedIn } from '@/test/signed-in';
import { wire as onTheWay } from '@/test/wire';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

type Dialog = Awaited<ReturnType<typeof openDialog>>['dialog'];
const amountOf = (dialog: Dialog) =>
  dialog.getByLabelText<HTMLInputElement>(new RegExp(t.payments.amount)).value;

async function openDialog(client: QueryClient) {
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <BalanceCard student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183' }} />
    </QueryClientProvider>,
  );
  const opener = await screen.findByRole<HTMLButtonElement>('button', { name: t.payments.record });
  await waitFor(() => expect(opener.disabled).toBe(false));
  fireEvent.click(opener);
  const dialog = within(await screen.findByRole('dialog'));
  const type = (value: string) =>
    fireEvent.change(dialog.getByLabelText(new RegExp(t.payments.amount)), { target: { value } });
  const save = () => fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
  return { dialog, type, save, leave: unmount };
}

/** 80 is on its way, the page was left, and the form is open again. */
async function openedDuringTheSave() {
  const wire = onTheWay<typeof PAYMENT>();
  mockApi.onWrite(() => wire.promise);
  const client = signedIn();
  const first = await openDialog(client);
  first.type('80');
  first.save();
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  first.leave();
  const second = await openDialog(client);
  const answer = {
    comes: () => wire.resolve({ ...PAYMENT, amount: 80 }),
    lose: () => wire.reject(new TypeError('network')),
  };
  return { ...second, answer };
}

describe('RecordPaymentDialog: opened again while an earlier payment is on its way', () => {
  beforeEach(() => {
    mockApi.reset();
    mockApi.onRead(() => balanceOf([WEEKLY]));
  });

  it('nothing can be entered while it waits for the answer', async () => {
    const { dialog, answer } = await openedDuringTheSave();
    const amount = dialog.getByLabelText(new RegExp(t.payments.amount));
    expect(amount.matches(':disabled')).toBe(true);
    expect(dialog.getByLabelText(t.payments.currency).matches(':disabled')).toBe(true);
    answer.lose();
    await waitFor(() => expect(amount.matches(':disabled')).toBe(false));
    expect(dialog.getByText(t.payments.mobile.offline)).toBeTruthy();
  });

  it('it shows that payment and not what is left, and is told as saved', async () => {
    const { dialog, answer } = await openedDuringTheSave();
    expect(amountOf(dialog)).toBe('80');
    answer.comes();
    expect(await screen.findByText(t.payments.saved)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('its answer is lost: the entry stands, and the next press sends it again', async () => {
    const { dialog, save, answer } = await openedDuringTheSave();
    answer.lose();
    expect(await dialog.findByText(t.payments.mobile.offline)).toBeTruthy();
    expect(amountOf(dialog)).toBe('80');
    save();
    await waitFor(() => expect(mockApi.writes()).toHaveLength(2));
    const [lost, again] = mockApi.writes();
    expect(again?.body).toEqual({ ...Object(lost?.body), paidAt: expect.any(String) });
  });
});
