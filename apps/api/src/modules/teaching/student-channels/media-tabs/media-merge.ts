import { micros, type ChannelMediaCursor } from '@ab/shared';
import type { MediaEntry, MediaMessageRow, MediaResourceRow } from './media-tabs.types';

interface Sources {
  /** Each read newest first, up to limit + 1 rows (one more = more to read). */
  messages: readonly MediaMessageRow[];
  resources: readonly MediaResourceRow[];
  limit: number;
}

/** (created_at, id) descending, the order both reads walk; ids compare as Postgres uuids do. */
const newestFirst = (a: MediaEntry, b: MediaEntry): number =>
  micros(b.at) - micros(a.at) || Number(b.row.id > a.row.id) - Number(b.row.id < a.row.id);

const edgeOf = (entry: MediaEntry | undefined): ChannelMediaCursor | null =>
  entry ? { at: entry.at, id: entry.row.id } : null;

/**
 * The page: both sources newest first, cut at `limit`. The next page reads both again before the
 * last kept row's (created_at, id), so a row of either source left out here, or sharing the
 * edge's instant, comes back there.
 */
export function mergeEntries({ messages, resources, limit }: Sources) {
  const all: MediaEntry[] = [
    ...messages.map((row) => ({ source: 'message' as const, at: row.created_at, row })),
    ...resources.map((row) => ({ source: 'resource' as const, at: row.created_at, row })),
  ].toSorted(newestFirst);
  const entries = all.slice(0, limit);
  const more = all.length > limit;
  return { entries, nextBefore: more ? edgeOf(entries.at(-1)) : null };
}
