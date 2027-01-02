import type { RouteOwner as PipelineBase } from '@ab/catalog';
import type { ClockCycle } from '@ab/time';

/** crm_pipeline_enabled and the viewer's keys; off or unknown grants nothing. */
export interface PipelineAccess {
  on: boolean;
  base: PipelineBase | null;
  read: boolean;
  move: boolean;
  inbox: boolean;
  me: string | null;
}

/** How times are worded: the viewer's zone and clock, and the server's now. */
export interface PipelineClock {
  tz: string;
  cycle: ClockCycle;
  now: Date;
}

/** The pipeline base roles: a teacher or an assistant never reaches it. */
export type { PipelineBase };
