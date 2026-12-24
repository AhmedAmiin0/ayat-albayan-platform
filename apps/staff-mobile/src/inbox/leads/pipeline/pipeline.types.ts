import type { RouteOwner as PipelineBase } from '@ab/catalog';
import type { ClockCycle } from '@ab/time';
import type { ReactNode } from 'react';
import type { PipelineParams } from './pipeline-params.schemas';

/** crm_pipeline_enabled and the viewer's keys; off or unknown grants nothing. */
export interface PipelineAccess {
  on: boolean;
  base: PipelineBase | null;
  read: boolean;
  move: boolean;
  inbox: boolean;
  /** contacts.read: deals need it beside pipeline.read. */
  contacts: boolean;
  /** crm_pipeline_source is custom: the deal view instead of the lead statuses. */
  custom: boolean;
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

/** What the conversations screen hands the pipeline view: the switcher and the route's picks. */
export interface PipelineViewProps {
  /** The view switcher of the conversations screen; null when this view stands alone. */
  switcher: ReactNode;
  params: PipelineParams;
  onParams: (patch: PipelineParams) => void;
}

/** Looks at a failed read or write: 409 source_changed reloads the source and says why. */
export type SourceWatch = (error: unknown) => void;

/** A list of one source: the view's props and the source watch of the view around it. */
export interface PipelineSourceProps extends PipelineViewProps {
  watch: SourceWatch;
}
