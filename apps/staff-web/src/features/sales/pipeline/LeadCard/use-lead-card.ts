import { useClock } from '@ab/web-kit';
import type { DragEvent } from 'react';
import type { LeadCardProps } from './LeadCard.types';
import { leadCardView } from './lead-card.helpers';

/** The card's words, and its drag payload (the lead id) for the wide board. */
export function useLeadCard(props: LeadCardProps) {
  const clock = useClock();
  const view = leadCardView({ ...props, clock });
  const onDragStart = (e: DragEvent<HTMLElement>) => {
    e.dataTransfer.setData('text/plain', props.card.lead_id);
    e.dataTransfer.effectAllowed = 'move';
  };
  const onMove = (opener: HTMLElement) => props.onMove(props.card, opener);
  return { view, onDragStart, onMove };
}
