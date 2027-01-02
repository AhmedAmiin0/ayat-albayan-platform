import { t } from '@ab/mobile-kit';
import type { StageRowWords } from '@/inbox/leads/pipeline/PipelineList/MoveSheet';
import type { PipelineRef } from '@ab/shared';

/** Every stage of the pipeline is free; the current one is a plain row that says so. */
export const dealStageRow = (stage: PipelineRef, current: string): StageRowWords => ({
  id: stage.id,
  name: stage.name,
  glyph: null,
  button: stage.id === current ? null : stage.name,
  hint: null,
  why: t.crm.pipeline.move.current,
});
