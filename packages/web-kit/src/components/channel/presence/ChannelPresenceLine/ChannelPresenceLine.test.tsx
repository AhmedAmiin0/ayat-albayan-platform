import { currentServerNow } from '@ab/client-core';
import type { ChannelPresence } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ChannelPresenceLine } from './ChannelPresenceLine';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: {} }));
interface WatchInput {
  profileIds: string[];
  onChange: (w: unknown) => void;
}
/** The socket: the test says who is present (live) or that Realtime never answered. */
const socket = vi.hoisted(() => ({ online: null as string[] | null, ids: [] as string[] }));
vi.mock('@ab/client-core', async (orig) => ({
  ...(await orig<object>()),
  watchPresence: (_client: unknown, input: WatchInput) => {
    socket.ids = input.profileIds;
    if (socket.online) input.onChange({ live: true, online: new Set(socket.online) });
    return () => undefined;
  },
}));

const minutesAgo = (n: number) => new Date(currentServerNow().getTime() - n * 60_000).toISOString();
const answer = (over: Partial<ChannelPresence> = {}): ChannelPresence => ({
  enabled: true,
  peers: [
    { profile_id: 't1', role: 'teacher', last_seen_at: minutesAgo(10) },
    { profile_id: 't2', role: 'teacher', last_seen_at: minutesAgo(40) },
  ],
  ...over,
});
const show = (body: ChannelPresence) => {
  mockApi.onRead(() => body);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ChannelPresenceLine
        chat={{ audience: 'portal', studentId: 's1' }}
        tz="Asia/Riyadh"
        now={currentServerNow()}
      />
    </QueryClientProvider>,
  );
};
const p = t.presence;

describe('ChannelPresenceLine: the student channel header (docs/33)', () => {
  afterEach(() => {
    mockApi.reset('read');
    Object.assign(socket, { online: null, ids: [] });
  });

  it('anyone online: the dot and «متصل الآن»; watches the peers it was given', async () => {
    socket.online = ['t2'];
    show(answer());
    expect(await screen.findByText(p.online)).toBeTruthy();
    expect(socket.ids).toEqual(['t1', 't2']);
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/portal/students/s1/channel/presence',
    });
  });

  it('nobody online: «آخر ظهور» of the most recently seen peer', async () => {
    show(answer());
    const when = p.minutes.few.replace('{n}', '10');
    expect(await screen.findByText(p.lastSeen.replace('{when}', when))).toBeTruthy();
    expect(screen.queryByText(p.online)).toBeNull();
  });

  it("re-reads on the thread clock's tick (no timer of its own), keeping the last line meanwhile", async () => {
    const timers = vi.spyOn(globalThis, 'setInterval');
    const body = answer();
    mockApi.onRead(() => body);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const line = (now: Date) => (
      <QueryClientProvider client={client}>
        <ChannelPresenceLine
          chat={{ audience: 'portal', studentId: 's1' }}
          tz="Asia/Riyadh"
          now={now}
        />
      </QueryClientProvider>
    );
    const { container, rerender } = render(line(currentServerNow()));
    const seen = p.lastSeen.replace('{when}', p.minutes.few.replace('{n}', '10'));
    await screen.findByText(seen);
    rerender(line(new Date(currentServerNow().getTime() + 60_000)));
    expect(container.textContent).toContain(p.lastSeen.split('{when}')[0]);
    await waitFor(() => expect(mockApi.reads()).toHaveLength(2));
    // waitFor's own 50 ms poll aside, nothing ticks here.
    expect(timers.mock.calls.filter((c) => c[1] !== 50)).toEqual([]);
    timers.mockRestore();
  });

  it('presence off, no peers or never seen: nothing at all', async () => {
    for (const body of [
      answer({ enabled: false, peers: [] }),
      answer({ peers: [] }),
      answer({ peers: [{ profile_id: 't1', role: 'teacher', last_seen_at: null }] }),
    ]) {
      const { container, unmount } = show(body);
      await waitFor(() => expect(mockApi.reads()).not.toHaveLength(0));
      expect(container.textContent).toBe('');
      unmount();
      mockApi.reset('read');
    }
  });
});
