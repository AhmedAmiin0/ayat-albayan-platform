import { LaneSet } from '@/common/jobs/work/turn';
import { BullmqLane } from './bullmq-lane';
import type { BullmqDeliveryDeps } from './bullmq.types';

/**
 * Several processes share the rows of public.work_items: one of them offers what is due as
 * tickets, all of them take. Claims, limits and tries stay in the table, so a store that is away,
 * empty or wrong costs time and never an item.
 */
export class BullmqDelivery extends LaneSet {
  constructor(deps: BullmqDeliveryDeps) {
    const all = { now: () => new Date(), random: Math.random, ...deps };
    super((own) => new BullmqLane({ ...all, ...own }));
  }
}
