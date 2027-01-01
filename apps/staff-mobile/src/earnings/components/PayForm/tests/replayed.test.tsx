import { screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { egp } from '@/earnings/lib/format';
import {
  confirm,
  earningsServer,
  enter,
  openAndEnter,
  openForm,
  press,
} from '@/earnings/testing/pay-screen';
import { createTestQueryClient } from '@/test/query';
import { touched } from '@/test/money/touch-again';
import { earlierLine } from '@/test/money/earlier-line';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 't1' }),
}));

beforeEach(() => mockApi.reset());

test('the first try never arrived, and a colleague has paid since: this press is recorded', async () => {
  const server = earningsServer(mockApi);
  const client = createTestQueryClient();
  await openAndEnter(client, 40);
  await confirm();
  server.readsSay(50);
  await server.refuses(new TypeError('Network request failed'));
  await press(t.common.back);
  await waitFor(() => expect(client.isFetching()).toBe(0));
  await openForm();
  await enter(40);
  await confirm();
  await waitFor(() => expect(server.ids()).toHaveLength(2));
  await server.answers();
  expect(await screen.findByText(t.earnings.saved)).toBeTruthy();
  expect(screen.queryByText(earlierLine(egp(40)))).toBeNull();
  expect(server.bookings()).toEqual([40]);
});

test('touched again just after the answer: one payment', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(createTestQueryClient(), 40);
  const button = await touched(t.earnings.confirm);
  await server.answers();
  await button.again();
  expect(await screen.findByText(t.earnings.saved)).toBeTruthy();
  expect(server.ids()).toHaveLength(1);
});

test('its day is corrected after a lost answer: what was booked is named, not called saved', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(createTestQueryClient(), 40);
  await confirm();
  await server.loses();
  await press(t.payments.mobile.dayBefore);
  await confirm();
  await server.answers();
  expect(await screen.findByText(earlierLine(egp(40)))).toBeTruthy();
  expect(screen.queryByText(t.earnings.saved)).toBeNull();
  expect(server.bookings()).toEqual([40]);
});

test('on its way: nothing of the entry can be changed, as the form closes with the answer', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(createTestQueryClient(), 40);
  await confirm();
  await press(t.payments.mobile.dayBefore);
  expect(screen.queryByRole('button', { name: t.payments.mobile.dayAfter })).toBeNull();
  await server.loses();
  await press(t.payments.mobile.dayBefore);
  expect(screen.getByRole('button', { name: t.payments.mobile.dayAfter })).toBeTruthy();
});
