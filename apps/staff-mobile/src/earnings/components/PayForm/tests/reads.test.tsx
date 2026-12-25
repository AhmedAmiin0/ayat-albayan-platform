import { focusManager, type QueryClient } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react-native';
import { ApiError, pathKey, t } from '@ab/mobile-kit';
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
import { awayAndBack } from '@/payments/testing/away-and-back';
import { createTestQueryClient } from '@/test/query';

// The balance is read again while the form is open: when the app comes back, or after a save.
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
const balanceKey = pathKey('/teacher-earnings/t1');
const sent = (times: number) => waitFor(() => expect(mockApi.writes()).toHaveLength(times));
const owed = (amount: number) => screen.findByText(`${e.payAll}: ${egp(amount)}`);

let client: QueryClient;
beforeEach(() => {
  mockApi.reset();
  client = createTestQueryClient();
});
afterEach(() => focusManager.setFocused(undefined));

async function expectOneBooking(server: ReturnType<typeof earningsServer>, told: string) {
  await server.answers();
  expect(await screen.findByText(told)).toBeTruthy();
  expect(server.bookings()).toEqual([40]);
}

test.each([
  ['the server fails', new ApiError(500)],
  ['no network', new TypeError('Network request failed')],
])('no balance, %s: the entry stays and is sent after the next read', async (_how, why) => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  server.readsFail(why);
  await awayAndBack(client, balanceKey);
  await waitFor(() => expect(button(t.mobile.retry)).toBeEnabled());
  expect(button(e.confirm)).toBeNull();
  expectEntryKept(40);

  server.readsAgain();
  await press(t.mobile.retry);
  await waitFor(() => expect(button(e.confirm)).toBeEnabled());
  expectEntryKept(40);
  await confirm();
  await sent(1);
  await expectOneBooking(server, e.saved);
});

test('back while the payment is on its way: the reads run, the form waits for its answer', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await confirm();
  await sent(1);
  await awayAndBack(client, balanceKey);
  await owed(70);
  expect(button(e.confirm)).toBeNull();
  expect(button(e.saving)).toBeDisabled();
  await expectOneBooking(server, e.saved);
  expect(server.ids()).toHaveLength(1);
});

test('back after the answer was lost: the balance counts it, the press repeats the id', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await confirm();
  await sent(1);
  server.readsFail();
  await server.loses();
  server.readsAgain();
  await awayAndBack(client, balanceKey);
  await owed(70);
  expectEntryKept(40);
  await confirm();
  await sent(2);
  await expectOneBooking(server, e.replayed);
});

test('opened again while the balance is read: nothing to press before it says what is booked', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await confirm();
  await sent(1);
  const letRead = server.readsWait();
  await server.loses();
  await press(t.common.back);
  await openForm();
  await enter(40);
  expect(button(e.confirm)).toBeNull();
  expect(button(t.common.loading)).toBeDisabled();
  await letRead();
  await owed(70);
  expect(button(e.confirm)).toBeEnabled();
  expect(server.bookings()).toEqual([40]);
});
