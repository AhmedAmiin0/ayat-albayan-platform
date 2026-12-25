import { stopWithin, type StopOutcome } from '@/common/jobs/shutdown';
import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import type { WorkLane } from '@/common/jobs/work/work.schemas';
import type { WorkTaker } from '@/common/jobs/work/work.types';
import { TableLane } from './table-lane';
import type { TableDeliveryDeps } from './table.types';

/** The part of a stop in which items in hand may still end; the rest is for giving them back. */
const GRACE = 0.8;

/** The takers of each lane, in the order they came: the most important first. */
function byLane(takers: readonly WorkTaker[]): ReadonlyMap<WorkLane, readonly WorkTaker[]> {
  const lanes = new Map<WorkLane, WorkTaker[]>();
  for (const taker of takers) {
    const { lane } = taker.spec;
    lanes.set(lane, [...(lanes.get(lane) ?? []), taker]);
  }
  return lanes;
}

/**
 * Straight from public.work_items: each lane looks every few seconds and when it is told to. The
 * default, and what every other delivery falls back to; needs nothing but the database.
 */
export class TableDelivery implements WorkDelivery {
  private lanes: ReadonlyMap<WorkLane, TableLane> = new Map();
  private readonly deps: Required<TableDeliveryDeps>;

  constructor(deps: TableDeliveryDeps) {
    this.deps = { now: () => new Date(), random: Math.random, ...deps };
  }

  start(takers: readonly WorkTaker[]): void {
    const lanes = [...byLane(takers)];
    this.lanes = new Map(
      lanes.map(([lane, own]) => [lane, new TableLane({ ...this.deps, lane, takers: own })]),
    );
    for (const lane of this.lanes.values()) lane.start();
  }

  stop(withinMs: number): Promise<StopOutcome> {
    const lanes = [...this.lanes.values()];
    this.lanes = new Map();
    const stop = () => Promise.all(lanes.map((lane) => lane.stop(withinMs * GRACE)));
    return stopWithin({ stop }, withinMs);
  }

  look(lane: WorkLane): Promise<void> {
    return this.lanes.get(lane)?.look() ?? Promise.resolve();
  }
}
