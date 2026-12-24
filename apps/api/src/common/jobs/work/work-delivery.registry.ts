import { BullmqDelivery } from './bullmq';
import { BullmqTicketStore } from './bullmq/store';
import { TableDelivery } from './table';
import type { WorkDelivery } from './work-delivery.port';
import type { WorkDeliveryDeps } from './work-delivery.types';
import type { WorkDeliveryName } from './work.schemas';

const DELIVERIES: Record<WorkDeliveryName, (deps: WorkDeliveryDeps) => WorkDelivery> = {
  table: ({ store }) => new TableDelivery({ store }),
  bullmq: ({ store, queueUrl, fills }) => {
    if (queueUrl === undefined) throw new Error('WORK_DELIVERY=bullmq needs WORK_QUEUE_URL');
    return new BullmqDelivery({ store, fills, tickets: new BullmqTicketStore({ url: queueUrl }) });
  },
};

export const deliveryFor = (name: WorkDeliveryName, deps: WorkDeliveryDeps): WorkDelivery =>
  DELIVERIES[name](deps);
