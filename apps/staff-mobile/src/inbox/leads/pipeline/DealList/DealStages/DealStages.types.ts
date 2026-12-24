import type { DealStageRef } from '@/inbox/leads/pipeline/DealList/DealList.types';

export interface DealStagesProps {
  /** The deal's stage now: a plain row. */
  current: string;
  stages: readonly DealStageRef[];
  onPick: (stage: string) => void;
}
