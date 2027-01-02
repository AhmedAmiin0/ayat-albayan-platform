import type { PipelineRef } from '@ab/shared';

export interface DealStagesProps {
  /** The deal's stage now: a plain row. */
  current: string;
  stages: readonly PipelineRef[];
  onPick: (stage: string) => void;
}
