import { screen, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { egp } from '@/earnings/lib/format';
import {
  confirm,
  earningsServer,
  enter,
  openAndEnter,
  openForLesson,
} from '@/earnings/testing/pay-screen';
import { createTestQueryClient } from '@/test/query';
import { earlierLine } from '@/test/money/earlier-line';

// What the form offers once an earlier try turns out to have booked something else.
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
const owes = (amount: number) =>
  e.chosenSummary.replace('{count}', '1').replace('{amount}', egp(amount));
const booked = (amount: number) => earlierLine(egp(amount));

let client: QueryClient;
beforeEach(() => {
  mockApi.reset();
  client = createTestQueryClient();
});
const quiet = () => waitFor(() => expect(client.isFetching()).toBe(0));

test('a ticked lesson owes what the earlier payment left of it, also after a second one', async () => {
  const server = earningsServer(mockApi);
  await openForLesson(client);
  expect(screen.getByText(owes(60))).toBeTruthy();
  await enter(20);
  await confirm();
  await server.loses();
  await enter(60);
  await confirm();
  await sent(2);
  await server.answers();
  expect(await screen.findByText(booked(20))).toBeTruthy();
  expect(screen.getByText(owes(40))).toBeTruthy();
  await quiet();
  await enter(60);
  await confirm();
  expect(await screen.findByText(e.overpayment.replace('{amount}', egp(40)))).toBeTruthy();
  await enter(10);
  await confirm();
  await server.loses();
  await enter(40);
  await confirm();
  await sent(4);
  await server.answers();
  expect(await screen.findByText(owes(30))).toBeTruthy();
  expect(server.bookings()).toEqual([20, 10]);
});

test('a payment voided since is not called recorded, and nothing is taken off for it', async () => {
  const server = earningsServer(mockApi, '2026-09-05T10:00:00Z');
  await openForLesson(client);
  await enter(60);
  await confirm();
  server.readsSay(0);
  await server.loses();
  await quiet();
  await confirm();
  await sent(2);
  await server.answers();
  expect(await screen.findByText(booked(60))).toBeTruthy();
  expect(screen.queryByText(e.replayed)).toBeNull();
  expect(screen.getByText(owes(60))).toBeTruthy();
});

test('with nothing ticked the balance read again counts it: nothing is taken off twice', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await confirm();
  await server.loses();
  await enter(50);
  await confirm();
  await sent(2);
  await server.answers();
  expect(await screen.findByText(booked(40))).toBeTruthy();
  await quiet();
  expect(screen.getByText(`${e.payAll}: ${egp(70)}`)).toBeTruthy();
});
