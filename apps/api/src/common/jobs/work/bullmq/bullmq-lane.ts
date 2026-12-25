import { errorMessage } from '@ab/core';
import { Ticker } from '@/common/jobs/ticker';
import { AT_ONCE } from '@/common/jobs/work/lanes';
import { LaneTurns } from '@/common/jobs/work/turn';
import type { WorkDue } from '@/common/jobs/work/work.schemas';
import type { BullmqLaneOptions } from './bullmq.types';
import type { Ticket, TicketLane } from './ticket-store.port';
import { itemOf, ticketsOf } from './tickets';

// poll: items become due by time, and a «look now» may get lost.
const TIMING = { firstMs: 5_000, everyMs: 5_000 } as const;
/** Tickets a round offers at most: the rest waits as rows, so the store never fills up. */
const WINDOW = 500;
/** More than a round: an offer that stands this long is taken by nobody who gets it done. */
const PATIENCE_MS = 8_000;

/**
 * One lane of one process: the filling process turns due rows into tickets, and every process
 * works the tickets it gets. A round that the ticket store does not answer takes from the table.
 */
export class BullmqLane {
  private readonly turns: LaneTurns;
  private readonly ticker: Ticker;
  private readonly tickets: TicketLane;
  /** Why a ticket broke off since the last round, which only offers and would look well. */
  private broke: string | undefined;
  /** What the last round offered first, and since when it is the first. */
  private first: { id?: string; since: number } = { since: 0 };

  constructor(private readonly opts: BullmqLaneOptions) {
    const { lane, tickets } = opts;
    this.turns = new LaneTurns(opts);
    const run = () => this.round();
    this.ticker = new Ticker({ name: `WorkJob:${lane}`, ...TIMING, run });
    const onTicket = (data: unknown) => this.onTicket(data);
    this.tickets = tickets.open({ lane, atOnce: AT_ONCE[lane], onTicket });
  }

  start(): void {
    this.ticker.start();
  }

  look(): Promise<void> {
    return this.ticker.kick();
  }

  /** What is in hand may end within `graceMs`; then it is given back. No round follows. */
  async stop(graceMs: number): Promise<void> {
    const timer = setTimeout(() => this.turns.cut(), graceMs);
    await Promise.all([this.ticker.stop(), this.tickets.close()]);
    clearTimeout(timer);
    await this.turns.emptied();
  }

  private async round(): Promise<void> {
    const rests = this.turns.resting;
    this.tickets.hold(rests);
    const due = await this.due();
    if (rests || due.length === 0) await this.turns.emptied();
    if ((await this.mustHelp(due)) && (await this.another())) void this.ticker.kick();
    this.admit();
  }

  /**
   * Offers what is due. A round takes from the table itself when the store does not answer, or
   * when its first offer stands: the lane is full elsewhere, or another process gets every ticket
   * and every claim is refused. Only a claim of its own tells which, and the admins see only the
   * heartbeat of the process that fills.
   */
  private async mustHelp(due: readonly WorkDue[]): Promise<boolean> {
    const tickets = ticketsOf(due, this.turns.kinds);
    const stands = this.stands(tickets[0]?.id);
    return tickets.length > 0 && (!(await this.offered(tickets)) || stands);
  }

  /** Also when the clock was set back by more: one needless claim, not a check that sleeps. */
  private stands(id: string | undefined): boolean {
    const now = this.opts.now().getTime();
    if (id !== this.first.id) this.first = { id, since: now };
    return Math.abs(now - this.first.since) >= PATIENCE_MS;
  }

  /** Once only: whether the database is well again shows in the next claim. */
  private admit(): void {
    const { broke } = this;
    this.broke = undefined;
    if (broke !== undefined) throw new Error(`a ticket broke off: ${broke}`);
  }

  /**
   * A ticket whose item is over is worth any other that is due. With nothing to take (the lane is
   * full elsewhere) or after a refusal, the tickets stay for others until the next round.
   */
  private async work(data: unknown): Promise<void> {
    const took = (await this.turns.take(itemOf(data))) || (await this.another());
    if (!took || this.turns.resting) this.tickets.hold(true);
  }

  private onTicket(data: unknown): Promise<void> {
    return this.work(data).catch((e: unknown) => {
      this.broke = errorMessage(e);
      throw e;
    });
  }

  /** Any item that is due, but none that begins while the lane stops: closing breaks its offers. */
  private another(): Promise<boolean> {
    return this.ticker.stopping ? Promise.resolve(false) : this.turns.take();
  }

  /** Asked while this process rests, too: another one may be well. */
  private due(): Promise<WorkDue[]> {
    if (!this.opts.fills) return Promise.resolve([]);
    return this.opts.store.due({ kinds: this.turns.kinds, limit: WINDOW });
  }

  private offered(tickets: readonly Ticket[]): Promise<boolean> {
    return this.tickets.offer(tickets, AT_ONCE[this.opts.lane]).then(
      () => true,
      () => false,
    );
  }
}
