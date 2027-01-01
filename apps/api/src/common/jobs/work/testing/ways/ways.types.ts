import type { TableDeliveryDeps } from '@/common/jobs/work/table/table.types';
import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import type { AppRole } from '@/config/role/app-role';

export interface Way {
  name: string;
  /** «all» is the worker without its wait for the lease. */
  role: AppRole;
  /** How often the store is asked what is due before the first claim. */
  asks: number;
  make: (deps: Pick<TableDeliveryDeps, 'store' | 'now'>) => WorkDelivery;
}
