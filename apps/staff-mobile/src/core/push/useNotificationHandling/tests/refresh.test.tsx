import { act, renderHook } from '@testing-library/react-native';

import { createTestQueryClient, queryWrapper } from '@/test/query';
import type { PushTree } from '@/core/push/notification-route';
import { useNotificationHandling } from '@/core/push/useNotificationHandling/useNotificationHandling';
import { mockCall } from '@ab/testing/mock-call';

// docs/48: a received push refreshes the teacher's screens; every other tree is unchanged.
const mockApi = mockCall();
mockApi.onRead(async () => ({}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockNav = {
  isReady: () => true,
  getRootState: () => undefined,
  addListener: () => () => undefined,
};
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useNavigationContainerRef: () => mockNav,
}));

type Listener = (event: unknown) => void;
const mockListeners: { received?: Listener; response?: Listener } = {};
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  addNotificationReceivedListener: jest.fn((fn: Listener) => {
    mockListeners.received = fn;
    return { remove: jest.fn() };
  }),
  addNotificationResponseReceivedListener: jest.fn((fn: Listener) => {
    mockListeners.response = fn;
    return { remove: jest.fn() };
  }),
}));

const PHONE = '+966552147730';
const notification = (data: Record<string, unknown>) => ({ request: { content: { data } } });

async function mount() {
  const client = createTestQueryClient();
  await renderHook(() => useNotificationHandling(), { wrapper: queryWrapper(client) });
  return { client };
}

async function receive(tree: PushTree, kind: string) {
  const client = createTestQueryClient();
  await renderHook(() => useNotificationHandling(tree), { wrapper: queryWrapper(client) });
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  await act(async () => mockListeners.received?.(notification({ kind, lessonId: 'l1' })));
  return invalidate.mock.calls.map(([f]) => f?.queryKey);
}

test('teacher: a cancelled lesson refreshes the bell, her lessons and /teachers/me', async () => {
  expect(await receive('teacher', 'lesson_cancelled')).toEqual([
    ['notifications'],
    ['lessons'],
    ['teachers', 'me'],
  ]);
});

test('teacher: an admin-only kind refreshes only the bell', async () => {
  expect(await receive('teacher', 'lesson_needs_confirmation')).toEqual([['notifications']]);
});

const OTHER_TREES = ['admin', 'sales', 'assistant'] as const;

test.each(OTHER_TREES)('%s: lesson pushes refresh only the bell', async (tree) => {
  expect(await receive(tree, 'lesson_cancelled')).toEqual([['notifications']]);
  expect(await receive(tree, 'lesson_needs_confirmation')).toEqual([['notifications']]);
});

test('a message push refreshes that thread and the inbox, in the foreground', async () => {
  const { client } = await mount();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  await act(async () =>
    mockListeners.received?.(notification({ kind: 'new_message', phone: PHONE })),
  );
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['threads', PHONE] });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['leads'] });
  invalidate.mockClear();
  await act(async () =>
    mockListeners.received?.(notification({ kind: 'payment_due', studentId: 's1' })),
  );
  expect(invalidate.mock.calls).toEqual([[{ queryKey: ['notifications'] }]]); // only the bell
});

test('a message push also refreshes the chats list and the tab badge count (their own keys)', async () => {
  const { client } = await mount();
  const spy = jest.spyOn(client, 'invalidateQueries');
  await act(async () =>
    mockListeners.received?.(notification({ kind: 'new_message', phone: PHONE })),
  );
  expect(spy).toHaveBeenCalledWith({ queryKey: ['threads', 'nav-count'] });
  // No list on screen: it is marked stale and re-reads when it shows (docs/43 AU2).
  expect(spy).toHaveBeenCalledWith({ queryKey: ['threads', 'list'], refetchType: 'none' });
});

test('a message push without a phone refreshes the lists, never every open thread', async () => {
  const { client } = await mount();
  const spy = jest.spyOn(client, 'invalidateQueries');
  await act(async () => mockListeners.received?.(notification({ kind: 'new_lead' })));
  expect(spy).toHaveBeenCalledWith({ queryKey: ['threads', 'list'], refetchType: 'none' });
  expect(spy).not.toHaveBeenCalledWith({ queryKey: ['threads'] });
});

test('teacher: a chat push refreshes that chat by its thread_ref (docs/71 §2)', async () => {
  const client = createTestQueryClient();
  await renderHook(() => useNotificationHandling('teacher'), { wrapper: queryWrapper(client) });
  const spy = jest.spyOn(client, 'invalidateQueries');
  const ref = `t_${'k'.repeat(43)}`;
  await act(async () =>
    mockListeners.received?.(notification({ kind: 'new_message', thread_ref: ref })),
  );
  expect(spy).toHaveBeenCalledWith({ queryKey: ['threads', ref] });
});

const PUBLIC = ['settings', 'public'];

const TREES = [...OTHER_TREES, 'teacher'] as const;

test.each(TREES)('%s: an update push re-reads the public settings', async (tree) => {
  expect(await receive(tree, 'app_update_required')).toEqual([['notifications'], PUBLIC]);
});

test('a tapped update push re-reads the public settings; another tap does not', async () => {
  const { client } = await mount();
  const spy = jest.spyOn(client, 'invalidateQueries');
  const other = { notification: notification({ kind: 'new_student' }) };
  await act(async () => mockListeners.response?.(other));
  expect(spy).not.toHaveBeenCalledWith({ queryKey: PUBLIC });
  const update = { notification: notification({ kind: 'app_update_required' }) };
  await act(async () => mockListeners.response?.(update));
  expect(spy).toHaveBeenCalledWith({ queryKey: PUBLIC });
});
