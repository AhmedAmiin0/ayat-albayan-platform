import { screen, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import {
  button,
  confirm,
  earningsServer,
  enter,
  openAndEnter,
  openForLesson,
  press,
} from '@/earnings/testing/pay-screen';
import { createTestQueryClient } from '@/test/query';

// A ticked lesson carries what it owed when it was ticked: that is old once money has moved.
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
const payTicked = e.payChosen.replace('{count}', '1');
const lesson = () => screen.getByRole('checkbox', { name: /2 سبتمبر/ });

let client: QueryClient;
beforeEach(() => {
  mockApi.reset();
  client = createTestQueryClient();
});
const quiet = () => waitFor(() => expect(client.isFetching()).toBe(0));

test('its answer was lost and the balance counts it: the lesson has to be ticked anew', async () => {
  const server = earningsServer(mockApi);
  await openForLesson(client);
  await enter(30);
  await confirm();
  await server.loses();
  await quiet();
  await press(t.common.back);
  expect(button(payTicked)).toBeNull();
  expect(lesson()).not.toBeChecked();
  expect(button(e.pay)).toBeTruthy();
});

test('back from the form with nothing paid: the lesson is still ticked', async () => {
  earningsServer(mockApi);
  await openForLesson(client);
  await quiet();
  await press(t.common.back);
  await quiet();
  expect(button(payTicked)).toBeTruthy();
  expect(lesson()).toBeChecked();
});

test('the lessons are read again with the balance, although the form covers them', async () => {
  const server = earningsServer(mockApi);
  await openAndEnter(client, 40);
  await quiet();
  const reads = () => mockApi.requests().filter(({ path }) => path.includes('/sessions')).length;
  const before = reads();
  await confirm();
  await server.loses();
  await quiet();
  expect(reads()).toBe(before + 1);
});
