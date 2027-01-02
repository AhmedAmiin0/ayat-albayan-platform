import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { createThrottle, LIVE_LIST_THROTTLE_MS, type Throttle } from '../../../../inbox';

interface Batch {
  keys: Map<string, QueryKey>;
  throttle: Throttle;
  last: Promise<void>;
}

const batches = new WeakMap<QueryClient, Batch>();
const idle: Throttle = { call: () => undefined, cancel: () => undefined };

const flush = async (client: QueryClient, batch: Batch): Promise<void> => {
  const keys = [...batch.keys.values()];
  batch.keys.clear();
  await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
};

function batchOf(client: QueryClient): Batch {
  const known = batches.get(client);
  if (known !== undefined) return known;
  const keys = new Map<string, QueryKey>();
  const batch: Batch = { keys, last: Promise.resolve(), throttle: idle };
  batch.throttle = createThrottle(() => {
    batch.last = flush(client, batch);
  }, LIVE_LIST_THROTTLE_MS);
  batches.set(client, batch);
  return batch;
}

/**
 * The crm reads an event burst makes stale (contacts, pipeline), at most once per
 * LIVE_LIST_THROTTLE_MS per app client (an import, a bulk action or a bulk assign tells one event
 * per row): the first refresh runs now, the keys named inside the window once at its end.
 */
export function refreshCrmBatch(client: QueryClient, keys: readonly QueryKey[]): Promise<void> {
  if (keys.length === 0) return Promise.resolve();
  const batch = batchOf(client);
  for (const key of keys) batch.keys.set(JSON.stringify(key), key);
  batch.throttle.call();
  return batch.last;
}
