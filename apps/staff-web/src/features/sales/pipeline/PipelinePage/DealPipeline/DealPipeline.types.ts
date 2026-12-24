import type { DealBoard, DealCard } from '@ab/shared';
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
export interface DealToast {
  message: string;
  tone: 'info' | 'error';
  stage: string | null;
}

export type DealStages = DealBoard['stages'];
