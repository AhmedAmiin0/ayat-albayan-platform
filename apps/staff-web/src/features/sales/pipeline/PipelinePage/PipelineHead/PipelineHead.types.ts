import type { PipelineBoard, PipelineOwner } from '@ab/shared';
import type { ReactNode } from 'react';

export interface PipelineHeadProps {
  board: PipelineBoard | undefined;
  narrow: boolean;
  /** The board / list tabs, shown in the title row on a wide screen. */
  views: ReactNode;
  /** settings.write: the note also says where the source is changed. */
  settingsNote: boolean;
  onOwner: (owner: PipelineOwner) => void;
}
