import type { DealBoard, PipelineOwner } from '@ab/shared';
import type { PipelineChoice } from '@/inbox/leads/pipeline/PipelineList/OwnerSheet';
import type { DealStageRef } from './DealList.types';

interface SheetsInput {
  board: DealBoard | undefined;
  owner: PipelineOwner;
  stage: string | null;
  stages: readonly DealStageRef[];
  pipelines: PipelineChoice;
}

/** What the owner sheet (with the pipeline picker) and the new-deal sheet are drawn from. */
export function dealSheets({ board, owner, stage, stages, pipelines }: SheetsInput) {
  if (board === undefined)
    return {
      canCreate: false,
      owners: { owner, people: [], owners: false, pipelines },
      create: { pipeline: '', stages, stage },
    };
  return {
    canCreate: board.can_move,
    owners: { owner, people: board.owners, owners: board.owners_shown, pipelines },
    create: { pipeline: board.pipeline.id, stages, stage },
  };
}
