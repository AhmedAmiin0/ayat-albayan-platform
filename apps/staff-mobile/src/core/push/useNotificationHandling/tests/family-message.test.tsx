import { joinTracker, onShowNewest } from '@ab/client-core';
import { act, renderHook } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import type { PushTree } from '@/core/push/notification-route';
import { useNotificationHandling } from '@/core/push/useNotificationHandling/useNotificationHandling';
import { createTestQueryClient, queryWrapper } from '@/test/query';

// docs/31 §2 item 7: a family's message that arrives with the staff app open.

jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: async () => ({}),
}));
const mockNav = {
  isReady: () => true,
  getRootState: () => undefined,
  addListener: () => () => undefined,
};
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn() },
  useNavigationContainerRef: () => mockNav,
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));

const CHILD = '5a000000-0000-4000-8000-000000000009';
const content = {
  title: 'رسالة في محادثة سارة',
  data: { kind: 'channel_message', studentId: CHILD },
};
const message = { request: { content } } as unknown as Notifications.Notification;
const mocked = jest.mocked(Notifications);

async function openApp(tree: PushTree) {
  const client = createTestQueryClient();
  await renderHook(() => useNotificationHandling(tree), { wrapper: queryWrapper(client) });
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  return () => invalidate.mock.calls.map(([filters]) => filters?.queryKey);
}

beforeEach(() => jest.clearAllMocks());

test.each([
  {
    tree: 'teacher',
    chats: [
      ['channel', 'teacher', CHILD],
      ['channel', 'teacher', 'list'],
    ],
  },
  { tree: 'sales', chats: [['channel', 'sales', CHILD]] },
  { tree: 'admin', chats: [] },
  { tree: 'assistant', chats: [] },
] as const)('$tree: it refreshes the bell and the chats of this tree', async ({ tree, chats }) => {
  const refreshed = await openApp(tree);
  const received = mocked.addNotificationReceivedListener.mock.lastCall?.[0];
  await act(async () => received?.(message));
  expect(refreshed()).toEqual([['notifications'], ...chats]);
});

test('the teacher is shown it, except over that very chat', async () => {
  await openApp('teacher');
  const handler = mocked.setNotificationHandler.mock.lastCall?.[0];
  const isShown = async () => (await handler?.handleNotification(message))?.shouldShowBanner;
  const chat = joinTracker({ audience: 'teacher', studentId: CHILD });
  expect(await isShown()).toBe(true);
  chat(true);
  expect(await isShown()).toBe(false);
  chat(false);
  expect(await isShown()).toBe(true);
});

test.each([
  { tree: 'teacher', moved: 1 },
  { tree: 'admin', moved: 0 },
] as const)('tapped in the $tree tree: the open chat is asked for its newest', async (reader) => {
  const go = jest.fn();
  const closed = onShowNewest({ audience: 'teacher', studentId: CHILD }, go);
  await openApp(reader.tree);
  const onTap = mocked.addNotificationResponseReceivedListener.mock.lastCall?.[0];
  const response = { notification: message } as unknown as Notifications.NotificationResponse;
  await act(async () => onTap?.(response));
  expect(go).toHaveBeenCalledTimes(reader.moved);
  closed();
});
