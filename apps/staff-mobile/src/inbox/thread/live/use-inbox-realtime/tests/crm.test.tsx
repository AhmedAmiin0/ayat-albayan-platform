import { crmContactsKeys, crmInboxKeys, standInStaleKeys } from '@ab/client-core';
import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { queryClient as client } from '@ab/mobile-kit';
import { useInboxRealtime } from '@/inbox/thread/live/use-inbox-realtime/use-inbox-realtime';

type Listener = (m: { payload: unknown }) => void;

const mockEvents = new Map<string, Listener>();
const mockChannel: { on: jest.Mock; subscribe: jest.Mock } = {
  on: jest.fn((_t: string, filter: { event: string }, cb: Listener) => {
    mockEvents.set(filter.event, cb);
    return mockChannel;
  }),
  subscribe: jest.fn(() => mockChannel),
};
const mockSupabase = {
  channel: jest.fn(() => mockChannel),
  removeChannel: jest.fn(async () => 'ok'),
  getChannels: jest.fn(() => []),
  realtime: { setAuth: jest.fn(async () => undefined), disconnect: jest.fn(async () => 'ok') },
};
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  get supabase() {
    return mockSupabase;
  },
}));

const ID = 'c1000000-0000-4000-8000-000000000001';

beforeEach(() => {
  mockEvents.clear();
  Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true });
});

test('a crm inbox event makes its keys and the contact pages stale, nothing polls', async () => {
  const invalidate = jest.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined);
  const hook = await renderHook(() => useInboxRealtime(true));
  await act(async () => undefined);
  expect(mockSupabase.channel).toHaveBeenCalledTimes(1);
  const payload = { kind: 'conversation.note_added', payload: { conversation_id: ID } };
  await act(async () => mockEvents.get('crm_inbox_changed')?.({ payload }));
  const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
  expect(keys).toEqual([
    crmInboxKeys.notes(ID),
    crmInboxKeys.previews(),
    crmContactsKeys.details(),
  ]);
  await hook.unmount();
});

test('a malformed crm payload refreshes nothing', async () => {
  const invalidate = jest.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined);
  invalidate.mockClear();
  const hook = await renderHook(() => useInboxRealtime(true));
  await act(async () => undefined);
  await act(async () => mockEvents.get('crm_inbox_changed')?.({ payload: { kind: 'x' } }));
  expect(invalidate).not.toHaveBeenCalled();
  await hook.unmount();
});

test('a lesson given to another teacher refreshes the lesson reads', async () => {
  const invalidate = jest.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined);
  invalidate.mockClear();
  const hook = await renderHook(() => useInboxRealtime(true));
  await act(async () => undefined);
  const payload = { kind: 'lesson.stand_in_set', payload: { lesson_id: ID } };
  await act(async () => mockEvents.get('stand_in_changed')?.({ payload }));
  const stale = standInStaleKeys(payload);
  expect(stale.length).toBeGreaterThan(0);
  expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual(stale);
  await hook.unmount();
});
