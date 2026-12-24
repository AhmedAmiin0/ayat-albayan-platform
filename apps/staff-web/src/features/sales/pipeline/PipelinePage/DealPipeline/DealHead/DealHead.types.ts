import type { DealBoard, PipelineOwner } from '@ab/shared';

export interface DealHeadProps {
  board: DealBoard | undefined;
  pipelines: readonly { value: string; label: string }[];
  onOwner: (owner: PipelineOwner) => void;
  onPipeline: (pipeline: string) => void;
  onNew: () => void;
}
