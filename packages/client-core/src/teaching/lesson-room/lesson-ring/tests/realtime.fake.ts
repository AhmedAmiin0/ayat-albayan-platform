import { vi } from 'vitest';
import type { RingChannelLike, RingChanges, RingRealtime } from '../lesson-ring.types';

/** A realtime client whose channels fire the last callback on `fire()`; the spies stay apart. */
export function realtimeFake() {
  let callback: () => void = () => undefined;
  const on = vi.fn((_type: 'postgres_changes', _filter: RingChanges, cb: () => void) => {
    callback = cb;
    return channel;
  });
  const channel: RingChannelLike = { on, subscribe: () => channel };
  const open = vi.fn((_topic: string) => channel);
  const removeChannel = vi.fn(async (_channel: RingChannelLike) => 'ok');
  const realtime: RingRealtime = { channel: open, removeChannel };
  return { realtime, channel, on, open, removeChannel, fire: () => callback() };
}
