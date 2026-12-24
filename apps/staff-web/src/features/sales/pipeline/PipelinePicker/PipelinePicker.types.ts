import type { PipelineRef } from '@ab/shared';

export interface PipelinePickerProps {
  pipelines: readonly PipelineRef[];
  value: string;
  onChange: (pipeline: string) => void;
}
