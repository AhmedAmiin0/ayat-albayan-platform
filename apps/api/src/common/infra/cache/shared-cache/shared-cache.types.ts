import type { CacheTopic } from '@/common/infra/cache/cache-keys';

export interface CacheRead<T> {
  key: string;
  ttlMs: number;
  load: () => Promise<T>;
  /** Skip the shared copy (the caller just invalidated): read the database, then store it. */
  fresh?: boolean;
}

export interface CacheChange {
  topic: CacheTopic;
  keys?: readonly string[];
  prefix?: string;
}
