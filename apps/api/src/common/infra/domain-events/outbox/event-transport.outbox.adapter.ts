import { errorMessage } from '@ab/core';
import { randomUUID } from 'node:crypto';
import { parseDomainEvent } from '@ab/shared';
import { Ticker } from '@/common/jobs';
import { runHandler } from '@/common/infra/domain-events/event-handlers';
import type { EventHandlers } from '@/common/infra/domain-events/event-handlers.types';
import type {
  DrainSummary,
  EventTransport,
} from '@/common/infra/domain-events/event-transport.port';
import { oldestFirst } from './outbox-order';
import { MAX_ATTEMPTS, retryDelayMs, settleFailure } from './outbox-retry';
import { z } from 'zod';
import { drainCounterSchema, settleStateSchema, type OutboxRow } from './outbox.schemas';
import type { OutboxStore, OutboxTransportOptions, Settled } from './outbox.types';

const EMPTY: DrainSummary = { claimed: 0, done: 0, retried: 0, parked: 0 };
const COUNTER = z.record(settleStateSchema, drainCounterSchema).readonly().decode({
  done: 'done',
  retry: 'retried',
  parked: 'parked',
});
const DEFAULTS: Required<OutboxTransportOptions> = {
  retry: { maxAttempts: MAX_ATTEMPTS, delayMs: retryDelayMs },
  now: () => new Date(),
  staleMs: 5 * 60_000,
  batch: 25,
  maxPasses: 40,
};
// poll: the ticker is the delivery itself, so an event needs nothing but Postgres; the partial due
// index keeps an empty tick to one index probe. First run late: every API test boots AppModule.
const TIMING = { firstMs: 30_000, everyMs: 5_000 };

const summarize = (results: readonly Settled[]): DrainSummary =>
  results.reduce((sum, r) => ({ ...sum, [COUNTER[r.state]]: sum[COUNTER[r.state]] + 1 }), {
    ...EMPTY,
    claimed: results.length,
  });

const add = (a: DrainSummary, b: DrainSummary): DrainSummary => ({
  claimed: a.claimed + b.claimed,
  done: a.done + b.done,
  retried: a.retried + b.retried,
  parked: a.parked + b.parked,
});

const done = (id: string): Settled => ({ id, state: 'done', at: null, error: null });
const parked = (id: string, error: string): Settled => ({ id, state: 'parked', at: null, error });

/**
 * Claims due outbox rows, parses each with the catalogue, runs its handler and records the
 * outcome for the whole batch in one write. An event that cannot parse is parked at once: a
 * retry cannot fix it. A crash before the finish leaves the claim to go stale and the row is
 * delivered again, which is why handlers are idempotent by event id.
 */
export class OutboxTickerTransport implements EventTransport {
  private handlers: EventHandlers | null = null;
  private readonly passes = new Set<Promise<DrainSummary>>();
  private readonly ticker = new Ticker({
    name: 'DomainEventsJob',
    ...TIMING,
    run: () => this.drainOnce(),
  });
  private readonly opts: Required<OutboxTransportOptions>;

  constructor(
    private readonly store: OutboxStore,
    options: OutboxTransportOptions = {},
  ) {
    this.opts = { ...DEFAULTS, ...options };
  }

  start(handlers: EventHandlers): void {
    this.handlers = handlers;
    this.ticker.start();
  }

  async stop(): Promise<void> {
    this.handlers = null;
    await Promise.allSettled([this.ticker.stop(), ...this.passes]);
  }

  drainOnce(): Promise<DrainSummary> {
    const handlers = this.handlers;
    if (handlers === null) return Promise.resolve(EMPTY);
    const pass = this.drainBatches(handlers, this.opts.maxPasses);
    const forget = () => this.passes.delete(pass);
    this.passes.add(pass);
    pass.then(forget, forget);
    return pass;
  }

  /** Batch after batch while each comes back full, up to `left` batches, until stopped. */
  private async drainBatches(handlers: EventHandlers, left: number): Promise<DrainSummary> {
    const one = await this.pass(handlers);
    const more = one.claimed >= this.opts.batch && this.handlers !== null && left > 1;
    return more ? add(one, await this.drainBatches(handlers, left - 1)) : one;
  }

  private async pass(handlers: EventHandlers): Promise<DrainSummary> {
    const token = randomUUID();
    const staleBefore = new Date(this.opts.now().getTime() - this.opts.staleMs);
    const claim = { limit: this.opts.batch, token, staleBefore };
    const rows = oldestFirst(await this.store.claim(claim));
    if (rows.length === 0) return EMPTY;
    const results: Settled[] = [];
    // One at a time, oldest first: handlers see events in the order they happened.
    for (const row of rows) results.push(await this.deliver(row, handlers));
    await this.store.finish(token, results);
    return summarize(results);
  }

  private deliver(row: OutboxRow, handlers: EventHandlers): Promise<Settled> {
    const parsed = parseDomainEvent(row);
    if (!parsed.ok) return Promise.resolve(parked(row.id, parsed.reason));
    const { event } = parsed;
    const settle = { ...this.opts.retry, now: this.opts.now };
    return runHandler(handlers, event.kind, event).then(
      () => done(row.id),
      (e: unknown) => settleFailure(row, errorMessage(e), settle),
    );
  }
}
