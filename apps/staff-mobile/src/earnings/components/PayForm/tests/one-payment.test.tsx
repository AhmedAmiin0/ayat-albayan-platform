import { earlierWords } from '@ab/client-core';
import { act, screen, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { egp } from '@/earnings/lib/format';
import {
  button,
  confirm,
  earningsServer,
  enter,
  expectEntryKept,
  openAndEnter,
  openForm,
  press,
} from '@/earnings/testing/pay-screen';
import { createTestQueryClient } from '@/test/query';

// A teacher is paid once, whatever happens to the answer or to the form.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 't1' }),
}));

const e = t.earnings;
const sent = (times: number) => waitFor(() => expect(mockApi.writes()).toHaveLength(times));

let client: QueryClient;
beforeEach(() => {
  mockApi.reset();
  client = createTestQueryClient();
});
const quiet = () => waitFor(() => expect(client.isFetching()).toBe(0));

test('refused: the entry stays and the next press repeats the id', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await confirm();
  await server.refuses(new ApiError(500));
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expectEntryKept(40);
  await confirm();
  await sent(2);
  await server.answers();
  expect(await screen.findByText(e.saved)).toBeTruthy();
  expect(new Set(server.ids()).size).toBe(1);
});

test.each([
  ['a part', 40],
  ['all that is owed', 110],
])('%s is booked, its answer is lost: the next press repeats the id', async (_what, amount) => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, amount);
  await confirm();
  await server.loses();
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  await quiet();
  expectEntryKept(amount);
  await confirm();
  await sent(2);
  await server.answers();
  expect(await screen.findByText(e.replayed)).toBeTruthy();
  expect(server.bookings()).toEqual([amount]);
});

test('another amount after a lost answer: it says what was booked, then pays anew', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await confirm();
  await server.loses();
  await enter(50);
  await confirm();
  await sent(2);
  await server.answers();
  const earlier = earlierWords(t.payments, { amount: egp(40), rest: egp(70), same: false });
  expect(await screen.findByText(earlier)).toBeTruthy();
  expect(screen.getByLabelText(t.payments.amount)).toHaveProp('value', '');
  await quiet();
  await confirm();
  expect(await screen.findByText(t.common.required)).toBeTruthy();
  expect(server.bookings()).toEqual([40]);
  await enter(50);
  await confirm();
  await sent(3);
  await server.answers();
  expect(await screen.findByText(e.saved)).toBeTruthy();
  expect(server.bookings()).toEqual([40, 50]);
});

test('closed during the save and opened again: it waits, then closes with the answer', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await confirm();
  await sent(1);
  await press(t.common.back);
  await openForm();
  await enter(40);
  expect(button(e.confirm)).toBeNull();
  expect(button(e.saving)).toBeDisabled();
  await server.answers();
  expect(await screen.findByText(e.saved)).toBeTruthy();
  expect(server.bookings()).toEqual([40]);
});

test('closed after a lost answer, opened again on the old sum: the booking is named', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await confirm();
  server.readsSay(0);
  await server.loses();
  await press(t.common.back);
  await openForm();
  await enter(40);
  await quiet();
  await confirm();
  await sent(2);
  expect(server.bookings()).toEqual([40]);
  server.readsAgain();
  await server.answers();
  const earlier = earlierWords(t.payments, { amount: egp(40), rest: egp(70), same: true });
  expect(await screen.findByText(earlier)).toBeTruthy();
  expect(screen.queryByText(e.replayed)).toBeNull();
  expect(new Set(server.ids()).size).toBe(1);
});

test('two quick presses are one request', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await quiet();
  const { onClick, onPress = onClick } = screen.getByRole('button', { name: e.confirm }).props;
  await act(async () => {
    onPress({});
    onPress({});
  });
  await sent(1);
  await server.answers();
  expect(await screen.findByText(e.saved)).toBeTruthy();
  expect(server.ids()).toHaveLength(1);
});
