import { t } from '@ab/mobile-kit';
import type { StageRowWords } from '@/inbox/leads/pipeline/PipelineList/MoveSheet';
import type { DealStageRef } from '@/inbox/leads/pipeline/DealList/DealList.types';

/** Every stage of the pipeline is free; the current one is a plain row that says so. */
export const dealStageRow = (stage: DealStageRef, current: string): StageRowWords => ({
  id: stage.id,
  name: stage.name,
  glyph: null,
  button: stage.id === current ? null : stage.name,
  hint: null,
  why: t.crm.pipeline.move.current,
});
