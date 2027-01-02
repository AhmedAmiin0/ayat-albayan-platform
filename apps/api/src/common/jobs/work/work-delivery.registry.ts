import { BullmqDelivery } from './bullmq';
import { ticketStoreAt } from './bullmq/store';
import { TableDelivery } from './table';
import type { WorkDelivery } from './work-delivery.port';
import type { WorkDeliveryDeps } from './work-delivery.types';
import { queueStoreUrl, type WorkDeliveryName } from './work.schemas';

/** Its own text: the library's error would show the value, and the value holds a password. */
const NO_STORE =
  'WORK_DELIVERY=bullmq needs WORK_QUEUE_URL, redis:// or rediss://, its password only letters and digits';

type Factory = (deps: WorkDeliveryDeps) => Promise<WorkDelivery>;

const DELIVERIES: Record<WorkDeliveryName, Factory> = {
  table: ({ store }) => Promise.resolve(new TableDelivery({ store })),
  bullmq: async ({ store, queueUrl, fills }) => {
    const { data: url } = queueStoreUrl.safeParse(queueUrl);
    if (url === undefined) throw new Error(NO_STORE);
    return new BullmqDelivery({ store, fills, tickets: await ticketStoreAt({ url }) });
  },
};

export const deliveryFor = (
  name: WorkDeliveryName,
  deps: WorkDeliveryDeps,
): Promise<WorkDelivery> => DELIVERIES[name](deps);
