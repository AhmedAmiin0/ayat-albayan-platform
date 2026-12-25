import { stopWithin, type StopOutcome } from '@/common/jobs/shutdown';
import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import type { WorkLane } from '@/common/jobs/work/work.schemas';
import type { WorkTaker } from '@/common/jobs/work/work.types';
import type { OwnLane, RunningLane } from './lane-set.types';

/** The part of a stop in which items in hand may still end; the rest is for giving them back. */
const GRACE = 0.8;

/** A delivery is the lanes of one process, one for each lane that has a taker; adapters say which. */
export class LaneSet implements WorkDelivery {
  private lanes: ReadonlyMap<WorkLane, RunningLane> = new Map();

  constructor(private readonly laneOf: (own: OwnLane) => RunningLane) {}

  start(takers: readonly WorkTaker[]): void {
    const names = new Set(takers.map((t) => t.spec.lane));
    const own = (lane: WorkLane) => takers.filter((t) => Object.is(t.spec.lane, lane));
    this.lanes = new Map(
      [...names].map((lane) => [lane, this.laneOf({ lane, takers: own(lane) })]),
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
