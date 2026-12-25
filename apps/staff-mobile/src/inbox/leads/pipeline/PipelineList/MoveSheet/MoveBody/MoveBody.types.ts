import type { PipelineCard, PipelineMove } from '@ab/shared';
import type { PipelineClock } from '@/inbox/leads/pipeline/pipeline.types';

export interface MoveBodyProps {
  card: PipelineCard;
  /** A confirm answer replaces the stage list in the same sheet. */
  confirm: PipelineMove | null;
  busy: boolean;
  clock: PipelineClock;
  onPick: (move: PipelineMove) => void;
  onConfirm: (move: PipelineMove) => void;
  onBack: () => void;
}
