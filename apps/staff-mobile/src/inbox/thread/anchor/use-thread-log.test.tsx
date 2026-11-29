import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createTestQueryClient, queryWrapper } from '@/test/query';
import { detail, message, PHONE } from '@/inbox/shared/thread-fixtures';
import { threadKey } from '@/inbox/thread/hooks/thread-cache';
import { useThread } from '@/inbox/thread/hooks/use-thread';
import { markOwnSend } from './own-send';
import { useThreadLog } from './use-thread-log';
import { byPath, mockCall } from '@ab/testing/mock-call';

// docs/37 NEW 3: `?msg=` opens the chat at a search hit: a loaded one scrolls, any other opens
// the window around it with one request; decided once per msg; a send leaves it
// (a gone or failed window: use-anchored-thread.test).

const mockParams = jest.fn((): { msg?: string } => ({}));
const mockSetParams = jest.fn();
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams(),
  router: { setParams: (p: unknown) => mockSetParams(p) },
}));
jest.mock('@/inbox/thread/hooks/chat-actions', () => ({
  useChatActions: () => ({ say: jest.fn() }),
}));
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const SHOWN = 'a1111111-1111-4111-8111-111111111111';
const OLD = 'b2222222-2222-4222-8222-222222222222';
const NEWER = 'c3333333-3333-4333-8333-333333333333';
const shown = message({ id: SHOWN, created_at: '2026-10-02T08:00:00Z', body: 'درس اليوم' });
const old = message({ id: OLD, created_at: '2026-03-01T08:00:00Z', body: 'درس قديم' });
const newer = message({ id: NEWER, created_at: '2026-03-01T09:00:00Z', body: 'بعده' });

function answer(path: string): Promise<unknown> {
  const around = path.includes('?around=');
  return Promise.resolve(around ? detail([old, newer], { has_more: true }) : detail([shown]));
}

async function render() {
  const client = createTestQueryClient();
  const hook = await renderHook(() => useThreadLog(PHONE, useThread(PHONE)), {
    wrapper: queryWrapper(client),
  });
  return { ...hook, client };
}

const aroundCalls = () =>
  mockApi
    .reads()
    .map((r) => [r.path, { signal: r.signal }] as const)
    .filter(([p]) => p.includes('?around='));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onRead(byPath(answer));
});

test('a hit already loaded scrolls on the live chat: no window, no extra request', async () => {
  mockParams.mockReturnValue({ msg: SHOWN });
  const { result } = await render();
  await waitFor(() => expect(result.current.target).toEqual({ id: SHOWN, ready: true }));
  expect(result.current.anchored).toBe(false);
  expect(result.current.to).toBeNull();
  expect(aroundCalls()).toHaveLength(0);
});

test('a hit not loaded opens the window around it with one request', async () => {
  mockParams.mockReturnValue({ msg: OLD });
  const { result } = await render();
  await waitFor(() => expect(result.current.target).toEqual({ id: OLD, ready: true }));
  expect(result.current.anchored).toBe(true);
  expect(aroundCalls()).toEqual([
    // TanStack's signal travels with it (docs/43 AU8).
    [`/threads/${encodeURIComponent(PHONE)}?around=${OLD}`, { signal: expect.any(AbortSignal) }],
  ]);
  expect(result.current.query.data?.pages[0]?.messages.map((m) => m.id)).toEqual([OLD, NEWER]);
  expect(result.current.to).toBe(newer.created_at);
});

test('decided once: the live chat later holding the hit never flips the window', async () => {
  mockParams.mockReturnValue({ msg: OLD });
  const { result, client } = await render();
  await waitFor(() => expect(result.current.anchored).toBe(true));
  await act(() =>
    client.setQueryData(threadKey(PHONE), { pages: [detail([old, shown])], pageParams: [null] }),
  );
  expect(result.current.anchored).toBe(true);
});

test('back on the live chat the decision resets: the same hit, now loaded, scrolls', async () => {
  mockParams.mockReturnValue({ msg: OLD });
  const { result, client, rerender } = await render();
  await waitFor(() => expect(result.current.anchored).toBe(true));
  mockParams.mockReturnValue({});
  await rerender({});
  expect(result.current.anchored).toBe(false);
  const loaded = { pages: [detail([shown]), detail([old])], pageParams: [null, null] };
  await act(() => client.setQueryData(threadKey(PHONE), loaded));
  mockParams.mockReturnValue({ msg: OLD });
  await rerender({});
  expect(result.current.anchored).toBe(false);
  expect(result.current.target).toEqual({ id: OLD, ready: true });
  expect(aroundCalls()).toHaveLength(1);
});

test('no msg, or not a uuid: the live chat', async () => {
  mockParams.mockReturnValue({ msg: 'x' });
  const { result } = await render();
  await waitFor(() => expect(result.current.query.data).toBeDefined());
  expect([result.current.anchored, result.current.target]).toEqual([false, null]);
});

test('a send from this device leaves the window', async () => {
  mockParams.mockReturnValue({ msg: OLD });
  const { result } = await render();
  await waitFor(() => expect(result.current.anchored).toBe(true));
  await act(() => markOwnSend(PHONE));
  expect(mockSetParams).toHaveBeenCalledWith({ msg: undefined });
});

test('while the window loads the live chat stays on screen (no empty flash), not yet ready', async () => {
  mockParams.mockReturnValue({ msg: OLD });
  mockApi.onRead(({ path }) =>
    path.includes('?around=') ? new Promise(() => undefined) : answer(path),
  );
  const { result } = await render();
  await waitFor(() => expect(aroundCalls()).toHaveLength(1));
  expect(result.current.anchored).toBe(false);
  expect(result.current.query.data?.pages[0]?.messages.map((m) => m.id)).toEqual([SHOWN]);
  expect(result.current.target).toEqual({ id: OLD, ready: false });
});

test('from one window to the next: the old window stays, anchored, until the next loads', async () => {
  const OTHER = 'd4444444-4444-4444-8444-444444444444';
  mockParams.mockReturnValue({ msg: OLD });
  const { result, rerender } = await render();
  await waitFor(() => expect(result.current.target).toEqual({ id: OLD, ready: true }));
  mockApi.onRead(({ path }) =>
    path.includes(OTHER) ? new Promise(() => undefined) : answer(path),
  );
  mockParams.mockReturnValue({ msg: OTHER });
  await rerender({});
  await waitFor(() => expect(result.current.target).toEqual({ id: OTHER, ready: false }));
  expect(result.current.anchored).toBe(true);
  expect(result.current.query.data?.pages[0]?.messages.map((m) => m.id)).toEqual([OLD, NEWER]);
});
