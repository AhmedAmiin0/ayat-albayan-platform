import type {
  Ticket,
  TicketLane,
  TicketLaneOptions,
  TicketStore,
} from '@/common/jobs/work/bullmq/ticket-store.port';

// Test helper (not a test): the tickets of one lane in memory. They are handed on when the test
// says so; `silent` = the store does not answer. As in a real store, a closed lane offers nothing.

export class FakeTicketStore implements TicketStore {
  silent = false;
  readonly tickets: Ticket[] = [];
  readonly limits: number[] = [];
  lanes: TicketLaneOptions[] = [];
  private readonly held = new Set<TicketLaneOptions>();
  private inHand: Promise<void> | undefined;

  open(options: TicketLaneOptions): TicketLane {
    this.lanes.push(options);
    this.held.add(options);
    return {
      offer: (tickets, atOnce) =>
        this.lanes.includes(options)
          ? this.offer(tickets, atOnce)
          : Promise.reject(new Error('closed')),
      hold: (is) => void (is ? this.held.add(options) : this.held.delete(options)),
      close: async () => {
        this.lanes = this.lanes.filter((lane) => lane !== options);
        await this.inHand;
      },
    };
  }

  /** Adds those that are not there yet, whoever offers them. */
  put(tickets: readonly Ticket[]): void {
    const known = new Set(this.tickets.map((t) => t.id));
    this.tickets.push(...tickets.filter((t) => !known.has(t.id)));
  }

  /** Hands the tickets on, one after the other; those that no lane takes stay. */
  async handOn(): Promise<void> {
    let lane = this.taking();
    while (lane && this.tickets.length > 0) {
      this.inHand = lane.onTicket(this.tickets.shift()?.data);
      await this.inHand;
      lane = this.taking();
    }
  }

  /** The last lane that opened and is not on hold. */
  private taking(): TicketLaneOptions | undefined {
    return this.lanes.findLast((lane) => !this.held.has(lane));
  }

  private offer(tickets: readonly Ticket[], atOnce: number): Promise<void> {
    if (this.silent) return Promise.reject(new Error('store is silent'));
    this.limits.push(atOnce);
    this.put(tickets);
    return Promise.resolve();
  }
}
