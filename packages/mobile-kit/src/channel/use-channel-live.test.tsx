import { portalMeetingRoutes } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { useChannelLive } from './use-channel-live';

const mockFired: { row?: (payload?: unknown) => void } = {};
jest.mock('../lib/http/supabase', () => {
  const channel = {
    on: (_t: string, _f: unknown, cb: (payload?: unknown) => void) => {
      mockFired.row = cb;
      return channel;
    },
    subscribe: () => channel,
  };
  return { supabase: { channel: () => channel, removeChannel: async () => 'ok' } };
});
jest.mock('../lib/presence/use-app-active', () => ({ useAppActive: () => true }));

const ID = 'a1111111-1111-4111-8111-111111111111';
const AT = '2026-12-18T10:45:00.000Z';

async function refreshedBy(card: object) {
  const client = new QueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const live = { channelId: 'c1', onLive: () => undefined };
  await renderHook(() => useChannelLive({ audience: 'portal', studentId: ID }, live), { wrapper });
  mockFired.row?.({ eventType: 'UPDATE', new: { kind: 'card', card } });
  return invalidate.mock.calls.map(([filters]) => filters?.queryKey);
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
