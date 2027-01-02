import type { WorkLane } from '@/common/jobs/work/work.schemas';

/** A note that says «look at this item». The row is the truth, so a lost note costs seconds. */
export interface Ticket {
  /** The item in its present try: offered twice, it is one ticket. */
  id: string;
  data: { item: number };
  /** 1 = its kind goes first. */
  rank: number;
}

export interface TicketLaneOptions {
  lane: WorkLane;
  /** How many tickets this process takes at once. */
  atOnce: number;
  /** One ticket, as it was stored; resolves when its turn is over. */
  onTicket(data: unknown): Promise<void>;
}

export interface TicketLane {
  /**
   * Writes the lane's limit over all processes and adds the tickets that are not there yet.
   * Rejects within seconds when the store does not answer.
   */
  offer(tickets: readonly Ticket[], atOnce: number): Promise<void>;
  /**
   * true: this process takes no further ticket until it hears false; what is in hand goes on. One
   * that was waited for already may still come: it is spent, and the next round offers it again.
   * A lane that was just opened takes nothing before its first false: the process may still be
   * loading what its work needs.
   */
  hold(is: boolean): void;
  /** Takes no further ticket; resolves when what is in hand is over and the store is let go of. */
  close(): Promise<void>;
}

/** The place where processes share tickets. Losing all of it loses no work. */
export interface TicketStore {
  open(options: TicketLaneOptions): TicketLane;
}
