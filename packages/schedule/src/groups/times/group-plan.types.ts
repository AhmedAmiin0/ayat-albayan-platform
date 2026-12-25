import type { Occurrence, OccurrenceTiming } from '../../engine';
import type { GroupTimes, PlanRefusal } from './times.schemas';

export interface GroupPlanInput {
  times: GroupTimes;
  /** The first day a lesson may stand on, in `tz`. */
  startsOn: string;
  /** How many lessons, 1 to 60. */
  meetings: number;
  durationMin: number;
  /** The zone the times are written in. */
  tz: string;
}

export interface GroupPlan {
  /** One rule for each distinct time; it ends on the day of its own last lesson. */
  rules: OccurrenceTiming[];
  lessons: Occurrence[];
  /** What is wrong with its lessons among themselves; that the teacher is free is asked apart. */
  refusals: PlanRefusal[];
}
