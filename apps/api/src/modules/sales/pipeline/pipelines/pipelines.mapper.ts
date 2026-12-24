import type { PipelineRow } from '@ab/shared';
import type { PipelineListRow } from './pipelines.types';

type Stage = PipelineRow['stages'][number];

const stageOf = (row: PipelineListRow): Stage[] =>
  row.stage_id === null
    ? []
    : [{ id: row.stage_id, name: row.stage_name ?? '', open_deals: row.open_deals }];

/**
 * crm_pipelines_list rows (one a stage, in order) grouped into pipelines; `usable` when it has a
 * live stage. A pipeline with no stage comes as one row with null stage columns.
 */
export function pipelinesOf(found: readonly PipelineListRow[]): PipelineRow[] {
  const byId = new Map<string, PipelineRow>();
  for (const row of found) {
    const at = byId.get(row.pipeline_id) ?? {
      ...{ id: row.pipeline_id, name: row.pipeline_name, usable: false, stages: [] },
    };
    const stages = [...at.stages, ...stageOf(row)];
    byId.set(row.pipeline_id, { ...at, stages, usable: stages.length > 0 });
  }
  return [...byId.values()];
}
