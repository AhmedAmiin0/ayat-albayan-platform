import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import type { TeacherEarningView, TeacherPaymentResult } from '@ab/money';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { moneyText } from '@/features/finance/subscriptions';
import { PAYMENT, SESSIONS } from '@/features/finance/teacher-earnings/fixtures';
import { PayDialog } from '@/features/finance/teacher-earnings/payments/PayDialog';
import { wire as onTheWay } from '@/test/wire';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const said = (amount: number) =>
  t.payments.bookedEarlier.replace('{amount}', moneyText(amount, 'EGP'));
const ticked = (...rows: TeacherEarningView[]) => new Map(rows.map((row) => [row.id, row]));
const payment = (amount: number): TeacherPaymentResult => ({
  payment: { ...PAYMENT, amount },
  replayed: true,
});

interface At {
  paid?: number;
  selected?: ReadonlyMap<string, TeacherEarningView>;
}

/** The dialog over 110 owed, less what is `paid`. */
function openDialog(client: QueryClient, at: At = {}) {
  const onSaved = vi.fn();
  const over = ({ paid = 0, selected = ticked() }: At) => (
    <QueryClientProvider client={client}>
      <PayDialog
        teacher={{ id: 't1', name: 'معلم' }}
        selected={selected}
        outstanding={110 - paid}
        paid={paid}
        onClose={vi.fn()}
        onSaved={onSaved}
      />
    </QueryClientProvider>
  );
  const { rerender, unmount } = render(over(at));
  const dialog = within(screen.getAllByRole('dialog').at(-1) ?? document.body);
  const type = (value: string) =>
    fireEvent.change(dialog.getByRole('textbox', { name: new RegExp(t.payments.amount) }), {
      target: { value },
    });
  const pay = async (times: number) => {
    fireEvent.click(dialog.getByRole('button', { name: t.earnings.confirm }));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(times));
  };
  const reads = (paid: number) => rerender(over({ ...at, paid }));
  return { dialog, type, pay, reads, onSaved, leave: unmount };
}

let wire = onTheWay<TeacherPaymentResult>();
let client = new QueryClient();
beforeEach(() => {
  mockApi.reset();
  client = new QueryClient();
  wire = onTheWay();
  mockApi.onWrite(() => wire.promise);
});

/** 20 is on its way for `selected`, and its page was left. */
async function leftDuringTheSave(selected = ticked()) {
  const first = openDialog(client, { selected });
  first.type('20');
  await first.pay(1);
  first.leave();
}

describe('PayDialog: opened again while an earlier payment is on its way', () => {
  const [one, two] = SESSIONS;

  it('for another lesson: the earlier payment does not pass for this one', async () => {
    await leftDuringTheSave(ticked(...(one ? [one] : [])));
    const { dialog, onSaved } = openDialog(client, { selected: ticked(...(two ? [two] : [])) });
    wire.resolve(payment(20));
    expect(await dialog.findByText(said(20))).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('no amount can be entered while it waits for the answer', async () => {
    await leftDuringTheSave();
    const { dialog } = openDialog(client);
    const amount = dialog.getByRole('textbox', { name: new RegExp(t.payments.amount) });
    expect(amount.matches(':disabled')).toBe(true);
    wire.reject(new TypeError('network'));
    await waitFor(() => expect(amount.matches(':disabled')).toBe(false));
  });

  it('left as it was opened: it is that payment', async () => {
    await leftDuringTheSave();
    const { onSaved } = openDialog(client);
    wire.resolve(payment(20));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  });

  it('the sum it opened on tells whether what was booked is still to be taken off', async () => {
    const others = ticked(...(two ? [two] : []));
    const left = (amount: number) =>
      t.earnings.chosenSummary
        .replace('{count}', '1')
        .replace('{amount}', moneyText(amount, 'EGP'));
    await leftDuringTheSave();
    const before = openDialog(client, { selected: others });
    const after = openDialog(client, { selected: others, paid: 20 });
    wire.resolve(payment(20));
    expect(await before.dialog.findByText(said(20))).toBeTruthy();
    expect(await after.dialog.findByText(said(20))).toBeTruthy();
    const owedFor = two?.outstanding ?? 0;
    expect(before.dialog.getByText(left(owedFor - 20))).toBeTruthy();
    expect(after.dialog.getByText(left(owedFor))).toBeTruthy();
  });
});

it('the sum that counts a lost payment comes under the open form: it is not booked again', async () => {
  await leftDuringTheSave();
  wire.reject(new TypeError('network'));
  await waitFor(() => expect(client.isMutating()).toBe(0));
  const { dialog, type, pay, reads, onSaved } = openDialog(client);
  type('20');
  reads(20);
  mockApi.onWrite(() => payment(20));
  await pay(2);
  expect(await dialog.findByText(said(20))).toBeTruthy();
  expect(onSaved).not.toHaveBeenCalled();
  const [lost, again] = mockApi.writes();
  expect(again?.body).toMatchObject({ clientRequestId: Object(lost?.body).clientRequestId });
});
