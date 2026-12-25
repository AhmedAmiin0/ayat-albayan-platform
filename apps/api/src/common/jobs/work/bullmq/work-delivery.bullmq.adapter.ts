import { stopWithin, type StopOutcome } from '@/common/jobs/shutdown';
import { LaneSet } from '@/common/jobs/work/turn';
import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import type { WorkLane } from '@/common/jobs/work/work.schemas';
import type { WorkTaker } from '@/common/jobs/work/work.types';
import { BullmqLane } from './bullmq-lane';
import type { BullmqDeliveryDeps } from './bullmq.types';

/**
 * Several processes share the rows of public.work_items: one of them offers what is due as
 * tickets, all of them take. Claims, limits and tries stay in the table, so a store that is away,
 * empty or wrong costs time and never an item.
 */
export class BullmqDelivery implements WorkDelivery {
  private readonly lanes: LaneSet;

  constructor(deps: BullmqDeliveryDeps) {
    const all = { now: () => new Date(), random: Math.random, ...deps };
    this.lanes = new LaneSet((own) => new BullmqLane({ ...all, ...own }));
  }

  start(takers: readonly WorkTaker[]): void {
    this.lanes.start(takers);
  }

  stop(withinMs: number): Promise<StopOutcome> {
    return stopWithin({ stop: () => this.lanes.stop(withinMs) }, withinMs);
  }

  look(lane: WorkLane): Promise<void> {
    return this.lanes.look(lane);
  }
}
