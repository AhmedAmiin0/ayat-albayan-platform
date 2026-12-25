import { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectStaffLive, staffKeys as keys } from '..';

type Hear = (message: { payload?: unknown }) => void;
const READS = [keys.people(), keys.departments(), keys.me()];
const CHANGED = { payload: { kind: 'staff_member.changed', payload: { member_id: 'm1' } } };

function fakeLive() {
  const log: string[] = [];
  const heard: Hear[] = [];
  const channel = {
    on: vi.fn((_type: 'broadcast', _filter: { event: string }, hear: Hear) => {
      heard.push(hear);
      return channel;
    }),
    subscribe: vi.fn(() => channel),
  };
  const live = {
    channel: vi.fn(() => (log.push('join'), channel)),
    removeChannel: vi.fn(async () => log.push('left')),
    realtime: { setAuth: vi.fn(async () => void log.push('auth')) },
  };
  return { live, channel, log, tell: (message: unknown) => heard.at(-1)?.(message as never) };
}

function reads() {
  const client = new QueryClient();
  const again = vi.spyOn(client, 'invalidateQueries').mockResolvedValue();
  return { client, asked: () => again.mock.calls.map(([filter]) => filter?.queryKey) };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());
const settle = () => vi.advanceTimersByTimeAsync(0);

describe('connectStaffLive: the staff file as others change it (docs/81-hr-plan.md)', () => {
  it('joins the private topic with the token of the user, and an event reads again', async () => {
    const { live, channel, log, tell } = fakeLive();
    const { client, asked } = reads();
    const leave = connectStaffLive(live, client);
    await settle();
    expect(log).toEqual(['auth', 'join']);
    expect(live.channel).toHaveBeenCalledWith('hr:staff', { config: { private: true } });
    expect(channel.on.mock.calls[0]?.[1]).toEqual({ event: 'staff_changed' });
    tell(CHANGED);
    expect(asked()).toEqual(READS);
    leave();
  });

  it('a burst reads twice: at once, and when the window ends', async () => {
    const { live, tell } = fakeLive();
    const { client, asked } = reads();
    const leave = connectStaffLive(live, client);
    await settle();
    for (let i = 0; i < 20; i += 1) tell(CHANGED);
    expect(asked()).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(asked()).toHaveLength(6);
    leave();
  });

  it('something it does not know reads nothing', async () => {
    const { live, tell } = fakeLive();
    const { client, asked } = reads();
    const leave = connectStaffLive(live, client);
    await settle();
    tell({ payload: { kind: 'another.kind' } });
    tell({});
    expect(asked()).toEqual([]);
    leave();
  });

  it('leaving does what the window still held, and the next page joins once it is gone', async () => {
    const { live, log, tell } = fakeLive();
    const { client, asked } = reads();
    connectStaffLive(live, client)();
    await settle();
    expect(live.channel).not.toHaveBeenCalled();
    const leave = connectStaffLive(live, client);
    await settle();
    tell(CHANGED);
    tell(CHANGED);
    leave();
    expect(asked()).toHaveLength(6);
    connectStaffLive(live, client);
    await settle();
    expect(log.slice(-4)).toEqual(['join', 'left', 'auth', 'join']);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(asked()).toHaveLength(6);
  });

  it('without Realtime nothing is thrown and nothing is joined', async () => {
    const { live } = fakeLive();
    live.realtime.setAuth.mockRejectedValue(new Error('no session'));
    const leave = connectStaffLive(live, reads().client);
    await settle();
    expect(live.channel).not.toHaveBeenCalled();
    expect(leave).not.toThrow();
  });
});
