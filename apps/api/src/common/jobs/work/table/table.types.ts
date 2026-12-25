import type { WorkLane } from '@/common/jobs/work/work.schemas';
import type { WorkStore, WorkTaker } from '@/common/jobs/work/work.types';

export interface TableDeliveryDeps {
  store: WorkStore;
  now?: () => Date;
  random?: () => number;
}

export interface LaneOptions extends Required<TableDeliveryDeps> {
  lane: WorkLane;
  takers: readonly WorkTaker[];
}
