import type { PipelineRef } from '@ab/shared';

export interface DealSheetProps {
  open: boolean;
  /** The pipeline on screen; the deal is created in it. */
  pipeline: string;
  stages: readonly PipelineRef[];
  /** The stage on screen: the stage the sheet opens on. */
  stage: string | null;
  /** After a save: the sheet closes first, then the view says so. */
  onSaved: (title: string) => void;
  /** A refused save: the view says it when this sheet was closed meanwhile. */
  onFailed: () => void;
  onClose: () => void;
}
