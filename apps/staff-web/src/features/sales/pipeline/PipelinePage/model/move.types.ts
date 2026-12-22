import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard } from '@ab/shared';

/** The dialog open on a card; a drop opens it on the stage it was dropped on. */
export interface MovingState {
  card: PipelineCard;
  focusStage: LeadStatus | null;
}

/** The toast after a move (with view to that stage's list) or after a failed drop. */
export interface MoveToast {
  message: string;
  tone: 'info' | 'error';
  stage: LeadStatus | null;
}
