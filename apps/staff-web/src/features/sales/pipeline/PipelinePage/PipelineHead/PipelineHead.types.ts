import type { PipelineBoard, PipelineOwner } from '@ab/shared';
import type { ReactNode } from 'react';

export interface PipelineHeadProps {
  board: PipelineBoard | undefined;
  narrow: boolean;
  /** The board / list tabs, shown in the title row on a wide screen. */
  views: ReactNode;
  onOwner: (owner: PipelineOwner) => void;
}
