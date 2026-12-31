import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import { renderHook } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { familyCallLink } from '@/push/call-link';
import { usePushTaps } from '@/push/use-push-taps/use-push-taps';

const mockOpen = jest.fn();
const mockAnswer = jest.fn();
const mockForeground = jest.fn();
const mockClient = { invalidateQueries: jest.fn() };
jest.mock('@/nav', () => ({ openAlert: (target: unknown) => mockOpen(target) }));
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => mockClient,
}));
jest.mock('@/push/attend-answer', () => ({
  answerAttend: (...args: unknown[]) => mockAnswer(...args),
}));
jest.mock('@ab/mobile-kit', () => ({
  ...jest.requireActual('@ab/mobile-kit'),
  useLessonCallForeground: (link: unknown) => mockForeground(link),
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));

const S = '11111111-1111-4111-8111-111111111111';
const L = '22222222-2222-4222-8222-222222222222';
const tap = (data: unknown) => ({ notification: { request: { content: { data } } } });
const mocked = jest.mocked(Notifications);

beforeEach(() => jest.clearAllMocks());

test('the «بدأت الحلقة» tap that started the app opens that lesson, once', async () => {
  mocked.getLastNotificationResponse.mockReturnValueOnce(
    tap({ kind: 'lesson_live', studentId: S, lessonId: L }) as never,
  );
  await renderHook(() => usePushTaps());
  expect(mockOpen).toHaveBeenCalledWith({ screen: 'live', studentId: S, lessonId: L });
  expect(mocked.clearLastNotificationResponse).toHaveBeenCalled();
});

test('a started meeting’s tap that started the app opens it once; warm, each tap once', async () => {
  const meeting = { kind: 'meeting_live', studentId: S, meetingId: L };
  const target = { screen: 'meeting', studentId: S, meetingId: L };
  mocked.getLastNotificationResponse.mockReturnValueOnce(tap(meeting) as never);
  await renderHook(() => usePushTaps());
  expect(mockOpen.mock.calls).toEqual([[target]]);
  mocked.addNotificationResponseReceivedListener.mock.calls[0]?.[0](tap(meeting) as never);
  expect(mockOpen.mock.calls).toEqual([[target], [target]]);
});

test('a tap while running opens its target; an unknown push opens nothing', async () => {
  await renderHook(() => usePushTaps());
  const listener = mocked.addNotificationResponseReceivedListener.mock.calls[0]?.[0];
  listener?.(tap({ kind: 'lesson_starting', studentId: S }) as never);
  expect(mockOpen).toHaveBeenLastCalledWith({ screen: 'child', studentId: S });
  listener?.(tap({ kind: 'nope' }) as never);
  expect(mockOpen).toHaveBeenCalledTimes(1);
});

test('every tap is offered to the «سأحضر» answer first (docs/76 §5), the child’s page still opens', async () => {
  await renderHook(() => usePushTaps());
  const listener = mocked.addNotificationResponseReceivedListener.mock.calls[0]?.[0];
  const ring = { ...tap({ kind: 'lesson_attend_ring', studentId: S, lessonId: L }), actionIdentifier: 'attend_yes' };
  listener?.(ring as never);
  expect(mockAnswer).toHaveBeenLastCalledWith(ring, mockClient);
  expect(mockOpen).toHaveBeenLastCalledWith({ screen: 'child', studentId: S });
});

test('with the app open an ask or a ring still shows and sounds; other kinds stay quiet', async () => {
  const hook = await renderHook(() => usePushTaps());
  const handler = mocked.setNotificationHandler.mock.calls[0]?.[0];
  const arrived = (kind: string) => {
    const n = { request: { content: { data: { kind, lessonId: L } } } };
    return n as unknown as Notifications.Notification;
  };
  const ring = await handler?.handleNotification(arrived('lesson_attend_ring'));
  expect(ring).toMatchObject({ shouldShowBanner: true, shouldPlaySound: true });
  const other = await handler?.handleNotification(arrived('lesson_starting'));
  const quiet = { shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false };
  expect(other).toMatchObject(quiet);
  await hook.unmount();
  expect(mocked.setNotificationHandler).toHaveBeenLastCalledWith(null);
});

test('the fallback lesson call shows; the data-only call and its cancel never draw a banner', async () => {
  await renderHook(() => usePushTaps());
  const handler = mocked.setNotificationHandler.mock.calls[0]?.[0];
  const arrived = (title: string | null, data: unknown) =>
    ({ request: { content: { title, data } } }) as unknown as Notifications.Notification;
  const call = { kind: 'lesson_call', lessonId: L, studentId: S };
  const shown = await handler?.handleNotification(arrived('أ. مريم يرنّ عليك', call));
  expect(shown).toMatchObject({ shouldShowBanner: true, shouldPlaySound: true });
  const quiet = { shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false };
  expect(await handler?.handleNotification(arrived(null, call))).toMatchObject(quiet);
  const cancel = { kind: 'lesson_call_cancel', ringId: L };
  expect(await handler?.handleNotification(arrived(null, cancel))).toMatchObject(quiet);
});

test('a call push in the foreground rings through the call screen with the family room link', async () => {
  await renderHook(() => usePushTaps());
  expect(mockForeground).toHaveBeenCalledWith(familyCallLink);
});

test('an update push, tapped or received, refreshes the public settings only', async () => {
  await renderHook(() => usePushTaps());
  const update = tap({ kind: 'family_app_update' });
  mocked.addNotificationResponseReceivedListener.mock.calls[0]?.[0](update as never);
  mocked.addNotificationReceivedListener.mock.calls[0]?.[0](update.notification as never);
  const refresh = [{ queryKey: PUBLIC_CONFIG_QUERY_KEY }];
  expect(mockClient.invalidateQueries.mock.calls).toEqual([refresh, refresh]);
  expect(mockOpen).not.toHaveBeenCalled();
});
