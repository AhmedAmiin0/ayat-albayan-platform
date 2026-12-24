import type { WorkStore } from '@/common/jobs/work/work.types';

export interface TableDeliveryDeps {
  store: WorkStore;
  now?: () => Date;
  random?: () => number;
}
