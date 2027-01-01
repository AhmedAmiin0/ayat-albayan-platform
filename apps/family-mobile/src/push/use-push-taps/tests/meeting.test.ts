import { roomHeld } from '@ab/client-core';
import { renderHook } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { usePushTaps } from '@/push/use-push-taps/use-push-taps';

const mockOpen = jest.fn();
jest.mock('@/nav', () => ({ openAlert: (target: unknown) => mockOpen(target) }));
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => ({}),
}));
jest.mock('@/push/attend-answer', () => ({ answerAttend: jest.fn() }));
jest.mock('@ab/mobile-kit', () => ({
  ...jest.requireActual('@ab/mobile-kit'),
  useLessonCallForeground: jest.fn(),
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));

const S = '11111111-1111-4111-8111-111111111111';
const M = '22222222-2222-4222-8222-222222222222';
const MEETING = { kind: 'meeting_live', studentId: S, meetingId: M };
const SHOWN = { shouldShowBanner: true, shouldPlaySound: true };
const QUIET = { shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false };
const mocked = jest.mocked(Notifications);

/** How a push that arrives with the app open is shown. */
async function shownFor(data: object) {
  await renderHook(() => usePushTaps());
  const handler = mocked.setNotificationHandler.mock.lastCall?.[0];
  const arrived = { request: { content: { title: 'بدأ الاجتماع', data } } };
  return handler?.handleNotification(arrived as unknown as Notifications.Notification);
}

beforeEach(() => {
  jest.clearAllMocks();
  roomHeld.setState({ held: false });
});

test('a started meeting shows and sounds with the app open; a tap on it opens the meeting', async () => {
  expect(await shownFor(MEETING)).toMatchObject(SHOWN);
  const tap = { notification: { request: { content: { data: MEETING } } } };
  mocked.addNotificationResponseReceivedListener.mock.lastCall?.[0](tap as never);
  expect(mockOpen.mock.calls).toEqual([[{ screen: 'meeting', studentId: S, meetingId: M }]]);
});

test('in a room of ours it stays quiet; a lesson call still shows there', async () => {
  roomHeld.setState({ held: true });
  expect(await shownFor(MEETING)).toMatchObject(QUIET);
  const call = { kind: 'lesson_call', lessonId: M, studentId: S };
  expect(await shownFor(call)).toMatchObject(SHOWN);
});

test('another kind stays quiet with the app open', async () => {
  const started = { kind: 'lesson_live', studentId: S, lessonId: M };
  expect(await shownFor(started)).toMatchObject(QUIET);
});
