import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import { queryClient } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { roomsInAppNow } from './rooms-in-app';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/room', () => ({
  nativeRoomQuery: { queryKey: ['native-room'], queryFn: async () => ({}) },
}));

const settings = (on: boolean) => ({ family_meetings_in_app: on, custom: {} });

beforeEach(() => {
  mockApi.reset();
  queryClient.clear();
});
afterEach(() => jest.useRealTimers());

test('saved settings decide at once, with nothing asked', async () => {
  const read = jest.fn(async () => settings(false));
  mockApi.onRead(read);
  queryClient.setQueryData(PUBLIC_CONFIG_QUERY_KEY, settings(true));
  expect(await roomsInAppNow()).toBe(true);
  expect(read).not.toHaveBeenCalled();
});

test('a phone with none saved (just updated) asks, and waits for a late answer', async () => {
  mockApi.onRead(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return settings(true);
  });
  expect(await roomsInAppNow()).toBe(true);
});

test('a failed answer, or none in time: off', async () => {
  mockApi.onRead(async () => Promise.reject(new Error('down')));
  expect(await roomsInAppNow()).toBe(false);
  jest.useFakeTimers();
  mockApi.onRead(async () => new Promise(() => undefined));
  const answer = roomsInAppNow();
  await jest.advanceTimersByTimeAsync(4_000);
  expect(await answer).toBe(false);
});
