import type {
  TicketLane,
  TicketLaneOptions,
  TicketStore,
} from '@/common/jobs/work/bullmq/ticket-store.port';
import { BullmqTicketLane } from './bullmq-tickets.lane';
import type { QueueLibrary, QueueStoreAddress } from './queue-store.types';

/** Tickets in Valkey, handed around by BullMQ. */
export class BullmqTicketStore implements TicketStore {
  constructor(
    private readonly where: QueueStoreAddress,
    private readonly library: QueueLibrary,
  ) {}

  open(options: TicketLaneOptions): TicketLane {
    return new BullmqTicketLane(options, this.where, this.library);
  }
}

/**
 * Loads the library (≈ 14 MB) here and not with the app, which does without it by default. By its
 * own name: the bundle would load it at the start through an `import()` of a file of ours.
 */
export const ticketStoreAt = async (where: QueueStoreAddress): Promise<TicketStore> =>
  new BullmqTicketStore(where, await import('bullmq'));
