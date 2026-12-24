import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard } from '@ab/shared';
import type { MoveFailure } from '@/features/sales/pipeline/api';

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

/** A move that did not land: the worded reason, the server's answer and what was asked. */
export interface MoveFailed {
  text: string;
  failure: MoveFailure;
  card: PipelineCard;
  to: LeadStatus;
}
