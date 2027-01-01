import { act, screen, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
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
import { earlierLine } from '@/test/money/earlier-line';

// The teacher is owed 110, and the form offers that. 40 is sent, and another amount is typed before
// the answer comes: the form names the 40, also when the new amount is the one it began with.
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
const booked = (amount: number) => earlierLine(egp(amount));
let client: QueryClient;
beforeEach(() => {
  mockApi.reset();
  client = createTestQueryClient();
});
const quiet = async () => {
  await waitFor(() => expect(client.isFetching()).toBe(0));
  await act(async () => new Promise((drawn) => setTimeout(drawn, 0)));
};

test.each([
  ['another amount', 100],
  ['the amount the form began with', 110],
])('40 is on its way: %s can not be typed over it, and 40 is saved', async (_what, next) => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await confirm();
  const amount = screen.getByLabelText(t.payments.amount);
  expect(amount).toHaveProp('editable', false);
  await enter(next);
  expect(amount).toHaveProp('value', '40');
  await server.answers();
  expect(await screen.findByText(e.saved)).toBeTruthy();
  expect(server.bookings()).toEqual([40]);
});

test.each([
  ['another amount', 100],
  ['the amount the form began with', 110],
])('the form is opened again meanwhile and %s is typed: 40 is named', async (_what, next) => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await confirm();
  await press(t.common.back);
  await openForm();
  expect(screen.getByLabelText(t.payments.amount)).toHaveProp('value', '40');
  await enter(next);
  await server.answers();
  await quiet();
  expect(server.bookings()).toEqual([40]);
  expect(screen.queryByText(e.saved)).toBeNull();
  expect(screen.getByText(booked(40))).toBeTruthy();
});
