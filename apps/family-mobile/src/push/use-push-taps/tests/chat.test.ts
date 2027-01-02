import { joinTracker, roomHeld } from '@ab/client-core';
import { renderHook } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { usePushTaps } from '@/push/use-push-taps/use-push-taps';

const mockOpen = jest.fn();
const mockClient = { invalidateQueries: jest.fn() };
jest.mock('@/nav', () => ({ openAlert: (target: unknown) => mockOpen(target) }));
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => mockClient,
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

const CHILD = '11111111-1111-4111-8111-111111111111';
const SIBLING = '22222222-2222-4222-8222-222222222222';
const SHOWN = { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true };
const QUIET = { shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false };
const mocked = jest.mocked(Notifications);

const arrived = (studentId: string, kind = 'channel_message') => {
  const content = { title: 'رسالة في محادثة سارة', data: { kind, studentId } };
  return { request: { content } } as unknown as Notifications.Notification;
};

/** How a message in that child's chat is shown with the app open. */
async function shownFor(studentId: string) {
  await renderHook(() => usePushTaps());
  const handler = mocked.setNotificationHandler.mock.lastCall?.[0];
  return handler?.handleNotification(arrived(studentId));
}

beforeEach(() => {
  jest.clearAllMocks();
  roomHeld.setState({ held: false });
});

test('a teacher’s message shows and sounds with the app open on another page', async () => {
  expect(await shownFor(CHILD)).toMatchObject(SHOWN);
});

test('over a lesson room it shows too: the teacher may be writing to the student there', async () => {
  roomHeld.setState({ held: true });
  expect(await shownFor(CHILD)).toMatchObject(SHOWN);
});

test('it stays quiet over that very chat; a sibling’s message still shows there', async () => {
  const chat = joinTracker({ audience: 'portal', studentId: CHILD });
  chat(true);
  expect(await shownFor(CHILD)).toMatchObject(QUIET);
  expect(await shownFor(SIBLING)).toMatchObject(SHOWN);
  chat(false);
  expect(await shownFor(CHILD)).toMatchObject(SHOWN);
});

test('as it arrives the chat, its unread count and the bell are read again', async () => {
  await renderHook(() => usePushTaps());
  const received = mocked.addNotificationReceivedListener.mock.lastCall?.[0];
  received?.(arrived(CHILD));
  const refreshed = mockClient.invalidateQueries.mock.calls.map(([f]) => f.queryKey);
  expect(refreshed).toEqual([
    ['channel', 'portal', CHILD],
    ['portal', 'students', CHILD, 'channel', 'unread'],
    ['notifications', 'list'],
  ]);
  mockClient.invalidateQueries.mockClear();
  received?.(arrived(CHILD, 'lesson_live'));
  expect(mockClient.invalidateQueries).not.toHaveBeenCalled();
});
