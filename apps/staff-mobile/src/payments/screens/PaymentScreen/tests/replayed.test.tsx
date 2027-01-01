import { screen, waitFor } from '@testing-library/react-native';
import { money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { openAndEnter, paymentServer, press, record } from '@/payments/testing/payment-form';
import { createTestQueryClient } from '@/test/query';
import { earlierLine } from '@/test/money/earlier-line';

// The first try got no answer and its form was closed; by the next one the paid sum has moved.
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

const noLine = new TypeError('Network request failed');
const said = earlierLine(money(40, 'SAR'));

/** 40 goes out and never arrives, or is booked without an answer; then it is pressed again. */
async function pressedAgain(first: 'neverArrived' | 'booked') {
  mockApi.reset();
  jest.clearAllMocks();
  const server = paymentServer(mockApi);
  const client = createTestQueryClient();
  const form = await openAndEnter(client);
  await record();
  await (first === 'booked' ? server.loses() : server.refuses(noLine));
  await form.unmount();
  server.readsSay(70);
  await openAndEnter(client);
  await waitFor(() => expect(client.isFetching()).toBe(0));
  await record();
  await waitFor(() => expect(server.ids()).toHaveLength(2));
  await server.answers();
  return server;
}

test('it never arrived and a colleague paid meanwhile: this press is recorded, and says so', async () => {
  const server = await pressedAgain('neverArrived');
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(screen.queryByText(said)).toBeNull();
  expect(server.bookings()).toEqual([40]);
});

test('it was booked: the press is answered with that one, and says so', async () => {
  const server = await pressedAgain('booked');
  expect(await screen.findByText(said)).toBeTruthy();
  expect(mockBack).not.toHaveBeenCalled();
  expect(server.bookings()).toEqual([40]);
});

test('its day is corrected after a lost answer: what was booked is named, not called saved', async () => {
  mockApi.reset();
  jest.clearAllMocks();
  const server = paymentServer(mockApi);
  await openAndEnter(createTestQueryClient());
  await record();
  await server.loses();
  await press(t.payments.mobile.dayBefore);
  await record();
  await server.answers();
  expect(await screen.findByText(said)).toBeTruthy();
  expect(mockBack).not.toHaveBeenCalled();
  expect(server.bookings()).toEqual([40]);
});

test('on its way: nothing of the entry can be changed, as the screen closes with the answer', async () => {
  mockApi.reset();
  const server = paymentServer(mockApi);
  await openAndEnter(createTestQueryClient());
  await record();
  await press(t.payments.mobile.dayBefore);
  expect(screen.queryByRole('button', { name: t.payments.mobile.dayAfter })).toBeNull();
  await server.loses();
  await press(t.payments.mobile.dayBefore);
  expect(screen.getByRole('button', { name: t.payments.mobile.dayAfter })).toBeTruthy();
});
