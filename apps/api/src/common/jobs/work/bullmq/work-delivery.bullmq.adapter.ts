import { stopWithin, type StopOutcome } from '@/common/jobs/shutdown';
import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import type { WorkLane } from '@/common/jobs/work/work.schemas';
import type { WorkTaker } from '@/common/jobs/work/work.types';
import { BullmqLane } from './bullmq-lane';
import type { BullmqDeliveryDeps } from './bullmq.types';

/** The part of a stop in which items in hand may still end; the rest is for giving them back. */
const GRACE = 0.8;

/**
 * Several processes share the rows of public.work_items: one of them offers what is due as
 * tickets, all of them take. Claims, limits and tries stay in the table, so a store that is away,
 * empty or wrong costs time and never an item.
 */
export class BullmqDelivery implements WorkDelivery {
  private lanes: ReadonlyMap<WorkLane, BullmqLane> = new Map();
  private readonly deps: Required<BullmqDeliveryDeps>;

  constructor(deps: BullmqDeliveryDeps) {
    this.deps = { now: () => new Date(), random: Math.random, ...deps };
  }

  start(takers: readonly WorkTaker[]): void {
    const lanes = new Set(takers.map((t) => t.spec.lane));
    const own = (lane: WorkLane) => takers.filter((t) => Object.is(t.spec.lane, lane));
    const laneOf = (lane: WorkLane) => new BullmqLane({ ...this.deps, lane, takers: own(lane) });
    this.lanes = new Map([...lanes].map((lane) => [lane, laneOf(lane)]));
    for (const lane of this.lanes.values()) lane.start();
  }

  stop(withinMs: number): Promise<StopOutcome> {
    const lanes = [...this.lanes.values()];
    this.lanes = new Map();
    const stop = async () => {
      await Promise.all(lanes.map((lane) => lane.stop(withinMs * GRACE)));
      await this.deps.tickets.close();
    };
    return stopWithin({ stop }, withinMs);
  }

  look(lane: WorkLane): Promise<void> {
    return this.lanes.get(lane)?.look() ?? Promise.resolve();
  }
}
