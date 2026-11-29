import { aThreadDetail } from '@ab/shared/testing';
import type { ThreadView } from '@ab/shared';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useInboxRealtime } from '@/features/messaging/inbox/api/live/live';
import { live, msg, PHONE, thread } from '@/features/messaging/inbox/api/patch-fixtures';
import { useLiveThread } from '@/features/messaging/inbox/api/thread-delta';
import { threadKeys } from '@/features/messaging/inbox/api/keys';
import { mockCall } from '@ab/testing/mock-call';

// docs/44 K1 (rounds 4-5): a reminder batch (insert + claim + sent + delivered + read per message)
// must not starve GET /threads nor the open chat's delta read: a rows event never cancels
// a read, so the throttled re-read lands during the burst. Real live layer and query client; the
// socket and the API are fakes.

const rt = vi.hoisted(() => {
  const hooks: { event?: (m: { payload: unknown }) => void } = {};
  const channel: { on: ReturnType<typeof vi.fn>; subscribe: ReturnType<typeof vi.fn> } = {
    on: vi.fn((_t: string, _f: unknown, cb: (m: { payload: unknown }) => void) => {
      hooks.event = cb;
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
  return { hooks, supabase };
});
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: rt.supabase }));

const ids = Array.from({ length: 20 }, (_, i) => `m${i}`);
/** GET /threads: a slow server (1 s per read), every row's last message still ✓. */
const slowList = vi.fn(
  () =>
    new Promise<{ items: ThreadView[] }>((resolve) => {
      setTimeout(() => resolve({ items: ids.map((id) => thread(id, 'sent')) }), 1_000);
    }),
);

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(document, 'hasFocus').mockReturnValue(true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('a burst of 20 rows events over 6 s with a slow list read: list reads still land', async () => {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const view = renderHook(
    () => {
      useInboxRealtime(true);
      return useQuery({ queryKey: threadKeys.list(''), queryFn: slowList });
    },
    { wrapper },
  );
  await act(() => vi.advanceTimersByTimeAsync(1_000));
  const first = client.getQueryState(['threads', 'list', ''])?.dataUpdatedAt ?? 0;
  const landed: number[] = [];
  for (const id of ids) {
    const payload = { phone: '+966500000009', rows: [live(id, 'delivered')] };
    await act(async () => rt.hooks.event?.({ payload }));
    await act(() => vi.advanceTimersByTimeAsync(300));
    landed.push(client.getQueryState(['threads', 'list', ''])?.dataUpdatedAt ?? 0);
  }
  expect(landed.filter((at) => at > first).length).toBeGreaterThan(0);
  view.unmount();
});

/** GET /threads/:phone: 400 ms per read, full or delta (each event moves one tick). */
const mockApi = mockCall();
mockApi.onRead(
  ({ path }) =>
    new Promise<unknown>((resolve) => {
      const messages = ids.map((id) => msg(id, 'sent'));
      const delta = { messages: [], has_more: false, pending: [msg('m0', 'read')] };
      const full = aThreadDetail({ messages });
      setTimeout(() => resolve(path.includes('?after=') ? delta : full), 400);
    }),
);
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

it('15 tick events over 8 s on the open chat with a 400 ms read: deltas land, no full read', async () => {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const view = renderHook(
    () => {
      useInboxRealtime(true);
      return useLiveThread(PHONE);
    },
    { wrapper },
  );
  await act(() => vi.advanceTimersByTimeAsync(400));
  const delta = ['thread-delta', PHONE];
  const first = client.getQueryState(delta)?.dataUpdatedAt ?? 0;
  const landed: number[] = [];
  for (const id of ids.slice(0, 15)) {
    await act(async () =>
      rt.hooks.event?.({ payload: { phone: PHONE, rows: [live(id, 'read')] } }),
    );
    await act(() => vi.advanceTimersByTimeAsync(533));
    landed.push(client.getQueryState(delta)?.dataUpdatedAt ?? 0);
  }
  expect(new Set(landed.filter((at) => at > first)).size).toBeGreaterThan(3);
  const paths = mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map(([p]) => p);
  expect(paths.filter((p) => !p.includes('?after=') && p.startsWith('/threads/'))).toHaveLength(1);
  view.unmount();
});
