import type { PipelineBoard, PipelineOwner } from '@ab/shared';

export interface ChipRowEndProps {
  board: PipelineBoard | undefined;
  onOwner: (owner: PipelineOwner) => void;
}
