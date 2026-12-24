import type { DealBoard, PipelineOwner } from '@ab/shared';
import type { ReactNode } from 'react';

export interface DealHeadProps {
  board: DealBoard | undefined;
  pipelines: readonly { value: string; label: string }[];
  narrow: boolean;
  /** The board / list tabs, shown in the title row on a wide screen. */
  views: ReactNode;
  onOwner: (owner: PipelineOwner) => void;
  onPipeline: (pipeline: string) => void;
  onNew: () => void;
}
