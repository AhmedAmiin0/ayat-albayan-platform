import type {
  TicketLane,
  TicketLaneOptions,
  TicketStore,
} from '@/common/jobs/work/bullmq/ticket-store.port';
import { BullmqTicketLane } from './bullmq-tickets.lane';
import type { QueueStoreAddress } from './queue-store.types';

/** Tickets in Valkey, handed around by BullMQ. */
export class BullmqTicketStore implements TicketStore {
  constructor(private readonly where: QueueStoreAddress) {}

  open(options: TicketLaneOptions): TicketLane {
    return new BullmqTicketLane(options, this.where);
  }
}
