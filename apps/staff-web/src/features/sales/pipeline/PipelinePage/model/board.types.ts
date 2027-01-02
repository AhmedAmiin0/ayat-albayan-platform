import type { StatusStyle } from '@ab/money';
import type { PipelineCard, PipelineOwner } from '@ab/shared';
import type { ReactNode } from 'react';
import type { PipelineBase, PipelineTab } from '@/features/sales/pipeline/api';

/** What every card of the board and the list is drawn with. */
export interface CardsContext {
  base: PipelineBase;
  now: Date;
  ownersShown: boolean;
  canMove: boolean;
  /** The lead or deal whose move is waiting: dimmed, no second move. */
  pendingId: string | null;
  onMove: (card: PipelineCard, opener: HTMLElement) => void;
}

/** One stage of the board or the list: a lead status or a custom pipeline's stage. */
export interface BoardColumn<C> {
  key: string;
  label: string;
  /** The name inside a sentence (a custom stage's is isolated); none: the label. */
  spoken?: string;
  /** A lead status's mark (a shape as well as a colour); a custom stage has none. */
  mark: StatusStyle | null;
  count: number;
  cards: readonly C[];
}

/** How the one board and list draw a card: leads and deals share every other part. */
export interface CardKind<C> {
  keyOf: (card: C) => string;
  /** onBoard: the wide board, where a card may be dragged; the list never drags. */
  render: (card: C, onBoard: boolean) => ReactNode;
  emptyText: string;
}

/** One page of a stage's list, of leads or of deals. */
export interface ListPage<C> {
  items: readonly C[];
  next_cursor: string | null;
}

/** A change of the page's URL state; a deal page's new pipeline passes `stage: undefined`. */
export interface SearchPatch {
  tab?: PipelineTab;
  stage?: string;
  owner?: PipelineOwner;
  pipeline?: string;
}
