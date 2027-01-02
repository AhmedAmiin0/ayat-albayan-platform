import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard } from '@ab/shared';
import type { PipelineBase } from '@/features/sales/pipeline/api';

/** What every card of the board and the list is drawn with. */
export interface CardsContext {
  base: PipelineBase;
  now: Date;
  ownersShown: boolean;
  canMove: boolean;
  /** The lead whose move is waiting: dimmed, no second move. */
  pendingId: string | null;
  onMove: (card: PipelineCard, opener: HTMLElement) => void;
}

/** A stage with its count and the cards on screen. */
export interface StageCards {
  stage: LeadStatus;
  count: number;
  cards: PipelineCard[];
}
