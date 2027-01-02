import { LaneSet } from '@/common/jobs/work/turn';
import { TableLane } from './table-lane';
import type { TableDeliveryDeps } from './table.types';

/**
 * Straight from public.work_items: each lane looks every few seconds and when it is told to. The
 * default, and what every other delivery falls back to; needs nothing but the database.
 */
export class TableDelivery extends LaneSet {
  constructor(deps: TableDeliveryDeps) {
    const all = { now: () => new Date(), random: Math.random, ...deps };
    super((own) => new TableLane({ ...all, ...own }));
  }
}
