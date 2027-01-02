import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard } from '@ab/shared';
import type { MoveFailure } from '@/features/sales/pipeline/api';

/** The dialog open on a card; a drop opens it on the stage it was dropped on. */
export interface MovingState {
  card: PipelineCard;
  focusStage: LeadStatus | null;
}

/** The toast after a move (with view to that stage's list) or after a failed drop. */
export type MoveToast = OutcomeToast<LeadStatus>;

/** A move that did not land: the worded reason, the server's answer and what was asked. */
export interface MoveFailed {
  text: string;
  failure: MoveFailure;
  card: PipelineCard;
  to: LeadStatus;
}

/** What a failed move does to the dialog: ask on its card, close it, or keep it with the words. */
export type OutcomeStep = 'confirm' | 'close' | 'stay';

/** The toast of a move, by the kind of stage key (a lead status, or a custom stage id). */
export interface OutcomeToast<S> {
  message: string;
  tone: 'info' | 'error';
  stage: S | null;
}

/**
 * How one kind of card keeps an answer on its own dialog: leads on lead statuses, deals on custom
 * pipelines share useMoveOutcome through these.
 */
export interface OutcomeRules<C, O extends { card: C }, F extends { card: C; text: string }> {
  idOf: (card: C) => string;
  stepOf: (failed: F) => OutcomeStep;
  /** The dialog a 'confirm' answer opens on its own card. */
  asked: (failed: F) => O;
}
