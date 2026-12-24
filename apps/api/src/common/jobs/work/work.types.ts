import type { z } from 'zod';
import type { WorkCleaned, WorkEnd, WorkHealth, WorkItem, WorkLane } from './work.schemas';

/** One kind of heavy work: written once beside its module (x.work.ts) with defineWork. */
export interface WorkSpec<P extends z.ZodObject = z.ZodObject> {
  /** «report.paper»; the SQL that enqueues it writes the same text. */
  readonly kind: string;
  readonly lane: WorkLane;
  /** outside: a turn may reach a person or another company, so a restored copy must not run it. */
  readonly reaches: 'outside' | 'inside';
  /** A strict object of ids, numbers and closed lists. A new shape is a new kind. */
  readonly payload: P;
  /** Two items of one subject never run together, and a newer one replaces a waiting one. */
  subject(payload: z.infer<P>): string;
  /** The dedup key: a second item with a known key is not added. */
  key(payload: z.infer<P>): string;
  /** The pause after each failed try; tries = pauses + 1. */
  readonly pausesMs: readonly number[];
  /** Then `signal` is cut and the try is used. */
  readonly limitMs: number;
}

export interface WorkJob<P extends z.ZodObject = z.ZodObject> {
  readonly item: number;
  /** 1 on the first try. */
  readonly attempt: number;
  readonly payload: z.infer<P>;
  /** Aborted at the spec's limit and when the process must stop. */
  readonly signal: AbortSignal;
}

/**
 * The code that does one kind. It must be safe to run twice (a process may die at any point), ask
 * its own row again before it stores or tells anything, and reach WhatsApp only by writing into
 * `messages`. testing/taker.contract.ts holds every taker to that.
 */
export interface WorkTaker<P extends z.ZodObject = z.ZodObject> {
  readonly spec: WorkSpec<P>;
  take(job: WorkJob<P>): Promise<WorkEnd>;
  /** No tries left: set the thing itself (the report, the import) to failed. */
  gaveUp(job: WorkJob<P>, code: string): Promise<void>;
  /** The lane is empty: let go of what its turns shared, e.g. the browser. */
  idle?(): Promise<void>;
  /** Writes an item for each thing that waits without one; says how many (it should be none). */
  askMissing?(): Promise<number>;
}

/** A row to be written by enqueue_work. */
export interface WorkRequest {
  kind: string;
  subject: string;
  key: string;
  payload: Record<string, unknown>;
}

export interface WorkClaim {
  lane: WorkLane;
  /** The most important first. */
  kinds: readonly string[];
  /** The lane's limit over every process. */
  atOnce: number;
  /** How many this process wants. */
  take: number;
  /** After this long without an end the item is anybody's again. */
  holdMs: number;
}

/** What finish_work stores: `retry` used a try; `later`, `planned` and `returned` give it back. */
export type WorkFinish =
  | { state: 'done' }
  | { state: 'planned'; due_at: string }
  | { state: 'later' | 'retry'; code: string; wait_ms: number }
  | { state: 'returned' }
  | { state: 'failed'; code: string };

/** public.work_items as the delivery sees it: WorkRepo in the app, FakeWorkStore in tests. */
export interface WorkStore {
  /** Says how many were new. */
  add(requests: readonly WorkRequest[]): Promise<number>;
  claim(claim: WorkClaim): Promise<WorkItem[]>;
  /** false: the item is no longer held with this token, and nothing changed. */
  finish(item: Pick<WorkItem, 'id' | 'token'>, finish: WorkFinish): Promise<boolean>;
}

/** The table's own upkeep. */
export interface WorkUpkeep {
  clean(): Promise<WorkCleaned>;
  /** One row a kind that has open or failed items. */
  health(): Promise<WorkHealth[]>;
}
