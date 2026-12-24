import type { DragEvent } from 'react';
import type { DealCardProps } from './DealCard.types';
import { dealCardView } from './deal-card.helpers';

/** The deal's words, and its drag payload (the deal id) for the wide board. */
export function useDealCard(props: DealCardProps) {
  const view = dealCardView(props);
  const onDragStart = (e: DragEvent<HTMLElement>) => {
    e.dataTransfer.setData('text/plain', props.card.deal_id);
    e.dataTransfer.effectAllowed = 'move';
  };
  const onMove = (opener: HTMLElement) => props.onMove(props.card, opener);
  const draggable = props.draggable && props.canMove && !props.pending;
  return { view, draggable, onDragStart, onMove };
}
