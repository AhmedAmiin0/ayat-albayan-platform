import { setTimeout as sleep } from 'node:timers/promises';
import { errorMessage } from '@ab/core';
import { Logger } from '@nestjs/common';
import type { Queue, Worker } from 'bullmq';
import type {
  Ticket,
  TicketLane,
  TicketLaneOptions,
} from '@/common/jobs/work/bullmq/ticket-store.port';
import { connectQueueStore, STORE_LIMIT_MS } from './queue-store.connect';
import type { QueueLibrary, QueueStoreAddress } from './queue-store.types';
import { ToldOnce } from './told-once';

/** A new main version of the library gets a new prefix and an empty store: nothing is converted. */
const PREFIX = 'ab:work:6';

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
 * Its connections are its own: a lane that ends late takes nothing from the one after it.
 */
export class BullmqTicketLane implements TicketLane {
  private readonly offers = new ToldOnce(new Logger('WorkTickets'));
  private readonly takes = new ToldOnce(new Logger('WorkTickets'));
  private readonly queue: Queue;
  private readonly worker: Worker;
  private readonly inHand = new Set<Promise<void>>();
  private readonly connections: ReturnType<typeof connectQueueStore>;
  private begun = false;
  private closing = false;

  constructor(
    private readonly lane: TicketLaneOptions,
    { url, prefix = PREFIX }: QueueStoreAddress,
    library: QueueLibrary,
  ) {
    this.connections = connectQueueStore(url, new Logger('WorkTickets'));
    const { offers, takes } = this.connections;
    // Its check of the store's version is made once: one late answer would end every later offer.
    this.queue = new library.Queue(lane.lane, {
      connection: offers,
      prefix,
      skipVersionCheck: true,
    });
    this.worker = new library.Worker(lane.lane, (job) => this.work(job.data), {
      connection: takes,
      prefix,
      concurrency: lane.atOnce,
      maxStalledCount: 0,
      autorun: false,
    });
    this.queue.on('error', noop);
    this.worker.on('completed', () => this.takes.over());
    this.worker.on('error', (error) => this.troubled(error.message));
    this.worker.on('failed', (_job, error) => this.troubled(error.message));
  }

  async offer(tickets: readonly Ticket[], atOnce: number): Promise<void> {
    if (this.connections.offers.status !== 'ready') throw new Error('the queue store is away');
    try {
      await answer(this.write(tickets, atOnce));
    } catch (error) {
      this.offers.warn(`no ticket offered, work goes on from the table: ${String(error)}`);
      throw error;
    }
    this.offers.over();
  }

  hold(is: boolean): void {
    if (this.closing) return;
    const told = this.begun ? this.toldTo(is) : this.begin(is);
    told.catch(noop);
  }

  async close(): Promise<void> {
    this.closing = true;
    this.worker.pause(true).catch(noop);
    await Promise.allSettled(this.inHand);
    const { reached } = this;
    // The store hears that each ticket is over: an open one would keep its place in the lane.
    const told = this.worker.close(!reached);
    told.catch(noop);
    if (reached) await answer(told).catch(noop);
    await this.queue.close().catch(noop);
    this.connections.offers.disconnect();
    this.connections.takes.disconnect();
  }

  private toldTo(hold: boolean): Promise<void> {
    return hold ? this.worker.pause(true) : this.worker.resume();
  }

  /** `run` and not `resume`, which would start it as well but let its error go unheard. */
  private async begin(hold: boolean): Promise<void> {
    if (hold) return;
    this.begun = true;
    await this.worker.run().catch((error: unknown) => this.troubled(errorMessage(error)));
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

  /**
   * BullMQ asks a store that refuses again without a break, so this process takes nothing until the
   * next round lets it go on. While the store is away that is told once, where it connects.
   */
  private troubled(why: string): void {
    if (!this.reached) return;
    this.takes.warn(why);
    this.hold(true);
  }
}
