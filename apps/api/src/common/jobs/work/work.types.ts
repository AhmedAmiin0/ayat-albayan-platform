import type { z } from 'zod';
import type {
  WorkCleaned,
  WorkDue,
  WorkEnd,
  WorkHealth,
  WorkItem,
  WorkLane,
  WorkReach,
} from './work.schemas';

/** One kind of heavy work: written once beside its module (x.work.ts) with defineWork. */
export interface WorkSpec<P extends z.ZodObject = z.ZodObject> {
  /** «report.paper»; the SQL that enqueues it writes the same text. */
  readonly kind: string;
  readonly lane: WorkLane;
  /** A restored copy goes on with `inside` alone: those kinds are named in sending-off.sql. */
  readonly reaches: WorkReach;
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
  /**
   * No tries left: set the thing itself (the report, the import) to failed. false: it waits no
   * more, because the last try did its work or it was asked for again; nobody is told then.
   */
  gaveUp(job: WorkJob<P>, code: string): Promise<boolean>;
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

/** Those of one kind that were given up since `from`, counted up to `upTo`. */
export interface WorkFailedSince {
  kind: string;
  from: Date;
  upTo: number;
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
  /** Only this item, if it is due and free. */
  item?: number | undefined;
}

/** The due and free items of these kinds, the first kind first; holds none of them. */
export interface WorkDueQuery {
  kinds: readonly string[];
  limit: number;
}

/** `retry` used a try; `later` and `returned` give it back; `planned` starts the count again. */
export type WorkFinish =
  | { state: 'done' }
  | { state: 'planned'; wait_ms: number }
  | { state: 'later' | 'retry'; code: string; wait_ms: number }
  | { state: 'returned' }
  | { state: 'failed'; code: string };

/** public.work_items as the delivery sees it: WorkRepo in the app, FakeWorkStore in tests. */
export interface WorkStore {
  /** Says how many were new. */
  add(requests: readonly WorkRequest[]): Promise<number>;
  claim(claim: WorkClaim): Promise<WorkItem[]>;
  due(query: WorkDueQuery): Promise<WorkDue[]>;
  /** false: the item is no longer held with this token, and nothing changed. */
  finish(item: Pick<WorkItem, 'id' | 'token'>, finish: WorkFinish): Promise<boolean>;
}

/** The table's own upkeep. */
export interface WorkUpkeep {
  clean(): Promise<WorkCleaned>;
  /** One row a kind that has open or failed items. */
  health(): Promise<WorkHealth[]>;
}
