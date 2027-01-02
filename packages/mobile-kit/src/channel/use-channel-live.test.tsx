import { portalMeetingRoutes } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { isOpenChatPush } from '../push/chat-push';
import { useChannelLive } from './use-channel-live';

const mockFired: { row?: (payload?: unknown) => void; status?: (status: string) => void } = {};
jest.mock('../lib/http/supabase', () => {
  const channel = {
    on: (_t: string, _f: unknown, cb: (payload?: unknown) => void) => {
      mockFired.row = cb;
      return channel;
    },
    subscribe: (cb: (status: string) => void) => {
      mockFired.status = cb;
      return channel;
    },
  };
  return { supabase: { channel: () => channel, removeChannel: async () => 'ok' } };
});
const mockSeen = { focused: true, active: true };
jest.mock('../lib/presence/use-app-active', () => ({ useAppActive: () => mockSeen.active }));
jest.mock('../ui/connecting/use-screen-focus/use-screen-focus', () => ({
  useScreenFocused: () => mockSeen.focused,
}));

const ID = 'a1111111-1111-4111-8111-111111111111';
const AT = '2026-12-18T10:45:00.000Z';

beforeEach(() => Object.assign(mockSeen, { focused: true, active: true }));

async function openChat() {
  const client = new QueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const live = { channelId: 'c1', onLive: () => undefined };
  const ref = { audience: 'portal', studentId: ID } as const;
  const chat = await renderHook(() => useChannelLive(ref, live), { wrapper });
  return { chat, refreshed: () => invalidate.mock.calls.map(([filters]) => filters?.queryKey) };
}

async function refreshedBy(card: object) {
  const { refreshed } = await openChat();
  mockFired.row?.({ eventType: 'UPDATE', new: { kind: 'card', card } });
  return refreshed();
}
const MEETING_READ = portalMeetingRoutes.running.key.all;

test('a meeting’s invite saved again reads the running meeting again', async () => {
  const invite = { type: 'meeting_invite', meeting_id: ID, starts_at: null };
  expect(await refreshedBy(invite)).toContainEqual(MEETING_READ);
});

test('a lesson’s card saved again refreshes the thread alone', async () => {
  const keys = await refreshedBy({ type: 'lesson_started', lesson_id: ID, ends_at: AT });
  expect(keys).toHaveLength(1);
  expect(keys).not.toContainEqual(MEETING_READ);
});

const tell = (status: string) => act(async () => mockFired.status?.(status));
const isQuiet = () => isOpenChatPush({ kind: 'channel_message', studentId: ID }, 'portal');

test.each([{ focused: false }, { active: false }])(
  'a push about the open chat is quiet, but not once the chat is left (%p)',
  async (left) => {
    const { chat } = await openChat();
    await tell('SUBSCRIBED');
    expect(isQuiet()).toBe(true);
    Object.assign(mockSeen, left);
    await chat.rerender(undefined);
    expect(isQuiet()).toBe(false);
  },
);

test('a chat that is closed, or whose socket dropped, keeps no push quiet', async () => {
  const { chat } = await openChat();
  await tell('SUBSCRIBED');
  await tell('CHANNEL_ERROR');
  expect(isQuiet()).toBe(false);
  await tell('SUBSCRIBED');
  expect(isQuiet()).toBe(true);
  await chat.unmount();
  expect(isQuiet()).toBe(false);
});
