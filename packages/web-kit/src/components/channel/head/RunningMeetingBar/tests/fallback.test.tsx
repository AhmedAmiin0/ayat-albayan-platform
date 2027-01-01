import { mockCall } from '@ab/testing/mock-call';
import { RunningMeetingBar } from '@ab/web-kit/components/channel/head/RunningMeetingBar';
import { useChannelLive } from '@ab/web-kit/components/channel/use-channel-live';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const socket = vi.hoisted(() => {
  const told: { status: (status: string) => void } = { status: () => undefined };
  const channel = {
    on: () => channel,
    subscribe: (status: (status: string) => void) => {
      told.status = status;
      return channel;
    },
  };
  return { told, supabase: { channel: () => channel, removeChannel: async () => 'ok' } };
});
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: socket.supabase }));

const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const at = (time: string) => `2026-12-18T${time}:00.000Z`;
const MEETING = {
  ...{ id: 'c1111111-1111-4111-8111-111111111111', title: 'متابعة' },
  ...{ starts_at: null, planned_end_at: null, opens_at: at('13:45'), closes_at: at('17:00') },
};
const answer = (running: object | null) =>
  mockApi.answer('GET', `/portal/students/${STUDENT}/meetings/running`, {
    ...{ running, next_opens_at: null, server_now: at('14:00') },
  });
const noop = () => undefined;

/** The bar beside its thread's socket. */
function Chat() {
  useChannelLive({ audience: 'portal', studentId: STUDENT }, { channelId: 'c1', onLive: noop });
  return <RunningMeetingBar studentId={STUDENT} tz="Asia/Riyadh" onJoin={noop} />;
}
const settle = async (ms = 1_000) => act(async () => vi.advanceTimersByTimeAsync(ms));
const says = async (status: string) => {
  await act(async () => socket.told.status(status));
  await settle();
};
const draw = async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Chat />
    </QueryClientProvider>,
  );
  await settle();
};
const readsDuring = async (act: () => Promise<unknown>) => {
  const before = mockApi.reads().length;
  await act();
  return mockApi.reads().length - before;
};
const bar = () => screen.queryByRole('region');

describe('the running meeting bar while the chat’s socket is down', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockApi.reset();
    answer(null);
  });
  afterEach(() => vi.useRealTimers());

  it('a meeting that starts while it is down appears within the minute’s poll', async () => {
    await draw();
    await says('SUBSCRIBED');
    await says('CHANNEL_ERROR');
    answer(MEETING);
    expect(bar()).toBeNull();
    await settle(60_000);
    expect(bar()).not.toBeNull();
  });

  it('a meeting that ended while it was down leaves the bar at the next join', async () => {
    answer(MEETING);
    await draw();
    await says('SUBSCRIBED');
    await says('CHANNEL_ERROR');
    expect(bar()).not.toBeNull();
    answer(null);
    await says('SUBSCRIBED');
    expect(bar()).toBeNull();
  });

  it('each join reads once, however often the socket repeats it', async () => {
    await draw();
    await says('SUBSCRIBED');
    await says('CHANNEL_ERROR');
    const joinTwice = async () => {
      await says('SUBSCRIBED');
      await says('SUBSCRIBED');
    };
    expect(await readsDuring(joinTwice)).toBe(1);
  });

  it('joined all the time it is not polled', async () => {
    await draw();
    await says('SUBSCRIBED');
    expect(await readsDuring(async () => settle(5 * 60_000))).toBe(0);
  });
});
