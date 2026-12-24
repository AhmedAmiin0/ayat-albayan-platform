import { Logger } from '@nestjs/common';
import type {
  TicketLane,
  TicketLaneOptions,
  TicketStore,
} from '@/common/jobs/work/bullmq/ticket-store.port';
import { BullmqTicketLane } from './bullmq-tickets.lane';
import { connectQueueStore } from './queue-store.connect';

/** Tickets in Valkey, handed around by BullMQ. It connects when the first lane opens. */
export class BullmqTicketStore implements TicketStore {
  private connections: ReturnType<typeof connectQueueStore> | undefined;

  constructor(private readonly where: { url: string; prefix?: string | undefined }) {}

  open(options: TicketLaneOptions): TicketLane {
    this.connections ??= connectQueueStore(this.where.url, new Logger('WorkTickets'));
    return new BullmqTicketLane(options, { ...this.connections, prefix: this.where.prefix });
  }

  close(): Promise<void> {
    this.connections?.offers.disconnect();
    this.connections?.takes.disconnect();
    this.connections = undefined;
    return Promise.resolve();
  }
}
