import type { LaneTurnsOptions } from '@/common/jobs/work/turn';
import type { WorkStore } from '@/common/jobs/work/work.types';
import type { TicketStore } from './ticket-store.port';

export interface BullmqDeliveryDeps {
  store: WorkStore;
  tickets: TicketStore;
  /** Offers what is due; false in a process that only takes. */
  fills: boolean;
  now?: () => Date;
  random?: () => number;
}

export interface BullmqLaneOptions extends LaneTurnsOptions {
  tickets: TicketStore;
  fills: boolean;
}
