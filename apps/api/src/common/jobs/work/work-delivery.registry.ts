import { BullmqDelivery } from './bullmq';
import { BullmqTicketStore } from './bullmq/store';
import { TableDelivery } from './table';
import type { WorkDelivery } from './work-delivery.port';
import type { WorkDeliveryDeps } from './work-delivery.types';
import { queueStoreUrl, type WorkDeliveryName } from './work.schemas';

/** Its own text: the library's error would show the value, and the value holds a password. */
const NO_STORE =
  'WORK_DELIVERY=bullmq needs WORK_QUEUE_URL, redis:// or rediss://, its password only letters and digits';

const DELIVERIES: Record<WorkDeliveryName, (deps: WorkDeliveryDeps) => WorkDelivery> = {
  table: ({ store }) => new TableDelivery({ store }),
  bullmq: ({ store, queueUrl, fills }) => {
    const { data: url } = queueStoreUrl.safeParse(queueUrl);
    if (url === undefined) throw new Error(NO_STORE);
    return new BullmqDelivery({ store, fills, tickets: new BullmqTicketStore({ url }) });
  },
};

export const deliveryFor = (name: WorkDeliveryName, deps: WorkDeliveryDeps): WorkDelivery =>
  DELIVERIES[name](deps);
