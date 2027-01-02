import type { CrmPipelinesCalls } from '@ab/client-core';

/** A pipeline or one of its stages: the two share every write but their route. */
export interface OrderTarget {
  /** PATCH /crm/pipelines/:id or /crm/pipelines/stages/:id. */
  route: Extract<keyof CrmPipelinesCalls, 'update' | 'updateStage'>;
  id: string;
  name: string;
}

/** The name dialog open: a new pipeline, a new stage of a pipeline, or a rename. */
export type NameEdit =
  | { mode: 'newPipeline' }
  | { mode: 'newStage'; pipelineId: string }
  | { mode: 'rename'; target: OrderTarget };

/** What every row of the list can do. */
export interface StagesActions {
  /** A shift is waiting: no second one. */
  busy: boolean;
  onShift: (target: OrderTarget, up: boolean) => void;
  onRename: (target: OrderTarget) => void;
  onArchive: (target: OrderTarget) => void;
  onNewStage: (pipelineId: string) => void;
}
