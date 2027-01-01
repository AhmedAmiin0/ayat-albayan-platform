import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import type { TeacherEarningView, TeacherPaymentResult } from '@ab/money';
import { expect, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { moneyText } from '@/features/finance/subscriptions';
import { PAYMENT, SESSIONS, TEACHER } from '@/features/finance/teacher-earnings/fixtures';
import { PayDialog } from '@/features/finance/teacher-earnings/payments/PayDialog';
import { wire } from '@/test/wire';
import { earlierLine, sameLine } from '@/test/earlier-line';

export const mockApi = mockCall();

export const said = (amount: number) => earlierLine(moneyText(amount, 'EGP'));
/** Of an amount that is the one entered, for the lessons that are ticked. */
export const saidSame = (amount: number) => sameLine(moneyText(amount, 'EGP'));
const ticked = (...rows: TeacherEarningView[]) => new Map(rows.map((row) => [row.id, row]));
export const payment = (amount: number): TeacherPaymentResult => ({
  payment: { ...PAYMENT, amount },
  replayed: true,
});

const [first, second] = SESSIONS;
/** The ticks of one lesson, and of another one. */
export const ONE = ticked(...(first ? [first] : []));
export const TWO = ticked(...(second ? [second] : []));
export const OWED_FOR_TWO = second?.outstanding ?? 0;

interface At {
  paid?: number;
  selected?: ReadonlyMap<string, TeacherEarningView>;
}

/** The dialog over 110 owed, less what is `paid`. */
export function openDialog(client: QueryClient, at: At = {}) {
  const onSaved = vi.fn();
  const over = ({ paid = 0, selected = ticked() }: At) => (
    <QueryClientProvider client={client}>
      <PayDialog
        teacher={TEACHER}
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

type Dialog = ReturnType<typeof openDialog>['dialog'];
export const amountOf = (dialog: Dialog) =>
  dialog.getByRole<HTMLInputElement>('textbox', { name: new RegExp(t.payments.amount) }).value;

/** One open app, whose first payment waits for its answer. */
export function payApp() {
  const client = new QueryClient();
  const line = wire<TeacherPaymentResult>();
  mockApi.reset();
  mockApi.onWrite(() => line.promise);
  return {
    client,
    line,
    /** That payment never gets its answer. */
    lose: async () => {
      line.reject(new TypeError('network'));
      await waitFor(() => expect(client.isMutating()).toBe(0));
    },
  };
}

/** 20 is on its way for `selected`, and its page was left. */
export async function leftDuringTheSave(client: QueryClient, selected = ticked()) {
  const { type, pay, leave } = openDialog(client, { selected });
  type('20');
  await pay(1);
  leave();
}
