import { describe, expect, it, vi } from 'vitest';
import { subscribeCalls, type RealtimeLike } from '../calls-realtime';
import { callsLive } from './calls-live.store';

const fakeRealtime = () => {
  const statuses: ((status: string) => void)[] = [];
  const channel = {
    on: () => channel,
    subscribe: (cb?: (status: string) => void) => {
      if (cb) statuses.push(cb);
      return channel;
    },
  };
  const realtime: RealtimeLike = {
    channel: () => channel,
    removeChannel: vi.fn(async () => undefined),
  };
  return { realtime, emit: (s: string) => statuses.forEach((cb) => cb(s)) };
};

describe('callsLive: whether the wa_calls channel is SUBSCRIBED', () => {
  it('follows the channel status and resets when it leaves', () => {
    const fake = fakeRealtime();
    const stop = subscribeCalls(fake.realtime, () => undefined, callsLive.getState().setSubscribed);
    expect(callsLive.getState().subscribed).toBe(false);
    fake.emit('SUBSCRIBED');
    expect(callsLive.getState().subscribed).toBe(true);
    fake.emit('CHANNEL_ERROR');
    expect(callsLive.getState().subscribed).toBe(false);
    fake.emit('SUBSCRIBED');
    stop();
    expect(callsLive.getState().subscribed).toBe(false);
  });

  it('without a status listener it still subscribes (mobile)', () => {
    const fake = fakeRealtime();
    const stop = subscribeCalls(fake.realtime, () => undefined);
    fake.emit('SUBSCRIBED');
    stop();
    expect(fake.realtime.removeChannel).toHaveBeenCalledOnce();
  });
});
