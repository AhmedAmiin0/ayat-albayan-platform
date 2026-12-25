import { z } from 'zod';
import { blankIsUnset } from '@/config/env/env.blank';

/** Each lane has its own limit of items at once (lanes.ts); a new kind of work may add a lane. */
export const workLane = z.enum(['paper']);
export type WorkLane = z.infer<typeof workLane>;

/** Every kind of work, the most important first: in its lane it goes before all later kinds. */
export const workKind = z.enum(['report.paper']);
export type WorkKind = z.infer<typeof workKind>;

/**
 * `outside`: a turn can itself reach a person or another company. `inside`: all it does is written
 * to our own rows and files, where the switches of sending still hold it.
 */
export const workReach = z.enum(['outside', 'inside']);
export type WorkReach = z.infer<typeof workReach>;

/** Each name has a factory in work-delivery.registry.ts. */
export const workDeliveryName = z.enum(['table', 'bullmq']);
export type WorkDeliveryName = z.infer<typeof workDeliveryName>;

/** Never free text: it is stored and shown to operators, and an error text may hold a name. */
const code = z.string().regex(/^[a-z][a-z0-9_]{0,59}$/);

/** How a taker's turn ends when it does not throw (a thrown error is one try used). */
export const workEnd = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('done') }),
  /** Meant to wait so long yet: no try used, and its age starts there. */
  z.strictObject({ state: z.literal('planned'), wait_ms: z.int().nonnegative() }),
  /** Refused before it began (a service is busy or away): no try used, the lane rests. */
  z.strictObject({ state: z.literal('later'), code }),
  /** No more tries. */
  z.strictObject({ state: z.literal('failed'), code }),
]);
export type WorkEnd = z.infer<typeof workEnd>;

/** A claimed public.work_items row: what a turn needs. The payload is parsed by its kind's spec. */
export const workItem = z.object({
  id: z.int().positive(),
  kind: z.string(),
  payload: z.unknown(),
  tries: z.int().positive(),
  waits: z.int().nonnegative(),
  token: z.string(),
  code: z.string().nullable(),
  first_due_at: z.iso.datetime({ offset: true }),
});
export type WorkItem = z.infer<typeof workItem>;

/** due_work: an item that may be handed on now. `tries` counts the starts so far. */
export const workDue = workItem.pick({ id: true, kind: true }).extend({
  tries: z.int().nonnegative(),
});
export type WorkDue = z.infer<typeof workDue>;

/** clean_work_items: `late` = ended because nobody could take them in time. */
export const workCleaned = z.object({ late: z.int(), removed: z.int() });
export type WorkCleaned = z.infer<typeof workCleaned>;

/** work_health, per kind: `oldest_due_at` = since when the oldest item that may run waits. */
export const workHealth = z.object({
  kind: z.string(),
  waiting: z.int(),
  held: z.int(),
  failed: z.int(),
  oldest_due_at: z.iso.datetime({ offset: true }).nullable(),
});
export type WorkHealth = z.infer<typeof workHealth>;

const kindList = z.string().transform((s) => s.split(/[\s,]+/).filter(Boolean));

/**
 * user:password@host:port/number, the first and the last part optional. Small letters for the
 * scheme: the client reads REDISS:// as an address without encryption.
 */
const QUEUE_STORE = /^rediss?:\/\/([A-Za-z\d]*:[A-Za-z\d]*@)?[A-Za-z\d.-]+(:\d+)?(\/\d+)?$/;

/**
 * The store of the `bullmq` delivery. Its password is letters and digits: some other signs end
 * the address too early, one stops the client as its lane starts, the store refuses the rest.
 */
export const queueStoreUrl = z.url().regex(QUEUE_STORE);

/** What a delivery needs beyond its name; the app without it does not start. */
export const workDeliverySettings = z.discriminatedUnion('WORK_DELIVERY', [
  z.object({ WORK_DELIVERY: z.literal('table') }),
  z.object({ WORK_DELIVERY: z.literal('bullmq'), WORK_QUEUE_URL: queueStoreUrl }),
]);

export const WORK_SHAPE = {
  /** What hands the rows of work_items to their takers; unset = straight from the table. */
  WORK_DELIVERY: z.preprocess(blankIsUnset, workDeliveryName.default('table')),
  /**
   * The store of `bullmq`, with its password. Never REDIS_URL: that one forgets on purpose. Read as
   * an address only by that delivery: a wrong one must not stop the processes that never use it.
   */
  WORK_QUEUE_URL: z.preprocess(blankIsUnset, z.string().optional()),
  /** Kinds nobody takes: their rows wait. While report.paper is off the old timer prints. */
  WORK_OFF: z.preprocess(blankIsUnset, kindList.default([])),
};
