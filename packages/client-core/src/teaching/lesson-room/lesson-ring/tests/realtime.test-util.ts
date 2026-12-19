import { vi, type Mock } from 'vitest';
import type { RingChannelLike, RingChanges, RingRealtime } from '../lesson-ring.types';

type On = (type: 'postgres_changes', filter: RingChanges, callback: () => void) => RingChannelLike;

/** A realtime client whose channels fire the last callback on `fire()`; the spies stay apart. */
interface FakeRealtime {
  realtime: RingRealtime;
  channel: RingChannelLike;
  on: Mock<On>;
  open: Mock<(topic: string) => RingChannelLike>;
  removeChannel: Mock<(channel: RingChannelLike) => Promise<unknown>>;
  fire: () => void;
}

export function realtimeFake(): FakeRealtime {
  let fired: () => void = () => undefined;
  const on = vi.fn<On>((_type, _filter, callback) => {
    fired = callback;
    return channel;
  });
  const channel: RingChannelLike = { on, subscribe: () => channel };
  const open = vi.fn<(topic: string) => RingChannelLike>(() => channel);
  const removeChannel = vi.fn<(channel: RingChannelLike) => Promise<unknown>>(() => Promise.resolve('ok'));
  const realtime: RingRealtime = { channel: open, removeChannel };
  return { realtime, channel, on, open, removeChannel, fire: () => fired() };
}
