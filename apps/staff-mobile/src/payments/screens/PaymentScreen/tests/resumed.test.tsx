import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { packageFrom, paidOf } from '@/core/lib/money/format';
import { balanceOf, OLD_SUB_ID, payment, SUB_ID, subscription } from '@/payments/fixtures';
import { balanceKey } from '@/payments/hooks/queries';
import { PaymentScreen } from '@/payments/screens/PaymentScreen/PaymentScreen';
import { bookingServer } from '@/payments/testing/booking-server';
import { createTestQueryClient, renderWithQuery } from '@/test/query';

// The student owes two packages: a form opened again is about the one that was being paid.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 's1' }),
}));

const older = (paid = 0) => subscription({ id: OLD_SUB_ID, starts_on: '2026-08-27', paid });
const newer = (paid = 0) => subscription({ id: SUB_ID, paid });
const REST = older().price;
const pill = (of: ReturnType<typeof subscription>) =>
  screen.findByRole('radio', { name: packageFrom(of) });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const record = () => press(t.payments.mobile.record);
const sentTo = () =>
  mockApi.writes().map((w) => (w.body as { subscriptionId: string }).subscriptionId);

async function enter(amount: number) {
  await fireEvent.changeText(await screen.findByLabelText(t.payments.amount), String(amount));
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.paymentMethod.wallet }));
}
const open = (client: QueryClient) => renderWithQuery(<PaymentScreen />, client);

let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  client = createTestQueryClient();
});

test('opened again while the whole rest of one is on its way: it waits for that one', async () => {
  const server = bookingServer(mockApi, {
    read: (booked) => balanceOf(older(booked), newer()),
    answer: (amount) => payment({ subscription_id: OLD_SUB_ID, amount }),
  });
  const first = await open(client);
  await enter(REST);
  await record();
  await waitFor(() => expect(sentTo()).toEqual([OLD_SUB_ID]));
  await first.unmount();

  await open(client);
  expect(await pill(older())).toBeChecked();
  expect(await pill(newer())).toBeDisabled();
  expect(screen.getByRole('button', { name: t.common.saving })).toBeDisabled();
  await server.answers();
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(server.bookings()).toEqual([REST]);
});

test('opened again after a lost answer, on the old sum: on the one she had picked', async () => {
  const read = (booked: number) => balanceOf(older(), newer(booked));
  const server = bookingServer(mockApi, {
    read,
    answer: (amount) => payment({ amount }),
  });
  const first = await open(client);
  await fireEvent.press(await pill(newer()));
  await enter(40);
  await record();
  server.readsFail();
  await server.loses();
  await first.unmount();
  client.setQueryData(balanceKey('s1'), read(0));

  await open(client);
  expect(await pill(newer())).toBeChecked();
  await enter(40);
  await record();
  await waitFor(() => expect(sentTo()).toEqual([SUB_ID, SUB_ID]));
  expect(server.bookings()).toEqual([40]);
});

test('opened again once the balance counts it: on the oldest that owes, as always', async () => {
  const server = bookingServer(mockApi, {
    read: (booked) => balanceOf(older(), newer(booked)),
    answer: (amount) => payment({ amount }),
  });
  const first = await open(client);
  await fireEvent.press(await pill(newer()));
  await enter(40);
  await record();
  await server.loses();
  await screen.findByText(paidOf(newer(40)));
  await first.unmount();

  await open(client);
  expect(await pill(older())).toBeChecked();
});
