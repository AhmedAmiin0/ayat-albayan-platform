import type { DealStageRef } from '@/inbox/leads/pipeline/DealList/DealList.types';

export interface DealSheetProps {
  open: boolean;
  /** The pipeline on screen; the deal is created in it. */
  pipeline: string;
  stages: readonly DealStageRef[];
  /** The stage on screen: the stage the sheet opens on. */
  stage: string | null;
  /** After a save: the sheet closes first, then the view says so. */
  onSaved: (title: string) => void;
  onClose: () => void;
}
