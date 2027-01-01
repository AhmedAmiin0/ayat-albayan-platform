import type { MockCall } from '@ab/testing/mock-call';
import { t } from '@ab/mobile-kit';
import type { QueryClient } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react-native';
import { TeacherEarningsScreen } from '@/earnings/screens/TeacherEarningsScreen';
import { bookingServer } from '@/payments/testing/booking-server';
import { renderWithQuery } from '@/test/query';
import { BALANCE, page, PARTLY_PAID_ROW, PAYMENT, SESSIONS } from './fixtures';

// The earnings of a teacher who is owed 110, and the form that pays them.
const e = t.earnings;
const cash = t.enums.paymentMethod.cash;
const balance = (booked: number) => ({
  ...BALANCE,
  paid: BALANCE.paid + booked,
  outstanding: BALANCE.outstanding - booked,
});
const LISTS: Record<string, unknown> = {
  sessions: page(SESSIONS),
  payments: page([PAYMENT]),
};

/**
 * GET /teacher-earnings/t1 counts what is booked; POST …/payments books it. With `voidedAt` a
 * payment asked for again was voided since.
 */
export const earningsServer = (mockApi: MockCall, voidedAt: string | null = null) =>
  bookingServer(mockApi, {
    read: (booked, path) =>
      LISTS[/\/(sessions|payments)\b/.exec(path)?.[1] ?? ''] ?? balance(booked),
    answer: (amount, replayed) => ({
      payment: { ...PAYMENT, amount, voided_at: replayed ? voidedAt : null },
      replayed,
    }),
  });

export const button = (name: string) => screen.queryByRole('button', { name });
export const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
/** Once the form is drawn again after what came before. */
export const confirm = async () =>
  fireEvent.press(await screen.findByRole('button', { name: e.confirm }));

const openScreen = (client: QueryClient) => renderWithQuery(<TeacherEarningsScreen />, client);

export const openForm = async () =>
  fireEvent.press(await screen.findByRole('button', { name: e.pay, disabled: false }));

/** The form for one ticked lesson, of which 60 is still owed. */
export async function openForLesson(client: QueryClient) {
  await openScreen(client);
  await fireEvent.press(await screen.findByRole('checkbox', { name: PARTLY_PAID_ROW }));
  await press(e.payChosen.replace('{count}', '1'));
}

export async function enter(amount: number) {
  await fireEvent.changeText(await screen.findByLabelText(t.payments.amount), String(amount));
  await fireEvent.press(screen.getByRole('radio', { name: cash }));
}

/** The whole way to a payment that is ready to be confirmed. */
export async function openAndEnter(client: QueryClient, amount: number) {
  const view = await openScreen(client);
  await openForm();
  await enter(amount);
  return view;
}

export function expectEntryKept(amount: number) {
  expect(screen.getByLabelText(t.payments.amount)).toHaveProp('value', String(amount));
  expect(screen.getByRole('radio', { name: cash, checked: true })).toBeTruthy();
}
