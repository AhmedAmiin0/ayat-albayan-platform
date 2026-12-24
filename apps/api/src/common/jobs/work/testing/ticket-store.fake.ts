import type {
  Ticket,
  TicketLane,
  TicketLaneOptions,
  TicketStore,
} from '@/common/jobs/work/bullmq/ticket-store.port';

// Test helper (not a test): the tickets of one lane in memory. They are handed on when the test
// says so; `silent` = the store does not answer.

export class FakeTicketStore implements TicketStore {
  silent = false;
  readonly tickets: Ticket[] = [];
  readonly limits: number[] = [];
  lanes: TicketLaneOptions[] = [];
  private inHand: Promise<void> | undefined;

  open(options: TicketLaneOptions): TicketLane {
    this.lanes.push(options);
    return {
      offer: (tickets, atOnce) => this.offer(tickets, atOnce),
      close: async () => {
        this.lanes = this.lanes.filter((lane) => lane !== options);
        await this.inHand;
      },
    };
  }

  /** Hands every ticket to the last lane that opened, one after the other. */
  async handOn(): Promise<void> {
    const lane = this.lanes.at(-1);
    for (const ticket of this.tickets.splice(0)) {
      this.inHand = lane?.onTicket(ticket.data);
      await this.inHand;
    }
  }

  close(): Promise<void> {
    return Promise.resolve();
  }

  private offer(tickets: readonly Ticket[], atOnce: number): Promise<void> {
    if (this.silent) return Promise.reject(new Error('store is silent'));
    this.limits.push(atOnce);
    const known = new Set(this.tickets.map((t) => t.id));
    this.tickets.push(...tickets.filter((t) => !known.has(t.id)));
    return Promise.resolve();
  }
}
