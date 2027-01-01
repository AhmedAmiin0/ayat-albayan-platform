import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { channelPage } from '@ab/web-kit/components/channel/channel.fixtures';
import { ChannelThread } from '@ab/web-kit/components/channel/ChannelThread/ChannelThread';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
/** A fake Supabase Realtime channel: the test fires the join and an insert. */
const rt = vi.hoisted(() => {
  const fired: { status?: (s: string) => void; insert?: () => void; filter?: unknown } = {};
  const ch = {
    on: (_t: string, filter: unknown, cb: () => void) =>
      Object.assign(fired, { filter, insert: cb }) && ch,
    subscribe: (cb: (s: string) => void) => Object.assign(fired, { status: cb }) && ch,
  };
  return { fired, channel: vi.fn(() => ch), removeChannel: vi.fn(async () => 'ok') };
});
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { channel: rt.channel, removeChannel: rt.removeChannel },
}));

const c = t.studentChannel;
const show = (audience: 'teacher' | 'portal' | 'admin') =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ChannelThread refs={{ audience, studentId: 's1' }} tz="Asia/Riyadh" />
    </QueryClientProvider>,
  );

describe('ChannelThread: closed until the subscription, live over the socket (owner 2026-10-29)', () => {
  afterEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
    rt.channel.mockClear();
  });

  it('closed: only the subscription line, no composer, no socket, nothing marked read', async () => {
    mockApi.onRead(() => channelPage({ open: false, messages: [], channel_id: 'c1' }));
    show('portal');
    expect((await screen.findByText(c.closedReasons.not_subscribed)).getAttribute('role')).toBe(
      'status',
    );
    expect(screen.queryByLabelText(c.messageLabel)).toBeNull();
    expect(rt.channel).not.toHaveBeenCalled();
    expect(mockApi.writes()).toHaveLength(0);
  });

  it('open: the composer; the socket joins this channel and an insert re-reads the thread', async () => {
    mockApi.onRead(() => channelPage({ channel_id: 'c1' }));
    mockApi.onWrite(() => ({}));
    show('teacher');
    expect(await screen.findByLabelText(c.messageLabel)).toBeTruthy();
    await waitFor(() => expect(rt.channel).toHaveBeenCalled());
    expect(rt.fired.filter).toMatchObject({
      table: 'channel_messages',
      filter: 'channel_id=eq.c1',
    });
    rt.fired.status?.('SUBSCRIBED');
    const before = mockApi.reads().map((r): [string] => [r.path]).length;
    rt.fired.insert?.();
    await waitFor(() =>
      expect(mockApi.reads().map((r): [string] => [r.path]).length).toBeGreaterThan(before),
    );
  });

  it('a teacher’s thread that joins, drops and joins again reads nothing more', async () => {
    mockApi.onRead(() => channelPage({ channel_id: 'c1' }));
    mockApi.onWrite(() => ({}));
    show('teacher');
    await waitFor(() => expect(rt.channel).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByLabelText(c.messageLabel)).toBeTruthy());
    const before = mockApi.reads().length;
    for (const status of ['SUBSCRIBED', 'CHANNEL_ERROR', 'SUBSCRIBED'])
      await act(async () => rt.fired.status?.(status));
    expect(mockApi.reads()).toHaveLength(before);
  });

  it('a monitor of a closed channel still reads, told why the others cannot write', async () => {
    mockApi.onRead(() => channelPage({ open: false, read_only: true, channel_id: 'c1' }));
    show('admin');
    expect(await screen.findByText(`${c.readOnly} ${c.closedMonitor}`)).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});
