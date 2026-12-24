import { crmInboxKeys, standInStaleKeys } from '@ab/client-core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useInboxRealtime } from '@/features/messaging/inbox/api/live/live';

// The gated inbox rides the same staff channel: one event, its keys stale, nothing polled.

const rt = vi.hoisted(() => {
  const events = new Map<string, (m: { payload: unknown }) => void>();
  const channel: { on: ReturnType<typeof vi.fn>; subscribe: ReturnType<typeof vi.fn> } = {
    on: vi.fn((_t: string, f: { event: string }, cb: (m: { payload: unknown }) => void) => {
      events.set(f.event, cb);
      return channel;
    }),
    subscribe: vi.fn(() => channel),
  };
  const supabase = {
    channel: vi.fn(() => channel),
    removeChannel: vi.fn(async () => 'ok'),
    getChannels: vi.fn(() => []),
    realtime: { setAuth: vi.fn(async () => undefined), disconnect: vi.fn(async () => 'ok') },
  };
  return { events, supabase };
});
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: rt.supabase }));

const ID = 'c1000000-0000-4000-8000-000000000001';

/** The keys that go stale when `event` arrives with `payload`. */
async function staleAfter(event: string, payload: object) {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { unmount } = renderHook(() => useInboxRealtime(true), { wrapper });
  await act(async () => undefined);
  await act(async () => rt.events.get(event)?.({ payload }));
  unmount();
  return invalidate.mock.calls.map(([f]) => f?.queryKey);
}

describe('crm_inbox_changed on the inbox channel', () => {
  it('invalidates the keys the event names, on the one channel', async () => {
    const payload = { kind: 'conversation.note_added', payload: { conversation_id: ID } };
    const keys = await staleAfter('crm_inbox_changed', payload);
    expect(keys).toContainEqual(crmInboxKeys.notes(ID));
    expect(keys).toContainEqual(crmInboxKeys.previews());
    expect(rt.supabase.channel).toHaveBeenCalledTimes(1);
  });
});

describe('stand_in_changed on the inbox channel', () => {
  it('a lesson given to another teacher refreshes the lesson reads of every open page', async () => {
    const payload = { kind: 'lesson.stand_in_set', payload: { lesson_id: ID } };
    const stale = standInStaleKeys(payload);
    expect(stale.length).toBeGreaterThan(0);
    expect(await staleAfter('stand_in_changed', payload)).toEqual(stale);
  });
});
