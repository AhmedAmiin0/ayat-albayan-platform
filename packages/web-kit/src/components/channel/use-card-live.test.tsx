import { lessonLiveKeys } from '@ab/client-core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useCardLive } from '@ab/web-kit/components/channel/use-card-live';

const socket = vi.hoisted(() => {
  const fired: { row?: (payload?: unknown) => void } = {};
  const channel = {
    on: (_t: string, _f: unknown, cb: (payload?: unknown) => void) => {
      fired.row = cb;
      return channel;
    },
    subscribe: () => channel,
  };
  const removeChannel = vi.fn(async () => 'ok');
  return { fired, supabase: { channel: () => channel, removeChannel } };
});
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: socket.supabase }));

const LESSON = 'a1111111-1111-4111-8111-111111111111';

describe('useCardLive: the chat list follows lesson cards', () => {
  it('a new lesson card refreshes the running lessons, her list included; leaves on unmount', () => {
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { unmount } = renderHook(() => useCardLive(), { wrapper });
    const card = { type: 'lesson_started', lesson_id: LESSON, ends_at: '2026-12-18T10:45:00.000Z' };
    socket.fired.row?.({ eventType: 'INSERT', new: { kind: 'card', card } });
    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    for (const key of lessonLiveKeys.runnings()) expect(keys).toContainEqual(key);
    unmount();
    expect(socket.supabase.removeChannel).toHaveBeenCalledOnce();
  });
});
