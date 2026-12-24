import type { WorkLane } from '@/common/jobs/work/work.schemas';
import type { WorkStore, WorkTaker } from '@/common/jobs/work/work.types';

/** One lane of one process; `takers` are its open kinds, the most important first. */
export interface LaneTurnsOptions {
  lane: WorkLane;
  takers: readonly WorkTaker[];
  store: WorkStore;
  now: () => Date;
  random: () => number;
}
