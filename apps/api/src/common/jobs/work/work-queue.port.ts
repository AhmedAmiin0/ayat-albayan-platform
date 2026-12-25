import type { z } from 'zod';
import type { WorkLane } from './work.schemas';
import type { WorkFailedSince, WorkSpec } from './work.types';

/**
 * The asking side. A change that causes heavy work writes the item itself, in SQL and in its own
 * transaction (enqueue_work); `add` is for a request that changes nothing else.
 */
export interface WorkQueue {
  /** Says how many were new; known keys add nothing. */
  add<P extends z.ZodObject>(spec: WorkSpec<P>, payloads: readonly z.infer<P>[]): Promise<number>;
  /** How many were given up since then and not asked for again. */
  failedSince(spec: WorkSpec, since: Omit<WorkFailedSince, 'kind'>): Promise<number>;
  /** «Look now». It may get lost (the next look of the clock finds the item) and never throws. */
  look(lane: WorkLane): Promise<void>;
}
