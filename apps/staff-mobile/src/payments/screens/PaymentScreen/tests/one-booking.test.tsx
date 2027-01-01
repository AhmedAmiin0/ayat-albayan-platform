import { act, screen, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { paidOf } from '@/core/lib/money/format';
import { balanceKey } from '@/payments/hooks/queries';
import { awayAndBack } from '@/payments/testing/away-and-back';
import {
  button,
  expectEntryKept,
  openAndEnter,
  paid,
  paymentServer,
  record,
} from '@/payments/testing/payment-form';
import { createTestQueryClient } from '@/test/query';
import { touched } from '@/test/money/touch-again';

// A payment is booked once, whatever happens to its answer or to its screen.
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

const m = t.payments.mobile;
type Server = ReturnType<typeof paymentServer>;
const sent = (times: number) => waitFor(() => expect(mockApi.writes()).toHaveLength(times));

/** The server answers, the form closes: 40 is booked once, under the one id sent `times` times. */
async function expectOneBooking(server: Server, times: number) {
  await sent(times);
  await server.answers();
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(new Set(server.ids()).size).toBe(1);
  expect(server.bookings()).toEqual([40]);
}

let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  client = createTestQueryClient();
});

test('refused: the entry stays and the next press repeats the id', async () => {
  const server = paymentServer(mockApi);
  await openAndEnter(client);
  await record();
  await server.refuses(new ApiError(500));
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expectEntryKept();
  await record();
  await expectOneBooking(server, 2);
});

test.each([
  ['the balance counts it by then', () => undefined],
  ['the balance cannot be read either', (server: Server) => server.readsFail()],
])('booked, but its answer is lost, %s: the next press repeats the id', async (_how, reads) => {
  const server = paymentServer(mockApi);
  await openAndEnter(client);
  await record();
  reads(server);
  await server.loses();
  expect(await screen.findByText(m.offline)).toBeTruthy();
  await waitFor(() => expect(client.isFetching()).toBe(0));
  expectEntryKept();
  await record();
  await expectOneBooking(server, 2);
});

test('closed during the save and opened again: it waits, then closes with the answer', async () => {
  const server = paymentServer(mockApi);
  const first = await openAndEnter(client);
  await record();
  await sent(1);
  await first.unmount();
  await openAndEnter(client);
  expect(button(m.record)).toBeNull();
  expect(button(t.common.saving)).toBeDisabled();
  await expectOneBooking(server, 1);
});

test('closed after a lost answer, opened again on the old sum: the booking is named', async () => {
  const server = paymentServer(mockApi);
  const first = await openAndEnter(client);
  await record();
  server.readsFail();
  await server.loses();
  await first.unmount();
  server.readsSay(0);
  await openAndEnter(client);
  expect(screen.getByText(paidOf(paid(0)))).toBeTruthy();
  await record();
  await sent(2);
  await server.answers();
  const [named = 'none'] = t.payments.bookedEarlier.split('{amount}');
  expect(await screen.findByText(new RegExp(named))).toBeTruthy();
  expect(mockBack).not.toHaveBeenCalled();
  expect(new Set(server.ids()).size).toBe(1);
  expect(server.bookings()).toEqual([40]);
});

test('two quick presses are one request', async () => {
  const server = paymentServer(mockApi);
  await openAndEnter(client);
  const { onClick, onPress = onClick } = screen.getByRole('button', { name: m.record }).props;
  await act(async () => {
    onPress({});
    onPress({});
  });
  await expectOneBooking(server, 1);
});

test('touched again just after the answer: one booking', async () => {
  const server = paymentServer(mockApi);
  await openAndEnter(client);
  const button = await touched(m.record);
  await server.answers();
  await button.again();
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(screen.queryByRole('button', { name: m.record, disabled: false })).toBeNull();
  await button.again();
  expect(server.ids()).toHaveLength(1);
});

test('a read begun before the booking answers after it: what is paid is not shown as owed', async () => {
  const server = paymentServer(mockApi);
  const first = await openAndEnter(client);
  await record();
  const oldRead = server.readsWait(0);
  await awayAndBack(client, balanceKey('s1'));
  await first.unmount();
  server.readsAgain();
  await server.answers();
  const opened = openAndEnter(client);
  await oldRead();
  await opened;
  await waitFor(() => expect(client.isFetching()).toBe(0));
  expect(screen.getByText(paidOf(paid(40)))).toBeTruthy();
});
