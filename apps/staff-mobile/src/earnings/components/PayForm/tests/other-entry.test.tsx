import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { egp } from '@/earnings/lib/format';
import {
  button,
  confirm,
  earningsServer,
  enter,
  expectEntryKept,
  openAndEnter,
  openForLesson,
  openForm,
  press,
} from '@/earnings/testing/pay-screen';
import { createTestQueryClient } from '@/test/query';
import { earlierLine, sameLine } from '@/test/money/earlier-line';

// The form is opened again and an earlier payment turns up: it never passes for the new entry.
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

/** 30 for one lesson is on its way, its form was left. */
async function leftDuringTheSave() {
  const server = earningsServer(mockApi);
  await openForLesson(client);
  await enter(30);
  await confirm();
  await press(t.common.back);
  return server;
}

test('the form was opened for another lesson: the earlier payment is not called this one', async () => {
  const server = await leftDuringTheSave();
  await tick(/2 سبتمبر/);
  await tick(/3 سبتمبر/);
  await press(payTicked);
  await server.answers();
  expect(await screen.findByText(booked(30))).toBeTruthy();
  expect(screen.queryByText(e.saved)).toBeNull();
  expect(button(t.common.back)).toBeTruthy();
});

test('another amount was entered while it waited: it stays and says what was booked', async () => {
  const server = await leftDuringTheSave();
  await press(payTicked);
  await enter(20);
  await server.answers();
  expect(await screen.findByText(booked(30))).toBeTruthy();
  expect(screen.getByLabelText(t.payments.amount)).toHaveProp('value', '');
});

test('nothing was entered meanwhile: the form closes with the answer', async () => {
  const server = await leftDuringTheSave();
  await press(payTicked);
  expectEntryKept(30);
  await server.answers();
  expect(await screen.findByText(e.saved)).toBeTruthy();
});

test('its answer is lost under the form opened again: the entry stands and goes out again', async () => {
  const server = await leftDuringTheSave();
  await press(payTicked);
  await server.loses();
  await quiet();
  expectEntryKept(30);
  await confirm();
  await server.answers();
  expect(await screen.findByText(e.replayed)).toBeTruthy();
  expect(server.bookings()).toEqual([30]);
});

test('lost for one lesson, the same sum pressed for another one: that is not called saved', async () => {
  const server = earningsServer(mockApi);
  await openForLesson(client);
  await enter(30);
  await confirm();
  server.readsSay(0);
  await server.loses();
  await quiet();
  await press(t.common.back);
  await tick(/2 سبتمبر/);
  await tick(/3 سبتمبر/);
  await press(payTicked);
  await enter(30);
  await quiet();
  await confirm();
  await server.answers();
  expect(await screen.findByText(booked(30))).toBeTruthy();
  expect(screen.queryByText(e.replayed)).toBeNull();
  expect(server.bookings()).toEqual([30]);
});

test('the read that counts the lost payment lands under the open form: not booked again', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await confirm();
  server.readsFail();
  await server.loses();
  await quiet();
  await press(t.common.back);
  await openForm();
  await enter(40);
  server.readsAgain();
  await press(t.mobile.retry);
  await quiet();
  await confirm();
  await server.answers();
  expect(await screen.findByText(sameLine(egp(40)))).toBeTruthy();
  expect(server.bookings()).toEqual([40]);
});

test('the lesson was ticked on a sum that counts it: the found payment is not taken off again', async () => {
  const server = await leftDuringTheSave();
  await act(() => client.refetchQueries());
  await quiet();
  await fireEvent.press(await screen.findByRole('checkbox', { name: /2 سبتمبر/ }));
  await press(payTicked);
  await enter(20);
  await server.answers();
  expect(await screen.findByText(booked(30))).toBeTruthy();
  const owes = e.chosenSummary.replace('{count}', '1').replace('{amount}', egp(60));
  expect(screen.getByText(owes)).toBeTruthy();
});
