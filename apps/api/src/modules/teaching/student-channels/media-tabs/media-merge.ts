import { micros } from '@ab/shared';
import type { MediaEntry, MediaMessageRow, MediaResourceRow } from './media-tabs.types';

interface Sources {
  /** Each read newest first, up to limit + 1 rows (one more = more to read). */
  messages: readonly MediaMessageRow[];
  resources: readonly MediaResourceRow[];
  limit: number;
}

const newestFirst = (a: MediaEntry, b: MediaEntry): number => micros(b.at) - micros(a.at);

/**
 * The page: both sources newest first, cut at `limit`. The next page reads both again before the
 * last kept row, so a row of either source left out here comes back there.
 */
export function mergeEntries({ messages, resources, limit }: Sources) {
  const all: MediaEntry[] = [
    ...messages.map((row) => ({ source: 'message' as const, at: row.created_at, row })),
    ...resources.map((row) => ({ source: 'resource' as const, at: row.created_at, row })),
  ].toSorted(newestFirst);
  const entries = all.slice(0, limit);
  const more = all.length > limit;
  return { entries, nextBefore: more ? (entries.at(-1)?.at ?? null) : null };
}
