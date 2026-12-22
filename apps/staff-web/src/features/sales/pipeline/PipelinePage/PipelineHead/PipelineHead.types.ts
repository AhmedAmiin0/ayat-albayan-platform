import type { PipelineBoard, PipelineOwner } from '@ab/shared';

export interface PipelineHeadProps {
  board: PipelineBoard | undefined;
  onOwner: (owner: PipelineOwner) => void;
}
