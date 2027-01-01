import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
import { money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { paidOf } from '@/core/lib/money/format';
import { balanceOf, OLD_SUB_ID, payment, subscription } from '@/payments/fixtures';
import { bookingServer } from '@/payments/testing/booking-server';
import { button, openAndEnter, paid, paymentServer, record } from '@/payments/testing/payment-form';
import { createTestQueryClient } from '@/test/query';
import { earlierLine, sameLine } from '@/test/money/earlier-line';

// The form is opened again and an earlier payment turns up: it never passes for the new entry.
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

const p = t.payments;
const said = (text: string, amount: number) => text.replace('{amount}', money(amount, 'SAR'));
const typed = (amount: string) => fireEvent.changeText(screen.getByLabelText(p.amount), amount);
const sent = (times: number) => waitFor(() => expect(mockApi.writes()).toHaveLength(times));

let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  client = createTestQueryClient();
});
const quiet = () => waitFor(() => expect(client.isFetching()).toBe(0));

test('another amount is entered while the form waits: it says what was booked and stays', async () => {
  const server = paymentServer(mockApi);
  const first = await openAndEnter(client);
  await record();
  await sent(1);
  await first.unmount();
  await openAndEnter(client);
  await typed('60');
  await server.answers();
  expect(await screen.findByText(earlierLine(money(40, 'SAR')))).toBeTruthy();
  expect(mockBack).not.toHaveBeenCalled();
  expect(screen.getByLabelText(p.amount)).toHaveProp('value', '');
  await quiet();
  await typed('40');
  expect(mockBack).not.toHaveBeenCalled();
  await record();
  await sent(2);
  await server.answers();
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(server.bookings()).toEqual([40, 40]);
});

test('the read that counts the lost payment lands under the open form: it is not booked again', async () => {
  const server = paymentServer(mockApi);
  const first = await openAndEnter(client);
  await record();
  server.readsFail();
  await server.loses();
  await first.unmount();
  const letRead = server.readsWait();
  await openAndEnter(client);
  await letRead();
  await quiet();
  expect(await screen.findByText(paidOf(paid(40)))).toBeTruthy();
  await record();
  await sent(2);
  await server.answers();
  expect(await screen.findByText(sameLine(money(40, 'SAR')))).toBeTruthy();
  expect(mockBack).not.toHaveBeenCalled();
  expect(server.bookings()).toEqual([40]);
});

test('the older package is settled since a lost payment: the form on the next one says what is known', async () => {
  const older = (value: number) =>
    subscription({ id: OLD_SUB_ID, starts_on: '2026-08-27', price: 40, paid: value });
  const server = bookingServer(mockApi, {
    read: (booked) => balanceOf(older(booked), subscription()),
    answer: (amount) => payment({ amount }),
  });
  const first = await openAndEnter(client);
  await record();
  await server.loses();
  await quiet();
  expect(screen.queryByText(said(p.paidMoreSince, 40))).toBeNull();
  await first.unmount();
  await openAndEnter(client);
  await quiet();
  expect(screen.getByText(paidOf(subscription()))).toBeTruthy();
  expect(screen.getByText(said(p.paidMoreSince, 40))).toBeTruthy();
  expect(screen.queryByText(said(p.bookedBefore, 40))).toBeNull();
  expect(button(p.mobile.record)).toBeEnabled();
  expect(server.bookings()).toEqual([40]);
});
