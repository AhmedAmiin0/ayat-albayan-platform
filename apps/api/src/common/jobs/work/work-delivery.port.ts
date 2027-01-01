import type { StopOutcome } from '@/common/jobs/shutdown';
import type { WorkLane } from './work.schemas';
import type { WorkTaker } from './work.types';

/**
 * The working side: hands the rows of work_items to their takers. The row is the truth whatever
 * delivers it, so a delivery may lose everything it holds itself. Every adapter passes the
 * contracts in testing/ (work-tries, work-lanes, work-rests).
 */
export interface WorkDelivery {
  /** The takers whose kinds are open, the most important of a lane first. */
  start(takers: readonly WorkTaker[]): void;
  /** Takes nothing new; what cannot end in time is given back without a try used. */
  stop(withinMs: number): Promise<StopOutcome>;
  /**
   * Take what is due now. Never throws. Resolves when this process has nothing more to take, or,
   * where tickets carry the work, once they are offered: the work itself may still go on.
   */
  look(lane: WorkLane): Promise<void>;
}
