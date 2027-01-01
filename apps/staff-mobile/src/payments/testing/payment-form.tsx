import type { MockCall } from '@ab/testing/mock-call';
import { t } from '@ab/mobile-kit';
import type { QueryClient } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react-native';
import { balanceOf, payment, subscription } from '@/payments/fixtures';
import { PaymentScreen } from '@/payments/screens/PaymentScreen/PaymentScreen';
import { renderWithQuery } from '@/test/query';
import { bookingServer } from './booking-server';

// The payment screen of a student with one package, as an admin uses it: 40 by wallet.
const wallet = t.enums.paymentMethod.wallet;

export const paid = (value: number) => subscription({ paid: value });

/** GET …/balance counts what is booked; POST /payments books it. */
export const paymentServer = (mockApi: MockCall) =>
  bookingServer(mockApi, {
    read: (booked) => balanceOf(paid(booked)),
    answer: (amount, replayed) => ({ ...payment({ amount }), replayed }),
  });

export const button = (name: string) => screen.queryByRole('button', { name });
export const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
export const record = () => press(t.payments.mobile.record);

export async function openAndEnter(client: QueryClient) {
  const view = await renderWithQuery(<PaymentScreen />, client);
  await fireEvent.changeText(await screen.findByLabelText(t.payments.amount), '40');
  await fireEvent.press(screen.getByRole('radio', { name: wallet }));
  return view;
}

export function expectEntryKept() {
  expect(screen.getByLabelText(t.payments.amount)).toHaveProp('value', '40');
  expect(screen.getByRole('radio', { name: wallet, checked: true })).toBeTruthy();
}
