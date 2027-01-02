import type { QueryClient, QueryKey } from '@tanstack/react-query';
import {
  createThrottle,
  LIVE_LIST_THROTTLE_MS,
  type LiveChannel,
  type LiveClient,
} from '../../messaging/inbox';
import { staffStaleKeys } from './staff-live';

/** The topic and event of the migration staff_live. */
const TOPIC = 'hr:staff';
const EVENT = 'staff_changed';

type StaffRealtime = Pick<LiveClient, 'channel' | 'removeChannel'> & {
  realtime: Pick<LiveClient['realtime'], 'setAuth'>;
};

const noop = (): void => undefined;

/** The channel being left: until it is gone, supabase-js hands it to a new join of its topic. */
let leaving: Promise<unknown> = Promise.resolve();

/** The reads that events make stale: at once, and a burst once more when its window ends. */
function staleReads(client: QueryClient) {
  const keys = new Map<string, QueryKey>();
  const refresh = () => {
    for (const queryKey of keys.values()) void client.invalidateQueries({ queryKey });
    keys.clear();
  };
  const throttle = createThrottle(refresh, LIVE_LIST_THROTTLE_MS);
  return {
    hear: (payload: unknown) => {
      const stale = staffStaleKeys(payload);
      for (const key of stale) keys.set(JSON.stringify(key), key);
      if (stale.length > 0) throttle.call();
    },
    end: () => {
      throttle.cancel();
      refresh();
    },
  };
}

/**
 * Follows what others change in the staff file; returns the way out. The join carries the user's
 * token, which the topic's policy reads: only holders of staff.read or staff.papers may join.
 * Refused or without Realtime nothing comes, and the reads keep their stale time.
 */
export function connectStaffLive(live: StaffRealtime, client: QueryClient): () => void {
  const reads = staleReads(client);
  let channel: LiveChannel | null = null;
  let isOpen = true;
  const join = () => {
    if (!isOpen) return;
    channel = live.channel(TOPIC, { config: { private: true } });
    channel.on('broadcast', { event: EVENT }, ({ payload }) => reads.hear(payload)).subscribe(noop);
  };
  void leaving
    .then(() => live.realtime.setAuth())
    .then(join)
    .catch(noop);
  return () => {
    isOpen = false;
    reads.end();
    if (channel) leaving = live.removeChannel(channel).catch(noop);
  };
}
