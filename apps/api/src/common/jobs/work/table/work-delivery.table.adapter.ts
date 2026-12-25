import { stopWithin, type StopOutcome } from '@/common/jobs/shutdown';
import { LaneSet } from '@/common/jobs/work/turn';
import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import type { WorkLane } from '@/common/jobs/work/work.schemas';
import type { WorkTaker } from '@/common/jobs/work/work.types';
import { TableLane } from './table-lane';
import type { TableDeliveryDeps } from './table.types';

/**
 * Straight from public.work_items: each lane looks every few seconds and when it is told to. The
 * default, and what every other delivery falls back to; needs nothing but the database.
 */
export class TableDelivery implements WorkDelivery {
  private readonly lanes: LaneSet;

  constructor(deps: TableDeliveryDeps) {
    const all = { now: () => new Date(), random: Math.random, ...deps };
    this.lanes = new LaneSet((own) => new TableLane({ ...all, ...own }));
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
