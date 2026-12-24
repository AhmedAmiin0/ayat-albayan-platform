import { setTimeout as sleep } from 'node:timers/promises';
import { Logger } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import type { Redis } from 'ioredis';
import type {
  Ticket,
  TicketLane,
  TicketLaneOptions,
} from '@/common/jobs/work/bullmq/ticket-store.port';
import { STORE_LIMIT_MS } from './queue-store.connect';

/** A new main version of the library gets a new prefix and an empty store: nothing is converted. */
const PREFIX = 'ab:work:6';

interface Connections {
  offers: Redis;
  takes: Redis;
  prefix?: string | undefined;
}

const noop = (): void => undefined;

/** The store's answer, or an error once it takes too long; what comes later is dropped. */
async function answer<T>(work: Promise<T>): Promise<T> {
  const over = new AbortController();
  const late = sleep(STORE_LIMIT_MS, undefined, { signal: over.signal }).then(() => {
    throw new Error('the queue store does not answer');
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    over.abort();
  }
}

/**
 * One lane as a BullMQ queue and this process's worker on it. BullMQ only hands tickets around:
 * it never repeats one by itself (tries belong to the row), and a ticket is gone once it was read.
 */
export class BullmqTicketLane implements TicketLane {
  private readonly log = new Logger('WorkTickets');
  private readonly queue: Queue;
  private readonly worker: Worker;
  private readonly inHand = new Set<Promise<void>>();
  private closing = false;

  constructor(
    private readonly lane: TicketLaneOptions,
    private readonly connections: Connections,
  ) {
    const { offers, takes, prefix = PREFIX } = connections;
    this.queue = new Queue(lane.lane, { connection: offers, prefix });
    this.worker = new Worker(lane.lane, (job) => this.work(job.data), {
      connection: takes,
      prefix,
      concurrency: lane.atOnce,
      maxStalledCount: 0,
    });
    this.queue.on('error', noop);
    this.worker.on('error', (error) => this.tell(error));
    this.worker.on('failed', (_job, error) => this.tell(error));
  }

  async offer(tickets: readonly Ticket[], atOnce: number): Promise<void> {
    if (this.connections.offers.status !== 'ready') throw new Error('the queue store is away');
    await answer(this.write(tickets, atOnce));
  }

  async close(): Promise<void> {
    this.closing = true;
    const told = this.worker.pause();
    told.catch(noop);
    await Promise.allSettled(this.inHand);
    // The store hears that each ticket is over: an open one would keep its place in the lane.
    if (this.reached) await answer(told).catch(noop);
    await this.worker.close(true);
    await this.queue.close().catch(noop);
  }

  private async write(tickets: readonly Ticket[], atOnce: number): Promise<void> {
    await this.queue.setGlobalConcurrency(atOnce);
    await this.queue.addBulk(
      tickets.map(({ id, data, rank }) => ({
        name: this.lane.lane,
        data,
        opts: { jobId: id, priority: rank, removeOnComplete: true, removeOnFail: true },
      })),
    );
  }

  private async work(data: unknown): Promise<void> {
    if (this.closing) return;
    const turn = this.lane.onTicket(data);
    this.inHand.add(turn);
    try {
      await turn;
    } finally {
      this.inHand.delete(turn);
    }
  }

  private get reached(): boolean {
    return this.connections.takes.status === 'ready';
  }

  /** While the store is away every command fails; that is told once, where it connects. */
  private tell(error: Error): void {
    if (this.reached) this.log.warn(error.message);
  }
}
