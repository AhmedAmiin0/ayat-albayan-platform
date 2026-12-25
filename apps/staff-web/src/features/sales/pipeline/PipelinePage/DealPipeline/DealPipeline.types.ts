import type { DealBoard, DealCard } from '@ab/shared';
import type { DealFailure } from '@/features/sales/pipeline/api';
import type { OutcomeToast } from '@/features/sales/pipeline/PipelinePage/model/move.types';
import type { PipelinePageProps } from '@/features/sales/pipeline/PipelinePage/PipelinePage.types';

export interface DealPipelineProps extends PipelinePageProps {
  /** A deal route answered 409 source_changed: the page reloads the settings. */
  onSourceChanged: () => void;
}

/** What the deal cards are drawn with. */
export interface DealCardsContext {
  now: Date;
  ownersShown: boolean;
  canMove: boolean;
  pendingId: string | null;
  onMove: (card: DealCard, opener: HTMLElement) => void;
}

/** The toast after a deal move (with view to that stage's list) or after a failed drop. */
export type DealToast = OutcomeToast<string>;

/** The new deal dialog: on a stage ("add") or on none, and which opening it is. */
export interface DealAdding {
  stage: string | null;
  n: number;
}

/** The move dialog open on a deal. */
export interface DealMoving {
  card: DealCard;
}

/** A deal move that did not land: the worded reason, the server's answer and the deal. */
export interface DealFailed {
  text: string;
  failure: DealFailure;
  card: DealCard;
}

export type DealStages = DealBoard['stages'];
