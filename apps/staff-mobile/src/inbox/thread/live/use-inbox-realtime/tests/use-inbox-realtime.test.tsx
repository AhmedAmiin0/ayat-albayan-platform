import { chatLiveKey, crmPipelineKeys } from '@ab/client-core';
import { threadKeys } from '@/core/lib/keys';
import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { queryClient as client } from '@ab/mobile-kit';
import { cachedThread, detail, inbound } from '@/inbox/shared/thread-fixtures';
import { threadKey } from '@/inbox/thread/hooks/thread-cache';
import { threadPollKey } from '@/inbox/thread/hooks/thread-poll';
import { inboxLive } from '@/inbox/thread/live/inbox-live';
import { changeLists } from '@/inbox/thread/live/list-marks';
import { useInboxRealtime } from '@/inbox/thread/live/use-inbox-realtime/use-inbox-realtime';

jest.mock('@/inbox/thread/live/list-marks', () => ({ changeLists: jest.fn() }));

// The staff inbox's realtime nudge (docs/12 §15): events trigger the same reads the polls run, throttled.

const OPEN = '+966500000001';
const OTHER = '+966500000002';
const mockHooks: { status?: (s: string) => void; event?: (m: { payload: unknown }) => void } = {};
const mockChannel: { on: jest.Mock; subscribe: jest.Mock } = {
  on: jest.fn(
    (_t: string, _f: unknown, cb: (m: { payload: unknown }) => void) => (
      (mockHooks.event = cb),
      mockChannel
    ),
  ),
  subscribe: jest.fn((cb: (s: string) => void) => ((mockHooks.status = cb), mockChannel)),
};
const mockSupabase = {
  channel: jest.fn(() => mockChannel),
  removeChannel: jest.fn(async () => 'ok'),
  getChannels: jest.fn(() => []),
  realtime: { setAuth: jest.fn(async () => undefined), disconnect: jest.fn(async () => 'ok') },
};
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  get supabase() {
    return mockSupabase; // read at use, after this file's consts exist
  },
}));
let mockAppChange: ((s: AppStateStatus) => void) | undefined;
const appIs = (state: AppStateStatus) => Object.defineProperty(AppState, 'currentState', { value: state, configurable: true });

async function mount(enabled = true) {
  const refetch = jest.spyOn(client, 'refetchQueries').mockResolvedValue(undefined);
  const invalidate = jest.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined);
  const hook = await renderHook(() => useInboxRealtime(enabled));
  await act(async () => undefined); // setAuth, then the join
  const isChat = (k: unknown) => k === 'thread-poll' || k === 'thread-delta';
  const chatCalls = () => refetch.mock.calls.filter(([f]) => isChat(f?.queryKey?.[0]));
  const chats = () => chatCalls().map(([f]) => f?.queryKey?.[1]);
  const lists = () => jest.mocked(changeLists).mock.calls.length;
  const stale = () => invalidate.mock.calls.map(([f]) => JSON.stringify(f?.queryKey));
  const badges = () => stale().filter((k) => k === JSON.stringify(threadKeys.navCount)).length;
  return { hook, chats, lists, badges, stale };
}
const send = (phone: string) => act(async () => mockHooks.event?.({ payload: { phone } }));

beforeEach(() => {
  // The open chat holds a row: an event runs its delta (live-refresh.ts), never the badge.
  client.setQueryData(threadKey(OPEN), cachedThread(detail([{ ...inbound, phone_e164: OPEN }])));
  jest.useFakeTimers();
  jest.restoreAllMocks();
  jest.clearAllMocks();
  appIs('active');
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_t, cb) => {
    mockAppChange = cb;
    return { remove: jest.fn() };
  });
});
afterEach(() => jest.useRealTimers());

test('joins the private topic once with the session token set first', async () => {
  const { hook } = await mount();
  expect(mockSupabase.realtime.setAuth).toHaveBeenCalledTimes(1);
  expect(mockSupabase.channel).toHaveBeenCalledTimes(1);
  expect(mockSupabase.channel).toHaveBeenCalledWith('inbox:staff', { config: { private: true } });
  expect(mockChannel.on).toHaveBeenCalledWith('broadcast', { event: 'thread_changed' }, expect.any(Function));
  await hook.unmount();
  expect(mockSupabase.removeChannel).toHaveBeenCalledWith(mockChannel);
});

test('disabled (no inbox.read): never subscribes', async () => {
  await mount(false);
  expect(mockSupabase.channel).not.toHaveBeenCalled();
});

test('an event for the open chat re-reads it, not the badge (AU6); another: list + badge', async () => {
  const release = [inboxLive.watch(chatLiveKey(OPEN)), inboxLive.watch('list')];
  const m = await mount();
  await send(OPEN);
  expect(m.chats()).toEqual([OPEN]);
  expect([m.lists(), m.badges()]).toEqual([1, 0]);
  await act(() => jest.advanceTimersByTimeAsync(5_000));
  await send(OTHER);
  expect(m.chats()).toEqual([OPEN]);
  expect([m.lists(), m.badges()]).toEqual([2, 1]);
  expect(threadPollKey(OPEN)).toEqual(['thread-poll', OPEN]);
  release.forEach((r) => r());
  await m.hook.unmount();
});

test('an event hands the lists to changeLists and makes the pipeline stale (docs/43 AU1)', async () => {
  const release = inboxLive.watch('list');
  const m = await mount();
  await send(OTHER);
  expect(jest.mocked(changeLists).mock.calls).toEqual([[client]]);
  expect(m.stale()).toContain(JSON.stringify(crmPipelineKeys.all()));
  release();
  await m.hook.unmount();
});

test('a burst of 20 events → at most 2 fetches per target', async () => {
  const release = [inboxLive.watch(chatLiveKey(OPEN)), inboxLive.watch('list')];
  const m = await mount();
  for (let i = 0; i < 20; i += 1) await send(OPEN);
  await act(() => jest.advanceTimersByTimeAsync(10_000));
  expect([m.chats().length, m.lists(), m.badges()]).toEqual([2, 2, 0]);
  release.forEach((r) => r());
  await m.hook.unmount();
});

test('SUBSCRIBED: one refresh; a reconnect: one more; foreground still joined: none (AU3)', async () => {
  const release = inboxLive.watch('list');
  const m = await mount();
  await act(async () => mockHooks.status?.('SUBSCRIBED'));
  expect([inboxLive.isLive(), m.lists()]).toEqual([true, 1]);
  await act(async () => mockHooks.status?.('CHANNEL_ERROR'));
  expect(inboxLive.isLive()).toBe(false);
  await act(() => jest.advanceTimersByTimeAsync(5_000));
  await act(async () => mockHooks.status?.('SUBSCRIBED'));
  expect(m.lists()).toBe(2);
  await act(() => jest.advanceTimersByTimeAsync(5_000));
  await act(async () => mockAppChange?.('active'));
  expect(m.lists()).toBe(2);
  release();
  await m.hook.unmount();
  expect(inboxLive.isLive()).toBe(false);
});

test('in the background an event fetches nothing', async () => {
  const release = inboxLive.watch(chatLiveKey(OPEN));
  const m = await mount();
  appIs('background');
  await send(OPEN);
  expect([m.chats().length, m.badges()]).toEqual([0, 0]);
  release();
  await m.hook.unmount();
});
