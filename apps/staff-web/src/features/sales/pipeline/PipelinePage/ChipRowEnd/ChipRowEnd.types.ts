import type { PipelineBoard, PipelineOwner } from '@ab/shared';

export interface ChipRowEndProps {
  /** The lead board or a deal board: both carry the owner filter and the move right. */
  board: Pick<PipelineBoard, 'owners_shown' | 'owner' | 'owners' | 'can_move'> | undefined;
  /** A custom pipeline's help note instead of the lead words. */
  custom?: boolean;
  onOwner: (owner: PipelineOwner) => void;
}
