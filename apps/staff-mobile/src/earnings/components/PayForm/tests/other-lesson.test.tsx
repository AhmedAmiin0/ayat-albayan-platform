import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { egp } from '@/earnings/lib/format';
import {
  confirm,
  earningsServer,
  enter,
  openForLesson,
  press,
} from '@/earnings/testing/pay-screen';
import { createTestQueryClient } from '@/test/query';
import { earlierLine } from '@/test/money/earlier-line';

// An earlier payment for one lesson turns up in the form of another one: it owes as much as before.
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
const payTicked = e.payChosen.replace('{count}', '1');
const tick = (name: RegExp) => fireEvent.press(screen.getByRole('checkbox', { name }));

let client: QueryClient;
beforeEach(() => {
  mockApi.reset();
  client = createTestQueryClient();
});
/** Nothing is read any more, and what was read is on the screen: it takes ticks off. */
const quiet = async () => {
  await waitFor(() => expect(client.isFetching()).toBe(0));
  await act(async () => new Promise((drawn) => setTimeout(drawn, 0)));
};

const owes = (amount: number) =>
  e.chosenSummary.replace('{count}', '1').replace('{amount}', egp(amount));

/** 30 is pressed for the lesson of the 2nd, of which 60 is owed; the form of the 3rd, 50, opens. */
async function thenTheOtherLesson(comes: 'later' | 'never') {
  const server = earningsServer(mockApi);
  await openForLesson(client);
  await enter(30);
  await confirm();
  if (comes === 'never') {
    server.readsSay(0);
    await server.loses();
    await quiet();
  }
  await press(t.common.back);
  await tick(/2 سبتمبر/);
  await tick(/3 سبتمبر/);
  await press(payTicked);
  return server;
}

test('found on its way: the other lesson still owes all, and can be paid', async () => {
  const server = await thenTheOtherLesson('later');
  await server.answers();
  expect(await screen.findByText(booked(30))).toBeTruthy();
  expect(screen.getByText(owes(50))).toBeTruthy();
  await quiet();
  await enter(50);
  await confirm();
  await server.answers();
  expect(await screen.findByText(e.saved)).toBeTruthy();
  expect(server.bookings()).toEqual([30, 50]);
});

test('its answer lost, and pressed for the other lesson: that one still owes all', async () => {
  const server = await thenTheOtherLesson('never');
  await enter(50);
  await quiet();
  await confirm();
  await server.answers();
  expect(await screen.findByText(booked(30))).toBeTruthy();
  expect(screen.getByText(owes(50))).toBeTruthy();
  const [lost, again] = mockApi.writes().map(({ body }) => body);
  expect(lost).not.toHaveProperty('inDoubt');
  expect(again).toHaveProperty('inDoubt', true);
});
