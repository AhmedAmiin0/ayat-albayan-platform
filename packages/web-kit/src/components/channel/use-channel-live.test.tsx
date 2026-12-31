import { portalMeetingRoutes } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useChannelLive } from '@ab/web-kit/components/channel/use-channel-live';

const socket = vi.hoisted(() => {
  const fired: { row?: (payload?: unknown) => void } = {};
  const channel = {
    on: (_t: string, _f: unknown, cb: (payload?: unknown) => void) => {
      fired.row = cb;
      return channel;
    },
    subscribe: () => channel,
  };
  return { fired, supabase: { channel: () => channel, removeChannel: async () => 'ok' } };
});
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: socket.supabase }));

const ID = 'a1111111-1111-4111-8111-111111111111';
const AT = '2026-12-18T10:45:00.000Z';

function refreshedBy(card: object) {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const live = { channelId: 'c1', onLive: () => undefined };
  renderHook(() => useChannelLive({ audience: 'portal', studentId: ID }, live), { wrapper });
  socket.fired.row?.({ eventType: 'UPDATE', new: { kind: 'card', card } });
  return invalidate.mock.calls.map(([filters]) => filters?.queryKey);
}
const MEETING_READ = portalMeetingRoutes.running.key.all;

describe('useChannelLive: a card saved again', () => {
  it('a meeting’s invite reads the running meeting again', () => {
    const invite = { type: 'meeting_invite', meeting_id: ID, starts_at: null };
    expect(refreshedBy(invite)).toContainEqual(MEETING_READ);
  });

  it('a lesson’s card refreshes the thread alone', () => {
    const keys = refreshedBy({ type: 'lesson_started', lesson_id: ID, ends_at: AT });
    expect(keys).toHaveLength(1);
    expect(keys).not.toContainEqual(MEETING_READ);
  });
});
