import { Ticker } from '@/common/jobs/ticker';
import { AT_ONCE } from '@/common/jobs/work/lanes';
import { LaneTurns } from '@/common/jobs/work/turn';
import type { WorkDue } from '@/common/jobs/work/work.schemas';
import type { BullmqLaneOptions } from './bullmq.types';
import type { TicketLane } from './ticket-store.port';
import { itemOf, ticketsOf } from './tickets';

// poll: items become due by time, and a «look now» may get lost.
const TIMING = { firstMs: 5_000, everyMs: 5_000 } as const;
/** Tickets a round offers at most: the rest waits as rows, so the store never fills up. */
const WINDOW = 500;

/**
 * One lane of one process: the filling process turns due rows into tickets, and every process
 * works the tickets it gets. A round that the ticket store does not answer takes from the table.
 */
export class BullmqLane {
  private readonly turns: LaneTurns;
  private readonly ticker: Ticker;
  private readonly tickets: TicketLane;

  constructor(private readonly opts: BullmqLaneOptions) {
    const { lane, tickets } = opts;
    this.turns = new LaneTurns(opts);
    const run = () => this.round();
    this.ticker = new Ticker({ name: `WorkJob:${lane}`, ...TIMING, run });
    const onTicket = (data: unknown) => this.work(data);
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
    if (due.length === 0 || (await this.offered(due))) return;
    if (await this.another()) void this.ticker.kick();
  }

  /**
   * A ticket whose item is over is worth any other that is due. With nothing to take (the lane is
   * full elsewhere) or after a refusal, the tickets stay for others until the next round.
   */
  private async work(data: unknown): Promise<void> {
    const took = (await this.turns.take(itemOf(data))) || (await this.another());
    if (!took || this.turns.resting) this.tickets.hold(true);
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

  private offered(due: readonly WorkDue[]): Promise<boolean> {
    const offer = this.tickets.offer(ticketsOf(due, this.turns.kinds), AT_ONCE[this.opts.lane]);
    return offer.then(
      () => true,
      () => false,
    );
  }
}
