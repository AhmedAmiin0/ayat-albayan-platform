import type { PipelineMove } from '@ab/shared';
import type { PipelineClock } from '@/inbox/leads/pipeline/pipeline.types';

export interface StageRowProps {
  move: PipelineMove;
  clock: PipelineClock;
  onPick: (move: PipelineMove) => void;
}
