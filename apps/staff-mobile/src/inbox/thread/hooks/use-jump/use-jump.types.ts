import type { ThreadCache } from '@/inbox/thread/hooks/thread-cache';
import type { useThread } from '@/inbox/thread/hooks/use-thread';

export interface IndexFailed {
  index: number;
  averageItemLength: number;
}

/** The thread query's older pages: whether there are more, and how to load the next one. */
export type OlderPages = Pick<ReturnType<typeof useThread>, 'hasNextPage' | 'fetchNextPage'>;

/** What a seek reads from a loaded page. */
export interface OlderPage {
  isFetchNextPageError: boolean;
  hasNextPage: boolean;
  data: ThreadCache | undefined;
}

export interface SeekOlder {
  fetchNextPage: (options: { cancelRefetch: boolean }) => Promise<OlderPage>;
  id: string;
  /** A newer jump (or a cancel) started: the seek stops quietly. */
  isStale: () => boolean;
  found: () => void;
  failed: () => void;
  missing: () => void;
}
