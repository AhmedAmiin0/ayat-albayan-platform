import { queryClient } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { student } from '@/portal/portal.fixtures';
import { followMeetingLink } from './follow-meeting-link';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { canGoBack: () => true, back: jest.fn(), navigate: jest.fn(), replace: jest.fn() },
}));
let mockRunning = false;
jest.mock('@ab/mobile-kit/room', () => ({
  ...jest.requireActual('@ab/mobile-kit/room'),
  backToRunningRoom: () => mockRunning,
}));
jest.mock('@/room', () => ({ ...jest.requireActual('@/room'), roomsInAppNow: async () => true }));

const S = '11111111-1111-4111-8111-111111111111';
const M = '33333333-3333-4333-8333-333333333333';
const TOKEN = 'Ab_-012345678901234567890123456789012345678';
const link = { token: TOKEN, ref: { meetingId: M, studentId: S } };
const known = { signedIn: true, here: () => true };
const home = { kind: 'guardian', students: [student({ id: S })], renew_url: null };
const openURL = jest.spyOn(Linking, 'openURL');

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  queryClient.clear();
  mockRunning = false;
  openURL.mockResolvedValue(true);
});
afterEach(() => jest.useRealTimers());

test('the link leaves before the room comes, so a room already on screen is not doubled', async () => {
  mockApi.onRead(async () => home);
  await followMeetingLink(link, known);
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.navigate).toHaveBeenCalledWith(`/meeting/${M}?student=${S}`);
});

test('no answer in time about whose child it is: the web page', async () => {
  jest.useFakeTimers();
  mockApi.onRead(async () => new Promise(() => undefined));
  const followed = followMeetingLink(link, known);
  await jest.advanceTimersByTimeAsync(4_000);
  await followed;
  expect(openURL.mock.calls).toEqual([[`https://app.ayatalbayan.com/m/${TOKEN}`]]);
});

test('a room that opened while it was decided wins', async () => {
  mockApi.onRead(async () => {
    mockRunning = true;
    return home;
  });
  await followMeetingLink(link, known);
  expect(router.navigate).not.toHaveBeenCalled();
  expect(openURL).not.toHaveBeenCalled();
});

test('a reader who left while the browser opened is not taken back twice', async () => {
  let here = true;
  openURL.mockImplementation(async () => {
    here = false;
    return true;
  });
  await followMeetingLink(link, { signedIn: false, here: () => here });
  expect(openURL).toHaveBeenCalledTimes(1);
  expect(router.back).not.toHaveBeenCalled();
});
