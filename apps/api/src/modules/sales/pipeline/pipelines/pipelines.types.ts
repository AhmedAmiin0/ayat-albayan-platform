import type { Database } from '@ab/db';

type Fns = Database['public']['Functions'];

/** One row of crm_pipelines_list (migration 20261230000160): a pipeline and one live stage. */
export type PipelineListRow = Fns['crm_pipelines_list']['Returns'][number];

/** A new pipeline (id null) or a new name. */
export interface PipelineSaveAsk {
  viewer: string;
  id: string | null;
  name: string;
}

/** A new stage at the end of `pipeline` (id null), or a new name (pipeline null). */
export interface StageSaveAsk {
  viewer: string;
  pipeline: string | null;
  id: string | null;
  name: string;
}

/** One place up (-1) or down (+1). */
export interface ShiftAsk {
  viewer: string;
  id: string;
  step: number;
}

/** custom: whether the custom pipelines are the source, so the last usable one stays. */
export interface ArchiveAsk {
  viewer: string;
  id: string;
  custom: boolean;
}

/** Everything one PATCH of a pipeline or a stage may need. */
export interface ChangeAsk {
  viewer: string;
  id: string;
  name: string;
  step: number;
  custom: boolean;
}
