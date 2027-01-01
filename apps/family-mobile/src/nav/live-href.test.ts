import { queryClient } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { LIVE_READ_MS, liveHref } from './live-href';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
let mockInApp = true;
jest.mock('@/room', () => ({
  ...jest.requireActual('@/room/room-way'),
  roomsInAppNow: async () => mockInApp,
}));

const S = '11111111-1111-4111-8111-111111111111';
const L = '22222222-2222-4222-8222-222222222222';
const LIVE = { screen: 'live', studentId: S, lessonId: L } as const;
const ROOM = `/room/${L}?student=${S}&direct=1`;
const CHILD = `/child/${S}`;
const KEY = ['portal', 'students', S, 'lessons'];
const lessons = (way_in: string, id = L) => ({ lessons: [{ id, way_in }] });

beforeEach(() => {
  mockApi.reset();
  mockInApp = true;
  queryClient.clear();
});
afterEach(() => jest.useRealTimers());

test('a classroom lesson opens our room; a Meet lesson or one with no way in the child’s page', async () => {
  mockApi.onRead(async () => lessons('classroom'));
  expect(await liveHref(LIVE)).toBe(ROOM);
  queryClient.clear();
  mockApi.onRead(async () => lessons('external'));
  expect(await liveHref(LIVE)).toBe(CHILD);
  queryClient.clear();
  mockApi.onRead(async () => lessons('none'));
  expect(await liveHref(LIVE)).toBe(CHILD);
});

test('a lesson that is not in the list opens the child’s page', async () => {
  mockApi.onRead(async () => lessons('classroom', 'another'));
  expect(await liveHref(LIVE)).toBe(CHILD);
});

test('rooms not in the app: the child’s page with nothing read', async () => {
  mockInApp = false;
  const read = jest.fn(async () => lessons('classroom'));
  mockApi.onRead(read);
  expect(await liveHref(LIVE)).toBe(CHILD);
  expect(read).not.toHaveBeenCalled();
});

test('a cached answer decides at once, with no read', async () => {
  const read = jest.fn(async () => lessons('external'));
  mockApi.onRead(read);
  queryClient.setQueryData(KEY, lessons('classroom'));
  expect(await liveHref(LIVE)).toBe(ROOM);
  expect(read).not.toHaveBeenCalled();
});

test('a failed read opens the child’s page after one try', async () => {
  const read = jest.fn(async () => Promise.reject(new Error('boom')));
  mockApi.onRead(read);
  expect(await liveHref(LIVE)).toBe(CHILD);
  expect(read).toHaveBeenCalledTimes(1);
});

test('a read that does not answer in time opens the child’s page', async () => {
  jest.useFakeTimers();
  mockApi.onRead(async () => new Promise(() => undefined));
  const href = liveHref(LIVE);
  await jest.advanceTimersByTimeAsync(LIVE_READ_MS);
  expect(await href).toBe(CHILD);
});
