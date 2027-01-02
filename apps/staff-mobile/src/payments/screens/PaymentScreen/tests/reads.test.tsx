import { focusManager, type QueryClient } from '@tanstack/react-query';
import { cleanup, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { paidOf } from '@/core/lib/money/format';
import { balanceOf } from '@/payments/fixtures';
import { balanceKey } from '@/payments/hooks/queries';
import { awayAndBack } from '@/payments/testing/away-and-back';
import {
  button,
  expectEntryKept,
  openAndEnter,
  paid,
  paymentServer,
  press,
  record,
} from '@/payments/testing/payment-form';
import { createTestQueryClient } from '@/test/query';

// The app comes back from the background and reads the balance again while the form is open.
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
const sent = (times: number) => waitFor(() => expect(mockApi.writes()).toHaveLength(times));

async function expectOneBooking(server: ReturnType<typeof paymentServer>) {
  await server.answers();
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(server.bookings()).toEqual([40]);
}

let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  client = createTestQueryClient();
});
afterEach(() => focusManager.setFocused(undefined));

test.each([
  ['the server fails', new ApiError(500)],
  ['no network', new TypeError('Network request failed')],
])('no balance, %s: the entry stays and is sent after the next read', async (_how, why) => {
  const server = paymentServer(mockApi);
  await openAndEnter(client);
  server.readsFail(why);
  await awayAndBack(client, balanceKey('s1'));
  await waitFor(() => expect(button(t.mobile.retry)).toBeEnabled());
  expect(button(m.record)).toBeNull();
  expectEntryKept();

  server.readsAgain();
  await press(t.mobile.retry);
  await waitFor(() => expect(button(m.record)).toBeEnabled());
  expectEntryKept();
  await record();
  await expectOneBooking(server);
});

test('back while the payment is on its way: the reads run, the form waits for its answer', async () => {
  const server = paymentServer(mockApi);
  await openAndEnter(client);
  await record();
  await sent(1);
  await awayAndBack(client, balanceKey('s1'));
  await screen.findByText(paidOf(paid(40)));
  expect(button(m.record)).toBeNull();
  expect(button(t.common.saving)).toBeDisabled();
  await expectOneBooking(server);
  expect(server.ids()).toHaveLength(1);
});

test('back after the answer was lost: the balance counts it, the press repeats the id', async () => {
  const server = paymentServer(mockApi);
  await openAndEnter(client);
  await record();
  await sent(1);
  server.readsFail();
  await server.loses();
  server.readsAgain();
  await awayAndBack(client, balanceKey('s1'));
  await screen.findByText(paidOf(paid(40)));
  expectEntryKept();
  await record();
  await sent(2);
  await expectOneBooking(server);
});

test('the app was shut after the press: the balance it had saved takes no new payment', async () => {
  const server = paymentServer(mockApi);
  await openAndEnter(client);
  await record();
  await sent(1);
  await cleanup();
  const restarted = createTestQueryClient();
  restarted.setQueryData(balanceKey('s1'), balanceOf(paid(0)));
  const through = server.readsWait();
  await openAndEnter(restarted);
  expect(button(m.record)).toBeNull();
  await through();
  await screen.findByText(paidOf(paid(40)));
  expect(server.ids()).toHaveLength(1);
});
