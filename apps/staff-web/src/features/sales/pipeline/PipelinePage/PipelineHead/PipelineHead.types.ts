import type { PipelineBoard, PipelineOwner } from '@ab/shared';

export interface PipelineHeadProps {
  board: PipelineBoard | undefined;
  /** settings.write: the note also says where the source is changed. */
  settingsNote: boolean;
  onOwner: (owner: PipelineOwner) => void;
}
