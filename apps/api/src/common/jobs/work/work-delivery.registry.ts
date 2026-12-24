import { TableDelivery } from './table';
import type { WorkDelivery } from './work-delivery.port';
import type { WorkDeliveryName } from './work.schemas';
import type { WorkStore } from './work.types';

interface WorkDeliveryDeps {
  store: WorkStore;
}

const DELIVERIES: Record<WorkDeliveryName, (deps: WorkDeliveryDeps) => WorkDelivery> = {
  table: (deps) => new TableDelivery(deps),
};

export const deliveryFor = (name: WorkDeliveryName, deps: WorkDeliveryDeps): WorkDelivery =>
  DELIVERIES[name](deps);
